import { NextResponse } from "next/server";
import { getCredentials } from "@/lib/polymarket/config";

export const dynamic = "force-dynamic";

export async function GET() {
  const creds = getCredentials();
  return NextResponse.json({
    ok: true,
    time: new Date().toISOString(),
    credentials: {
      predictionConfigured: Boolean(creds.apiKey && creds.address),
      liveTradingReady: creds.canSignL2,
      builderConfigured: Boolean(creds.builderKey && creds.builderAddress && creds.builderSecret),
    },
    modules: ["guide", "observe", "edge", "journal", "paper", "validate", "signals"],
  });
}
