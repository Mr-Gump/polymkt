import { NextResponse } from "next/server";
import { getCredentials } from "@/lib/polymarket/config";

export const dynamic = "force-dynamic";

export async function GET() {
  const creds = getCredentials();
  return NextResponse.json({
    ok: true,
    time: new Date().toISOString(),
    credentials: {
      predictionAddress: creds.address ? `${creds.address.slice(0, 6)}…${creds.address.slice(-4)}` : null,
      predictionApiKey: Boolean(creds.apiKey),
      liveTradingReady: creds.canSignL2,
      builderConfigured: Boolean(creds.builderKey && creds.builderAddress),
    },
    modules: ["markets", "traders", "paper", "backtest", "copy"],
  });
}
