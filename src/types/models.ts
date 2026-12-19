export type MarketCategory =
  | 'Forex'
  | 'Indices'
  | 'Stocks'
  | 'Crypto'
  | 'Commodities'
  | 'Futures';

export interface ForexPair {
  pair: string;
  flag: string;
  price: number;
  change: number;
  changePct: number;
  isUp: boolean;
  spark: number[];
  category: MarketCategory | string;
}

export interface NewsItem {
  source: string;
  title: string;
  timeAgo: string;
  sentiment: 'bullish' | 'bearish' | 'neutral' | string;
  pairs: string[];
  url: string;
  category: MarketCategory | string;
}

export interface CalendarEvent {
  time: string;
  currency: string;
  event: string;
  impact: 'HIGH' | 'MED' | 'LOW' | string;
  actual: string;
  forecast: string;
  previous: string;
  isBetter?: boolean | null;
  category: MarketCategory | string;
}

export interface CotData {
  pair: string;
  nonCommercialLong: number;
  nonCommercialShort: number;
  commercialLong: number;
  commercialShort: number;
  smallTraderLong: number;
  smallTraderShort: number;
  openInterest: number;
  weekEnding: string;
  category: MarketCategory | string;
}

export interface SentimentData {
  pair: string;
  longPct: number;
  shortPct: number;
  source: string;
  category: MarketCategory | string;
}

export interface CotHistoryPoint {
  date: string;
  cotIndex: number;
  cotRsi26: number;
  wilcoIndex: number | null;
}

export interface CotIndicesResult {
  cotIndex: number | null;
  cotRsi26: number | null;
  cotRsi52: number | null;
  wilcoIndex: number | null;
  divergence: string;
  weeksOfData: number;
  history: CotHistoryPoint[];
}

export interface SeasonalityStat {
  avg: number;
  positive: number;
  total: number;
}
