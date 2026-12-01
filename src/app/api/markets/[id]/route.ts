import { NextRequest, NextResponse } from "next/server";
import { getMarketById } from "@/lib/polymarket/gamma";
import { getOrderBook, getMidPrice } from "@/lib/polymarket/clob";

export const dynamic = "force-dynamic";

export async function GET(_req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await ctx.params;
    const market = await getMarketById(id);
    if (!market) {
      return NextResponse.json({ error: "未找到市场" }, { status: 404 });
    }

    const books = await Promise.all(
      market.tokenIds.slice(0, 2).map(async (tokenId, idx) => {
        try {
          const [book, mid] = await Promise.all([getOrderBook(tokenId), getMidPrice(tokenId)]);
          return {
            tokenId,
            outcome: market.outcomes[idx] ?? `Outcome ${idx}`,
            mid,
            book,
          };
        } catch {
          return {
            tokenId,
            outcome: market.outcomes[idx] ?? `Outcome ${idx}`,
            mid: market.outcomePrices[idx] ?? null,
            book: null,
          };
        }
      }),
    );

    return NextResponse.json({ market, books });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "市场加载失败" },
      { status: 502 },
    );
  }
}
