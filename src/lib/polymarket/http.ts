export class HttpTimeoutError extends Error {
  constructor(url: string, ms: number) {
    super(`Request timed out after ${ms}ms: ${url}`);
    this.name = "HttpTimeoutError";
  }
}

export async function fetchJson<T>(
  url: string | URL,
  init: RequestInit & { timeoutMs?: number; revalidate?: number } = {},
): Promise<T> {
  const { timeoutMs: timeoutOpt, revalidate, next: _next, signal: _signal, ...rest } = init;
  const timeoutMs = timeoutOpt ?? 12_000;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(url, {
      ...rest,
      signal: controller.signal,
      headers: {
        Accept: "application/json",
        "User-Agent": "Polymkt/1.0",
        ...(init.headers ?? {}),
      },
      next: revalidate !== undefined ? { revalidate } : undefined,
    });
    if (!res.ok) {
      const body = await res.text().catch(() => "");
      throw new Error(`HTTP ${res.status} ${String(url)}${body ? `: ${body.slice(0, 200)}` : ""}`);
    }
    return (await res.json()) as T;
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      throw new HttpTimeoutError(String(url), timeoutMs);
    }
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

export function clampInt(value: unknown, fallback: number, min: number, max: number): number {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.floor(n)));
}
