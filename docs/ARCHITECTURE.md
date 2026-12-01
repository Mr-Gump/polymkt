# Polymkt Lab — System Architecture

Research and practice desk for Polymarket: market discovery, trader research,
strategy backtesting, copy-trading watches, and paper trading.

## Goals (v0)

| Module | Purpose | Live status |
| --- | --- | --- |
| Markets | Discover events, prices, order books | Live Gamma + CLOB |
| Traders | Leaderboard, positions, activity | Live Data API v2 |
| Paper | Simulated USDC book with fills at mid | Local store |
| Backtest | Replay price history with built-in strategies | Live history + engine |
| Copy | Follow wallets; mirror fills into paper book | Watch + paper mirror |

Real-money CLOB order placement is stubbed until full L2 credentials
(`apiKey` + `secret` + `passphrase`) are wired. Public market/trader data
needs no key.

## External surfaces

```
Gamma API     https://gamma-api.polymarket.com     market discovery
CLOB API      https://clob.polymarket.com           books, prices, history
Data API v2   https://data-api.polymarket.com/v2    positions, activity, boards
```

## App layout

```
Next.js (App Router)
├── UI pages          /markets /traders /paper /backtest /copy
├── API routes        /api/markets /api/traders /api/paper /api/backtest /api/copy
├── lib/polymarket    typed clients for Gamma / CLOB / Data
├── lib/backtest      strategy registry + replay engine
└── lib/store         JSON file store (.data/) for paper + follows
```

## Data flow

1. **Markets** — UI → `/api/markets` → Gamma. Detail pulls CLOB book + price history.
2. **Traders** — UI → `/api/traders/leaderboard` and `/api/traders/:address` → Data API.
3. **Paper** — orders hit `/api/paper/orders`, filled at last CLOB mid, persisted in `.data/paper.json`.
4. **Backtest** — client posts strategy + token id → server loads history → engine emits equity curve + stats.
5. **Copy** — follow a wallet; `/api/copy/sync` reads recent trades and mirrors into the paper book (scaled).

## Credentials

Env vars (never commit values):

| Name | Use |
| --- | --- |
| `POLYMARKET_API_KEY` | Prediction CLOB api key id |
| `POLYMARKET_ADDRESS` | Prediction wallet / signer address |
| `POLYMARKET_API_SECRET` | CLOB HMAC secret (optional until live trading) |
| `POLYMARKET_API_PASSPHRASE` | CLOB passphrase (optional until live trading) |
| `POLYMARKET_BUILDER_KEY` | Builder / perp style key |
| `POLYMARKET_BUILDER_ADDRESS` | Builder wallet |
| `POLYMARKET_BUILDER_SECRET` | Builder secret |

Published apps bind these via Cursor app secrets. Local `.env.local` is gitignored.

## Next increments

1. Full CLOB L2 signing and live order placement behind a kill switch.
2. Postgres for multi-user paper books / copy follows.
3. WebSocket market channel for live books.
4. Custom strategy DSL / uploaded JS strategies.
5. Risk limits, position sizing, and slippage models in paper + backtest.
