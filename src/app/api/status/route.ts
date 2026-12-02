import { NextResponse } from "next/server";
import { getTradingStatus } from "@/lib/polymarket/trading";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(getTradingStatus());
}
