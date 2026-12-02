import Link from "next/link";
import { notFound } from "next/navigation";
import { OrderBookView } from "@/components/OrderBook";
import { PriceChart } from "@/components/PriceChart";
import { TradePanel } from "@/components/TradePanel";
import { formatCompact, formatDate, formatPct } from "@/lib/format";
import { getBestBidAsk, getOrderBook, getPricesHistory } from "@/lib/polymarket/clob";
import { getEventBySlug } from "@/lib/polymarket/gamma";
import { getTrades } from "@/lib/polymarket/data";
import { getTradingStatus } from "@/lib/polymarket/trading";

export const dynamic = "force-dynamic";

type Params = Promise<{ slug: string }>;
type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function EventPage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: SearchParams;
}) {
  const { slug } = await params;
  const sp = await searchParams;
  const event = await getEventBySlug(slug);
  if (!event) notFound();

  const marketId = typeof sp.market === "string" ? sp.market : "";
  const outcomeHint = typeof sp.outcome === "string" ? sp.outcome.toLowerCase() : "yes";
  const ranked = [...event.markets].sort(
    (a, b) => (b.outcomes[0]?.price ?? 0) - (a.outcomes[0]?.price ?? 0),
  );
  const market = event.markets.find((m) => m.id === marketId) ?? ranked[0] ?? event.markets[0];
  if (!market) notFound();

  const yesToken = market.outcomes[0]?.tokenId;
  const initialOutcome = outcomeHint === "no" || outcomeHint === "down" ? 1 : 0;
  const status = getTradingStatus();

  const [book, history, quote, trades] = await Promise.all([
    yesToken ? getOrderBook(yesToken).catch(() => null) : Promise.resolve(null),
    yesToken ? getPricesHistory({ tokenId: yesToken, interval: "1w", fidelity: 60 }).catch(() => []) : Promise.resolve([]),
    yesToken ? getBestBidAsk(yesToken) : Promise.resolve({ bid: null, ask: null, mid: null }),
    getTrades({ condition: market.conditionId, limit: 20 }).catch(() => []),
  ]);

  const chance = market.outcomes[0]?.price ?? quote.mid ?? 0;

  return (
    <main className="page">
      <div style={{ marginBottom: 12 }}>
        <Link href="/" className="muted" style={{ fontSize: 13, fontWeight: 500 }}>
          ← Markets
        </Link>
      </div>

      <div className="detail-layout">
        <section style={{ display: "grid", gap: 16 }}>
          <div className="panel">
            <div style={{ display: "flex", gap: 14, alignItems: "flex-start" }}>
              {event.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img className="thumb" style={{ width: 56, height: 56, borderRadius: 12 }} src={event.image} alt="" />
              ) : null}
              <div style={{ minWidth: 0, flex: 1 }}>
                <h1 style={{ margin: 0, fontSize: 28, lineHeight: "34px", letterSpacing: "-0.015em", fontWeight: 600 }}>
                  {event.markets.length > 1 ? market.question : event.title}
                </h1>
                <div className="muted" style={{ marginTop: 8, fontSize: 13, display: "flex", gap: 12, flexWrap: "wrap" }}>
                  <span>${formatCompact(event.volume)} Vol</span>
                  {event.endDate && <span>{formatDate(event.endDate)}</span>}
                  {event.tags.slice(0, 3).map((t) => (
                    <Link key={t.slug} href={`/?cat=${t.slug}`} className="chip" style={{ height: 24, lineHeight: "24px" }}>
                      {t.label}
                    </Link>
                  ))}
                </div>
              </div>
              <div style={{ textAlign: "right" }}>
                <div className="chance" style={{ fontSize: 32 }}>{formatPct(chance)}</div>
                <div className="muted" style={{ fontSize: 12 }}>chance</div>
              </div>
            </div>

            <div style={{ marginTop: 16 }}>
              <PriceChart history={history} />
            </div>
          </div>

          {event.markets.length > 1 && (
            <div className="panel">
              <h2 className="panel-title">Outcomes</h2>
              <div style={{ display: "grid", gap: 8 }}>
                {event.markets.map((m) => {
                  const p = m.outcomes[0]?.price ?? 0;
                  const active = m.id === market.id;
                  return (
                    <Link
                      key={m.id}
                      href={`/event/${event.slug}?market=${m.id}`}
                      className="outcome-row"
                      style={{
                        padding: "10px 12px",
                        borderRadius: 10,
                        background: active ? "var(--pm-grouped)" : "transparent",
                      }}
                    >
                      <div className="outcome-label">
                        <span>{m.groupItemTitle || m.question}</span>
                        <span className="mono">{formatPct(p)}</span>
                      </div>
                      <div className="bar">
                        <span style={{ width: `${Math.max(2, Math.min(100, p * 100))}%` }} />
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>
          )}

          <div className="panel">
            <h2 className="panel-title">Order book · {market.outcomes[0]?.name ?? "Yes"}</h2>
            <OrderBookView book={book} />
          </div>

          <div className="panel">
            <h2 className="panel-title">Rules</h2>
            <p className="muted" style={{ margin: 0, fontSize: 14, lineHeight: 1.55, whiteSpace: "pre-wrap" }}>
              {market.description || event.description || "No rules provided."}
            </p>
          </div>

          <div className="panel">
            <h2 className="panel-title">Recent trades</h2>
            {trades.length === 0 ? (
              <div className="empty">No recent trades</div>
            ) : (
              <table className="table">
                <thead>
                  <tr>
                    <th>Side</th>
                    <th>Outcome</th>
                    <th>Price</th>
                    <th>Size</th>
                  </tr>
                </thead>
                <tbody>
                  {trades.slice(0, 12).map((t, i) => (
                    <tr key={`${t.transaction_hash ?? i}-${i}`}>
                      <td>{t.side ?? "—"}</td>
                      <td>{t.outcome ?? "—"}</td>
                      <td className="mono">{t.price != null ? formatPct(t.price) : "—"}</td>
                      <td className="mono">{t.size ?? t.usdc_size ?? "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </section>

        <TradePanel
          market={market}
          initialOutcome={Math.min(initialOutcome, Math.max(0, market.outcomes.length - 1))}
          canTrade={status.canTrade}
          canSignL2={status.canSignL2}
        />
      </div>
    </main>
  );
}
