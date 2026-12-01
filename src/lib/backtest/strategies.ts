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
    name: "Mean Reversion",
    description: "Buy when price is below the rolling mean by a threshold; sell when above.",
    params: {
      window: { label: "Window", default: 20, min: 5, max: 120, step: 1 },
      entryZ: { label: "Entry deviation", default: 0.04, min: 0.01, max: 0.3, step: 0.01 },
    },
  },
  {
    id: "momentum",
    name: "Momentum",
    description: "Buy after sustained upside; exit on reverse move.",
    params: {
      lookback: { label: "Lookback", default: 12, min: 3, max: 60, step: 1 },
      threshold: { label: "Move threshold", default: 0.03, min: 0.005, max: 0.2, step: 0.005 },
    },
  },
  {
    id: "buy_dip",
    name: "Buy the Dip",
    description: "Accumulate after a drawdown from the local high; take profit on rebound.",
    params: {
      dip: { label: "Dip %", default: 0.08, min: 0.02, max: 0.4, step: 0.01 },
      takeProfit: { label: "Take profit %", default: 0.06, min: 0.01, max: 0.5, step: 0.01 },
    },
  },
  {
    id: "hold",
    name: "Buy & Hold",
    description: "Buy once at the start and hold to the end of the window.",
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
