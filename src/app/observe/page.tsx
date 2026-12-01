"use client";

import { useEffect, useState, useTransition } from "react";
import { formatCompact, formatUsd } from "@/lib/format";

type Market = {
  id: string;
  question: string;
  outcomes: string[];
  outcomePrices: number[];
  volume24hr: number;
  liquidity: number;
  description?: string;
  endDate?: string;
  resolutionSource?: string;
  conditionId?: string;
  negRisk?: boolean;
};

type Book = {
  tokenId: string;
  outcome: string;
  bid: number | null;
  ask: number | null;
  mid: number | null;
  spread: number | null;
  fee: { baseFee: number; feeRate: number };
  feePerShareAtAsk: number;
  depthBids: Array<{ price: string; size: string }>;
  depthAsks: Array<{ price: string; size: string }>;
};

export default function ObservePage() {
  const [markets, setMarkets] = useState<Market[]>([]);
  const [selected, setSelected] = useState<Market | null>(null);
  const [books, setBooks] = useState<Book[]>([]);
  const [completeSet, setCompleteSet] = useState<{
    gross: number;
    fees: number;
    net: number;
    labels: string[];
    excludedNegRisk?: boolean;
  } | null>(null);
  const [receivedAt, setReceivedAt] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [myQ, setMyQ] = useState("0.55");
  const [edgeMsg, setEdgeMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const load = (query = "") => {
    startTransition(async () => {
      setError(null);
      const res = await fetch(`/api/markets?limit=36&q=${encodeURIComponent(query)}`);
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "加载失败");
        return;
      }
      setMarkets(data.markets ?? []);
    });
  };

  useEffect(() => {
    load();
  }, []);

  const openMarket = async (market: Market) => {
    setSelected(market);
    setEdgeMsg(null);
    try {
      const res = await fetch(`/api/markets/${market.id}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "加载失败");
      setSelected(data.market);
      setBooks(data.books ?? []);
      setCompleteSet(data.completeSet);
      setReceivedAt(data.receivedAt);
    } catch (err) {
      setError(err instanceof Error ? err.message : "打开失败");
    }
  };

  const calcEdge = async (outcomeIndex: number) => {
    if (!selected) return;
    const res = await fetch(`/api/markets/${selected.id}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ outcomeIndex, q: Number(myQ), shares: 100 }),
    });
    const data = await res.json();
    if (!res.ok) {
      setEdgeMsg(data.error || "计算失败");
      return;
    }
    setEdgeMsg(
      `${data.outcome}：q=${data.q.toFixed(2)} p(ask)=${Number(data.p).toFixed(3)} c=${data.costPerShare.toFixed(4)} → 每份期望 ${data.edgePerShare.toFixed(4)}（100 份约 ${data.expectedNetUsd.toFixed(2)}）`,
    );
  };

  const paperTrade = async (book: Book, side: "BUY" | "SELL") => {
    if (!selected) return;
    try {
      const res = await fetch("/api/paper/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          marketId: selected.id,
          question: selected.question,
          tokenId: book.tokenId,
          outcome: book.outcome,
          side,
          size: 50,
          delaySlippageBps: 5,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "下单失败");
      setEdgeMsg(`纸上${side === "BUY" ? "买入" : "卖出"}成交，有效价 ${Number(data.effectivePrice).toFixed(4)}（含教学费用/延迟滑点）`);
    } catch (err) {
      setEdgeMsg(err instanceof Error ? err.message : "下单失败");
    }
  };

  const saveSignal = async (book: Book, outcomeIndex: number) => {
    if (!selected) return;
    const p = book.ask ?? book.mid ?? 0;
    const feeRate = book.fee.feeRate;
    const c = p > 0 && p < 1 ? feeRate * p * (1 - p) * p : 0;
    const edge = Number(myQ) - p - c;
    const res = await fetch("/api/journal", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        domain: "观察台",
        marketId: selected.id,
        question: selected.question,
        conditionId: selected.conditionId,
        tokenId: book.tokenId,
        outcome: book.outcome,
        rulesText: selected.description,
        resolutionSource: selected.resolutionSource,
        endDate: selected.endDate,
        q: Number(myQ),
        evidence: "观察台记录：当时已知公开盘口与规则",
        whyMispriced: "待填写：为何认为市场错价",
        falsifier: "待填写：何种新信息会推翻观点",
        bid: book.bid,
        ask: book.ask,
        mid: book.mid,
        feeRate,
        plannedSize: 100,
        delaySeconds: 30,
        edgePerShare: edge,
        execMode: "paper",
        status: "open",
      }),
    });
    const data = await res.json();
    setEdgeMsg(res.ok ? `已写入信号账本 ${data.entry.id}` : data.error);
  };

  return (
    <main className="page">
      <div className="section-head">
        <div>
          <h1>观察台</h1>
          <p>只读研究：保存规则原文、bid/ask 深度、费用与本机接收时间。不要把中间价当真价值。</p>
        </div>
        <form
          className="toolbar"
          onSubmit={(e) => {
            e.preventDefault();
            load(q);
          }}
        >
          <input className="input" placeholder="筛选市场…" value={q} onChange={(e) => setQ(e.target.value)} />
          <button className="btn btn-primary" type="submit" disabled={pending}>
            {pending ? "加载中…" : "刷新"}
          </button>
        </form>
      </div>

      {error ? <div className="error" style={{ marginBottom: "1rem" }}>{error}</div> : null}

      <div className="split">
        <div className="grid-markets">
          {markets.map((m) => (
            <button key={m.id} type="button" className="market-row" style={{ textAlign: "left", width: "100%", cursor: "pointer" }} onClick={() => openMarket(m)}>
              <div className="meta">
                <span className="chip">{formatCompact(m.volume24hr)} 24h</span>
                {m.negRisk ? <span className="chip">neg-risk</span> : null}
              </div>
              <h3>{m.question}</h3>
            </button>
          ))}
        </div>

        <aside className="panel panel-pad stack">
          {selected ? (
            <>
              <div>
                <div className="brand__tag">规则与标识</div>
                <h2 style={{ fontFamily: "var(--font-display)", margin: "0.35rem 0", fontSize: "1.25rem" }}>{selected.question}</h2>
                <p className="muted" style={{ whiteSpace: "pre-wrap", maxHeight: 160, overflow: "auto" }}>
                  {selected.description || "（无描述）"}
                </p>
                <div className="meta">
                  <span>截止 {selected.endDate ? new Date(selected.endDate).toLocaleString("zh-CN", { timeZone: "Asia/Singapore" }) : "—"}</span>
                  <span>来源 {selected.resolutionSource || "见规则原文"}</span>
                  {receivedAt ? <span>接收 {new Date(receivedAt).toLocaleTimeString("zh-CN", { timeZone: "Asia/Singapore" })}</span> : null}
                </div>
              </div>

              <label>
                我的概率估计 q
                <input className="input" style={{ width: "100%", marginTop: 6 }} value={myQ} onChange={(e) => setMyQ(e.target.value)} />
              </label>

              {books.map((book, idx) => (
                <div key={book.tokenId} className="panel panel-pad" style={{ background: "var(--panel-strong)" }}>
                  <strong>{book.outcome}</strong>
                  <div className="meta" style={{ margin: "0.45rem 0" }}>
                    <span>bid {book.bid != null ? formatUsd(book.bid, 3) : "—"}</span>
                    <span>ask {book.ask != null ? formatUsd(book.ask, 3) : "—"}</span>
                    <span>点差 {book.spread != null ? book.spread.toFixed(3) : "—"}</span>
                    <span>r={book.fee.feeRate.toFixed(4)}</span>
                  </div>
                  <div className="muted" style={{ fontSize: "0.82rem" }}>
                    前档 ask：{book.depthAsks.slice(0, 3).map((l) => `${l.price}×${l.size}`).join(" · ") || "—"}
                  </div>
                  <div className="cta-row" style={{ marginTop: 8 }}>
                    <button className="btn btn-accent" type="button" onClick={() => calcEdge(idx)}>
                      核算 q−p−c
                    </button>
                    <button className="btn btn-ghost" type="button" onClick={() => saveSignal(book, idx)}>
                      记入账本
                    </button>
                    <button className="btn btn-ghost" type="button" onClick={() => paperTrade(book, "BUY")}>
                      纸上买(ask)
                    </button>
                    <button className="btn btn-ghost" type="button" onClick={() => paperTrade(book, "SELL")}>
                      纸上卖(bid)
                    </button>
                  </div>
                </div>
              ))}

              {completeSet ? (
                <div className="panel panel-pad">
                  <div className="brand__tag">完整组合（教学）</div>
                  <p style={{ margin: "0.4rem 0" }}>
                    买齐 {completeSet.labels.join(" + ")} 各 100 份：毛差 {completeSet.gross.toFixed(2)}，
                    费用 {completeSet.fees.toFixed(2)}，净 {completeSet.net.toFixed(2)}
                  </p>
                  <p className="muted" style={{ margin: 0 }}>
                    {completeSet.excludedNegRisk
                      ? "该市场为 neg-risk，初学扫描应谨慎排除未理清条款。"
                      : "报价需同有效时间与足够深度；单腿失败要计入结果。"}
                  </p>
                </div>
              ) : null}

              {edgeMsg ? <div className="muted">{edgeMsg}</div> : null}
            </>
          ) : (
            <div className="empty">选择市场，先读规则再看盘口。</div>
          )}
        </aside>
      </div>
    </main>
  );
}
