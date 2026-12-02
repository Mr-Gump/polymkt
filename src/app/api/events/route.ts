import { NextRequest, NextResponse } from "next/server";
import { listEvents, searchPublic } from "@/lib/polymarket/gamma";
import { clampInt } from "@/lib/polymarket/http";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = req.nextUrl;
    const q = searchParams.get("q") ?? "";
    if (q) {
      const events = await searchPublic(q, clampInt(searchParams.get("limit"), 24, 1, 40));
      return NextResponse.json({ events });
    }
    const events = await listEvents({
      limit: clampInt(searchParams.get("limit"), 24, 1, 50),
      offset: clampInt(searchParams.get("offset"), 0, 0, 500),
      order: searchParams.get("order") ?? "volume24hr",
      ascending: searchParams.get("ascending") === "true",
      tag: searchParams.get("tag") ?? undefined,
      featured: searchParams.get("featured") === "true",
    });
    return NextResponse.json({ events });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to load events", events: [] },
      { status: 502 },
    );
  }
}
