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

const SOURCE_LABEL: Record<string, string> = {
  manual: "手动",
  copy: "跟单",
  backtest: "回测",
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
        if (!res.ok) throw new Error(json.error || "加载失败");
        setData(json);
      } catch (err) {
        setError(err instanceof Error ? err.message : "模拟账户加载失败");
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
          <h1>模拟盘</h1>
          <p>
            按 CLOB 中间价成交的模拟账户。实盘凭证状态：
            {data?.liveTradingReady ? "已就绪" : "尚未完整配置"}
            {data?.wallet ? `（${data.wallet.slice(0, 6)}…）` : ""}。
          </p>
        </div>
        <div className="toolbar">
          <button className="btn btn-ghost" type="button" onClick={load} disabled={pending}>
            刷新
          </button>
          <button className="btn btn-primary" type="button" onClick={reset} disabled={pending}>
            重置为 $10k
          </button>
        </div>
      </div>

      {error ? <div className="error">{error}</div> : null}

      <div className="stats" style={{ marginBottom: "1.2rem" }}>
        <Stat label="权益" value={formatUsd(equity)} tone={ret >= 0 ? "up" : "down"} />
        <Stat label="现金" value={formatUsd(data?.account.cash ?? 0)} />
        <Stat label="浮动盈亏" value={formatUsd(data?.mtm.unrealized ?? 0)} tone={(data?.mtm.unrealized ?? 0) >= 0 ? "up" : "down"} />
        <Stat label="收益率" value={formatPct(ret)} tone={ret >= 0 ? "up" : "down"} />
      </div>

      <div className="split">
        <section className="panel table-wrap">
          <div className="panel-pad" style={{ borderBottom: "1px solid var(--line)" }}>
            <h2 style={{ margin: 0, fontFamily: "var(--font-display)" }}>持仓</h2>
          </div>
          <table className="data">
            <thead>
              <tr>
                <th>市场</th>
                <th>数量</th>
                <th>均价</th>
                <th>现价</th>
                <th>市值</th>
                <th>浮动盈亏</th>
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
          {!data?.mtm.positions.length ? <div className="empty">空仓。去「市场」页下模拟单。</div> : null}
        </section>

        <section className="panel table-wrap">
          <div className="panel-pad" style={{ borderBottom: "1px solid var(--line)" }}>
            <h2 style={{ margin: 0, fontFamily: "var(--font-display)" }}>成交记录</h2>
          </div>
          <table className="data">
            <thead>
              <tr>
                <th>时间</th>
                <th>方向</th>
                <th>市场</th>
                <th>成交</th>
              </tr>
            </thead>
            <tbody>
              {(data?.account.orders ?? []).slice(0, 30).map((o) => (
                <tr key={o.id}>
                  <td>{new Date(o.createdAt).toLocaleString("zh-CN", { timeZone: "Asia/Singapore" })}</td>
                  <td>
                    {o.side === "BUY" ? "买入" : o.side === "SELL" ? "卖出" : o.side}
                    <div className="muted">{SOURCE_LABEL[o.source ?? ""] ?? o.source}</div>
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
          {!data?.account.orders.length ? <div className="empty">暂无成交。</div> : null}
        </section>
      </div>
    </main>
  );
}
