"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { formatCompact, formatUsd } from "@/lib/format";

type Candidate = {
  marketId: string;
  question: string;
  outcomes: string[];
  asks: number[];
  bids: (number | null)[];
  gross: number;
  feeUsd: number;
  net: number;
  totalCost: number;
  volume24hr: number;
  caution: string;
};

export default function EdgePage() {
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [scanned, setScanned] = useState(0);
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [q, setQ] = useState("0.60");
  const [p, setP] = useState("0.52");
  const [r, setR] = useState("0.01");
  const [manual, setManual] = useState<string | null>(null);

  const scan = () => {
    startTransition(async () => {
      setError(null);
      try {
        const res = await fetch("/api/edge/scan?limit=24&size=100");
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "扫描失败");
        setCandidates(data.candidates ?? []);
        setScanned(data.scanned ?? 0);
        setNote(data.note ?? "");
      } catch (err) {
        setError(err instanceof Error ? err.message : "扫描失败");
      }
    });
  };

  const calcManual = () => {
    const qq = Number(q);
    const pp = Number(p);
    const rr = Number(r);
    if (![qq, pp, rr].every(Number.isFinite) || pp <= 0 || pp >= 1) {
      setManual("请输入有效的 q、p、r");
      return;
    }
    const c = rr * pp * (1 - pp) * pp; // teaching fee usd per share approx
    const edge = qq - pp - c;
    setManual(`q−p−c = ${qq.toFixed(3)} − ${pp.toFixed(3)} − ${c.toFixed(4)} = ${edge.toFixed(4)} 每份（教学费用公式）`);
  };

  return (
    <main className="page">
      <div className="section-head">
        <div>
          <h1>优势扫描</h1>
          <p>完整二元组合：同市场两侧 ask 之和低于 1 才有毛差价。费用用教学公式扣减；不同步报价可能是假机会。</p>
        </div>
        <button className="btn btn-accent" type="button" onClick={scan} disabled={pending}>
          {pending ? "扫描中…" : "扫描活跃市场"}
        </button>
      </div>

      <div className="panel panel-pad" style={{ marginBottom: "1rem" }}>
        <div className="brand__tag">手算优势 · q − p − c</div>
        <div className="toolbar" style={{ marginTop: 8 }}>
          <input className="input" style={{ width: 100 }} value={q} onChange={(e) => setQ(e.target.value)} title="q" placeholder="q" />
          <input className="input" style={{ width: 100 }} value={p} onChange={(e) => setP(e.target.value)} title="p" placeholder="p(ask)" />
          <input className="input" style={{ width: 100 }} value={r} onChange={(e) => setR(e.target.value)} title="r" placeholder="费率 r" />
          <button className="btn btn-primary" type="button" onClick={calcManual}>
            计算
          </button>
        </div>
        {manual ? <p className="muted" style={{ marginBottom: 0 }}>{manual}</p> : (
          <p className="muted" style={{ marginBottom: 0 }}>例：q=0.60，p=0.52，c=0.01 → 每份期望 0.07（教学例，不是信号）。</p>
        )}
      </div>

      {error ? <div className="error">{error}</div> : null}
      {note ? <p className="muted">已扫描 {scanned} 个市场。{note}</p> : null}

      <div className="panel table-wrap">
        <table className="data">
          <thead>
            <tr>
              <th>市场</th>
              <th>两侧 ask</th>
              <th>毛差</th>
              <th>费用</th>
              <th>净收益/100份</th>
              <th>24h量</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {candidates.map((c) => (
              <tr key={c.marketId}>
                <td style={{ maxWidth: 280, whiteSpace: "normal" }}>{c.question}</td>
                <td>
                  {c.outcomes[0]} {c.asks[0].toFixed(3)} / {c.outcomes[1]} {c.asks[1].toFixed(3)}
                </td>
                <td>{formatUsd(c.gross)}</td>
                <td>{formatUsd(c.feeUsd)}</td>
                <td style={{ color: c.net >= 0 ? "var(--ok)" : "var(--danger)" }}>{formatUsd(c.net)}</td>
                <td>{formatCompact(c.volume24hr)}</td>
                <td>
                  <Link className="btn btn-ghost" style={{ padding: "0.3rem 0.65rem" }} href={`/observe`}>
                    观察
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!candidates.length ? <div className="empty">点击扫描，查看完整组合候选。初学请排除未理清的 neg-risk / Other 市场。</div> : null}
      </div>
    </main>
  );
}
