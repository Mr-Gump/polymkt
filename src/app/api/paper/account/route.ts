import { NextRequest, NextResponse } from "next/server";
import { getMidPrice } from "@/lib/polymarket/clob";
import { getPaperAccount, markToMarket, resetPaperAccount } from "@/lib/store/paper";
import { getCredentials } from "@/lib/polymarket/config";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

export async function GET() {
  try {
    const account = getPaperAccount();
    const quotes: Record<string, number> = {};
    await Promise.all(
      account.positions.slice(0, 20).map(async (p) => {
        try {
          const mid = await getMidPrice(p.tokenId);
          if (mid != null) quotes[p.tokenId] = mid;
        } catch {
          // keep avg as mark
        }
      }),
    );
    const mtm = markToMarket(account, quotes);
    const creds = getCredentials();
    return NextResponse.json({
      account,
      mtm,
      liveTradingReady: creds.canSignL2,
      // Do not expose full wallet address to clients
      walletConfigured: Boolean(creds.address),
      wallet: null,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "模拟账户加载失败" },
      { status: 500 },
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    if (body?.action === "reset") {
      const cash = Number(body.startingCash ?? 10_000);
      const account = resetPaperAccount(Number.isFinite(cash) && cash > 0 ? cash : 10_000);
      return NextResponse.json({ account });
    }
    return NextResponse.json({ error: "未知操作" }, { status: 400 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "操作失败" },
      { status: 500 },
    );
  }
}
