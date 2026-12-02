"use client";

import { useMemo } from "react";
import type { PricePoint } from "@/lib/polymarket/types";

export function PriceChart({ history }: { history: PricePoint[] }) {
  const path = useMemo(() => {
    if (!history.length) return "";
    const prices = history.map((h) => h.p);
    const min = Math.min(...prices);
    const max = Math.max(...prices);
    const span = Math.max(0.01, max - min);
    const w = 640;
    const h = 220;
    const pad = 8;
    return history
      .map((pt, i) => {
        const x = pad + (i / Math.max(1, history.length - 1)) * (w - pad * 2);
        const y = h - pad - ((pt.p - min) / span) * (h - pad * 2);
        return `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(" ");
  }, [history]);

  if (!history.length) {
    return <div className="empty">No price history yet</div>;
  }

  const last = history[history.length - 1]?.p ?? 0;
  const first = history[0]?.p ?? 0;
  const up = last >= first;

  return (
    <svg className="chart" viewBox="0 0 640 220" role="img" aria-label="Price chart">
      {[0.25, 0.5, 0.75].map((g) => (
        <line
          key={g}
          x1="8"
          x2="632"
          y1={8 + g * 204}
          y2={8 + g * 204}
          stroke="var(--pm-border)"
          strokeWidth="1"
        />
      ))}
      <path
        d={path}
        fill="none"
        stroke={up ? "var(--pm-brand)" : "var(--pm-no)"}
        strokeWidth="2.5"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  );
}
