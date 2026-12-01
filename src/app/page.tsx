import Link from "next/link";

const MODULES = [
  {
    href: "/markets",
    title: "Markets",
    body: "Browse live Polymarket events, odds and liquidity from Gamma + CLOB.",
  },
  {
    href: "/traders",
    title: "Traders",
    body: "Inspect the leaderboard, open books and recent fills for any wallet.",
  },
  {
    href: "/backtest",
    title: "Backtest",
    body: "Replay price history with mean-reversion, momentum and dip strategies.",
  },
  {
    href: "/paper",
    title: "Paper",
    body: "Run a simulated USDC book filled at mid — no real capital at risk.",
  },
  {
    href: "/copy",
    title: "Copy",
    body: "Follow wallets and mirror their trades into the paper portfolio.",
  },
];

export default function HomePage() {
  return (
    <main className="page">
      <section className="hero">
        <p className="brand__tag rise">Prediction desk</p>
        <h1 className="hero__brand rise rise-delay-1">
          Polymkt <span>Lab</span>
        </h1>
        <p className="hero__lede rise rise-delay-2">
          Research Polymarket edges end-to-end: discover markets, study top traders, backtest
          strategies, and practice with paper and copy flows before going live.
        </p>
        <div className="cta-row rise rise-delay-2">
          <Link href="/markets" className="btn btn-accent">
            Open markets
          </Link>
          <Link href="/traders" className="btn btn-ghost">
            Study traders
          </Link>
        </div>
      </section>

      <section className="module-grid">
        {MODULES.map((m) => (
          <Link key={m.href} href={m.href} className="module-link">
            <strong>{m.title}</strong>
            <span>{m.body}</span>
          </Link>
        ))}
      </section>
    </main>
  );
}
