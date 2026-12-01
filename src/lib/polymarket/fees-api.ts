import { CLOB_API } from "./config";
import { feeRateFromBaseFee } from "@/lib/research/fees";

export async function getTokenFeeRate(tokenId: string): Promise<{ baseFee: number; feeRate: number }> {
  const url = new URL("/fee-rate", CLOB_API);
  url.searchParams.set("token_id", tokenId);
  const res = await fetch(url, { next: { revalidate: 60 } });
  if (!res.ok) {
    return { baseFee: 0, feeRate: 0 };
  }
  const data = (await res.json()) as { base_fee?: number };
  const baseFee = Number(data.base_fee ?? 0);
  return { baseFee, feeRate: feeRateFromBaseFee(baseFee) };
}
