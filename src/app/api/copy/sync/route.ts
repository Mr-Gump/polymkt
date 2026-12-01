import { NextResponse } from "next/server";
import { getTrades } from "@/lib/polymarket/data";
import { listFollows, updateFollow } from "@/lib/store/copy";
import { placePaperOrder } from "@/lib/store/paper";

export const dynamic = "force-dynamic";

export async function POST() {
  const follows = listFollows().filter((f) => f.enabled);
  const mirrored: Array<{ followId: string; orderId: string; note: string }> = [];
  const errors: string[] = [];

  for (const follow of follows) {
    try {
      const trades = await getTrades({ user: follow.address, limit: 20 });
      const fresh = trades
        .filter((t) => typeof t.timestamp === "number")
        .filter((t) => !follow.lastTradeTs || (t.timestamp as number) > follow.lastTradeTs)
        .sort((a, b) => (a.timestamp ?? 0) - (b.timestamp ?? 0));

      let lastTs = follow.lastTradeTs ?? 0;
      let count = follow.mirroredCount;

      for (const trade of fresh) {
        const side = String(trade.side ?? "").toUpperCase();
        if (side !== "BUY" && side !== "SELL") continue;
        const price = Number(trade.price);
        const rawSize = Number(trade.size ?? 0);
        if (!Number.isFinite(price) || !Number.isFinite(rawSize) || rawSize <= 0) continue;

        const size = Math.max(1, rawSize * follow.scale);
        const tokenId = trade.token_id || trade.asset;
        if (!tokenId) continue;

        try {
          const { order } = placePaperOrder({
            marketId: trade.condition_id ?? "",
            question: trade.title ?? "Copied trade",
            tokenId,
            outcome: trade.outcome ?? "Yes",
            side: side as "BUY" | "SELL",
            size,
            price,
            source: "copy",
            note: `Mirror ${follow.label || follow.address.slice(0, 8)}`,
          });
          mirrored.push({
            followId: follow.id,
            orderId: order.id,
            note: order.note ?? "",
          });
          count += 1;
          lastTs = Math.max(lastTs, trade.timestamp ?? lastTs);
        } catch (err) {
          errors.push(err instanceof Error ? err.message : "mirror failed");
        }
      }

      updateFollow(follow.id, {
        lastSyncedAt: new Date().toISOString(),
        lastTradeTs: lastTs || follow.lastTradeTs,
        mirroredCount: count,
      });
    } catch (err) {
      errors.push(`${follow.address}: ${err instanceof Error ? err.message : "sync failed"}`);
    }
  }

  return NextResponse.json({
    mirrored,
    errors,
    follows: listFollows(),
  });
}
