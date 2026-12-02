import Link from "next/link";
import { formatCompact, formatPct } from "@/lib/format";
import type { NormalizedEvent } from "@/lib/polymarket/gamma";

export function FeaturedRow({ events }: { events: NormalizedEvent[] }) {
  if (!events.length) return null;
  return (
    <section className="featured-grid">
      {events.slice(0, 3).map((event, i) => {
        const top = [...event.markets]
          .map((m) => ({
            label: m.groupItemTitle || m.outcomes[0]?.name || "Yes",
            price: m.outcomes[0]?.price ?? 0,
          }))
          .sort((a, b) => b.price - a.price)
          .slice(0, 2);

        return (
          <Link
            key={event.id}
            href={`/event/${event.slug}`}
            className="featured-card rise"
            style={{ animationDelay: `${i * 60}ms` }}
          >
            {event.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={event.image} alt="" />
            ) : null}
            <div className="badge-live">Featured</div>
            <h3>{event.title}</h3>
            <div style={{ display: "flex", gap: 16, flexWrap: "wrap", marginBottom: 8 }}>
              {top.map((o) => (
                <span key={o.label} style={{ fontWeight: 600 }}>
                  {o.label} {formatPct(o.price)}
                </span>
              ))}
            </div>
            <div style={{ fontSize: 12, opacity: 0.85 }}>${formatCompact(event.volume)} Vol</div>
          </Link>
        );
      })}
    </section>
  );
}
