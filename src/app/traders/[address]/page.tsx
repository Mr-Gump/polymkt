"use client";

import Link from "next/link";
import { useEffect, useState, use } from "react";
import { formatPct, formatUsd, shortAddress } from "@/lib/format";

type Position = {
  title?: string;
  outcome?: string;
  size?: number;
  current_size?: number;
  avg_price?: number;
  cur_price?: number;
  current_price?: number;
  cash_pnl?: number;
  unrealized_pnl?: number;
  total_pnl?: number;
  percent_pnl?: number;
  current_value?: number;
};

type Activity = {
  timestamp?: number;
  type?: string;
  side?: string;
  title?: string;
  outcome?: string;
  price?: number;
  size?: number;
  usdc_size?: number;
};

export default function TraderDetailPage({ params }: { params: Promise<{ address: string }> }) {
  const { address } = use(params);
  const [positions, setPositions] = useState<Position[]>([]);
  const [activity, setActivity] = useState<Activity[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [followMsg, setFollowMsg] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch(`/api/traders/${address}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Failed");
        setPositions(data.positions ?? []);
        setActivity(data.activity ?? data.trades ?? []);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load trader");
      }
    })();
  }, [address]);

  const follow = async () => {
    setFollowMsg(null);
    try {
      const res = await fetch("/api/copy/follows", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ address, scale: 0.1 }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Follow failed");
      setFollowMsg("Added to copy watchlist");
    } catch (err) {
      setFollowMsg(err instanceof Error ? err.message : "Follow failed");
    }
  };

  return (
    <main className="page">
      <div className="section-head">
        <div>
          <div className="brand__tag">Trader research</div>
          <h1 style={{ fontFamily: "var(--font-mono)", fontSize: "clamp(1.4rem, 3vw, 2rem)" }}>{shortAddress(address)}</h1>
          <p className="muted" style={{ wordBreak: "break-all" }}>{address}</p>
        </div>
        <div className="toolbar">
          <Link href="/traders" className="btn btn-ghost">
            Back
          </Link>
          <button className="btn btn-accent" type="button" onClick={follow}>
            Follow in Copy
          </button>
        </div>
      </div>

      {error ? <div className="error">{error}</div> : null}
      {followMsg ? <div className="muted" style={{ marginBottom: "1rem" }}>{followMsg}</div> : null}

      <div className="split">
        <section className="panel table-wrap">
          <div className="panel-pad" style={{ borderBottom: "1px solid var(--line)" }}>
            <h2 style={{ margin: 0, fontFamily: "var(--font-display)" }}>Open positions</h2>
          </div>
          <table className="data">
            <thead>
              <tr>
                <th>Market</th>
                <th>Size</th>
                <th>Avg</th>
                <th>Mark</th>
                <th>PnL</th>
              </tr>
            </thead>
            <tbody>
              {positions.map((p, i) => {
                const size = p.current_size ?? p.size ?? 0;
                const mark = p.current_price ?? p.cur_price ?? 0;
                const pnl = p.unrealized_pnl ?? p.total_pnl ?? p.cash_pnl ?? 0;
                const pct = (p.percent_pnl ?? 0) / 100;
                return (
                  <tr key={`${p.title}-${i}`}>
                    <td>
                      <div style={{ maxWidth: 280, whiteSpace: "normal" }}>{p.title}</div>
                      <div className="muted">{p.outcome}</div>
                    </td>
                    <td>{size.toFixed(1)}</td>
                    <td>{formatUsd(p.avg_price ?? 0, 3)}</td>
                    <td>{formatUsd(mark, 3)}</td>
                    <td style={{ color: pnl >= 0 ? "var(--ok)" : "var(--danger)" }}>
                      {formatUsd(pnl)} ({formatPct(pct)})
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {!positions.length ? <div className="empty">No open positions.</div> : null}
        </section>

        <section className="panel table-wrap">
          <div className="panel-pad" style={{ borderBottom: "1px solid var(--line)" }}>
            <h2 style={{ margin: 0, fontFamily: "var(--font-display)" }}>Recent activity</h2>
          </div>
          <table className="data">
            <thead>
              <tr>
                <th>When</th>
                <th>Action</th>
                <th>Market</th>
                <th>Notional</th>
              </tr>
            </thead>
            <tbody>
              {activity.map((a, i) => (
                <tr key={i}>
                  <td>
                    {a.timestamp
                      ? new Date(a.timestamp * 1000).toLocaleString("en-SG", { timeZone: "Asia/Singapore" })
                      : "—"}
                  </td>
                  <td>
                    {a.type || "TRADE"} {a.side || ""}
                  </td>
                  <td style={{ maxWidth: 220, whiteSpace: "normal" }}>
                    {a.title}
                    <div className="muted">{a.outcome}</div>
                  </td>
                  <td>{formatUsd(a.usdc_size ?? (a.price ?? 0) * (a.size ?? 0))}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!activity.length ? <div className="empty">No recent activity.</div> : null}
        </section>
      </div>
    </main>
  );
}
