import Link from "next/link";

const MODULES = [
  {
    href: "/markets",
    title: "市场",
    body: "浏览 Polymarket 实时事件、赔率与流动性（Gamma + CLOB）。",
  },
  {
    href: "/traders",
    title: "交易者",
    body: "查看排行榜、任意钱包的持仓与近期成交。",
  },
  {
    href: "/backtest",
    title: "回测",
    body: "用均值回归、动量、抄底等策略回放价格历史。",
  },
  {
    href: "/paper",
    title: "模拟盘",
    body: "按中间价成交的模拟 USDC 账户，不占用真实资金。",
  },
  {
    href: "/copy",
    title: "跟单",
    body: "关注钱包，并把他们的成交镜像到模拟盘。",
  },
];

export default function HomePage() {
  return (
    <main className="page">
      <section className="hero">
        <p className="brand__tag rise">预测市场研究台</p>
        <h1 className="hero__brand rise rise-delay-1">
          Polymkt <span>实验室</span>
        </h1>
        <p className="hero__lede rise rise-delay-2">
          端到端研究 Polymarket 交易机会：发现市场、研究顶级交易者、回测策略，
          并用模拟盘与跟单流程先练习，再考虑实盘。
        </p>
        <div className="cta-row rise rise-delay-2">
          <Link href="/markets" className="btn btn-accent">
            打开市场
          </Link>
          <Link href="/traders" className="btn btn-ghost">
            研究交易者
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
