export const GAMMA_API = "https://gamma-api.polymarket.com";
export const CLOB_API = "https://clob.polymarket.com";
export const DATA_API = "https://data-api.polymarket.com/v2";
export const CHAIN_ID = 137;

export type PolymarketCredentials = {
  apiKey?: string;
  address?: string;
  apiSecret?: string;
  apiPassphrase?: string;
  builderKey?: string;
  builderAddress?: string;
  builderSecret?: string;
  privateKey?: string;
  canSignL2: boolean;
  canTrade: boolean;
};

export function getCredentials(): PolymarketCredentials {
  const apiKey = process.env.POLYMARKET_API_KEY;
  const address = process.env.POLYMARKET_ADDRESS;
  const apiSecret = process.env.POLYMARKET_API_SECRET;
  const apiPassphrase = process.env.POLYMARKET_API_PASSPHRASE;
  const builderKey = process.env.POLYMARKET_BUILDER_KEY;
  const builderAddress = process.env.POLYMARKET_BUILDER_ADDRESS;
  const builderSecret = process.env.POLYMARKET_BUILDER_SECRET;
  const privateKey = process.env.POLYMARKET_PRIVATE_KEY;

  const canSignL2 = Boolean(apiKey && address && apiSecret && apiPassphrase);
  return {
    apiKey,
    address,
    apiSecret,
    apiPassphrase,
    builderKey,
    builderAddress,
    builderSecret,
    privateKey,
    canSignL2,
    canTrade: canSignL2 && Boolean(privateKey),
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
