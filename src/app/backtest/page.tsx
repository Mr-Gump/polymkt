"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { Sparkline } from "@/components/Sparkline";
import { Stat } from "@/components/Stat";
import { formatPct, formatUsd } from "@/lib/format";

type Strategy = {
  id: string;
  name: string;
  description: string;
  params: Record<string, { label: string; default: number; min?: number; max?: number; step?: number }>;
};

type Market = {
  id: string;
  question: string;
  tokenIds: string[];
  outcomes: string[];
  volume24hr: number;
};

type Result = {
  strategyName: string;
  startingCash: number;
  endingEquity: number;
  totalReturn: number;
  maxDrawdown: number;
  tradeCount: number;
  winRate: number;
  equityCurve: Array<{ t: number; equity: number; price: number }>;
  trades: Array<{ t: number; side: string; price: number; size: number }>;
};

export default function BacktestPage() {
  const [strategies, setStrategies] = useState<Strategy[]>([]);
  const [markets, setMarkets] = useState<Market[]>([]);
  const [strategyId, setStrategyId] = useState("buy_dip");
  const [marketId, setMarketId] = useState("");
  const [outcomeIdx, setOutcomeIdx] = useState(0);
  const [interval, setInterval] = useState("1w");
  const [params, setParams] = useState<Record<string, number>>({});
  const [result, setResult] = useState<Result | null>(null);
  const [points, setPoints] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const selectedStrategy = useMemo(
    () => strategies.find((s) => s.id === strategyId),
    [strategies, strategyId],
  );
  const selectedMarket = markets.find((m) => m.id === marketId);

  useEffect(() => {
    (async () => {
      const [sRes, mRes] = await Promise.all([fetch("/api/backtest"), fetch("/api/markets?limit=30")]);
      const sData = await sRes.json();
      const mData = await mRes.json();
      setStrategies(sData.strategies ?? []);
      setMarkets(mData.markets ?? []);
      if (mData.markets?.[0]) setMarketId(mData.markets[0].id);
      const preferred = (sData.strategies ?? []).find((s: Strategy) => s.id === "buy_dip") ?? sData.strategies?.[0];
      if (preferred) {
        setStrategyId(preferred.id);
        setParams(Object.fromEntries(Object.entries(preferred.params).map(([k, v]) => [k, (v as { default: number }).default])));
      }
    })();
  }, []);

  useEffect(() => {
    if (!selectedStrategy) return;
    setParams(Object.fromEntries(Object.entries(selectedStrategy.params).map(([k, v]) => [k, v.default])));
  }, [selectedStrategy]);

  const run = () => {
    if (!selectedMarket?.tokenIds?.[outcomeIdx]) {
      setError("Selected market has no token id");
      return;
    }
    startTransition(async () => {
      setError(null);
      try {
        const res = await fetch("/api/backtest", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            strategyId,
            tokenId: selectedMarket.tokenIds[outcomeIdx],
            interval,
            params,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Backtest failed");
        setResult(data.result);
        setPoints(data.points ?? 0);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Backtest failed");
      }
    });
  };

  return (
    <main className="page">
      <div className="section-head">
        <div>
          <h1>Backtest</h1>
          <p>Replay CLOB price history with built-in strategies. Results are research-only.</p>
        </div>
      </div>

      <div className="split">
        <section className="panel panel-pad stack">
          <div className="form-grid">
            <label>
              Strategy
              <select className="select" value={strategyId} onChange={(e) => setStrategyId(e.target.value)}>
                {strategies.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>
            <p className="muted" style={{ margin: 0 }}>{selectedStrategy?.description}</p>

            <label>
              Market
              <select className="select" value={marketId} onChange={(e) => { setMarketId(e.target.value); setOutcomeIdx(0); }}>
                {markets.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.question.slice(0, 80)}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Outcome token
              <select className="select" value={outcomeIdx} onChange={(e) => setOutcomeIdx(Number(e.target.value))}>
                {(selectedMarket?.outcomes ?? ["Yes", "No"]).map((o, i) => (
                  <option key={o} value={i}>
                    {o}
                  </option>
                ))}
              </select>
            </label>

            <label>
              History window
              <select className="select" value={interval} onChange={(e) => setInterval(e.target.value)}>
                <option value="1d">1 day</option>
                <option value="1w">1 week</option>
                <option value="1m">1 month</option>
                <option value="max">Max</option>
              </select>
            </label>

            {Object.entries(selectedStrategy?.params ?? {}).map(([key, meta]) => (
              <label key={key}>
                {meta.label}
                <input
                  className="input"
                  type="number"
                  step={meta.step ?? 0.01}
                  min={meta.min}
                  max={meta.max}
                  value={params[key] ?? meta.default}
                  onChange={(e) => setParams((p) => ({ ...p, [key]: Number(e.target.value) }))}
                />
              </label>
            ))}
          </div>

          <button className="btn btn-accent" type="button" onClick={run} disabled={pending}>
            {pending ? "Running…" : "Run backtest"}
          </button>
          {error ? <div className="error">{error}</div> : null}
        </section>

        <section className="stack">
          {result ? (
            <>
              <div className="stats">
                <Stat label="Return" value={formatPct(result.totalReturn)} tone={result.totalReturn >= 0 ? "up" : "down"} />
                <Stat label="Equity" value={formatUsd(result.endingEquity)} />
                <Stat label="Max DD" value={formatPct(result.maxDrawdown)} tone="down" />
                <Stat label="Trades" value={String(result.tradeCount)} hint={`Win ${formatPct(result.winRate)} · ${points} bars`} />
              </div>
              <div className="panel panel-pad">
                <div className="brand__tag" style={{ marginBottom: 8 }}>Equity curve</div>
                <Sparkline points={result.equityCurve} height={160} />
              </div>
              <div className="panel table-wrap">
                <table className="data">
                  <thead>
                    <tr>
                      <th>Time</th>
                      <th>Side</th>
                      <th>Price</th>
                      <th>Size</th>
                    </tr>
                  </thead>
                  <tbody>
                    {result.trades.slice(0, 40).map((t, i) => (
                      <tr key={i}>
                        <td>{new Date(t.t * 1000).toLocaleString("en-SG", { timeZone: "Asia/Singapore" })}</td>
                        <td>{t.side}</td>
                        <td>{formatUsd(t.price, 3)}</td>
                        <td>{t.size.toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          ) : (
            <div className="panel empty">Run a strategy to see equity, drawdown and fills.</div>
          )}
        </section>
      </div>
    </main>
  );
}
