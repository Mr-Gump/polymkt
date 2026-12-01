import { NextRequest, NextResponse } from "next/server";
import { getLeaderboard } from "@/lib/polymarket/data";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = req.nextUrl;
    const timePeriod = (searchParams.get("timePeriod") ?? "week") as "day" | "week" | "month" | "all";
    const sortBy = (searchParams.get("sortBy") ?? "PNL") as "PNL" | "VOLUME";
    const limit = Number(searchParams.get("limit") ?? 25);
    const result = await getLeaderboard({ timePeriod, sortBy, limit });
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to load leaderboard" },
      { status: 502 },
    );
  }
}
