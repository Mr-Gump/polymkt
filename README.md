# Polymarket

A Polymarket-style prediction market client: browse events, view order books and charts, manage portfolio, and place CLOB orders with your API credentials.

## Quick start

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Features

| Route | What it does |
| --- | --- |
| `/` | Featured + all markets (search, categories, sort) |
| `/event/[slug]` | Market detail, chart, order book, Buy/Sell panel |
| `/portfolio` | Positions, open orders, recent activity |

Market data uses public Gamma / CLOB / Data APIs. Live trading uses CLOB L2 credentials plus `POLYMARKET_PRIVATE_KEY` for order signing.
