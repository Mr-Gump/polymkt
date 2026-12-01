import { NextRequest, NextResponse } from "next/server";
import { createJournal, deleteJournal, listJournal, updateJournal } from "@/lib/store/journal";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return NextResponse.json({ entries: listJournal() });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "账本加载失败", entries: [] },
      { status: 500 },
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    if (body.action === "update") {
      const entry = updateJournal(String(body.id), body.patch ?? {});
      return NextResponse.json({ entry });
    }
    if (body.action === "delete") {
      deleteJournal(String(body.id));
      return NextResponse.json({ entries: listJournal() });
    }

    const entry = createJournal({
      status: body.status ?? "open",
      domain: String(body.domain ?? "未分类"),
      marketId: String(body.marketId ?? ""),
      question: String(body.question ?? ""),
      conditionId: body.conditionId ? String(body.conditionId) : undefined,
      tokenId: body.tokenId ? String(body.tokenId) : undefined,
      outcome: body.outcome ? String(body.outcome) : undefined,
      rulesText: body.rulesText ? String(body.rulesText) : undefined,
      resolutionSource: body.resolutionSource ? String(body.resolutionSource) : undefined,
      endDate: body.endDate ? String(body.endDate) : undefined,
      decisionAt: String(body.decisionAt ?? new Date().toISOString()),
      q: Number(body.q),
      qLow: body.qLow !== undefined ? Number(body.qLow) : undefined,
      qHigh: body.qHigh !== undefined ? Number(body.qHigh) : undefined,
      evidence: String(body.evidence ?? ""),
      whyMispriced: String(body.whyMispriced ?? ""),
      falsifier: String(body.falsifier ?? ""),
      bid: body.bid !== undefined ? Number(body.bid) : undefined,
      ask: body.ask !== undefined ? Number(body.ask) : undefined,
      mid: body.mid !== undefined ? Number(body.mid) : undefined,
      feeRate: body.feeRate !== undefined ? Number(body.feeRate) : undefined,
      plannedSize: Number(body.plannedSize ?? 0),
      delaySeconds: Number(body.delaySeconds ?? 30),
      edgePerShare: body.edgePerShare !== undefined ? Number(body.edgePerShare) : undefined,
      execMode: body.execMode ?? "paper",
      fillPrice: body.fillPrice !== undefined ? Number(body.fillPrice) : undefined,
      fillSize: body.fillSize !== undefined ? Number(body.fillSize) : undefined,
      unfilledReason: body.unfilledReason ? String(body.unfilledReason) : undefined,
      realizedPnl: body.realizedPnl !== undefined ? Number(body.realizedPnl) : undefined,
      notes: body.notes ? String(body.notes) : undefined,
      errorType: body.errorType,
    });
    return NextResponse.json({ entry });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "账本写入失败" },
      { status: 400 },
    );
  }
}
