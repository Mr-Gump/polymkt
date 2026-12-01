import { GAMMA_API, parseJsonArray } from "./config";
import { clampInt, fetchJson } from "./http";
import type { GammaMarket } from "./types";

export type ListMarketsParams = {
  limit?: number;
  offset?: number;
  closed?: boolean;
  order?: string;
  ascending?: boolean;
  search?: string;
};

export type NormalizedMarket = {
  id: string;
  question: string;
  conditionId: string;
  slug: string;
  description: string;
  outcomes: string[];
  outcomePrices: number[];
  tokenIds: string[];
  volume: number;
  volume24hr: number;
  liquidity: number;
  endDate?: string;
  image?: string;
  closed: boolean;
  active: boolean;
  eventTitle?: string;
  negRisk?: boolean;
  feesEnabled?: boolean;
  feeType?: string;
  takerBaseFee?: number;
  resolutionSource?: string;
};

function normalize(market: GammaMarket): NormalizedMarket {
  return {
    id: String(market.id),
    question: market.question,
    conditionId: market.conditionId,
    slug: market.slug,
    description: market.description ?? "",
    outcomes: parseJsonArray<string>(market.outcomes),
    outcomePrices: parseJsonArray<string>(market.outcomePrices).map(Number),
    tokenIds: parseJsonArray<string>(market.clobTokenIds),
    volume: market.volumeNum ?? Number(market.volume ?? 0),
    volume24hr: market.volume24hr ?? 0,
    liquidity: market.liquidityNum ?? Number(market.liquidity ?? 0),
    endDate: market.endDate,
    image: market.image ?? market.icon,
    closed: Boolean(market.closed),
    active: market.active !== false,
    eventTitle: market.events?.[0]?.title,
    negRisk: Boolean((market as { negRisk?: boolean }).negRisk),
    feesEnabled: Boolean((market as { feesEnabled?: boolean }).feesEnabled),
    feeType: (market as { feeType?: string }).feeType,
    takerBaseFee: (market as { takerBaseFee?: number }).takerBaseFee,
    resolutionSource: (market as { resolutionSource?: string }).resolutionSource,
  };
}

async function gammaGet<T>(path: string, params: Record<string, string | number | boolean | undefined> = {}): Promise<T> {
  const url = new URL(path, GAMMA_API);
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined) continue;
    url.searchParams.set(key, String(value));
  }
  return fetchJson<T>(url, { timeoutMs: 12_000, revalidate: 30 });
}

export async function listMarkets(params: ListMarketsParams = {}): Promise<NormalizedMarket[]> {
  const limit = clampInt(params.limit ?? 24, 24, 1, 40);
  const offset = clampInt(params.offset ?? 0, 0, 0, 500);
  const markets = await gammaGet<GammaMarket[]>("/markets", {
    closed: params.closed ?? false,
    limit,
    offset,
    order: params.order ?? "volume24hr",
    ascending: params.ascending ?? false,
  });

  let normalized = markets.map(normalize);
  if (params.search?.trim()) {
    const q = params.search.trim().toLowerCase();
    normalized = normalized.filter(
      (m) =>
        m.question.toLowerCase().includes(q) ||
        m.slug.toLowerCase().includes(q) ||
        (m.eventTitle?.toLowerCase().includes(q) ?? false),
    );
  }
  return normalized;
}

export async function getMarketById(id: string): Promise<NormalizedMarket | null> {
  try {
    const market = await gammaGet<GammaMarket>(`/markets/${id}`);
    return normalize(market);
  } catch {
    return null;
  }
}

export async function getMarketBySlug(slug: string): Promise<NormalizedMarket | null> {
  try {
    const markets = await gammaGet<GammaMarket[]>("/markets", { slug, closed: "any" as unknown as boolean });
    if (!markets?.length) return null;
    return normalize(markets[0]);
  } catch {
    return null;
  }
}
