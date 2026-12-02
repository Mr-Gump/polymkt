import { FeaturedRow } from "@/components/FeaturedRow";
import { HomeMarkets } from "@/components/HomeMarkets";
import { listEvents, searchPublic } from "@/lib/polymarket/gamma";

export const dynamic = "force-dynamic";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function HomePage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q : "";
  const cat = typeof params.cat === "string" ? params.cat : "";
  const order = typeof params.order === "string" ? params.order : "volume24hr";

  let events = [] as Awaited<ReturnType<typeof listEvents>>;
  let featured = [] as Awaited<ReturnType<typeof listEvents>>;
  let error = "";

  try {
    if (q) {
      events = await searchPublic(q, 24);
    } else if (cat === "new") {
      events = await listEvents({ limit: 28, order: "startDate", ascending: false });
    } else if (cat === "breaking") {
      events = await listEvents({ limit: 28, order: "volume24hr" });
      events = events.filter((e) => e.volume24hr > 0).slice(0, 24);
    } else if (cat) {
      events = await listEvents({ limit: 28, tag: cat, order });
    } else {
      [featured, events] = await Promise.all([
        listEvents({ limit: 6, featured: true, order: "volume24hr" }),
        listEvents({ limit: 28, order }),
      ]);
    }
  } catch (err) {
    error = err instanceof Error ? err.message : "Failed to load markets";
  }

  return (
    <main className="page">
      {!q && !cat && <FeaturedRow events={featured} />}

      <div className="section-head">
        <h1 className="section-title">{q ? `Search: ${q}` : cat ? cat : "All markets"}</h1>
      </div>

      <div className="filters">
        <a className={`chip${order === "volume24hr" ? " active" : ""}`} href={`/?${cat ? `cat=${cat}&` : ""}order=volume24hr`}>
          24hr Volume
        </a>
        <a className={`chip${order === "liquidity" ? " active" : ""}`} href={`/?${cat ? `cat=${cat}&` : ""}order=liquidity`}>
          Liquidity
        </a>
        <a className={`chip${order === "endDate" ? " active" : ""}`} href={`/?${cat ? `cat=${cat}&` : ""}order=endDate`}>
          Ending soon
        </a>
      </div>

      {error && <div className="toast error">{error}</div>}
      {!error && events.length === 0 && <div className="empty">No markets found</div>}
      <HomeMarkets events={events} />
    </main>
  );
}
