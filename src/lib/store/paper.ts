import { readJson, writeJson } from "./db";

export type PaperSide = "BUY" | "SELL";

export type PaperOrder = {
  id: string;
  createdAt: string;
  marketId: string;
  question: string;
  tokenId: string;
  outcome: string;
  side: PaperSide;
  size: number;
  price: number;
  notional: number;
  status: "filled" | "rejected";
  note?: string;
  source?: "manual" | "copy" | "backtest";
};

export type PaperPosition = {
  tokenId: string;
  marketId: string;
  question: string;
  outcome: string;
  size: number;
  avgPrice: number;
  realizedPnl: number;
};

export type PaperAccount = {
  cash: number;
  startingCash: number;
  updatedAt: string;
  orders: PaperOrder[];
  positions: PaperPosition[];
};

const FILE = "paper.json";
const DEFAULT_CASH = 10_000;

function defaultAccount(): PaperAccount {
  return {
    cash: DEFAULT_CASH,
    startingCash: DEFAULT_CASH,
    updatedAt: new Date().toISOString(),
    orders: [],
    positions: [],
  };
}

export function getPaperAccount(): PaperAccount {
  return readJson<PaperAccount>(FILE, defaultAccount());
}

export function resetPaperAccount(startingCash = DEFAULT_CASH): PaperAccount {
  const account: PaperAccount = {
    cash: startingCash,
    startingCash,
    updatedAt: new Date().toISOString(),
    orders: [],
    positions: [],
  };
  writeJson(FILE, account);
  return account;
}

export function placePaperOrder(input: {
  marketId: string;
  question: string;
  tokenId: string;
  outcome: string;
  side: PaperSide;
  size: number;
  price: number;
  source?: PaperOrder["source"];
  note?: string;
}): { account: PaperAccount; order: PaperOrder } {
  const account = getPaperAccount();
  const size = Number(input.size);
  const price = Number(input.price);

  if (!Number.isFinite(size) || size <= 0) {
    throw new Error("Invalid size");
  }
  if (!Number.isFinite(price) || price <= 0 || price >= 1) {
    throw new Error("Invalid price");
  }

  const notional = size * price;
  const existing = account.positions.find((p) => p.tokenId === input.tokenId);

  if (input.side === "BUY") {
    if (notional > account.cash + 1e-9) {
      throw new Error("Insufficient paper cash");
    }
    account.cash -= notional;
    if (existing) {
      const totalCost = existing.avgPrice * existing.size + notional;
      existing.size += size;
      existing.avgPrice = totalCost / existing.size;
    } else {
      account.positions.push({
        tokenId: input.tokenId,
        marketId: input.marketId,
        question: input.question,
        outcome: input.outcome,
        size,
        avgPrice: price,
        realizedPnl: 0,
      });
    }
  } else {
    if (!existing || existing.size < size - 1e-9) {
      throw new Error("Insufficient position to sell");
    }
    const realized = (price - existing.avgPrice) * size;
    existing.realizedPnl += realized;
    existing.size -= size;
    account.cash += notional;
    if (existing.size <= 1e-9) {
      account.positions = account.positions.filter((p) => p.tokenId !== input.tokenId);
    }
  }

  const order: PaperOrder = {
    id: `po_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    createdAt: new Date().toISOString(),
    marketId: input.marketId,
    question: input.question,
    tokenId: input.tokenId,
    outcome: input.outcome,
    side: input.side,
    size,
    price,
    notional,
    status: "filled",
    source: input.source ?? "manual",
    note: input.note,
  };

  account.orders.unshift(order);
  account.orders = account.orders.slice(0, 500);
  account.updatedAt = new Date().toISOString();
  writeJson(FILE, account);
  return { account, order };
}

export function markToMarket(
  account: PaperAccount,
  quotes: Record<string, number>,
): {
  equity: number;
  unrealized: number;
  realized: number;
  positions: Array<PaperPosition & { mark: number; marketValue: number; unrealized: number }>;
} {
  let unrealized = 0;
  let realized = 0;
  const positions = account.positions.map((p) => {
    const mark = quotes[p.tokenId] ?? p.avgPrice;
    const u = (mark - p.avgPrice) * p.size;
    unrealized += u;
    realized += p.realizedPnl;
    return {
      ...p,
      mark,
      marketValue: mark * p.size,
      unrealized: u,
    };
  });
  return {
    equity: account.cash + positions.reduce((s, p) => s + p.marketValue, 0),
    unrealized,
    realized,
    positions,
  };
}
