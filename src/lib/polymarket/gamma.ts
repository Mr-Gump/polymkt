import { GAMMA_API, parseJsonArray } from "./config";
import { clampInt, fetchJson } from "./http";
import type { GammaEvent, GammaMarket } from "./types";

export type MarketOutcome = {
  name: string;
  price: number;
  tokenId: string;
};

export type NormalizedMarket = {
  id: string;
  question: string;
  conditionId: string;
  slug: string;
  description: string;
  outcomes: MarketOutcome[];
  volume: number;
  volume24hr: number;
  liquidity: number;
  endDate?: string;
  image?: string;
  closed: boolean;
  active: boolean;
  groupItemTitle?: string;
  tickSize: number;
  minSize: number;
  enableOrderBook: boolean;
  negRisk: boolean;
};

export type NormalizedEvent = {
  id: string;
  title: string;
  slug: string;
  description: string;
  image?: string;
  endDate?: string;
  volume: number;
  volume24hr: number;
  liquidity: number;
  closed: boolean;
  active: boolean;
  featured: boolean;
  isNew: boolean;
  negRisk: boolean;
  commentCount: number;
  tags: Array<{ label: string; slug: string }>;
  markets: NormalizedMarket[];
};

function normalizeMarket(market: GammaMarket): NormalizedMarket {
  const names = parseJsonArray<string>(market.outcomes);
  const prices = parseJsonArray<string>(market.outcomePrices).map(Number);
  const tokenIds = parseJsonArray<string>(market.clobTokenIds);
  const outcomes: MarketOutcome[] = names.map((name, i) => ({
    name,
    price: Number.isFinite(prices[i]) ? prices[i] : 0,
    tokenId: tokenIds[i] ?? "",
  }));

  return {
    id: String(market.id),
    question: market.question,
    conditionId: market.conditionId,
    slug: market.slug,
    description: market.description ?? "",
    outcomes,
    volume: market.volumeNum ?? Number(market.volume ?? 0),
    volume24hr: market.volume24hr ?? 0,
    liquidity: market.liquidityNum ?? Number(market.liquidity ?? 0),
    endDate: market.endDate,
    image: market.image ?? market.icon,
    closed: Boolean(market.closed),
    active: market.active !== false,
    groupItemTitle: market.groupItemTitle,
    tickSize: market.orderPriceMinTickSize ?? 0.01,
    minSize: market.orderMinSize ?? 5,
    enableOrderBook: market.enableOrderBook !== false,
    negRisk: Boolean(market.negRisk),
  };
}

function normalizeEvent(event: GammaEvent): NormalizedEvent {
  const markets = (event.markets ?? []).map(normalizeMarket).filter((m) => m.active || !m.closed);
  const volume = Number(event.volume ?? markets.reduce((s, m) => s + m.volume, 0));
  const volume24hr = Number(event.volume24hr ?? markets.reduce((s, m) => s + m.volume24hr, 0));
  const liquidity = Number(event.liquidity ?? markets.reduce((s, m) => s + m.liquidity, 0));

  return {
    id: String(event.id),
    title: event.title,
    slug: event.slug,
    description: event.description ?? "",
    image: event.image ?? event.icon ?? markets[0]?.image,
    endDate: event.endDate,
    volume,
    volume24hr,
    liquidity,
    closed: Boolean(event.closed),
    active: event.active !== false,
    featured: Boolean(event.featured),
    isNew: Boolean(event.new),
    negRisk: Boolean(event.negRisk),
    commentCount: event.commentCount ?? 0,
    tags: (event.tags ?? [])
      .filter((t) => t.label && t.slug)
      .map((t) => ({ label: t.label!, slug: t.slug! })),
    markets,
  };
}

async function gammaGet<T>(path: string, params: Record<string, string | number | boolean | undefined> = {}): Promise<T> {
  const url = new URL(path, GAMMA_API);
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined) continue;
    url.searchParams.set(key, String(value));
  }
  return fetchJson<T>(url, { timeoutMs: 12_000, revalidate: 20 });
}

export type ListEventsParams = {
  limit?: number;
  offset?: number;
  closed?: boolean;
  order?: string;
  ascending?: boolean;
  tag?: string;
  featured?: boolean;
};

export async function listEvents(params: ListEventsParams = {}): Promise<NormalizedEvent[]> {
  const limit = clampInt(params.limit ?? 24, 24, 1, 50);
  const offset = clampInt(params.offset ?? 0, 0, 0, 500);
  const query: Record<string, string | number | boolean | undefined> = {
    closed: params.closed ?? false,
    active: true,
    limit,
    offset,
    order: params.order ?? "volume24hr",
    ascending: params.ascending ?? false,
  };
  if (params.tag) query.tag_slug = params.tag;
  if (params.featured) query.featured = true;

  const events = await gammaGet<GammaEvent[]>("/events", query);
  return events.map(normalizeEvent).filter((e) => e.markets.length > 0);
}

export async function getEventBySlug(slug: string): Promise<NormalizedEvent | null> {
  try {
    const events = await gammaGet<GammaEvent[]>("/events", { slug });
    if (!events?.length) return null;
    return normalizeEvent(events[0]);
  } catch {
    return null;
  }
}

export async function getMarketById(id: string): Promise<NormalizedMarket | null> {
  try {
    const market = await gammaGet<GammaMarket>(`/markets/${id}`);
    return normalizeMarket(market);
  } catch {
    return null;
  }
}

export async function searchPublic(q: string, limit = 12): Promise<NormalizedEvent[]> {
  if (!q.trim()) return [];
  try {
    const data = await gammaGet<{ events?: GammaEvent[] }>("/public-search", {
      q: q.trim(),
      limit_per_type: clampInt(limit, 12, 1, 24),
    });
    return (data.events ?? []).map(normalizeEvent);
  } catch {
    return [];
  }
}

export const CATEGORIES = [
  { label: "Trending", slug: "" },
  { label: "Breaking", slug: "breaking" },
  { label: "New", slug: "new" },
  { label: "Politics", slug: "politics" },
  { label: "Sports", slug: "sports" },
  { label: "Crypto", slug: "crypto" },
  { label: "Finance", slug: "finance" },
  { label: "Geopolitics", slug: "geopolitics" },
  { label: "Tech", slug: "tech" },
  { label: "Culture", slug: "pop-culture" },
  { label: "Economy", slug: "economy" },
  { label: "Weather", slug: "weather" },
] as const;
