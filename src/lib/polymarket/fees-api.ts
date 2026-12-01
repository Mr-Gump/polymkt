import { CLOB_API } from "./config";
import { feeRateFromBaseFee } from "@/lib/research/fees";
import { fetchJson } from "./http";

export async function getTokenFeeRate(tokenId: string): Promise<{ baseFee: number; feeRate: number }> {
  try {
    const url = new URL("/fee-rate", CLOB_API);
    url.searchParams.set("token_id", tokenId);
    const data = await fetchJson<{ base_fee?: number }>(url, { timeoutMs: 8_000, revalidate: 60 });
    const baseFee = Number(data.base_fee ?? 0);
    return { baseFee, feeRate: feeRateFromBaseFee(baseFee) };
  } catch {
    return { baseFee: 0, feeRate: 0 };
  }
}
