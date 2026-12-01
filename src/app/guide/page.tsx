"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";

type Task = {
  id: string;
  week: string;
  title: string;
  acceptance: string;
  done: boolean;
};

type PathState = {
  startedAt?: string;
  domain?: string;
  hypothesis?: string;
  budgetB?: number;
  tasks: Task[];
};

const WEEK_LABEL: Record<string, string> = {
  w1: "第 1 周 · 理解机制",
  w2: "第 2 周 · 建立观察台",
  w3: "第 3–4 周 · 纸上执行",
  w5: "第 5–8 周 · 有条件小额",
  later: "后续 · 是否扩展",
};

const STRATEGY_ORDER = [
  { name: "细分领域概率交易", order: "主线", note: "独立估计支付概率与可成交价之差" },
  { name: "同市场完整组合", order: "优先只读", note: "YES+NO 净购入低于可合并价值" },
  { name: "逻辑约束 / 多结果", order: "第二阶段", note: "嵌套、互斥、穷尽关系" },
  { name: "做市与挂单奖励", order: "有执行记录后", note: "价差、奖励与库存损益分开记账" },
  { name: "钱包跟单", order: "先作观察", note: "看见时已涨、对冲不可见、赢家偏差" },
  { name: "均值回归 / 动量", order: "有成本回测", note: "对成本极敏感，勿默认被动成交" },
];

export default function GuidePage() {
  const [path, setPath] = useState<PathState | null>(null);
  const [domain, setDomain] = useState("");
  const [hypothesis, setHypothesis] = useState("");
  const [budgetB, setBudgetB] = useState("1000");
  const [pending, startTransition] = useTransition();

  const load = () => {
    startTransition(async () => {
      const res = await fetch("/api/path");
      const data = await res.json();
      setPath(data);
      setDomain(data.domain ?? "");
      setHypothesis(data.hypothesis ?? "");
      setBudgetB(String(data.budgetB ?? 1000));
    });
  };

  useEffect(() => {
    load();
  }, []);

  const saveMeta = () => {
    startTransition(async () => {
      const res = await fetch("/api/path", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "meta",
          domain,
          hypothesis,
          budgetB: Number(budgetB),
        }),
      });
      setPath(await res.json());
    });
  };

  const toggle = (id: string) => {
    startTransition(async () => {
      const res = await fetch("/api/path", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "toggle", id }),
      });
      setPath(await res.json());
    });
  };

  const doneCount = path?.tasks.filter((t) => t.done).length ?? 0;

  return (
    <main className="page">
      <div className="section-head">
        <div>
          <h1>入门路径</h1>
          <p>按验收条件推进；8 周是工作安排，不是盈利时间承诺。样本不足或资格未确认，就停留在研究阶段。</p>
        </div>
        <Link href="/observe" className="btn btn-accent">
          去观察台
        </Link>
      </div>

      <div className="panel panel-pad" style={{ marginBottom: "1rem" }}>
        <div className="form-grid">
          <label>
            研究领域（只选一个）
            <input className="input" value={domain} onChange={(e) => setDomain(e.target.value)} placeholder="如：天气事件 / 经济数据 / 熟悉的体育" />
          </label>
          <label>
            当前唯一交易假设
            <input className="input" value={hypothesis} onChange={(e) => setHypothesis(e.target.value)} placeholder="例如：估值优势 ≥5 个百分点才纸上买入" />
          </label>
          <label>
            可全损实验预算 B（USD）
            <input className="input" value={budgetB} onChange={(e) => setBudgetB(e.target.value)} />
          </label>
        </div>
        <div className="cta-row" style={{ marginTop: "0.8rem" }}>
          <button className="btn btn-primary" type="button" onClick={saveMeta} disabled={pending}>
            保存研究设定
          </button>
          <span className="muted">验收进度 {doneCount}/{path?.tasks.length ?? 0}</span>
        </div>
        {path?.startedAt ? (
          <p className="muted" style={{ marginBottom: 0 }}>
            开始于 {new Date(path.startedAt).toLocaleString("zh-CN", { timeZone: "Asia/Singapore" })} ·
            单事件最坏损失建议 ≤ B 的 0.5%–1%；相关主题合计 ≤ 3%；未结算总最大损失 ≤ 15%–20%。
          </p>
        ) : null}
      </div>

      <div className="split">
        <section className="stack">
          {Object.keys(WEEK_LABEL).map((week) => (
            <div key={week} className="panel">
              <div className="panel-pad" style={{ borderBottom: "1px solid var(--line)" }}>
                <h2 style={{ margin: 0, fontFamily: "var(--font-display)", fontSize: "1.2rem" }}>{WEEK_LABEL[week]}</h2>
              </div>
              <div className="stack" style={{ padding: "0.75rem" }}>
                {(path?.tasks ?? []).filter((t) => t.week === week).map((t) => (
                  <label key={t.id} className="panel panel-pad" style={{ display: "grid", gap: 6, background: "var(--panel-strong)", cursor: "pointer" }}>
                    <div style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
                      <input type="checkbox" checked={t.done} onChange={() => toggle(t.id)} style={{ marginTop: 4 }} />
                      <div>
                        <strong>{t.title}</strong>
                        <div className="muted" style={{ marginTop: 4 }}>验收：{t.acceptance}</div>
                      </div>
                    </div>
                  </label>
                ))}
              </div>
            </div>
          ))}
        </section>

        <aside className="stack">
          <div className="panel panel-pad">
            <div className="brand__tag">策略研究顺序</div>
            <p className="muted">以下是研究路径建议，不是收益排名。</p>
            <div className="stack">
              {STRATEGY_ORDER.map((s) => (
                <div key={s.name}>
                  <strong>{s.name}</strong>
                  <div className="chip" style={{ margin: "0.25rem 0" }}>{s.order}</div>
                  <div className="muted">{s.note}</div>
                </div>
              ))}
            </div>
          </div>
          <div className="panel panel-pad">
            <div className="brand__tag">机制速记</div>
            <ul className="muted" style={{ margin: "0.5rem 0 0", paddingLeft: "1.1rem", lineHeight: 1.55 }}>
              <li>立即买入用 ask，立即卖出用 bid；页面中点 ≠ 可成交价。</li>
              <li>优势公式（持至结算）：每份期望 ≈ q − p − c。</li>
              <li>完整组合：同 condition 等量 YES/NO 可 merge 回 1 抵押品。</li>
              <li>费用教学式：fee = C × r × p × (1−p)；逐市场读取 r。</li>
            </ul>
          </div>
        </aside>
      </div>
    </main>
  );
}
