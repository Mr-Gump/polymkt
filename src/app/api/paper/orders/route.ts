import { NextRequest, NextResponse } from "next/server";
import { getMidPrice } from "@/lib/polymarket/clob";
import { placePaperOrder, type PaperSide } from "@/lib/store/paper";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const side = String(body.side ?? "BUY").toUpperCase() as PaperSide;
    if (side !== "BUY" && side !== "SELL") {
      return NextResponse.json({ error: "方向必须是 BUY 或 SELL" }, { status: 400 });
    }

    const tokenId = String(body.tokenId ?? "");
    if (!tokenId) {
      return NextResponse.json({ error: "需要 tokenId" }, { status: 400 });
    }

    let price = Number(body.price);
    if (!Number.isFinite(price)) {
      const mid = await getMidPrice(tokenId);
      if (mid == null) {
        return NextResponse.json({ error: "无法获取代币价格" }, { status: 502 });
      }
      price = mid;
    }

    const result = placePaperOrder({
      marketId: String(body.marketId ?? ""),
      question: String(body.question ?? "未知市场"),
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
      { error: error instanceof Error ? error.message : "下单失败" },
      { status: 400 },
    );
  }
}
