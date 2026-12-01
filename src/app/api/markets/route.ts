import { NextRequest, NextResponse } from "next/server";
import { listMarkets } from "@/lib/polymarket/gamma";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = req.nextUrl;
    const markets = await listMarkets({
      limit: Number(searchParams.get("limit") ?? 24),
      offset: Number(searchParams.get("offset") ?? 0),
      closed: searchParams.get("closed") === "true",
      order: searchParams.get("order") ?? "volume24hr",
      ascending: searchParams.get("ascending") === "true",
      search: searchParams.get("q") ?? undefined,
    });
    return NextResponse.json({ markets });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to load markets" },
      { status: 502 },
    );
  }
}
