export const GAMMA_API = "https://gamma-api.polymarket.com";
export const CLOB_API = "https://clob.polymarket.com";
export const DATA_API = "https://data-api.polymarket.com/v2";

export type PolymarketCredentials = {
  apiKey?: string;
  address?: string;
  apiSecret?: string;
  apiPassphrase?: string;
  builderKey?: string;
  builderAddress?: string;
  builderSecret?: string;
  canSignL2: boolean;
};

export function getCredentials(): PolymarketCredentials {
  const apiKey = process.env.POLYMARKET_API_KEY;
  const address = process.env.POLYMARKET_ADDRESS;
  const apiSecret = process.env.POLYMARKET_API_SECRET;
  const apiPassphrase = process.env.POLYMARKET_API_PASSPHRASE;
  const builderKey = process.env.POLYMARKET_BUILDER_KEY;
  const builderAddress = process.env.POLYMARKET_BUILDER_ADDRESS;
  const builderSecret = process.env.POLYMARKET_BUILDER_SECRET;

  return {
    apiKey,
    address,
    apiSecret,
    apiPassphrase,
    builderKey,
    builderAddress,
    builderSecret,
    canSignL2: Boolean(apiKey && address && apiSecret && apiPassphrase),
  };
}

export function parseJsonArray<T = unknown>(value?: string | null): T[] {
  if (!value) return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}
