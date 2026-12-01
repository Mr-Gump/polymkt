import { NextRequest, NextResponse } from "next/server";
import { getMarketById } from "@/lib/polymarket/gamma";
import { getBestBidAsk, getOrderBook } from "@/lib/polymarket/clob";
import { getTokenFeeRate } from "@/lib/polymarket/fees-api";
import { completeSetNetAfterFees, expectedEdgePerShare, takerFeeUsd } from "@/lib/research/fees";

export const dynamic = "force-dynamic";

export async function GET(_req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await ctx.params;
    const market = await getMarketById(id);
    if (!market) {
      return NextResponse.json({ error: "未找到市场" }, { status: 404 });
    }

    const receivedAt = new Date().toISOString();
    const books = await Promise.all(
      market.tokenIds.slice(0, 2).map(async (tokenId, idx) => {
        const outcome = market.outcomes[idx] ?? `结果 ${idx}`;
        try {
          const [book, quote, fee] = await Promise.all([
            getOrderBook(tokenId),
            getBestBidAsk(tokenId),
            getTokenFeeRate(tokenId),
          ]);
          const ask = quote.ask;
          const feeOnAsk =
            ask != null
              ? takerFeeUsd({ shares: 100, price: ask, feeRate: fee.feeRate }) / 100
              : 0;
          return {
            tokenId,
            outcome,
            bid: quote.bid,
            ask: quote.ask,
            mid: quote.mid,
            spread: quote.bid != null && quote.ask != null ? quote.ask - quote.bid : null,
            fee,
            feePerShareAtAsk: feeOnAsk,
            depthBids: book.bids?.slice(0, 5) ?? [],
            depthAsks: book.asks?.slice(0, 5) ?? [],
            tickSize: book.tick_size,
            minOrderSize: book.min_order_size,
          };
        } catch {
          return {
            tokenId,
            outcome,
            bid: null,
            ask: market.outcomePrices[idx] ?? null,
            mid: market.outcomePrices[idx] ?? null,
            spread: null,
            fee: { baseFee: market.takerBaseFee ?? 0, feeRate: (market.takerBaseFee ?? 0) / 10_000 },
            feePerShareAtAsk: 0,
            depthBids: [],
            depthAsks: [],
            tickSize: null,
            minOrderSize: null,
          };
        }
      }),
    );

    let completeSet = null;
    if (books.length >= 2 && books[0].ask != null && books[1].ask != null) {
      completeSet = {
        ...completeSetNetAfterFees({
          yesAsk: books[0].ask,
          noAsk: books[1].ask,
          size: 100,
          feeRateYes: books[0].fee.feeRate,
          feeRateNo: books[1].fee.feeRate,
        }),
        size: 100,
        labels: [books[0].outcome, books[1].outcome],
        excludedNegRisk: Boolean(market.negRisk),
      };
    }

    return NextResponse.json({ market, books, completeSet, receivedAt });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "市场加载失败" },
      { status: 502 },
    );
  }
}

export async function POST(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await ctx.params;
    const body = await req.json();
    const market = await getMarketById(id);
    if (!market) return NextResponse.json({ error: "未找到市场" }, { status: 404 });
    const idx = Number(body.outcomeIndex ?? 0);
    const tokenId = market.tokenIds[idx];
    if (!tokenId) return NextResponse.json({ error: "无效结果" }, { status: 400 });
    const quote = await getBestBidAsk(tokenId);
    const fee = await getTokenFeeRate(tokenId);
    const p = Number(body.price ?? quote.ask);
    const q = Number(body.q);
    const shares = Number(body.shares ?? 100);
    if (!Number.isFinite(q) || !Number.isFinite(p)) {
      return NextResponse.json({ error: "需要有效的 q 与价格" }, { status: 400 });
    }
    const feeUsd = takerFeeUsd({ shares, price: p, feeRate: fee.feeRate });
    const costPerShare = feeUsd / shares;
    const edge = expectedEdgePerShare({ q, p, costPerShare });
    return NextResponse.json({
      marketId: id,
      tokenId,
      outcome: market.outcomes[idx],
      q,
      p,
      ask: quote.ask,
      bid: quote.bid,
      fee,
      costPerShare,
      edgePerShare: edge,
      expectedNetUsd: edge * shares,
      formula: "q - p - c",
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "计算失败" },
      { status: 500 },
    );
  }
}
