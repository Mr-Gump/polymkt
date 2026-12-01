"use client";

import { useEffect, useState, useTransition } from "react";
import { Stat } from "@/components/Stat";
import { formatPct, formatUsd } from "@/lib/format";

type AccountPayload = {
  account: {
    cash: number;
    startingCash: number;
    orders: Array<{
      id: string;
      createdAt: string;
      question: string;
      outcome: string;
      side: string;
      size: number;
      price: number;
      source?: string;
    }>;
  };
  mtm: {
    equity: number;
    unrealized: number;
    realized: number;
    positions: Array<{
      question: string;
      outcome: string;
      size: number;
      avgPrice: number;
      mark: number;
      marketValue: number;
      unrealized: number;
    }>;
  };
  liveTradingReady: boolean;
  wallet: string | null;
};

export default function PaperPage() {
  const [data, setData] = useState<AccountPayload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const load = () => {
    startTransition(async () => {
      setError(null);
      try {
        const res = await fetch("/api/paper/account");
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || "Failed");
        setData(json);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load paper account");
      }
    });
  };

  useEffect(() => {
    load();
  }, []);

  const reset = () => {
    startTransition(async () => {
      await fetch("/api/paper/account", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "reset", startingCash: 10000 }),
      });
      load();
    });
  };

  const equity = data?.mtm.equity ?? 0;
  const starting = data?.account.startingCash ?? 10000;
  const ret = starting ? (equity - starting) / starting : 0;

  return (
    <main className="page">
      <div className="section-head">
        <div>
          <h1>Paper desk</h1>
          <p>
            Simulated book filled at CLOB mid. Live trading credentials{" "}
            {data?.liveTradingReady ? "are ready" : "are not fully configured yet"}
            {data?.wallet ? ` (${data.wallet.slice(0, 6)}…)` : ""}.
          </p>
        </div>
        <div className="toolbar">
          <button className="btn btn-ghost" type="button" onClick={load} disabled={pending}>
            Refresh
          </button>
          <button className="btn btn-primary" type="button" onClick={reset} disabled={pending}>
            Reset $10k
          </button>
        </div>
      </div>

      {error ? <div className="error">{error}</div> : null}

      <div className="stats" style={{ marginBottom: "1.2rem" }}>
        <Stat label="Equity" value={formatUsd(equity)} tone={ret >= 0 ? "up" : "down"} />
        <Stat label="Cash" value={formatUsd(data?.account.cash ?? 0)} />
        <Stat label="Unrealized" value={formatUsd(data?.mtm.unrealized ?? 0)} tone={(data?.mtm.unrealized ?? 0) >= 0 ? "up" : "down"} />
        <Stat label="Return" value={formatPct(ret)} tone={ret >= 0 ? "up" : "down"} />
      </div>

      <div className="split">
        <section className="panel table-wrap">
          <div className="panel-pad" style={{ borderBottom: "1px solid var(--line)" }}>
            <h2 style={{ margin: 0, fontFamily: "var(--font-display)" }}>Positions</h2>
          </div>
          <table className="data">
            <thead>
              <tr>
                <th>Market</th>
                <th>Size</th>
                <th>Avg</th>
                <th>Mark</th>
                <th>Value</th>
                <th>uPnL</th>
              </tr>
            </thead>
            <tbody>
              {(data?.mtm.positions ?? []).map((p, i) => (
                <tr key={i}>
                  <td style={{ maxWidth: 260, whiteSpace: "normal" }}>
                    {p.question}
                    <div className="muted">{p.outcome}</div>
                  </td>
                  <td>{p.size.toFixed(2)}</td>
                  <td>{formatUsd(p.avgPrice, 3)}</td>
                  <td>{formatUsd(p.mark, 3)}</td>
                  <td>{formatUsd(p.marketValue)}</td>
                  <td style={{ color: p.unrealized >= 0 ? "var(--ok)" : "var(--danger)" }}>{formatUsd(p.unrealized)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!data?.mtm.positions.length ? <div className="empty">Flat. Open markets to place paper orders.</div> : null}
        </section>

        <section className="panel table-wrap">
          <div className="panel-pad" style={{ borderBottom: "1px solid var(--line)" }}>
            <h2 style={{ margin: 0, fontFamily: "var(--font-display)" }}>Order blotter</h2>
          </div>
          <table className="data">
            <thead>
              <tr>
                <th>Time</th>
                <th>Side</th>
                <th>Market</th>
                <th>Fill</th>
              </tr>
            </thead>
            <tbody>
              {(data?.account.orders ?? []).slice(0, 30).map((o) => (
                <tr key={o.id}>
                  <td>{new Date(o.createdAt).toLocaleString("en-SG", { timeZone: "Asia/Singapore" })}</td>
                  <td>
                    {o.side}
                    <div className="muted">{o.source}</div>
                  </td>
                  <td style={{ maxWidth: 220, whiteSpace: "normal" }}>
                    {o.question}
                    <div className="muted">{o.outcome}</div>
                  </td>
                  <td>
                    {o.size.toFixed(1)} @ {formatUsd(o.price, 3)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!data?.account.orders.length ? <div className="empty">No fills yet.</div> : null}
        </section>
      </div>
    </main>
  );
}
