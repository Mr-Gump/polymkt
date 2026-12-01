import { NextRequest, NextResponse } from "next/server";
import { getMidPrice } from "@/lib/polymarket/clob";
import { getPaperAccount, markToMarket, resetPaperAccount } from "@/lib/store/paper";
import { getCredentials } from "@/lib/polymarket/config";

export const dynamic = "force-dynamic";

export async function GET() {
  const account = getPaperAccount();
  const quotes: Record<string, number> = {};
  await Promise.all(
    account.positions.map(async (p) => {
      const mid = await getMidPrice(p.tokenId);
      if (mid != null) quotes[p.tokenId] = mid;
    }),
  );
  const mtm = markToMarket(account, quotes);
  const creds = getCredentials();
  return NextResponse.json({
    account,
    mtm,
    liveTradingReady: creds.canSignL2,
    wallet: creds.address ?? null,
  });
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  if (body?.action === "reset") {
    const cash = Number(body.startingCash ?? 10_000);
    const account = resetPaperAccount(Number.isFinite(cash) && cash > 0 ? cash : 10_000);
    return NextResponse.json({ account });
  }
  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}
