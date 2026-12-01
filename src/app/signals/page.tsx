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
};

type Follow = {
  id: string;
  address: string;
  scale: number;
  mirroredCount: number;
  lastSyncedAt?: string;
};

export default function SignalsPage() {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [follows, setFollows] = useState<Follow[]>([]);
  const [timePeriod, setTimePeriod] = useState("week");
  const [delay, setDelay] = useState("30");
  const [address, setAddress] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const loadBoard = () => {
    startTransition(async () => {
      setError(null);
      const res = await fetch(`/api/traders/leaderboard?timePeriod=${timePeriod}&sortBy=PNL&limit=25`);
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "加载失败");
        return;
      }
      setEntries(data.entries ?? []);
    });
  };

  const loadFollows = async () => {
    const res = await fetch("/api/copy/follows");
    const data = await res.json();
    setFollows(data.follows ?? []);
  };

  useEffect(() => {
    loadBoard();
    loadFollows();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timePeriod]);

  const add = () => {
    startTransition(async () => {
      setMessage(null);
      const res = await fetch("/api/copy/follows", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ address, scale: 0.1 }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "添加失败");
        return;
      }
      setAddress("");
      await loadFollows();
      setMessage(`已加入观察列表。同步时将按 ${delay}s 延迟假设施加滑点（教学）。`);
    });
  };

  const sync = () => {
    startTransition(async () => {
      setMessage(null);
      const res = await fetch("/api/copy/sync", { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "同步失败");
        return;
      }
      setFollows(data.follows ?? []);
      setMessage(
        `镜像 ${data.mirrored?.length ?? 0} 笔。提醒：看见时可能已涨；买入可能是对冲一腿；排行榜会放大幸运大胜。延迟假设 ${delay}s。`,
      );
    });
  };

  return (
    <main className="page">
      <div className="section-head">
        <div>
          <h1>观察信号</h1>
          <p>跟单先把钱包当线索。固定筛选窗口后再看未来表现；分别模拟延迟；不要慢速复制超短频做市账户。</p>
        </div>
        <div className="toolbar">
          <select className="select" value={timePeriod} onChange={(e) => setTimePeriod(e.target.value)}>
            <option value="day">日</option>
            <option value="week">周</option>
            <option value="month">月</option>
            <option value="all">全部</option>
          </select>
          <select className="select" value={delay} onChange={(e) => setDelay(e.target.value)}>
            <option value="5">延迟 5s</option>
            <option value="30">延迟 30s</option>
            <option value="120">延迟 2min</option>
          </select>
          <button className="btn btn-accent" type="button" onClick={sync} disabled={pending}>同步观察镜像</button>
        </div>
      </div>

      {error ? <div className="error" style={{ marginBottom: "1rem" }}>{error}</div> : null}
      {message ? <div className="muted" style={{ marginBottom: "1rem" }}>{message}</div> : null}

      <section className="panel panel-pad" style={{ marginBottom: "1rem" }}>
        <div className="toolbar">
          <input className="input" style={{ flex: 1 }} placeholder="观察钱包 0x…" value={address} onChange={(e) => setAddress(e.target.value)} />
          <button className="btn btn-primary" type="button" onClick={add} disabled={pending}>加入观察</button>
        </div>
        {follows.length ? (
          <div className="meta" style={{ marginTop: 10 }}>
            {follows.map((f) => (
              <span key={f.id} className="chip">
                <Link href={`/traders/${f.address}`}>{shortAddress(f.address)}</Link> · 镜像 {f.mirroredCount}
              </span>
            ))}
          </div>
        ) : null}
      </section>

      <div className="panel table-wrap">
        <table className="data">
          <thead>
            <tr>
              <th>排名</th>
              <th>钱包线索</th>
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
                  <div className="muted" style={{ fontFamily: "var(--font-mono)", fontSize: "0.78rem" }}>{shortAddress(e.user_id)}</div>
                </td>
                <td style={{ color: e.pnl >= 0 ? "var(--ok)" : "var(--danger)" }}>{formatUsd(e.pnl, 0)}</td>
                <td>{formatCompact(e.volume)}</td>
                <td>
                  <Link className="btn btn-ghost" style={{ padding: "0.35rem 0.7rem" }} href={`/traders/${e.user_id}`}>
                    研究
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </main>
  );
}
