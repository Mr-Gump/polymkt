# Polymkt Lab

Research and practice desk for [Polymarket](https://polymarket.com): market discovery, trader research, strategy backtesting, copy watches, and paper trading.

## Quick start

```bash
npm install
cp .env.example .env.local   # optional credentials
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

界面默认中文。

## Modules

| Route | What it does |
| --- | --- |
| `/markets` | Live markets from Gamma; mid prices from CLOB; paper Buy/Sell |
| `/traders` | Leaderboard + wallet research (positions / activity) |
| `/backtest` | Replay price history with built-in strategies |
| `/paper` | Simulated USDC portfolio and blotter |
| `/copy` | Follow wallets and mirror trades into paper |

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for system design.

## APIs used

- `https://gamma-api.polymarket.com` — markets
- `https://clob.polymarket.com` — books / prices / history
- `https://data-api.polymarket.com/v2` — leaderboard, positions, activity

Public market and trader data need no key. Live order placement needs full CLOB L2 credentials (`apiKey` + `secret` + `passphrase`) and is stubbed in v0.

## Environment

Copy `.env.example` to `.env.local`. Values should never be committed.
