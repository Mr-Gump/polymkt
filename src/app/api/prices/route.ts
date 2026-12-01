import { NextRequest, NextResponse } from "next/server";
import { getPricesHistory } from "@/lib/polymarket/clob";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = req.nextUrl;
    const tokenId = searchParams.get("tokenId");
    if (!tokenId) {
      return NextResponse.json({ error: "tokenId required" }, { status: 400 });
    }

    const interval = searchParams.get("interval") ?? "1w";
    const fidelity = Number(searchParams.get("fidelity") ?? 60);
    const startTs = searchParams.get("startTs");
    const endTs = searchParams.get("endTs");

    const history = await getPricesHistory({
      tokenId,
      interval: startTs || endTs ? undefined : interval,
      fidelity,
      startTs: startTs ? Number(startTs) : undefined,
      endTs: endTs ? Number(endTs) : undefined,
    });

    return NextResponse.json({ history });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to load prices" },
      { status: 502 },
    );
  }
}
