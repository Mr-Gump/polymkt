export type GammaMarket = {
  id: string;
  question: string;
  conditionId: string;
  slug: string;
  description?: string;
  outcomes?: string;
  outcomePrices?: string;
  clobTokenIds?: string;
  volume?: string;
  volumeNum?: number;
  volume24hr?: number;
  liquidity?: string;
  liquidityNum?: number;
  endDate?: string;
  startDate?: string;
  image?: string;
  icon?: string;
  active?: boolean;
  closed?: boolean;
  new?: boolean;
  featured?: boolean;
  bestBid?: number;
  bestAsk?: number;
  lastTradePrice?: number;
  spread?: number;
  oneDayPriceChange?: number;
  groupItemTitle?: string;
  events?: Array<{ id: string; title: string; slug: string }>;
};

export type OrderLevel = { price: string; size: string };

export type OrderBook = {
  market: string;
  asset_id: string;
  timestamp: string;
  bids: OrderLevel[];
  asks: OrderLevel[];
  min_order_size: string;
  tick_size: string;
  neg_risk: boolean;
  last_trade_price: string;
};

export type PricePoint = { t: number; p: number };

export type LeaderboardEntry = {
  rank: number;
  user_id: string;
  pnl: number;
  volume: number;
  user_name?: string;
  profile_image?: string;
  x_username?: string;
  verified?: boolean;
};

export type Position = {
  proxy_wallet?: string;
  token_id?: string;
  asset?: string;
  condition_id?: string;
  title?: string;
  slug?: string;
  outcome?: string;
  size?: number;
  current_size?: number;
  avg_price?: number;
  cur_price?: number;
  current_price?: number;
  current_value?: number;
  cash_pnl?: number;
  unrealized_pnl?: number;
  total_pnl?: number;
  percent_pnl?: number;
  realized_pnl?: number;
  total_bought?: number;
  status?: string;
  end_date?: string;
  icon?: string;
};

export type ActivityItem = {
  proxy_wallet?: string;
  timestamp?: number;
  condition_id?: string;
  type?: string;
  size?: number;
  usdc_size?: number;
  price?: number;
  side?: string;
  title?: string;
  slug?: string;
  outcome?: string;
  transaction_hash?: string;
  token_id?: string;
  asset?: string;
};
