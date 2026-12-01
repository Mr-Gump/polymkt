# Polymkt 研究台 — 系统架构

依据《Polymarket 交易策略调研与入门路径》（2026-12-01）重构：
优先「单一领域概率研究 + 严格成交价格控制」；第一阶段只读、可无私钥。

## 信息架构

| 路由 | 对应报告建议 |
| --- | --- |
| `/` | 三项优先级与免责声明 |
| `/guide` | 8 周路径与验收清单 |
| `/observe` | 只读观察台：规则、bid/ask、费用、记入账本 |
| `/edge` | 完整组合扫描 + q−p−c 手算 |
| `/journal` | 信号→结果账本（第一交付物） |
| `/paper` | 纸上执行：ask/bid + 教学费用 + 延迟滑点 |
| `/validate` | 成本敏感回测与 +10bps 压力测试 |
| `/signals` | 钱包作观察线索（非盲目跟单） |

旧路由 `/markets` `/backtest` `/copy` `/traders` 重定向到新路径。

## 外部 API

- Gamma：事件/市场/规则原文
- CLOB：book、fee-rate、prices-history
- Data API v2：排行榜、仓位、成交

## 本地持久化

`.data/`（gitignore）：`paper.json`、`journal.json`、`path.json`、`copy.json`

## 费用教学模型

`fee ≈ C × r × p × (1−p)`，`r = base_fee/10000`（CLOB `/fee-rate`）。
实盘公式可能因市场类型而异；UI 明确标注为教学核算。

## 策略研究顺序（非收益排名）

1. 细分领域概率交易（主线）
2. 同市场完整组合（先只读）
3. 逻辑约束 / 多结果
4. 做市与奖励（有执行记录后）
5. 跟单（先观察）
6. 均值回归/动量（必须有成本回测）
