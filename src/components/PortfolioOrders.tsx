"use client";

import { useState, useTransition } from "react";
import { formatCents } from "@/lib/format";
import type { OpenOrder } from "@/lib/polymarket/types";

export function PortfolioOrders({
  initialOrders,
  canCancel,
}: {
  initialOrders: OpenOrder[];
  canCancel: boolean;
}) {
  const [orders, setOrders] = useState(initialOrders);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");

  function cancel(orderId: string) {
    setError("");
    startTransition(async () => {
      try {
        const res = await fetch("/api/orders", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ orderId }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Cancel failed");
        setOrders((prev) => prev.filter((o) => (o.id || o.orderID) !== orderId));
      } catch (err) {
        setError(err instanceof Error ? err.message : "Cancel failed");
      }
    });
  }

  if (!orders.length) {
    return <div className="empty">No open orders</div>;
  }

  return (
    <div>
      {error && <div className="toast error">{error}</div>}
      <table className="table">
        <thead>
          <tr>
            <th>Side</th>
            <th>Price</th>
            <th>Size</th>
            <th>Filled</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {orders.map((o) => {
            const id = String(o.id || o.orderID || "");
            return (
              <tr key={id}>
                <td>{o.side ?? "—"}</td>
                <td className="mono">{formatCents(Number(o.price))}</td>
                <td className="mono">{Number(o.original_size ?? 0).toFixed(2)}</td>
                <td className="mono">{Number(o.size_matched ?? 0).toFixed(2)}</td>
                <td>
                  {canCancel && id && (
                    <button
                      type="button"
                      className="btn btn-secondary"
                      style={{ height: 32 }}
                      disabled={pending}
                      onClick={() => cancel(id)}
                    >
                      Cancel
                    </button>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
