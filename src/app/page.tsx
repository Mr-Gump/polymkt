import Link from "next/link";

const PHASES = [
  {
    step: "01",
    title: "先理解与记录",
    body: "看懂规则、真实可成交价格（bid/ask）与费用结算；能独立重建最大亏损与净收益。",
  },
  {
    step: "02",
    title: "再验证优势",
    body: "只保留一个明确假设；记录未成交与失败；在保守成本下，样本外仍说得通。",
  },
  {
    step: "03",
    title: "后尝试自动化",
    body: "先自动采集与告警，再受限执行；真实成交须与模拟可核对，库存与故障可控。",
  },
];

const MODULES = [
  { href: "/guide", title: "8 周路径", body: "按验收条件推进：机制 → 观察台 → 纸上 → 有条件小额。" },
  { href: "/observe", title: "观察台", body: "保存规则原文、盘口深度、费用参数与接收时间。" },
  { href: "/edge", title: "优势扫描", body: "完整组合净支付与 q − p − c 教学核算。" },
  { href: "/journal", title: "信号账本", body: "从信号到结果的可追溯记录——本台第一交付物。" },
  { href: "/paper", title: "纸上执行", body: "按 ask/bid 与延迟后报价模拟，计入教学费用。" },
  { href: "/validate", title: "验证回测", body: "成本敏感回测；压力测试费用与延迟假设。" },
  { href: "/signals", title: "观察信号", body: "把钱包排行榜当线索，延迟模拟后再决定是否镜像。" },
];

export default function HomePage() {
  return (
    <main className="page">
      <section className="hero">
        <p className="brand__tag rise">公开资料 · 教学假设 · 无收益保证</p>
        <h1 className="hero__brand rise rise-delay-1">
          Polymkt <span>研究台</span>
        </h1>
        <p className="hero__lede rise rise-delay-2">
          优先路径：单一领域的概率研究 + 严格的成交价格控制。先只读盘口与完整组合扫描，
          用样本外与模拟执行验证，再决定是否进入小额交易。
        </p>
        <div className="cta-row rise rise-delay-2">
          <Link href="/guide" className="btn btn-accent">
            开始 8 周路径
          </Link>
          <Link href="/observe" className="btn btn-ghost">
            打开观察台
          </Link>
        </div>
      </section>

      <section className="stack" style={{ marginTop: "1rem" }}>
        <div className="section-head">
          <div>
            <h2 style={{ margin: 0, fontFamily: "var(--font-display)", letterSpacing: "-0.04em" }}>三项优先级</h2>
            <p>存在专业交易者赚钱的证据，但没有足够公开证据支持「下载机器人即可稳定盈利」。</p>
          </div>
        </div>
        <div className="module-grid">
          {PHASES.map((p) => (
            <div key={p.step} className="module-link" style={{ cursor: "default" }}>
              <span className="brand__tag">{p.step}</span>
              <strong>{p.title}</strong>
              <span>{p.body}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="module-grid" style={{ marginTop: "2rem" }}>
        {MODULES.map((m) => (
          <Link key={m.href} href={m.href} className="module-link">
            <strong>{m.title}</strong>
            <span>{m.body}</span>
          </Link>
        ))}
      </section>

      <p className="muted" style={{ marginTop: "2rem", maxWidth: 52 + "rem" }}>
        第一阶段可以完全不投入交易本金。公开数据易得 ≠ 存在优势；程序更快 ≠ 概率判断更准。
        资格未确认时，只做公开资料研究与纸上模拟，不要通过 VPN 绕过地区限制。
      </p>
    </main>
  );
}
