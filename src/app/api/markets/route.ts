import { NextRequest, NextResponse } from "next/server";
import { listMarkets } from "@/lib/polymarket/gamma";
import { clampInt } from "@/lib/polymarket/http";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = req.nextUrl;
    const markets = await listMarkets({
      limit: clampInt(searchParams.get("limit"), 24, 1, 40),
      offset: clampInt(searchParams.get("offset"), 0, 0, 500),
      closed: searchParams.get("closed") === "true",
      order: searchParams.get("order") ?? "volume24hr",
      ascending: searchParams.get("ascending") === "true",
      search: searchParams.get("q") ?? undefined,
    });
    return NextResponse.json({ markets });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "市场加载失败", markets: [] },
      { status: 502 },
    );
  }
}
