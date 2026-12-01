type Point = { t: number; equity?: number; price?: number; p?: number };

export function Sparkline({
  points,
  width = 320,
  height = 96,
  stroke = "var(--accent)",
  fill = "rgba(200, 245, 90, 0.12)",
  valueKey = "equity",
}: {
  points: Point[];
  width?: number;
  height?: number;
  stroke?: string;
  fill?: string;
  valueKey?: "equity" | "price" | "p";
}) {
  if (!points.length) {
    return <div className="sparkline empty">No series</div>;
  }

  const values = points.map((p) => Number(p[valueKey] ?? p.p ?? p.price ?? 0));
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const pad = 4;

  const coords = values.map((v, i) => {
    const x = pad + (i / Math.max(values.length - 1, 1)) * (width - pad * 2);
    const y = height - pad - ((v - min) / span) * (height - pad * 2);
    return `${x},${y}`;
  });

  const line = coords.join(" ");
  const area = `${pad},${height - pad} ${line} ${width - pad},${height - pad}`;

  return (
    <svg className="sparkline" viewBox={`0 0 ${width} ${height}`} width="100%" height={height} role="img">
      <polygon points={area} fill={fill} />
      <polyline points={line} fill="none" stroke={stroke} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}
