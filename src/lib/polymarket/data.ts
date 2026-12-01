import { DATA_API } from "./config";
import { clampInt, fetchJson } from "./http";
import type { ActivityItem, LeaderboardEntry, Position } from "./types";

type Envelope<T> = {
  data: T;
  pagination?: {
    limit?: number;
    offset?: number;
    has_more?: boolean;
    next_cursor?: string | null;
  };
};

async function dataGet<T>(path: string, params: Record<string, string | number | undefined> = {}): Promise<T> {
  const base = DATA_API.replace(/\/$/, "");
  const full = new URL(`${base}${path.startsWith("/") ? path : `/${path}`}`);
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === "") continue;
    full.searchParams.set(key, String(value));
  }
  return fetchJson<T>(full, { timeoutMs: 12_000, revalidate: 20 });
}

export async function getLeaderboard(params: {
  timePeriod?: "day" | "week" | "month" | "all";
  sortBy?: "PNL" | "VOLUME";
  category?: string;
  limit?: number;
}): Promise<{ entries: LeaderboardEntry[]; nextCursor?: string | null }> {
  const payload = await dataGet<Envelope<LeaderboardEntry[]>>("/leaderboard", {
    time_period: params.timePeriod ?? "week",
    sort_by: params.sortBy ?? "PNL",
    category: params.category ?? "overall",
    limit: clampInt(params.limit ?? 25, 25, 1, 50),
  });
  return {
    entries: payload.data ?? [],
    nextCursor: payload.pagination?.next_cursor,
  };
}

export async function getPositions(user: string, status: string = "OPEN", limit = 50): Promise<Position[]> {
  const payload = await dataGet<Envelope<Position[]>>("/positions", {
    user,
    status,
    limit: clampInt(limit, 50, 1, 100),
  });
  return payload.data ?? [];
}

export async function getActivity(user: string, limit = 50, type?: string): Promise<ActivityItem[]> {
  const payload = await dataGet<Envelope<ActivityItem[]>>("/activity", {
    user,
    limit: clampInt(limit, 50, 1, 100),
    type,
  });
  return payload.data ?? [];
}

export async function getTrades(params: {
  user?: string;
  condition?: string;
  limit?: number;
}): Promise<ActivityItem[]> {
  const payload = await dataGet<Envelope<ActivityItem[]>>("/trades", {
    user: params.user,
    condition: params.condition,
    limit: clampInt(params.limit ?? 50, 50, 1, 100),
  });
  return payload.data ?? [];
}
