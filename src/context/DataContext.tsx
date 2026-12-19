import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  SAMPLE_CALENDAR,
  SAMPLE_COT,
  SAMPLE_NEWS,
  SAMPLE_PAIRS,
  SAMPLE_SENTIMENT,
} from '../data/sampleData';
import type {
  CalendarEvent,
  CotData,
  CotIndicesResult,
  ForexPair,
  NewsItem,
  SeasonalityStat,
  SentimentData,
} from '../types/models';
import { useNotifications } from './NotificationContext';

const COT_EXACT_NAMES: Record<string, string> = {
  'EUR/USD': 'EURO FX - CHICAGO MERCANTILE EXCHANGE',
  'GBP/USD': 'BRITISH POUND - CHICAGO MERCANTILE EXCHANGE',
  'USD/JPY': 'JAPANESE YEN - CHICAGO MERCANTILE EXCHANGE',
  'AUD/USD': 'AUSTRALIAN DOLLAR - CHICAGO MERCANTILE EXCHANGE',
  'USD/CAD': 'CANADIAN DOLLAR - CHICAGO MERCANTILE EXCHANGE',
  'USD/CHF': 'SWISS FRANC - CHICAGO MERCANTILE EXCHANGE',
  'NZD/USD': 'NEW ZEALAND DOLLAR - CHICAGO MERCANTILE EXCHANGE',
  'USD/MXN': 'MEXICAN PESO - CHICAGO MERCANTILE EXCHANGE',
  'USD/ZAR': 'SOUTH AFRICAN RAND - CHICAGO MERCANTILE EXCHANGE',
  'USD/BRL': 'BRAZILIAN REAL - CHICAGO MERCANTILE EXCHANGE',
  'XAU/USD': 'GOLD - COMMODITY EXCHANGE INC.',
  'XAG/USD': 'SILVER - COMMODITY EXCHANGE INC.',
  'WTI OIL': 'WTI FINANCIAL CRUDE OIL - NEW YORK MERCANTILE EXCHANGE',
  WHEAT: 'WHEAT-SRW - CHICAGO BOARD OF TRADE',
  CORN: 'CORN - CHICAGO BOARD OF TRADE',
  PALLADIUM: 'PALLADIUM - NEW YORK MERCANTILE EXCHANGE',
  SOYBEANS: 'SOYBEANS - CHICAGO BOARD OF TRADE',
  SUGAR: 'SUGAR NO. 11 - ICE FUTURES U.S.',
  COFFEE: 'COFFEE C - ICE FUTURES U.S.',
  COCOA: 'COCOA - ICE FUTURES U.S.',
  'LEAN HOGS': 'LEAN HOGS - CHICAGO MERCANTILE EXCHANGE',
  'LIVE CATTLE': 'LIVE CATTLE - CHICAGO MERCANTILE EXCHANGE',
  'ROUGH RICE': 'ROUGH RICE - CHICAGO BOARD OF TRADE',
  LUMBER: 'LUMBER - CHICAGO MERCANTILE EXCHANGE',
};

