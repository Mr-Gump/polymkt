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
};

type Result = {
  strategyName: string;
  endingEquity: number;
  totalReturn: number;
  maxDrawdown: number;
  tradeCount: number;
  winRate: number;
  equityCurve: Array<{ t: number; equity: number; price: number }>;
  trades: Array<{ t: number; side: string; price: number; size: number }>;
};

export default function ValidatePage() {
  const [strategies, setStrategies] = useState<Strategy[]>([]);
  const [markets, setMarkets] = useState<Market[]>([]);
  const [strategyId, setStrategyId] = useState("buy_dip");
  const [marketId, setMarketId] = useState("");
  const [outcomeIdx, setOutcomeIdx] = useState(0);
  const [interval, setIntervalWin] = useState("1w");
  const [params, setParams] = useState<Record<string, number>>({});
  const [friction, setFriction] = useState("0");
  const [result, setResult] = useState<Result | null>(null);
  const [stress, setStress] = useState<Result | null>(null);
  const [points, setPoints] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const selectedStrategy = useMemo(() => strategies.find((s) => s.id === strategyId), [strategies, strategyId]);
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

  const runOnce = async (extraFriction: number) => {
    if (!selectedMarket?.tokenIds?.[outcomeIdx]) throw new Error("所选市场没有 token");
    const res = await fetch("/api/backtest", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        strategyId,
        tokenId: selectedMarket.tokenIds[outcomeIdx],
        interval,
        params,
        frictionBps: extraFriction,
      }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "回测失败");
    return data;
  };

  const run = () => {
    startTransition(async () => {
      setError(null);
      try {
        const baseFriction = Number(friction) || 0;
        const data = await runOnce(baseFriction);
        setResult(data.result);
        setPoints(data.points ?? 0);
        // stress: +10bps friction
        const stressed = await runOnce(baseFriction + 10);
        setStress(stressed.result);
      } catch (err) {
        setError(err instanceof Error ? err.message : "验证失败");
      }
    });
  };

  return (
    <main className="page">
      <div className="section-head">
        <div>
          <h1>验证回测</h1>
          <p>均值回归等策略对成本极敏感。报告压力情形：提高费用假设后收益是否变号，而不只报告原方案收益率。</p>
        </div>
      </div>

      <div className="split">
        <section className="panel panel-pad stack">
          <div className="form-grid">
            <label>
              策略
              <select className="select" value={strategyId} onChange={(e) => setStrategyId(e.target.value)}>
                {strategies.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </label>
            <p className="muted" style={{ margin: 0 }}>{selectedStrategy?.description}</p>
            <label>
              市场
              <select className="select" value={marketId} onChange={(e) => { setMarketId(e.target.value); setOutcomeIdx(0); }}>
                {markets.map((m) => (
                  <option key={m.id} value={m.id}>{m.question.slice(0, 80)}</option>
                ))}
              </select>
            </label>
            <label>
              结果代币
              <select className="select" value={outcomeIdx} onChange={(e) => setOutcomeIdx(Number(e.target.value))}>
                {(selectedMarket?.outcomes ?? ["Yes", "No"]).map((o, i) => (
                  <option key={o} value={i}>{o}</option>
                ))}
              </select>
            </label>
            <label>
              历史窗口
              <select className="select" value={interval} onChange={(e) => setIntervalWin(e.target.value)}>
                <option value="1d">1 天</option>
                <option value="1w">1 周</option>
                <option value="1m">1 月</option>
                <option value="max">最大</option>
              </select>
            </label>
            <label>
              额外摩擦（bps，加在每笔成交价上）
              <input className="input" value={friction} onChange={(e) => setFriction(e.target.value)} />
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
            {pending ? "验证中…" : "运行 + 压力测试"}
          </button>
          {error ? <div className="error">{error}</div> : null}
        </section>

        <section className="stack">
          {result ? (
            <>
              <div className="stats">
                <Stat label="基准收益" value={formatPct(result.totalReturn)} tone={result.totalReturn >= 0 ? "up" : "down"} />
                <Stat label="压力收益(+10bps)" value={formatPct(stress?.totalReturn ?? 0)} tone={(stress?.totalReturn ?? 0) >= 0 ? "up" : "down"} />
                <Stat label="最大回撤" value={formatPct(result.maxDrawdown)} tone="down" />
                <Stat label="成交" value={String(result.tradeCount)} hint={`${points} 根K · 胜率 ${formatPct(result.winRate)}`} />
              </div>
              {(stress && Math.sign(stress.totalReturn) !== Math.sign(result.totalReturn)) || (stress && result.totalReturn > 0 && (stress.totalReturn ?? 0) <= 0) ? (
                <div className="error">压力测试后收益变号或转负——不要把基准正收益说成稳定能力。</div>
              ) : (
                <div className="muted">同时报告基准与加压费用后的结果；区间含零时勿宣称稳定优势。</div>
              )}
              <div className="panel panel-pad">
                <div className="brand__tag" style={{ marginBottom: 8 }}>权益曲线</div>
                <Sparkline points={result.equityCurve} height={160} />
              </div>
              <div className="panel table-wrap">
                <table className="data">
                  <thead>
                    <tr>
                      <th>时间</th>
                      <th>方向</th>
                      <th>价格</th>
                      <th>数量</th>
                    </tr>
                  </thead>
                  <tbody>
                    {result.trades.slice(0, 30).map((t, i) => (
                      <tr key={i}>
                        <td>{new Date(t.t * 1000).toLocaleString("zh-CN", { timeZone: "Asia/Singapore" })}</td>
                        <td>{t.side === "BUY" ? "买入" : "卖出"}</td>
                        <td>{formatUsd(t.price, 3)}</td>
                        <td>{t.size.toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          ) : (
            <div className="panel empty">运行后查看成本敏感性。没有历史完整盘口时，只能给成本区间，不能声称完整复现 maker 收益。</div>
          )}
        </section>
      </div>
    </main>
  );
}
