"use client";

import { useRouter } from "next/navigation";
import { MarketCard } from "@/components/MarketCard";
import type { NormalizedEvent } from "@/lib/polymarket/gamma";

export function HomeMarkets({ events }: { events: NormalizedEvent[] }) {
  const router = useRouter();

  return (
    <div className="market-grid">
      {events.map((event) => (
        <MarketCard
          key={event.id}
          event={event}
          onTrade={(slug, outcome, marketId) => {
            const params = new URLSearchParams();
            params.set("side", "BUY");
            params.set("outcome", outcome);
            if (marketId) params.set("market", marketId);
            router.push(`/event/${slug}?${params.toString()}`);
          }}
        />
      ))}
    </div>
  );
}
