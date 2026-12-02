import { formatCompact, formatPct, formatUsd } from "@/lib/format";
import { getCredentials } from "@/lib/polymarket/config";
import { getActivity, getPositions } from "@/lib/polymarket/data";
import { getTradingStatus, listOpenOrders } from "@/lib/polymarket/trading";
import { PortfolioOrders } from "@/components/PortfolioOrders";

export const dynamic = "force-dynamic";

export default async function PortfolioPage() {
  const creds = getCredentials();
  const status = getTradingStatus();
  const address = creds.address;

  if (!address) {
    return (
      <main className="page">
        <h1 className="section-title">Portfolio</h1>
        <div className="panel empty">Connect your Polymarket address secret to load positions.</div>
      </main>
    );
  }

  const [positions, activity, orders] = await Promise.all([
    getPositions(address, "OPEN", 80).catch(() => []),
    getActivity(address, 40).catch(() => []),
    status.canSignL2 ? listOpenOrders().catch(() => []) : Promise.resolve([]),
  ]);

  const totalValue = positions.reduce((s, p) => s + Number(p.current_value ?? 0), 0);
  const totalPnl = positions.reduce(
    (s, p) => s + Number(p.cash_pnl ?? p.unrealized_pnl ?? p.total_pnl ?? 0),
    0,
  );

  return (
    <main className="page">
      <div className="section-head">
        <h1 className="section-title">Portfolio</h1>
        <span className="muted mono">{status.address}</span>
      </div>

      <div className="featured-grid" style={{ gridTemplateColumns: "repeat(3, minmax(0,1fr))" }}>
        <div className="panel">
          <div className="muted" style={{ fontSize: 12 }}>Positions value</div>
          <div className="chance" style={{ marginTop: 8 }}>{formatUsd(totalValue)}</div>
        </div>
        <div className="panel">
          <div className="muted" style={{ fontSize: 12 }}>Unrealized PnL</div>
          <div className="chance" style={{ marginTop: 8, color: totalPnl >= 0 ? "var(--pm-yes-text)" : "var(--pm-no)" }}>
            {formatUsd(totalPnl)}
          </div>
        </div>
        <div className="panel">
          <div className="muted" style={{ fontSize: 12 }}>Open orders</div>
          <div className="chance" style={{ marginTop: 8 }}>{orders.length}</div>
        </div>
      </div>

      <div className="panel" style={{ marginBottom: 16 }}>
        <h2 className="panel-title">Positions</h2>
        {positions.length === 0 ? (
          <div className="empty">No open positions</div>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Market</th>
                <th>Outcome</th>
                <th>Shares</th>
                <th>Avg</th>
                <th>Now</th>
                <th>Value</th>
                <th>PnL</th>
              </tr>
            </thead>
            <tbody>
              {positions.map((p, i) => {
                const size = Number(p.current_size ?? p.size ?? 0);
                const avg = Number(p.avg_price ?? 0);
                const now = Number(p.cur_price ?? p.current_price ?? 0);
                const value = Number(p.current_value ?? size * now);
                const pnl = Number(p.cash_pnl ?? p.unrealized_pnl ?? p.total_pnl ?? 0);
                return (
                  <tr key={`${p.condition_id ?? i}-${p.outcome ?? i}`}>
                    <td>
                      <a href={p.slug ? `/event/${p.slug}` : "#"}>{p.title ?? "Market"}</a>
                    </td>
                    <td>{p.outcome ?? "—"}</td>
                    <td className="mono">{size.toFixed(2)}</td>
                    <td className="mono">{formatPct(avg)}</td>
                    <td className="mono">{formatPct(now)}</td>
                    <td className="mono">{formatUsd(value)}</td>
                    <td className="mono" style={{ color: pnl >= 0 ? "var(--pm-yes-text)" : "var(--pm-no)" }}>
                      {formatUsd(pnl)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      <div className="panel" style={{ marginBottom: 16 }}>
        <h2 className="panel-title">Open orders</h2>
        <PortfolioOrders initialOrders={orders} canCancel={status.canTrade} />
      </div>

      <div className="panel">
        <h2 className="panel-title">Activity</h2>
        {activity.length === 0 ? (
          <div className="empty">No recent activity</div>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Type</th>
                <th>Market</th>
                <th>Side</th>
                <th>Size</th>
                <th>USDC</th>
              </tr>
            </thead>
            <tbody>
              {activity.map((a, i) => (
                <tr key={`${a.transaction_hash ?? i}-${i}`}>
                  <td>{a.type ?? "—"}</td>
                  <td>{a.title ?? "—"}</td>
                  <td>{a.side ?? "—"}</td>
                  <td className="mono">{a.size ?? "—"}</td>
                  <td className="mono">{a.usdc_size != null ? formatCompact(a.usdc_size) : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </main>
  );
}
