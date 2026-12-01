"use client";

import { useEffect, useState, useTransition } from "react";
import { formatCompact, formatProb, formatUsd } from "@/lib/format";

type Market = {
  id: string;
  question: string;
  slug: string;
  outcomes: string[];
  outcomePrices: number[];
  tokenIds: string[];
  volume24hr: number;
  liquidity: number;
  endDate?: string;
  description?: string;
};

type BookSide = {
  tokenId: string;
  outcome: string;
  mid: number | null;
};

export default function MarketsPage() {
  const [markets, setMarkets] = useState<Market[]>([]);
  const [selected, setSelected] = useState<Market | null>(null);
  const [books, setBooks] = useState<BookSide[]>([]);
  const [q, setQ] = useState("");
  const [size, setSize] = useState("50");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const load = (query = q) => {
    startTransition(async () => {
      setError(null);
      try {
        const res = await fetch(`/api/markets?limit=36&q=${encodeURIComponent(query)}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Failed");
        setMarkets(data.markets ?? []);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load markets");
      }
    });
  };

  const openMarket = async (market: Market) => {
    setSelected(market);
    setMessage(null);
    try {
      const res = await fetch(`/api/markets/${market.id}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed");
      setSelected(data.market);
      setBooks(
        (data.books ?? []).map((b: BookSide) => ({
          tokenId: b.tokenId,
          outcome: b.outcome,
          mid: b.mid,
        })),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to open market");
    }
  };

  const paperTrade = async (side: "BUY" | "SELL", book: BookSide) => {
    if (!selected) return;
    setMessage(null);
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
          size: Number(size),
          price: book.mid,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Order failed");
      setMessage(`${side} ${size} @ ${book.mid?.toFixed(3)} filled in paper book`);
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Order failed");
    }
  };

  useEffect(() => {
    load("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <main className="page">
      <div className="section-head">
        <div>
          <h1>Markets</h1>
          <p>Live discovery via Gamma. Open a market for mid prices and paper fills.</p>
        </div>
        <form
          className="toolbar"
          onSubmit={(e) => {
            e.preventDefault();
            load(q);
          }}
        >
          <input
            className="input"
            placeholder="Filter loaded markets…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
          <button className="btn btn-primary" type="submit" disabled={pending}>
            {pending ? "Loading…" : "Refresh"}
          </button>
        </form>
      </div>

      {error ? <div className="error" style={{ marginBottom: "1rem" }}>{error}</div> : null}

      <div className="split">
        <div className="stack">
          <div className="grid-markets">
            {markets.map((m) => (
              <button
                key={m.id}
                type="button"
                className="market-row"
                style={{ textAlign: "left", cursor: "pointer", width: "100%" }}
                onClick={() => openMarket(m)}
              >
                <div className="meta">
                  <span className="chip">{formatCompact(m.volume24hr)} 24h</span>
                  <span>Liq {formatCompact(m.liquidity)}</span>
                </div>
                <h3>{m.question}</h3>
                <div className="odds">
                  {(m.outcomes.length ? m.outcomes : ["Yes", "No"]).slice(0, 2).map((outcome, i) => (
                    <span key={outcome}>
                      {outcome} {formatProb(m.outcomePrices[i] ?? 0)}
                    </span>
                  ))}
                </div>
              </button>
            ))}
          </div>
        </div>

        <aside className="panel panel-pad stack">
          {selected ? (
            <>
              <div>
                <div className="brand__tag">Selected</div>
                <h2 style={{ fontFamily: "var(--font-display)", letterSpacing: "-0.03em", margin: "0.35rem 0" }}>
                  {selected.question}
                </h2>
                <p className="muted" style={{ margin: 0, fontSize: "0.92rem" }}>
                  {(selected.description || "").slice(0, 220)}
                  {(selected.description || "").length > 220 ? "…" : ""}
                </p>
              </div>

              <label>
                <span className="muted">Paper size (shares)</span>
                <input className="input" style={{ width: "100%", marginTop: 6 }} value={size} onChange={(e) => setSize(e.target.value)} />
              </label>

              {books.map((book) => (
                <div key={book.tokenId} className="panel panel-pad" style={{ background: "var(--panel-strong)" }}>
                  <div className="meta" style={{ marginBottom: 8 }}>
                    <strong>{book.outcome}</strong>
                    <span>{book.mid != null ? formatUsd(book.mid, 3) : "—"}</span>
                  </div>
                  <div className="cta-row">
                    <button className="btn btn-accent" type="button" onClick={() => paperTrade("BUY", book)}>
                      Buy
                    </button>
                    <button className="btn btn-ghost" type="button" onClick={() => paperTrade("SELL", book)}>
                      Sell
                    </button>
                  </div>
                </div>
              ))}

              {message ? <div className="muted">{message}</div> : null}
            </>
          ) : (
            <div className="empty">Select a market to inspect prices and paper-trade.</div>
          )}
        </aside>
      </div>
    </main>
  );
}
