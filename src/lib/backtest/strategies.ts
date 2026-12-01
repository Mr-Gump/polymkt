import type { PricePoint } from "@/lib/polymarket/types";

export type StrategyId = "mean_reversion" | "momentum" | "buy_dip" | "hold";

export type StrategyMeta = {
  id: StrategyId;
  name: string;
  description: string;
  params: Record<string, { label: string; default: number; min?: number; max?: number; step?: number }>;
};

export type Signal = "BUY" | "SELL" | "HOLD";

export const STRATEGIES: StrategyMeta[] = [
  {
    id: "mean_reversion",
    name: "均值回归",
    description: "价格低于滚动均值达到阈值时买入，高于均值时卖出。",
    params: {
      window: { label: "窗口长度", default: 20, min: 5, max: 120, step: 1 },
      entryZ: { label: "偏离阈值", default: 0.04, min: 0.01, max: 0.3, step: 0.01 },
    },
  },
  {
    id: "momentum",
    name: "动量",
    description: "价格持续上行后买入，反向下跌后卖出。",
    params: {
      lookback: { label: "回看周期", default: 12, min: 3, max: 60, step: 1 },
      threshold: { label: "变动阈值", default: 0.03, min: 0.005, max: 0.2, step: 0.005 },
    },
  },
  {
    id: "buy_dip",
    name: "逢低买入",
    description: "相对局部高点回撤后建仓，反弹达到止盈后平仓。",
    params: {
      dip: { label: "回撤比例", default: 0.08, min: 0.02, max: 0.4, step: 0.01 },
      takeProfit: { label: "止盈比例", default: 0.06, min: 0.01, max: 0.5, step: 0.01 },
    },
  },
  {
    id: "hold",
    name: "买入持有",
    description: "窗口起点买入，持有到结束。",
    params: {},
  },
];

export function getStrategy(id: string): StrategyMeta | undefined {
  return STRATEGIES.find((s) => s.id === id);
}

function mean(values: number[]): number {
  if (!values.length) return 0;
  return values.reduce((a, b) => a + b, 0) / values.length;
}

export function signalAt(
  strategyId: StrategyId,
  history: PricePoint[],
  index: number,
  params: Record<string, number>,
  state: Record<string, number>,
): Signal {
  const price = history[index].p;

  if (strategyId === "hold") {
    return index === 0 ? "BUY" : "HOLD";
  }

  if (strategyId === "mean_reversion") {
    const window = Math.max(2, Math.floor(params.window ?? 20));
    if (index < window) return "HOLD";
    const slice = history.slice(index - window, index).map((h) => h.p);
    const m = mean(slice);
    const entryZ = params.entryZ ?? 0.04;
    if (price < m - entryZ) return "BUY";
    if (price > m + entryZ) return "SELL";
    return "HOLD";
  }

  if (strategyId === "momentum") {
    const lookback = Math.max(2, Math.floor(params.lookback ?? 12));
    if (index < lookback) return "HOLD";
    const prev = history[index - lookback].p;
    const move = price - prev;
    const threshold = params.threshold ?? 0.03;
    if (move >= threshold) return "BUY";
    if (move <= -threshold) return "SELL";
    return "HOLD";
  }

  if (strategyId === "buy_dip") {
    const dip = params.dip ?? 0.08;
    const takeProfit = params.takeProfit ?? 0.06;
    const peakKey = "peak";
    const entryKey = "entry";
    state[peakKey] = Math.max(state[peakKey] ?? price, price);
    if (state[entryKey] === undefined) {
      if (price <= (state[peakKey] ?? price) * (1 - dip)) {
        state[entryKey] = price;
        return "BUY";
      }
      return "HOLD";
    }
    if (price >= state[entryKey] * (1 + takeProfit)) {
      delete state[entryKey];
      return "SELL";
    }
    return "HOLD";
  }

  return "HOLD";
}
