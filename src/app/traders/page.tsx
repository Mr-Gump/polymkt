"use client";

import Link from "next/link";
import { useEffect, useState, useTransition } from "react";
import { formatCompact, formatUsd, shortAddress } from "@/lib/format";

type Entry = {
  rank: number;
  user_id: string;
  pnl: number;
  volume: number;
  user_name?: string;
  verified?: boolean;
};

export default function TradersPage() {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [timePeriod, setTimePeriod] = useState("week");
  const [sortBy, setSortBy] = useState("PNL");
  const [lookup, setLookup] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const load = () => {
    startTransition(async () => {
      setError(null);
      try {
        const res = await fetch(`/api/traders/leaderboard?timePeriod=${timePeriod}&sortBy=${sortBy}&limit=40`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Failed");
        setEntries(data.entries ?? []);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load leaderboard");
      }
    });
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timePeriod, sortBy]);

  return (
    <main className="page">
      <div className="section-head">
        <div>
          <h1>Traders</h1>
          <p>Leaderboard from Data API v2. Open any wallet for positions and activity.</p>
        </div>
        <div className="toolbar">
          <select className="select" value={timePeriod} onChange={(e) => setTimePeriod(e.target.value)}>
            <option value="day">Day</option>
            <option value="week">Week</option>
            <option value="month">Month</option>
            <option value="all">All</option>
          </select>
          <select className="select" value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
            <option value="PNL">PnL</option>
            <option value="VOLUME">Volume</option>
          </select>
          <button className="btn btn-ghost" type="button" onClick={load} disabled={pending}>
            {pending ? "Loading…" : "Refresh"}
          </button>
        </div>
      </div>

      <form
        className="toolbar"
        style={{ marginBottom: "1rem" }}
        onSubmit={(e) => {
          e.preventDefault();
          if (/^0x[a-fA-F0-9]{40}$/.test(lookup.trim())) {
            window.location.href = `/traders/${lookup.trim()}`;
          } else {
            setError("Enter a valid 0x wallet address");
          }
        }}
      >
        <input
          className="input"
          style={{ minWidth: 320, flex: 1 }}
          placeholder="Lookup wallet 0x…"
          value={lookup}
          onChange={(e) => setLookup(e.target.value)}
        />
        <button className="btn btn-primary" type="submit">
          Open trader
        </button>
      </form>

      {error ? <div className="error" style={{ marginBottom: "1rem" }}>{error}</div> : null}

      <div className="panel table-wrap">
        <table className="data">
          <thead>
            <tr>
              <th>Rank</th>
              <th>Trader</th>
              <th>PnL</th>
              <th>Volume</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {entries.map((e) => (
              <tr key={`${e.rank}-${e.user_id}`}>
                <td>{e.rank}</td>
                <td>
                  <div>{e.user_name || shortAddress(e.user_id)}</div>
                  <div className="muted" style={{ fontFamily: "var(--font-mono)", fontSize: "0.78rem" }}>
                    {shortAddress(e.user_id)}
                  </div>
                </td>
                <td style={{ color: e.pnl >= 0 ? "var(--ok)" : "var(--danger)" }}>{formatUsd(e.pnl, 0)}</td>
                <td>{formatCompact(e.volume)}</td>
                <td>
                  <Link className="btn btn-ghost" href={`/traders/${e.user_id}`} style={{ padding: "0.35rem 0.7rem" }}>
                    Research
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!entries.length && !pending ? <div className="empty">No leaderboard rows.</div> : null}
      </div>
    </main>
  );
}
