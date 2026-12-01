import { NextRequest, NextResponse } from "next/server";
import { getPricesHistory } from "@/lib/polymarket/clob";
import { runBacktest } from "@/lib/backtest/engine";
import { STRATEGIES, type StrategyId } from "@/lib/backtest/strategies";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET() {
  return NextResponse.json({ strategies: STRATEGIES });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const strategyId = body.strategyId as StrategyId;
    const tokenId = String(body.tokenId ?? "");
    if (!tokenId) {
      return NextResponse.json({ error: "需要 tokenId" }, { status: 400 });
    }
    if (!STRATEGIES.some((s) => s.id === strategyId)) {
      return NextResponse.json({ error: "未知策略" }, { status: 400 });
    }

    const interval = String(body.interval ?? "1w");
    const fidelity = Number(body.fidelity ?? 60);
    let history = await getPricesHistory({ tokenId, interval, fidelity });

    if (!history.length) {
      const endTs = Math.floor(Date.now() / 1000);
      const startTs = endTs - 14 * 24 * 3600;
      history = await getPricesHistory({ tokenId, startTs, endTs, fidelity });
    }

    if (history.length < 5) {
      return NextResponse.json({ error: "该代币价格历史不足" }, { status: 422 });
    }

    const result = runBacktest({
      strategyId,
      history,
      params: body.params ?? {},
      startingCash: Number(body.startingCash ?? 10_000),
      positionSize: Number(body.positionSize ?? 2_500),
      frictionBps: Number(body.frictionBps ?? 0),
    });

    return NextResponse.json({
      result,
      points: history.length,
      caution: "历史序列多为成交/中间价近似，不等于可排队成交的 maker 收益复现。",
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "回测失败" },
      { status: 500 },
    );
  }
}
