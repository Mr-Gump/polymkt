import { NextRequest, NextResponse } from "next/server";
import { cancelOrder, listOpenOrders, placeLimitOrder } from "@/lib/polymarket/trading";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

export async function GET() {
  try {
    const orders = await listOpenOrders();
    return NextResponse.json({ orders });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to load orders", orders: [] },
      { status: 502 },
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const result = await placeLimitOrder({
      tokenId: String(body.tokenId ?? ""),
      side: body.side === "SELL" ? "SELL" : "BUY",
      price: Number(body.price),
      size: Number(body.size),
      negRisk: Boolean(body.negRisk),
      tickSize: body.tickSize ? String(body.tickSize) : "0.01",
      orderType: body.orderType === "FOK" || body.orderType === "FAK" ? body.orderType : "GTC",
    });
    return NextResponse.json({
      ok: true,
      orderID: result?.orderID ?? result?.id ?? null,
      result,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Order failed" },
      { status: 400 },
    );
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const body = await req.json();
    const orderId = String(body.orderId ?? "");
    if (!orderId) {
      return NextResponse.json({ error: "orderId required" }, { status: 400 });
    }
    const result = await cancelOrder(orderId);
    return NextResponse.json({ ok: true, result });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Cancel failed" },
      { status: 400 },
    );
  }
}
