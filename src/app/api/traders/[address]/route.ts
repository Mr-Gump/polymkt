import { NextRequest, NextResponse } from "next/server";
import { getActivity, getPositions, getTrades } from "@/lib/polymarket/data";

export const dynamic = "force-dynamic";

export async function GET(_req: NextRequest, ctx: { params: Promise<{ address: string }> }) {
  try {
    const { address } = await ctx.params;
    if (!/^0x[a-fA-F0-9]{40}$/.test(address)) {
      return NextResponse.json({ error: "Invalid address" }, { status: 400 });
    }

    const [positions, activity, trades] = await Promise.all([
      getPositions(address, "OPEN", 100),
      getActivity(address, 40),
      getTrades({ user: address, limit: 40 }),
    ]);

    return NextResponse.json({ address, positions, activity, trades });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to load trader" },
      { status: 502 },
    );
  }
}