function yahooSymbolFor(pair: string, category: string): string | null {
  if (category === 'Commodities') {
    const m: Record<string, string> = {
      'XAU/USD': 'GC=F', 'XAG/USD': 'SI=F', PLATINUM: 'PL=F', PALLADIUM: 'PA=F',
      'WTI OIL': 'CL=F', BRENT: 'BZ=F', 'NAT GAS': 'NG=F', COPPER: 'HG=F',
      WHEAT: 'ZW=F', CORN: 'ZC=F', COTTON: 'CT=F', SOYBEANS: 'ZS=F',
      SUGAR: 'SB=F', COFFEE: 'KC=F', COCOA: 'CC=F', OATS: 'ZO=F',
      'LEAN HOGS': 'HE=F', 'LIVE CATTLE': 'LE=F', 'ROUGH RICE': 'ZR=F', LUMBER: 'LBS=F',
    };
    return m[pair] || null;
  }
  if (category === 'Indices') {
    const m: Record<string, string> = {
      'S&P 500': '^GSPC', NASDAQ: '^IXIC', 'DOW JONES': '^DJI', 'FTSE 100': '^FTSE',
      'DAX 40': '^GDAXI', NIKKEI: '^N225', 'CAC 40': '^FCHI', 'HANG SENG': '^HSI',
      'ASX 200': '^AXJO', VIX: '^VIX', KOSPI: '^KS11', SENSEX: '^BSESN',
      BOVESPA: '^BVSP', TSX: '^GSPTSE', 'IBEX 35': '^IBEX', 'FTSE MIB': 'FTSEMIB.MI',
      SMI: '^SSMI', AEX: '^AEX', STI: '^STI', SHANGHAI: '000001.SS',
    };
    return m[pair] || null;
  }
  if (category === 'Futures') {
    const m: Record<string, string> = {
      'ES1! SPX': 'ES=F', 'NQ1! NAS': 'NQ=F', 'GC1! GOLD': 'GC=F', 'CL1! OIL': 'CL=F',
      'ZB1! BOND': 'ZB=F', 'SI1! SILV': 'SI=F', 'HG1! COP': 'HG=F', 'YM1! DOW': 'YM=F',
      'RTY1! RUS': 'RTY=F', '6E1! EUR': '6E=F', '6B1! GBP': '6B=F', '6J1! JPY': '6J=F',
      'ZN1! 10Y': 'ZN=F', 'ZF1! 5Y': 'ZF=F', 'RB1! GAS': 'RB=F', 'HO1! HEAT': 'HO=F',
      'PA1! PALL': 'PA=F', 'PL1! PLAT': 'PL=F', 'NG1! NGAS': 'NG=F', 'ZS1! SOY': 'ZS=F',
    };
    return m[pair] || null;
  }
  if (category === 'Stocks') return pair;
  if (category === 'Forex') {
    const parts = pair.split('/');
    return parts.length === 2 ? `${parts[0]}${parts[1]}=X` : null;
  }
  if (category === 'Crypto') {
    const parts = pair.split('/');
    return parts.length === 2 ? `${parts[0]}-${parts[1]}` : `${pair}-USD`;
  }
  return null;
}

function getPairPrice(rates: Record<string, number>, base: string, quote: string): number {
  if (base === 'USD') return rates[quote] ?? 0;
  if (quote === 'USD') {
    const r = rates[base];
    return r && r !== 0 ? 1 / r : 0;
  }
  const b = rates[base];
  const q = rates[quote];
  if (b && q && b !== 0) return q / b;
  return 0;
}

function indexOf(series: number[], lookback: number): number | null {
  if (series.length < lookback || lookback <= 0) return null;
  const win = series.slice(series.length - lookback);
  const curr = win[win.length - 1];
  const mn = Math.min(...win);
  const mx = Math.max(...win);
  if (mx === mn) return 50;
  return ((curr - mn) / (mx - mn)) * 100;
}

function momentumSentiment(p: ForexPair): number {
  const clamped = Math.max(-2, Math.min(2, p.changePct));
  const bias = 50 - clamped * 8;
  return Math.max(15, Math.min(85, bias));
}

async function fetchJson<T>(url: string): Promise<T | null> {
  try {
    const r = await fetch(url);
    if (!r.ok) return null;
    return (await r.json()) as T;
  } catch {
    return null;
  }
}

interface DataContextValue {
  pairs: ForexPair[];
  news: NewsItem[];
  calendar: CalendarEvent[];
  cotData: CotData[];
  sentiment: SentimentData[];
  isLoading: boolean;
  lastUpdated: Date | null;
  refresh: () => Promise<void>;
  getCotIndices: (pair: string) => Promise<CotIndicesResult | null>;
  getSeasonality: (pair: string, category: string) => Promise<Record<number, SeasonalityStat>>;
}

