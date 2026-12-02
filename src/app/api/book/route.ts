import { NextRequest, NextResponse } from "next/server";
import { getOrderBook } from "@/lib/polymarket/clob";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const tokenId = req.nextUrl.searchParams.get("token_id");
    if (!tokenId) {
      return NextResponse.json({ error: "token_id required" }, { status: 400 });
    }
    const book = await getOrderBook(tokenId);
    return NextResponse.json({ book });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to load book" },
      { status: 502 },
    );
  }
}
