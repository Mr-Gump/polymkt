import { NextRequest, NextResponse } from "next/server";
import { getBestBidAsk } from "@/lib/polymarket/clob";
import { getTokenFeeRate } from "@/lib/polymarket/fees-api";
import { takerFeeUsd } from "@/lib/research/fees";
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

    const quote = await getBestBidAsk(tokenId);
    const fee = await getTokenFeeRate(tokenId);
    // Immediate buy uses ask; sell uses bid — never default to mid for fills
    let price = Number(body.price);
    if (!Number.isFinite(price)) {
      price = side === "BUY" ? Number(quote.ask) : Number(quote.bid);
    }
    if (!Number.isFinite(price)) {
      return NextResponse.json({ error: "无法获取可成交价（bid/ask）" }, { status: 502 });
    }

    // Optional delay stress: worsen price by delaySlippageBps
    const delaySlippageBps = Number(body.delaySlippageBps ?? 0);
    if (delaySlippageBps > 0) {
      const slip = delaySlippageBps / 10_000;
      price = side === "BUY" ? Math.min(0.999, price * (1 + slip)) : Math.max(0.001, price * (1 - slip));
    }

    const size = Number(body.size);
    const feeUsd = takerFeeUsd({ shares: size, price, feeRate: fee.feeRate });
    // Approximate taker fee by worsening fill price so cash ledger stays simple
    const feePerShare = size > 0 ? feeUsd / size : 0;
    const effectivePrice =
      side === "BUY" ? Math.min(0.999, price + feePerShare) : Math.max(0.001, price - feePerShare);

    const result = placePaperOrder({
      marketId: String(body.marketId ?? ""),
      question: String(body.question ?? "未知市场"),
      tokenId,
      outcome: String(body.outcome ?? "Yes"),
      side,
      size,
      price: effectivePrice,
      source: body.source === "copy" ? "copy" : "manual",
      note:
        body.note ||
        `成交参考 ${side === "BUY" ? "ask" : "bid"}=${price.toFixed(4)}；教学费用≈${feeUsd.toFixed(4)}；延迟滑点 ${delaySlippageBps}bps`,
    });

    return NextResponse.json({
      ...result,
      quote,
      fee,
      rawPrice: price,
      feeUsd,
      effectivePrice,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "下单失败" },
      { status: 400 },
    );
  }
}
