"use client";

import Link from "next/link";
import { formatCompact, formatPct } from "@/lib/format";
import type { NormalizedEvent } from "@/lib/polymarket/gamma";

export function MarketCard({
  event,
  onTrade,
}: {
  event: NormalizedEvent;
  onTrade?: (slug: string, outcome: "yes" | "no", marketId?: string) => void;
}) {
  const markets = event.markets;
  const multi = markets.length > 1;
  const primary = markets[0];
  const chance = multi
    ? Math.max(...markets.map((m) => m.outcomes[0]?.price ?? 0))
    : primary?.outcomes[0]?.price ?? 0;

  return (
    <article className="market-card rise">
      <Link href={`/event/${event.slug}`} className="card-top">
        {event.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img className="thumb" src={event.image} alt="" />
        ) : (
          <div className="thumb" />
        )}
        <div style={{ minWidth: 0, flex: 1 }}>
          <div className="card-title">{event.title}</div>
        </div>
        {!multi && <div className="chance">{formatPct(chance)}</div>}
      </Link>

      {multi ? (
        <div style={{ display: "grid", gap: 10 }}>
          {markets.slice(0, 3).map((m) => {
            const yes = m.outcomes[0];
            const label = m.groupItemTitle || yes?.name || m.question;
            const p = yes?.price ?? 0;
            return (
              <div key={m.id} className="outcome-row">
                <div className="outcome-label">
                  <span>{label}</span>
                  <span className="mono">{formatPct(p)}</span>
                </div>
                <div className="trade-row" style={{ gridColumn: "2", width: 120 }}>
                  <button
                    type="button"
                    className="trade-btn quiet"
                    onClick={() => onTrade?.(event.slug, "yes", m.id)}
                  >
                    Yes
                  </button>
                  <button
                    type="button"
                    className="trade-btn quiet no"
                    onClick={() => onTrade?.(event.slug, "no", m.id)}
                  >
                    No
                  </button>
                </div>
                <div className="bar">
                  <span style={{ width: `${Math.max(2, Math.min(100, p * 100))}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="trade-row">
          <button
            type="button"
            className="trade-btn"
            onClick={() => onTrade?.(event.slug, "yes", primary?.id)}
          >
            Yes {formatPct(primary?.outcomes[0]?.price ?? 0)}
          </button>
          <button
            type="button"
            className="trade-btn no"
            onClick={() => onTrade?.(event.slug, "no", primary?.id)}
          >
            No {formatPct(primary?.outcomes[1]?.price ?? 1 - (primary?.outcomes[0]?.price ?? 0))}
          </button>
        </div>
      )}

      <div className="card-meta">
        <span>${formatCompact(event.volume24hr || event.volume)} Vol</span>
        {event.endDate ? <span>{new Date(event.endDate).toLocaleDateString("en-US", { month: "short", day: "numeric" })}</span> : <span />}
      </div>
    </article>
  );
}
