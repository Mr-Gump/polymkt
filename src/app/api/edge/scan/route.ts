import { NextRequest, NextResponse } from "next/server";
import { listMarkets } from "@/lib/polymarket/gamma";
import { getBestBidAsk } from "@/lib/polymarket/clob";
import { getTokenFeeRate } from "@/lib/polymarket/fees-api";
import { completeSetNetAfterFees } from "@/lib/research/fees";
import { clampInt } from "@/lib/polymarket/http";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = req.nextUrl;
    const limit = clampInt(searchParams.get("limit"), 12, 1, 20);
    const excludeNegRisk = searchParams.get("excludeNegRisk") === "true";
    const size = Number(searchParams.get("size") ?? 100);
    const minNet = Number(searchParams.get("minNet") ?? -1e9);

    const markets = await listMarkets({ limit, order: "volume24hr", ascending: false });
    const candidates = [];
    const skipped: string[] = [];

    // Sequential to reduce CLOB rate-limit / 403 bursts
    for (const market of markets) {
      if (excludeNegRisk && market.negRisk) {
        skipped.push(`${market.id}:neg-risk`);
        continue;
      }
      if (market.tokenIds.length < 2) {
        skipped.push(`${market.id}:tokens`);
        continue;
      }

      try {
        const q0 = await getBestBidAsk(market.tokenIds[0]);
        const q1 = await getBestBidAsk(market.tokenIds[1]);
        const f0 = await getTokenFeeRate(market.tokenIds[0]);
        const f1 = await getTokenFeeRate(market.tokenIds[1]);
        if (q0.ask == null || q1.ask == null) {
          skipped.push(`${market.id}:no-ask`);
          continue;
        }
        const calc = completeSetNetAfterFees({
          yesAsk: q0.ask,
          noAsk: q1.ask,
          size,
          feeRateYes: f0.feeRate,
          feeRateNo: f1.feeRate,
        });
        if (calc.net < minNet) {
          skipped.push(`${market.id}:minNet`);
          continue;
        }
        candidates.push({
          marketId: market.id,
          question: market.question,
          outcomes: market.outcomes.slice(0, 2),
          asks: [q0.ask, q1.ask],
          bids: [q0.bid, q1.bid],
          feeRates: [f0, f1],
          size,
          gross: calc.gross,
          feeUsd: calc.fees,
          net: calc.net,
          totalCost: calc.totalCost,
          mergeValue: calc.mergeValue,
          volume24hr: market.volume24hr,
          negRisk: market.negRisk,
          caution: market.negRisk
            ? "neg-risk 市场：初学应排除未理清的 Other/新增结果条款。"
            : "报价不同步可能制造虚假机会；单笔 FOK 不保证多腿原子成功。",
        });
      } catch (err) {
        skipped.push(`${market.id}:${err instanceof Error ? err.message : "quote-fail"}`);
      }
    }

    candidates.sort((a, b) => b.net - a.net);
    return NextResponse.json({
      scanned: markets.length,
      candidates,
      skipped: skipped.slice(0, 20),
      receivedAt: new Date().toISOString(),
      note: "完整组合教学扫描：同一市场两侧 ask 之和低于 1 才有毛差价；净收益已扣教学费用公式。",
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "扫描失败" },
      { status: 502 },
    );
  }
}
