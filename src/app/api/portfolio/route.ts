import { NextResponse } from "next/server";
import { getCredentials } from "@/lib/polymarket/config";
import { getActivity, getPositions } from "@/lib/polymarket/data";
import { getTradingStatus, listOpenOrders } from "@/lib/polymarket/trading";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const creds = getCredentials();
    const status = getTradingStatus();
    if (!creds.address) {
      return NextResponse.json({ error: "Address not configured", positions: [], activity: [], orders: [] }, { status: 400 });
    }
    const [positions, activity, orders] = await Promise.all([
      getPositions(creds.address),
      getActivity(creds.address),
      status.canSignL2 ? listOpenOrders().catch(() => []) : Promise.resolve([]),
    ]);
    return NextResponse.json({ status, positions, activity, orders });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to load portfolio" },
      { status: 502 },
    );
  }
}