const DataContext = createContext<DataContextValue>({
  pairs: SAMPLE_PAIRS,
  news: SAMPLE_NEWS,
  calendar: SAMPLE_CALENDAR,
  cotData: SAMPLE_COT,
  sentiment: SAMPLE_SENTIMENT,
  isLoading: false,
  lastUpdated: null,
  refresh: async () => {},
  getCotIndices: async () => null,
  getSeasonality: async () => ({}),
});

export function DataProvider({ children }: { children: React.ReactNode }) {
  const { pushAlert } = useNotifications();
  const [pairs, setPairs] = useState<ForexPair[]>(SAMPLE_PAIRS);
  const [news, setNews] = useState<NewsItem[]>(SAMPLE_NEWS);
  const [calendar, setCalendar] = useState<CalendarEvent[]>(SAMPLE_CALENDAR);
  const [cotData, setCotData] = useState<CotData[]>(SAMPLE_COT);
  const [liveSentiment, setLiveSentiment] = useState<SentimentData[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const prevPricesRef = useRef<Record<string, number>>({});
  const lastActualRef = useRef<Record<string, string>>({});

  const fetchForex = useCallback(async () => {
    const res = await fetchJson<{ rates: Record<string, number> }>('/api/forex');
    if (!res?.rates || Object.keys(res.rates).length === 0) return;
    setPairs((prev) =>
      prev.map((p) => {
        if (p.category !== 'Forex') return p;
        const parts = p.pair.split('/');
        if (parts.length !== 2) return p;
        const np = getPairPrice(res.rates, parts[0], parts[1]);
        if (np <= 0) return p;
        const old = prevPricesRef.current[p.pair] ?? p.price;
        const change = np - old;
        const changePct = old > 0 ? (change / old) * 100 : 0;
        return {
          ...p,
          price: np,
          change,
          changePct,
          isUp: change >= 0,
          spark: [...p.spark.slice(1), np],
        };
      })
    );
  }, []);

  const fetchCrypto = useCallback(async () => {
    const res = await fetchJson<Record<string, { price: number; change: number; changePct: number; sparkline?: number[] }>>('/api/crypto');
    if (!res || Object.keys(res).length === 0) return;
    setPairs((prev) =>
      prev.map((p) => {
        if (p.category !== 'Crypto') return p;
        const d = res[p.pair];
        if (!d) return p;
        return {
          ...p,
          price: d.price,
          change: d.change,
          changePct: d.changePct,
          isUp: d.changePct >= 0,
          spark: d.sparkline && d.sparkline.length ? d.sparkline.slice(-10) : [...p.spark.slice(1), d.price],
        };
      })
    );
  }, []);

  const fetchMarketCategory = useCallback(async (category: 'Indices' | 'Commodities' | 'Futures') => {
    const res = await fetchJson<Record<string, { price: number; change: number; changePct: number; spark?: number[] }>>(
      `/api/markets/${category.toLowerCase()}`
    );
    if (!res || Object.keys(res).length === 0) return;
    setPairs((prev) =>
      prev.map((p) => {
        if (p.category !== category) return p;
        const d = res[p.pair];
        if (!d) return p;
        return {
          ...p,
          price: d.price,
          change: d.change,
          changePct: d.changePct,
          isUp: d.changePct >= 0,
          spark: d.spark && d.spark.length ? d.spark.slice(-10) : [...p.spark.slice(1), d.price],
        };
      })
    );
  }, []);

  const fetchNews = useCallback(async () => {
    const res = await fetchJson<NewsItem[]>('/api/news');
    if (res && res.length > 0) setNews(res);
  }, []);

  const fetchCot = useCallback(async () => {
    const res = await fetchJson<CotData[]>('/api/cot');
    if (res && res.length > 0) {
      const liveCats = new Set(['Forex', 'Commodities', 'Indices']);
      const fallback = SAMPLE_COT.filter((c) => !liveCats.has(c.category));
      setCotData([...res, ...fallback]);
    }
  }, []);

  const fetchCalendar = useCallback(async () => {
    const res = await fetchJson<{ source: string; events: CalendarEvent[] }>('/api/calendar');
    if (res?.events && res.events.length > 0) {
      const watched = new Set(['Consumer Price Index (CPI)', 'Non-Farm Payrolls (NFP)', 'FOMC Rate Decision']);
      for (const e of res.events) {
        if (e.actual) {
          const prevSeen = lastActualRef.current[e.event];
          if (prevSeen && prevSeen !== e.actual) {
            const verdict = e.isBetter === true ? 'Higher than prior' : e.isBetter === false ? 'Lower than prior' : 'Updated';
            pushAlert(`${e.event} released`, `Actual: ${e.actual} (prev: ${e.previous}) — ${verdict}`);
          }
          lastActualRef.current[e.event] = e.actual;
        }
      }
      const other = SAMPLE_CALENDAR.filter((e) => !watched.has(e.event));
      setCalendar([...res.events, ...other]);
    }
  }, [pushAlert]);

  const fetchSentiment = useCallback(async () => {
    const res = await fetchJson<{ source: string; data: SentimentData[] }>('/api/sentiment');
    if (res?.data && res.data.length > 0) setLiveSentiment(res.data);
  }, []);

  const refresh = useCallback(async () => {
    setIsLoading(true);
    for (const p of pairs) prevPricesRef.current[p.pair] = p.price;
    await Promise.allSettled([
      fetchForex(),
      fetchCrypto(),
      fetchMarketCategory('Indices'),
      fetchMarketCategory('Commodities'),
      fetchMarketCategory('Futures'),
      fetchNews(),
      fetchCot(),
      fetchCalendar(),
      fetchSentiment(),
    ]);
    setLastUpdated(new Date());
    setIsLoading(false);
  }, [pairs, fetchForex, fetchCrypto, fetchMarketCategory, fetchNews, fetchCot, fetchCalendar, fetchSentiment]);

  const initializedRef = useRef(false);
  useEffect(() => {
    if (initializedRef.current) return;
    initializedRef.current = true;
    for (const p of SAMPLE_PAIRS) prevPricesRef.current[p.pair] = p.price;
    refresh();

    const priceTimer = setInterval(() => {
      fetchForex();
      fetchCrypto();
    }, 60_000);
    const newsTimer = setInterval(fetchNews, 5 * 60_000);
    const calTimer = setInterval(fetchCalendar, 15 * 60_000);
    const sentTimer = setInterval(fetchSentiment, 20 * 60_000);
    const cotTimer = setInterval(fetchCot, 30 * 60_000);

    return () => {
      clearInterval(priceTimer);
      clearInterval(newsTimer);
      clearInterval(calTimer);
      clearInterval(sentTimer);
      clearInterval(cotTimer);
    };
  }, [refresh, fetchForex, fetchCrypto, fetchNews, fetchCalendar, fetchSentiment, fetchCot]);

  const sentiment = useMemo<SentimentData[]>(() => {
    const cotMap = new Map(cotData.map((c) => [c.pair, c]));
    const liveMap = new Map(liveSentiment.map((s) => [s.pair.replace(/\//g, '').toUpperCase(), s]));

    return pairs.map((p) => {
      const live = liveMap.get(p.pair.replace(/\//g, '').toUpperCase());
      if (live) {
        return {
          pair: p.pair,
          longPct: live.longPct,
          shortPct: live.shortPct,
          source: 'Myfxbook',
          category: p.category,
        };
      }
      const c = cotMap.get(p.pair);
      if (c) {
        const totalLong = c.nonCommercialLong + c.commercialLong + c.smallTraderLong;
        const totalShort = c.nonCommercialShort + c.commercialShort + c.smallTraderShort;
        const total = totalLong + totalShort;
        if (total > 0) {
          const longPct = (totalLong / total) * 100;
          return { pair: p.pair, longPct, shortPct: 100 - longPct, source: 'CFTC COT', category: p.category };
        }
      }
      const longPct = momentumSentiment(p);
      return { pair: p.pair, longPct, shortPct: 100 - longPct, source: 'Momentum', category: p.category };
    });
  }, [pairs, cotData, liveSentiment]);

  const getCotIndices = useCallback(async (pair: string): Promise<CotIndicesResult | null> => {
    const exactName = COT_EXACT_NAMES[pair];
    if (!exactName) return null;
    const raw = await fetchJson<Array<Record<string, string | number>>>(
      `/api/cot/history?name=${encodeURIComponent(exactName)}`
    );
    if (!raw || raw.length < 27) return null;

    const pi = (v: unknown) => parseInt(String(v ?? '0').replace(/,/g, ''), 10) || 0;
    const chrono = [...raw].reverse();
    const ncNet: number[] = [];
    const commNet: number[] = [];
    const dates: string[] = [];
    for (const item of chrono) {
      ncNet.push(pi(item.noncomm_positions_long_all) - pi(item.noncomm_positions_short_all));
      commNet.push(pi(item.comm_positions_long_all) - pi(item.comm_positions_short_all));
      dates.push(String(item.report_date_as_yyyy_mm_dd ?? '').slice(0, 10));
    }

    const longLookback = Math.min(ncNet.length, 156);
    const cotIndex = indexOf(ncNet, longLookback);
    const cotRsi26 = indexOf(ncNet, 26);
    const cotRsi52 = indexOf(ncNet, 52);
    const wilcoIndex = indexOf(commNet, longLookback);

    let divergence = 'Neutral';
    if (cotIndex !== null && wilcoIndex !== null) {
      if (cotIndex > 80 && wilcoIndex < 20) divergence = 'Extreme divergence — historically a TOP zone';
      else if (cotIndex < 20 && wilcoIndex > 80) divergence = 'Extreme divergence — historically a BOTTOM zone';
      else if (Math.abs(cotIndex - wilcoIndex) < 15 && cotIndex > 35 && cotIndex < 65) {
        divergence = 'Convergence — historically a reversal watch zone';
      }
    }

    const history = [];
    for (let i = 27; i < ncNet.length; i++) {
      const w = ncNet.slice(0, i + 1);
      const wc = commNet.slice(0, i + 1);
      const lb = Math.min(w.length, 156);
      const idxLong = indexOf(w, lb);
      const idx26 = indexOf(w, 26);
      const idxWilco = indexOf(wc, lb);
      if (idxLong !== null && idx26 !== null) {
        history.push({ date: dates[i], cotIndex: idxLong, cotRsi26: idx26, wilcoIndex: idxWilco });
      }
    }

    return {
      cotIndex,
      cotRsi26,
      cotRsi52,
      wilcoIndex,
      divergence,
      weeksOfData: ncNet.length,
      history,
    };
  }, []);

  const getSeasonality = useCallback(async (pair: string, category: string) => {
    const symbol = yahooSymbolFor(pair, category);
    if (!symbol) return {};
    const history = await fetchJson<Array<{ date: string; close: number }>>(
      `/api/yahoo/history/${encodeURIComponent(symbol)}`
    );
    if (!history || history.length < 13) return {};

    const byMonth: Record<number, number[]> = {};
    for (let i = 1; i < history.length; i++) {
      const prev = history[i - 1].close;
      const curr = history[i].close;
      if (prev <= 0) continue;
      const pct = ((curr - prev) / prev) * 100;
      const month = new Date(history[i].date).getUTCMonth() + 1;
      if (!byMonth[month]) byMonth[month] = [];
      byMonth[month].push(pct);
    }

    const out: Record<number, SeasonalityStat> = {};
    for (const [mStr, list] of Object.entries(byMonth)) {
      const m = Number(mStr);
      const avg = list.reduce((a, b) => a + b, 0) / list.length;
      const positive = list.filter((v) => v > 0).length;
      out[m] = { avg, positive, total: list.length };
    }
    return out;
  }, []);

  return (
    <DataContext.Provider
      value={{
        pairs,
        news,
        calendar,
        cotData,
        sentiment,
        isLoading,
        lastUpdated,
        refresh,
        getCotIndices,
        getSeasonality,
      }}
    >
      {children}
    </DataContext.Provider>
  );
}

export function useData() {
  return useContext(DataContext);
}
