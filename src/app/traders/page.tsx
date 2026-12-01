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
        if (!res.ok) throw new Error(data.error || "加载失败");
        setEntries(data.entries ?? []);
      } catch (err) {
        setError(err instanceof Error ? err.message : "排行榜加载失败");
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
          <h1>交易者</h1>
          <p>来自 Data API v2 的排行榜。打开任意钱包查看持仓与动态。</p>
        </div>
        <div className="toolbar">
          <select className="select" value={timePeriod} onChange={(e) => setTimePeriod(e.target.value)}>
            <option value="day">日</option>
            <option value="week">周</option>
            <option value="month">月</option>
            <option value="all">全部</option>
          </select>
          <select className="select" value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
            <option value="PNL">盈亏</option>
            <option value="VOLUME">成交量</option>
          </select>
          <button className="btn btn-ghost" type="button" onClick={load} disabled={pending}>
            {pending ? "加载中…" : "刷新"}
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
            setError("请输入有效的 0x 钱包地址");
          }
        }}
      >
        <input
          className="input"
          style={{ minWidth: 320, flex: 1 }}
          placeholder="查询钱包 0x…"
          value={lookup}
          onChange={(e) => setLookup(e.target.value)}
        />
        <button className="btn btn-primary" type="submit">
          打开交易者
        </button>
      </form>

      {error ? <div className="error" style={{ marginBottom: "1rem" }}>{error}</div> : null}

      <div className="panel table-wrap">
        <table className="data">
          <thead>
            <tr>
              <th>排名</th>
              <th>交易者</th>
              <th>盈亏</th>
              <th>成交量</th>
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
                    研究
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!entries.length && !pending ? <div className="empty">暂无排行榜数据。</div> : null}
      </div>
    </main>
  );
}
