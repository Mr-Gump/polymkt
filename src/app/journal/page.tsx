"use client";

import { useEffect, useState, useTransition } from "react";
import { formatPct, formatUsd } from "@/lib/format";

type Entry = {
  id: string;
  createdAt: string;
  status: string;
  domain: string;
  question: string;
  outcome?: string;
  q: number;
  ask?: number;
  bid?: number;
  edgePerShare?: number;
  plannedSize: number;
  delaySeconds: number;
  evidence: string;
  whyMispriced: string;
  falsifier: string;
  unfilledReason?: string;
  realizedPnl?: number;
  notes?: string;
};

const STATUS_LABEL: Record<string, string> = {
  open: "待执行",
  filled: "已成交",
  unfilled: "未成交",
  closed: "已关闭",
  abandoned: "已放弃",
};

export default function JournalPage() {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [selected, setSelected] = useState<Entry | null>(null);
  const [pending, startTransition] = useTransition();
  const [msg, setMsg] = useState<string | null>(null);

  const load = () => {
    startTransition(async () => {
      const res = await fetch("/api/journal");
      const data = await res.json();
      setEntries(data.entries ?? []);
    });
  };

  useEffect(() => {
    load();
  }, []);

  const setStatus = (id: string, status: string, extra: Record<string, unknown> = {}) => {
    startTransition(async () => {
      const res = await fetch("/api/journal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "update", id, patch: { status, ...extra } }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMsg(data.error || "更新失败");
        return;
      }
      setMsg(`已更新 ${id}`);
      load();
      setSelected(data.entry);
    });
  };

  return (
    <main className="page">
      <div className="section-head">
        <div>
          <h1>信号账本</h1>
          <p>第一版交付物：可逐笔追溯「信号 → 结果」。即使结论是尚无优势，也是明确研究结果。</p>
        </div>
        <button className="btn btn-ghost" type="button" onClick={load} disabled={pending}>
          刷新
        </button>
      </div>

      {msg ? <div className="muted" style={{ marginBottom: "0.8rem" }}>{msg}</div> : null}

      <div className="split">
        <section className="panel table-wrap">
          <table className="data">
            <thead>
              <tr>
                <th>时间</th>
                <th>状态</th>
                <th>市场</th>
                <th>q</th>
                <th>ask</th>
                <th>期望/份</th>
              </tr>
            </thead>
            <tbody>
              {entries.map((e) => (
                <tr key={e.id} onClick={() => setSelected(e)} style={{ cursor: "pointer" }}>
                  <td>{new Date(e.createdAt).toLocaleString("zh-CN", { timeZone: "Asia/Singapore" })}</td>
                  <td>{STATUS_LABEL[e.status] ?? e.status}</td>
                  <td style={{ maxWidth: 240, whiteSpace: "normal" }}>
                    {e.question}
                    <div className="muted">{e.outcome}</div>
                  </td>
                  <td>{formatPct(e.q)}</td>
                  <td>{e.ask != null ? formatUsd(e.ask, 3) : "—"}</td>
                  <td style={{ color: (e.edgePerShare ?? 0) >= 0 ? "var(--ok)" : "var(--danger)" }}>
                    {e.edgePerShare != null ? e.edgePerShare.toFixed(4) : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!entries.length ? <div className="empty">还没有信号。去观察台记录一条，含未成交也要写。</div> : null}
        </section>

        <aside className="panel panel-pad stack">
          {selected ? (
            <>
              <div className="brand__tag">{STATUS_LABEL[selected.status] ?? selected.status}</div>
              <h2 style={{ margin: 0, fontFamily: "var(--font-display)", fontSize: "1.2rem" }}>{selected.question}</h2>
              <div className="meta">
                <span>{selected.domain}</span>
                <span>延迟假设 {selected.delaySeconds}s</span>
                <span>计划 {selected.plannedSize} 份</span>
              </div>
              <div>
                <strong>依据</strong>
                <p className="muted">{selected.evidence || "—"}</p>
              </div>
              <div>
                <strong>为何可能错价</strong>
                <p className="muted">{selected.whyMispriced || "—"}</p>
              </div>
              <div>
                <strong>推翻条件</strong>
                <p className="muted">{selected.falsifier || "—"}</p>
              </div>
              {selected.unfilledReason ? (
                <div>
                  <strong>未成交原因</strong>
                  <p className="muted">{selected.unfilledReason}</p>
                </div>
              ) : null}
              <div className="cta-row">
                <button className="btn btn-accent" type="button" onClick={() => setStatus(selected.id, "filled", { fillPrice: selected.ask, fillSize: selected.plannedSize })}>
                  标记已成交
                </button>
                <button
                  className="btn btn-ghost"
                  type="button"
                  onClick={() => setStatus(selected.id, "unfilled", { unfilledReason: "延迟后价格不再满足阈值 / 限价未排到" })}
                >
                  标记未成交
                </button>
                <button className="btn btn-ghost" type="button" onClick={() => setStatus(selected.id, "abandoned")}>
                  放弃
                </button>
              </div>
            </>
          ) : (
            <div className="empty">选择一条信号查看完整字段。</div>
          )}
        </aside>
      </div>
    </main>
  );
}
