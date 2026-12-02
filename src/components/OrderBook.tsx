import { formatCents } from "@/lib/format";
import type { OrderBook as OrderBookType } from "@/lib/polymarket/types";

export function OrderBookView({ book }: { book: OrderBookType | null }) {
  if (!book) {
    return <div className="empty">Order book unavailable</div>;
  }

  const asks = [...(book.asks ?? [])]
    .map((l) => ({ price: Number(l.price), size: Number(l.size) }))
    .filter((l) => Number.isFinite(l.price))
    .sort((a, b) => a.price - b.price)
    .slice(0, 8)
    .reverse();

  const bids = [...(book.bids ?? [])]
    .map((l) => ({ price: Number(l.price), size: Number(l.size) }))
    .filter((l) => Number.isFinite(l.price))
    .sort((a, b) => b.price - a.price)
    .slice(0, 8);

  return (
    <div className="book">
      <div className="book-col">
        <h4>Asks</h4>
        {asks.map((l) => (
          <div key={`a-${l.price}`} className="book-row ask">
            <span>{formatCents(l.price)}</span>
            <span>{l.size.toFixed(1)}</span>
          </div>
        ))}
      </div>
      <div className="book-col">
        <h4>Bids</h4>
        {bids.map((l) => (
          <div key={`b-${l.price}`} className="book-row bid">
            <span>{formatCents(l.price)}</span>
            <span>{l.size.toFixed(1)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
