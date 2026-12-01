import type { PricePoint } from "@/lib/polymarket/types";
import { getStrategy, signalAt, type StrategyId } from "./strategies";

export type BacktestTrade = {
  t: number;
  side: "BUY" | "SELL";
  price: number;
  size: number;
  cash: number;
  position: number;
};

export type BacktestResult = {
  strategyId: StrategyId;
  strategyName: string;
  params: Record<string, number>;
  startingCash: number;
  endingEquity: number;
  totalReturn: number;
  maxDrawdown: number;
  tradeCount: number;
  winRate: number;
  equityCurve: Array<{ t: number; equity: number; price: number }>;
  trades: BacktestTrade[];
};

export function runBacktest(input: {
  strategyId: StrategyId;
  history: PricePoint[];
  params?: Record<string, number>;
  startingCash?: number;
  positionSize?: number;
  /** Extra execution friction in basis points applied adversely to fills */
  frictionBps?: number;
}): BacktestResult {
  const meta = getStrategy(input.strategyId);
  if (!meta) throw new Error("未知策略");
  if (!input.history.length) throw new Error("没有价格历史");

  const defaults = Object.fromEntries(
    Object.entries(meta.params).map(([k, v]) => [k, v.default]),
  );
  const params = { ...defaults, ...(input.params ?? {}) };
  const startingCash = input.startingCash ?? 10_000;
  const targetNotional = input.positionSize ?? startingCash * 0.25;
  const friction = Math.max(0, (input.frictionBps ?? 0) / 10_000);

  let cash = startingCash;
  let position = 0;
  let avgEntry = 0;
  const trades: BacktestTrade[] = [];
  const equityCurve: BacktestResult["equityCurve"] = [];
  const state: Record<string, number> = {};
  let peakEquity = startingCash;
  let maxDrawdown = 0;
  let wins = 0;
  let closed = 0;

  for (let i = 0; i < input.history.length; i++) {
    const point = input.history[i];
    const signal = signalAt(input.strategyId, input.history, i, params, state);

    if (signal === "BUY" && position <= 0 && cash > 0) {
      const buyPrice = Math.min(0.999, point.p * (1 + friction));
      const spend = Math.min(cash, targetNotional);
      const size = spend / buyPrice;
      cash -= spend;
      position = size;
      avgEntry = buyPrice;
      trades.push({ t: point.t, side: "BUY", price: buyPrice, size, cash, position });
    } else if (signal === "SELL" && position > 0) {
      const sellPrice = Math.max(0.001, point.p * (1 - friction));
      const proceeds = position * sellPrice;
      const pnl = (sellPrice - avgEntry) * position;
      cash += proceeds;
      closed += 1;
      if (pnl > 0) wins += 1;
      trades.push({ t: point.t, side: "SELL", price: sellPrice, size: position, cash, position: 0 });
      position = 0;
      avgEntry = 0;
    }

    const equity = cash + position * point.p;
    peakEquity = Math.max(peakEquity, equity);
    maxDrawdown = Math.max(maxDrawdown, peakEquity > 0 ? (peakEquity - equity) / peakEquity : 0);
    equityCurve.push({ t: point.t, equity, price: point.p });
  }

  // Mark open position at end
  const last = input.history[input.history.length - 1];
  const endingEquity = cash + position * last.p;

  return {
    strategyId: input.strategyId,
    strategyName: meta.name,
    params,
    startingCash,
    endingEquity,
    totalReturn: (endingEquity - startingCash) / startingCash,
    maxDrawdown,
    tradeCount: trades.length,
    winRate: closed ? wins / closed : 0,
    equityCurve,
    trades,
  };
}
