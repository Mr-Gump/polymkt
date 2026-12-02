"use client";

import { useMemo, useState, useTransition } from "react";
import { formatCents, formatUsd } from "@/lib/format";
import type { MarketOutcome, NormalizedMarket } from "@/lib/polymarket/gamma";

type SideMode = "BUY" | "SELL";

export function TradePanel({
  market,
  initialOutcome = 0,
  canTrade,
  canSignL2,
}: {
  market: NormalizedMarket;
  initialOutcome?: number;
  canTrade: boolean;
  canSignL2: boolean;
}) {
  const [side, setSide] = useState<SideMode>("BUY");
  const [outcomeIdx, setOutcomeIdx] = useState(initialOutcome);
  const [amount, setAmount] = useState("10");
  const [limitPrice, setLimitPrice] = useState("");
  const [orderType, setOrderType] = useState<"market" | "limit">("market");
  const [message, setMessage] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [pending, startTransition] = useTransition();

  const outcome: MarketOutcome | undefined = market.outcomes[outcomeIdx];
  const price = useMemo(() => {
    if (orderType === "limit" && limitPrice) {
      const n = Number(limitPrice);
      return Number.isFinite(n) ? Math.min(0.99, Math.max(0.01, n)) : outcome?.price ?? 0.5;
    }
    return outcome?.price || 0.5;
  }, [orderType, limitPrice, outcome]);

  const dollars = Number(amount) || 0;
  const shares = price > 0 ? dollars / price : 0;

  function submit() {
    setMessage(null);
    if (!outcome?.tokenId) {
      setMessage({ kind: "error", text: "Missing token id for this outcome" });
      return;
    }
    if (!canTrade) {
      setMessage({
        kind: "error",
        text: canSignL2
          ? "Add POLYMARKET_PRIVATE_KEY to place live orders"
          : "Connect CLOB credentials to trade",
      });
      return;
    }

    startTransition(async () => {
      try {
        const res = await fetch("/api/orders", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            tokenId: outcome.tokenId,
            side,
            price,
            size: Number(shares.toFixed(2)),
            negRisk: market.negRisk,
            tickSize: String(market.tickSize || 0.01),
            orderType: orderType === "market" ? "FOK" : "GTC",
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || "Order failed");
        }
        setMessage({ kind: "ok", text: `Order submitted${data.orderID ? `: ${data.orderID}` : ""}` });
      } catch (error) {
        setMessage({
          kind: "error",
          text: error instanceof Error ? error.message : "Order failed",
        });
      }
    });
  }

  return (
    <aside className="panel" style={{ position: "sticky", top: 84 }}>
      <div className="tabs" role="tablist">
        <button type="button" className={`tab${side === "BUY" ? " active" : ""}`} onClick={() => setSide("BUY")}>
          Buy
        </button>
        <button type="button" className={`tab${side === "SELL" ? " active" : ""}`} onClick={() => setSide("SELL")}>
          Sell
        </button>
      </div>

      <div className="trade-row" style={{ marginTop: 12 }}>
        {market.outcomes.map((o, i) => (
          <button
            key={o.tokenId || o.name}
            type="button"
            className={`trade-btn${i === 1 || /no|down/i.test(o.name) ? " no" : ""}${
              outcomeIdx === i ? "" : " quiet"
            }`}
            onClick={() => {
              setOutcomeIdx(i);
              setLimitPrice(o.price ? o.price.toFixed(2) : "");
            }}
          >
            {o.name} {formatCents(o.price)}
          </button>
        ))}
      </div>

      <div className="tabs" style={{ marginTop: 12 }}>
        <button
          type="button"
          className={`tab${orderType === "market" ? " active" : ""}`}
          onClick={() => setOrderType("market")}
        >
          Market
        </button>
        <button
          type="button"
          className={`tab${orderType === "limit" ? " active" : ""}`}
          onClick={() => setOrderType("limit")}
        >
          Limit
        </button>
      </div>

      {orderType === "limit" && (
        <div className="field">
          <label htmlFor="limit">Limit price</label>
          <input
            id="limit"
            inputMode="decimal"
            value={limitPrice}
            onChange={(e) => setLimitPrice(e.target.value)}
            placeholder="0.50"
          />
        </div>
      )}

      <div className="field">
        <label htmlFor="amount">Amount</label>
        <input
          id="amount"
          inputMode="decimal"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder="10"
        />
      </div>
      <div className="amount-chips">
        {[1, 5, 10, 100].map((n) => (
          <button key={n} type="button" className="chip" onClick={() => setAmount(String(n))}>
            ${n}
          </button>
        ))}
      </div>

      <div style={{ marginTop: 14, display: "grid", gap: 6, fontSize: 13 }}>
        <div style={{ display: "flex", justifyContent: "space-between" }}>
          <span className="muted">Avg price</span>
          <span className="mono">{formatCents(price)}</span>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between" }}>
          <span className="muted">Shares</span>
          <span className="mono">{shares.toFixed(2)}</span>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between" }}>
          <span className="muted">Potential return</span>
          <span className="mono">{formatUsd(shares)}</span>
        </div>
      </div>

      <button
        type="button"
        className="btn btn-brand"
        style={{ width: "100%", marginTop: 16, height: 44 }}
        disabled={pending || dollars <= 0}
        onClick={submit}
      >
        {pending ? "Submitting…" : `${side === "BUY" ? "Buy" : "Sell"} ${outcome?.name ?? ""}`}
      </button>

      {message && <div className={`toast ${message.kind === "ok" ? "ok" : "error"}`}>{message.text}</div>}
      {!canTrade && (
        <p className="muted" style={{ marginTop: 10, fontSize: 12, lineHeight: 1.4 }}>
          Browse and quote are live. Live order signing needs your wallet private key secret.
        </p>
      )}
    </aside>
  );
}
