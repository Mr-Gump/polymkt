import { NextRequest, NextResponse } from "next/server";
import { getMidPrice } from "@/lib/polymarket/clob";
import { placePaperOrder, type PaperSide } from "@/lib/store/paper";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const side = String(body.side ?? "BUY").toUpperCase() as PaperSide;
    if (side !== "BUY" && side !== "SELL") {
      return NextResponse.json({ error: "side must be BUY or SELL" }, { status: 400 });
    }

    const tokenId = String(body.tokenId ?? "");
    if (!tokenId) {
      return NextResponse.json({ error: "tokenId required" }, { status: 400 });
    }

    let price = Number(body.price);
    if (!Number.isFinite(price)) {
      const mid = await getMidPrice(tokenId);
      if (mid == null) {
        return NextResponse.json({ error: "Unable to price token" }, { status: 502 });
      }
      price = mid;
    }

    const result = placePaperOrder({
      marketId: String(body.marketId ?? ""),
      question: String(body.question ?? "Unknown market"),
      tokenId,
      outcome: String(body.outcome ?? "Yes"),
      side,
      size: Number(body.size),
      price,
      source: body.source === "copy" ? "copy" : "manual",
      note: body.note ? String(body.note) : undefined,
    });

    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Order failed" },
      { status: 400 },
    );
  }
}
