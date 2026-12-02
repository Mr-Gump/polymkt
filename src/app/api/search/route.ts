import { NextRequest, NextResponse } from "next/server";
import { searchPublic } from "@/lib/polymarket/gamma";
import { clampInt } from "@/lib/polymarket/http";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const q = req.nextUrl.searchParams.get("q") ?? "";
    const events = await searchPublic(q, clampInt(req.nextUrl.searchParams.get("limit"), 12, 1, 24));
    return NextResponse.json({ events });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Search failed", events: [] },
      { status: 502 },
    );
  }
}
