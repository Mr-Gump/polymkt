import { CLOB_API } from "./config";
import type { OrderBook, PricePoint } from "./types";

async function clobGet<T>(path: string, params: Record<string, string | number | undefined> = {}): Promise<T> {
  const url = new URL(path, CLOB_API);
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined) continue;
    url.searchParams.set(key, String(value));
  }
  const res = await fetch(url, {
    next: { revalidate: 15 },
    headers: {
      Accept: "application/json",
      "User-Agent": "PolymktResearchDesk/0.1",
    },
  });
  if (!res.ok) {
    throw new Error(`CLOB ${path} failed: ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export async function getOrderBook(tokenId: string): Promise<OrderBook> {
  return clobGet<OrderBook>("/book", { token_id: tokenId });
}

export async function getPrice(tokenId: string, side: "BUY" | "SELL" = "BUY"): Promise<number> {
  const data = await clobGet<{ price: string | number }>("/price", {
    token_id: tokenId,
    side,
  });
  return Number(data.price);
}

export async function getBestBidAsk(tokenId: string): Promise<{ bid: number | null; ask: number | null; mid: number | null }> {
  try {
    const book = await getOrderBook(tokenId);
    // CLOB may return levels unsorted for "best"; always take max bid / min ask.
    const bidPrices = (book.bids ?? []).map((l) => Number(l.price)).filter((n) => Number.isFinite(n));
    const askPrices = (book.asks ?? []).map((l) => Number(l.price)).filter((n) => Number.isFinite(n));
    const bidOk = bidPrices.length ? Math.max(...bidPrices) : null;
    const askOk = askPrices.length ? Math.min(...askPrices) : null;
    const mid =
      bidOk != null && askOk != null
        ? (bidOk + askOk) / 2
        : Number.isFinite(Number(book.last_trade_price))
          ? Number(book.last_trade_price)
          : null;
    return { bid: bidOk, ask: askOk, mid };
  } catch {
    return { bid: null, ask: null, mid: null };
  }
}

export async function getMidPrice(tokenId: string): Promise<number | null> {
  try {
    const [bid, ask] = await Promise.all([getPrice(tokenId, "BUY"), getPrice(tokenId, "SELL")]);
    if (!Number.isFinite(bid) || !Number.isFinite(ask)) return null;
    return (bid + ask) / 2;
  } catch {
    try {
      const book = await getOrderBook(tokenId);
      const bid = Number(book.bids?.[0]?.price);
      const ask = Number(book.asks?.[0]?.price);
      if (Number.isFinite(bid) && Number.isFinite(ask)) return (bid + ask) / 2;
      if (Number.isFinite(Number(book.last_trade_price))) return Number(book.last_trade_price);
      return null;
    } catch {
      return null;
    }
  }
}

export async function getPricesHistory(params: {
  tokenId: string;
  interval?: string;
  fidelity?: number;
  startTs?: number;
  endTs?: number;
}): Promise<PricePoint[]> {
  const data = await clobGet<{ history: PricePoint[] }>("/prices-history", {
    market: params.tokenId,
    interval: params.interval,
    fidelity: params.fidelity ?? 60,
    startTs: params.startTs,
    endTs: params.endTs,
  });
  return data.history ?? [];
}
