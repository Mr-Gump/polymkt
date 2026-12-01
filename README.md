# Polymkt 研究台

依据《Polymarket 交易策略调研与入门路径》构建的只读优先研究台：观察台、优势扫描、信号账本、纸上执行与成本敏感验证。

界面默认中文。所有价格与仓位例子为教学假设，无收益保证。

## 快速开始

```bash
npm install
cp .env.example .env.local
npm run dev
```

打开 [http://localhost:3000](http://localhost:3000)。

## 模块

| 路由 | 说明 |
| --- | --- |
| `/guide` | 8 周路径与验收清单 |
| `/observe` | 规则 + bid/ask + 费用 + 记入账本 |
| `/edge` | 完整组合扫描与 q−p−c |
| `/journal` | 信号→结果账本 |
| `/paper` | 纸上执行（ask/bid + 教学费用） |
| `/validate` | 成本敏感回测与压力测试 |
| `/signals` | 钱包观察信号 |

详见 [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)。

## API

- Gamma / CLOB / Data API v2（公开数据无需密钥）
- 真钱下单需完整 CLOB L2 凭证，当前研究路径不依赖私钥
