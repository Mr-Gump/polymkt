import { NextRequest, NextResponse } from "next/server";
import { getPricesHistory } from "@/lib/polymarket/clob";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const tokenId = req.nextUrl.searchParams.get("token_id");
    if (!tokenId) {
      return NextResponse.json({ error: "token_id required" }, { status: 400 });
    }
    const history = await getPricesHistory({
      tokenId,
      interval: req.nextUrl.searchParams.get("interval") ?? "1d",
      fidelity: Number(req.nextUrl.searchParams.get("fidelity") ?? 60),
    });
    return NextResponse.json({ history });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to load prices", history: [] },
      { status: 502 },
    );
  }
}
