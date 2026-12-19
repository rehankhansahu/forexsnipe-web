import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load server/.env if present (never commit server/.env)
const envPath = path.join(__dirname, '.env');
if (fs.existsSync(envPath)) {
  dotenv.config({ path: envPath });
}

const app = express();
app.use(cors());
app.use(express.json());

const PORT = Number(process.env.PORT || 3001);

// Read secrets exclusively from environment variables
const KEYS = {
  fred: process.env.FRED_API_KEY || '',
  finnhub: process.env.FINNHUB_KEY || '',
  newsApi: process.env.NEWS_API_KEY || '',
  mediastack: process.env.MEDIASTACK_KEY || '',
  tiingo: process.env.TIINGO_KEY || '',
  fixer: process.env.FIXER_KEY || '',
  currencyFreaks: process.env.CURRENCY_FREAKS_KEY || '',
  goldApi: process.env.GOLD_API_KEY || '',
  myfxbookEmail: process.env.MYFXBOOK_EMAIL || '',
  myfxbookPassword: process.env.MYFXBOOK_PASSWORD || '',
};

const HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0.0.0 Safari/537.36',
  Accept: 'application/json, text/xml, application/xml, */*',
};

// Simple in-memory TTL cache
const cache = new Map();
function getCached(key) {
  const entry = cache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) return null;
  return entry.value;
}
function setCached(key, value, ttlMs) {
  cache.set(key, { value, expiresAt: Date.now() + ttlMs });
  return value;
}

async function fetchWithTimeout(url, options = {}, timeoutMs = 15000) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    return await fetch(url, {
      ...options,
      headers: { ...HEADERS, ...(options.headers || {}) },
      signal: ctrl.signal,
    });
  } finally {
    clearTimeout(timer);
  }
}

function decodeHtml(s = '') {
  return s
    .replace(/&#039;/g, "'")
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&#x2019;/g, '\u2019')
    .replace(/&#x2018;/g, '\u2018')
    .replace(/&#8217;/g, '\u2019')
    .replace(/&#8216;/g, '\u2018')
    .replace(/&quot;/g, '"')
    .replace(/&#034;/g, '"')
    .replace(/&nbsp;/g, ' ')
    .replace(/&mdash;/g, '\u2014')
    .replace(/&ndash;/g, '\u2013')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');
}

// ═══ HEALTH ═══
app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    timestamp: new Date().toISOString(),
    configuredKeys: {
      fred: Boolean(KEYS.fred),
      currencyFreaks: Boolean(KEYS.currencyFreaks),
      goldApi: Boolean(KEYS.goldApi),
      tiingo: Boolean(KEYS.tiingo),
      finnhub: Boolean(KEYS.finnhub),
      myfxbook: Boolean(KEYS.myfxbookEmail && KEYS.myfxbookPassword),
    },
  });
});

// ═══ FOREX ═══
async function loadForexRates() {
  const cached = getCached('forex');
  if (cached) return cached;

  if (KEYS.currencyFreaks) {
    try {
      const r = await fetchWithTimeout(`https://api.currencyfreaks.com/v2.0/rates/latest?apikey=${encodeURIComponent(KEYS.currencyFreaks)}`);
      if (r.ok) {
        const d = await r.json();
        if (d.rates) {
          const out = {};
          for (const [k, v] of Object.entries(d.rates)) out[k] = parseFloat(v) || 0;
          return setCached('forex', { source: 'currencyfreaks', rates: out }, 60_000);
        }
      }
    } catch {}
  }

  try {
    const r = await fetchWithTimeout('https://api.frankfurter.app/latest?from=USD');
    if (r.ok) {
      const d = await r.json();
      if (d.rates) {
        return setCached('forex', { source: 'frankfurter', rates: { ...d.rates, USD: 1.0 } }, 60_000);
      }
    }
  } catch {}

  try {
    const r = await fetchWithTimeout('https://open.er-api.com/v6/latest/USD');
    if (r.ok) {
      const d = await r.json();
      if (d.rates) {
        return setCached('forex', { source: 'open.er-api', rates: d.rates }, 60_000);
      }
    }
  } catch {}

  return { source: 'none', rates: {} };
}

app.get('/api/forex', async (_req, res) => {
  res.json(await loadForexRates());
});

// ═══ CRYPTO (Binance) ═══
const BINANCE_PAIRS = {
  'BTC/USD': 'BTCUSDT', 'ETH/USD': 'ETHUSDT', 'BNB/USD': 'BNBUSDT',
  'SOL/USD': 'SOLUSDT', 'XRP/USD': 'XRPUSDT', 'ADA/USD': 'ADAUSDT',
  DOGE: 'DOGEUSDT', AVAX: 'AVAXUSDT', LINK: 'LINKUSDT', DOT: 'DOTUSDT',
  MATIC: 'MATICUSDT', LTC: 'LTCUSDT', TRX: 'TRXUSDT', SHIB: 'SHIBUSDT',
  ATOM: 'ATOMUSDT', UNI: 'UNIUSDT', XLM: 'XLMUSDT', ETC: 'ETCUSDT',
  FIL: 'FILUSDT', APT: 'APTUSDT', ARB: 'ARBUSDT', OP: 'OPUSDT',
  NEAR: 'NEARUSDT', ICP: 'ICPUSDT', HBAR: 'HBARUSDT', VET: 'VETUSDT',
  ALGO: 'ALGOUSDT', SAND: 'SANDUSDT', MANA: 'MANAUSDT', AAVE: 'AAVEUSDT',
};

app.get('/api/crypto', async (_req, res) => {
  const cached = getCached('crypto');
  if (cached) return res.json(cached);

  const result = {};
  try {
    const syms = JSON.stringify(Object.values(BINANCE_PAIRS));
    const r = await fetchWithTimeout(`https://api.binance.com/api/v3/ticker/24hr?symbols=${encodeURIComponent(syms)}`, {}, 10_000);
    if (r.ok) {
      const list = await r.json();
      const bySym = new Map(list.map((it) => [it.symbol, it]));
      for (const [pair, sym] of Object.entries(BINANCE_PAIRS)) {
        const d = bySym.get(sym);
        if (!d) continue;
        result[pair] = {
          price: parseFloat(d.lastPrice) || 0,
          changePct: parseFloat(d.priceChangePercent) || 0,
          change: parseFloat(d.priceChange) || 0,
          sparkline: [],
        };
      }
      return res.json(setCached('crypto', result, 30_000));
    }
  } catch {}
  res.json(result);
});

// ═══ YAHOO FINANCE PROXY ═══
async function fetchYahooQuote(symbol) {
  const key = `yq:${symbol}`;
  const cached = getCached(key);
  if (cached) return cached;

  const bases = [
    'https://query1.finance.yahoo.com/v8/finance/chart',
    'https://query2.finance.yahoo.com/v8/finance/chart',
  ];
  for (const base of bases) {
    try {
      const r = await fetchWithTimeout(`${base}/${encodeURIComponent(symbol)}?interval=1d&range=5d`, {}, 12_000);
      if (r.ok) {
        const json = await r.json();
        const res0 = json?.chart?.result?.[0];
        if (res0) {
          const meta = res0.meta || {};
          const price = Number(meta.regularMarketPrice || 0);
          const prev = Number(meta.chartPreviousClose || 0);
          const change = price - prev;
          const changePct = prev > 0 ? (change / prev) * 100 : 0;
          const closes = (res0.indicators?.quote?.[0]?.close || []).filter((v) => v != null).map(Number);
          const spark = closes.length > 10 ? closes.slice(-10) : closes;
          return setCached(key, { price, change, changePct, spark }, 60_000);
        }
      }
    } catch {}
  }
  return null;
}

const MARKET_MAPS = {
  indices: {
    'S&P 500': '^GSPC', NASDAQ: '^IXIC', 'DOW JONES': '^DJI', 'FTSE 100': '^FTSE',
    'DAX 40': '^GDAXI', NIKKEI: '^N225', 'CAC 40': '^FCHI', 'HANG SENG': '^HSI',
    'ASX 200': '^AXJO', VIX: '^VIX', KOSPI: '^KS11', SENSEX: '^BSESN',
    BOVESPA: '^BVSP', TSX: '^GSPTSE', 'IBEX 35': '^IBEX', 'FTSE MIB': 'FTSEMIB.MI',
    SMI: '^SSMI', AEX: '^AEX', STI: '^STI', SHANGHAI: '000001.SS',
  },
  commodities: {
    'XAU/USD': 'GC=F', 'XAG/USD': 'SI=F', PLATINUM: 'PL=F',
    'WTI OIL': 'CL=F', BRENT: 'BZ=F', 'NAT GAS': 'NG=F',
    COPPER: 'HG=F', WHEAT: 'ZW=F', CORN: 'ZC=F', COTTON: 'CT=F',
    PALLADIUM: 'PA=F', SOYBEANS: 'ZS=F', SUGAR: 'SB=F', COFFEE: 'KC=F',
    COCOA: 'CC=F', OATS: 'ZO=F', 'LEAN HOGS': 'HE=F', 'LIVE CATTLE': 'LE=F',
    'ROUGH RICE': 'ZR=F', LUMBER: 'LBS=F',
  },
  futures: {
    'ES1! SPX': 'ES=F', 'NQ1! NAS': 'NQ=F', 'GC1! GOLD': 'GC=F', 'CL1! OIL': 'CL=F',
    'ZB1! BOND': 'ZB=F', 'SI1! SILV': 'SI=F', 'HG1! COP': 'HG=F', 'YM1! DOW': 'YM=F',
    'RTY1! RUS': 'RTY=F', '6E1! EUR': '6E=F', '6B1! GBP': '6B=F', '6J1! JPY': '6J=F',
    'ZN1! 10Y': 'ZN=F', 'ZF1! 5Y': 'ZF=F', 'RB1! GAS': 'RB=F', 'HO1! HEAT': 'HO=F',
    'PA1! PALL': 'PA=F', 'PL1! PLAT': 'PL=F', 'NG1! NGAS': 'NG=F', 'ZS1! SOY': 'ZS=F',
  },
};

app.get('/api/markets/:category', async (req, res) => {
  const cat = req.params.category;
  const map = MARKET_MAPS[cat];
  if (!map) return res.status(404).json({ error: 'Unknown category' });

  const cached = getCached(`mkt:${cat}`);
  if (cached) return res.json(cached);

  const out = {};
  const entries = Object.entries(map);
  await Promise.allSettled(
    entries.map(async ([name, sym]) => {
      const q = await fetchYahooQuote(sym);
      if (q) out[name] = q;
    })
  );
  res.json(setCached(`mkt:${cat}`, out, 60_000));
});

app.get('/api/yahoo/history/:symbol', async (req, res) => {
  const symbol = req.params.symbol;
  const key = `yh:${symbol}`;
  const cached = getCached(key);
  if (cached) return res.json(cached);

  const bases = [
    'https://query1.finance.yahoo.com/v8/finance/chart',
    'https://query2.finance.yahoo.com/v8/finance/chart',
  ];
  for (const base of bases) {
    try {
      const r = await fetchWithTimeout(`${base}/${encodeURIComponent(symbol)}?interval=1mo&range=15y`, {}, 18_000);
      if (r.ok) {
        const json = await r.json();
        const res0 = json?.chart?.result?.[0];
        const timestamps = res0?.timestamp || [];
        const closes = res0?.indicators?.quote?.[0]?.close || [];
        const out = [];
        for (let i = 0; i < timestamps.length; i++) {
          if (closes[i] == null) continue;
          out.push({ date: new Date(timestamps[i] * 1000).toISOString(), close: Number(closes[i]) });
        }
        return res.json(setCached(key, out, 3600_000));
      }
    } catch {}
  }
  res.json([]);
});

// ═══ CFTC COT ═══
const CFTC_BASE = 'https://publicreporting.cftc.gov/resource/6dca-aqww.json';

async function fetchCftc(where, limit = 40) {
  const url = `${CFTC_BASE}?$where=${encodeURIComponent(where)}&$limit=${limit}&$order=report_date_as_yyyy_mm_dd DESC`;
  const r = await fetchWithTimeout(url, {}, 18_000);
  if (!r.ok) return [];
  return await r.json();
}

function parseCot(raw, category, nameMap) {
  const result = [];
  const seen = new Set();
  for (const item of raw) {
    const name = String(item.market_and_exchange_names || '').toUpperCase();
    if (name.includes('XRATE')) continue;
    if (['MICRO', 'PAX', 'PERP', 'COINBASE', 'MINI', 'ICE FUTURES EUROPE', '1ST LINE'].some((x) => name.includes(x))) continue;
    let pair = null;
    for (const [k, v] of Object.entries(nameMap)) {
      if (name.includes(k.toUpperCase()) && !pair) pair = v;
    }
    if (!pair || seen.has(pair)) continue;
    seen.add(pair);
    const pi = (v) => parseInt(String(v ?? '0').replace(/,/g, ''), 10) || 0;
    result.push({
      pair,
      nonCommercialLong: pi(item.noncomm_positions_long_all),
      nonCommercialShort: pi(item.noncomm_positions_short_all),
      commercialLong: pi(item.comm_positions_long_all),
      commercialShort: pi(item.comm_positions_short_all),
      smallTraderLong: pi(item.nonrept_positions_long_all),
      smallTraderShort: pi(item.nonrept_positions_short_all),
      openInterest: pi(item.open_interest_all),
      weekEnding: String(item.report_date_as_yyyy_mm_dd || '').slice(0, 10),
      category,
    });
  }
  return result;
}

async function loadCot() {
  const cached = getCached('cot');
  if (cached) return cached;

  try {
    const [fx, comm, idx, stk, cry, fut] = await Promise.all([
      fetchCftc("market_and_exchange_names like '%EURO FX%' OR market_and_exchange_names like '%BRITISH POUND%' OR market_and_exchange_names like '%JAPANESE YEN%' OR market_and_exchange_names like '%AUSTRALIAN DOLLAR%' OR market_and_exchange_names like '%CANADIAN DOLLAR%' OR market_and_exchange_names like '%SWISS FRANC%' OR market_and_exchange_names like '%NEW ZEALAND DOLLAR%' OR market_and_exchange_names like '%MEXICAN PESO%' OR market_and_exchange_names like '%SOUTH AFRICAN RAND%' OR market_and_exchange_names like '%BRAZILIAN REAL%' OR market_and_exchange_names like '%INDIAN RUPEE%'", 30),
      fetchCftc("market_and_exchange_names like '%GOLD%' OR market_and_exchange_names like '%SILVER%' OR market_and_exchange_names like '%CRUDE OIL%' OR market_and_exchange_names like '%WHEAT%' OR market_and_exchange_names like '%CORN%' OR market_and_exchange_names like '%PALLADIUM%' OR market_and_exchange_names like '%SOYBEAN%' OR market_and_exchange_names like '%SUGAR%' OR market_and_exchange_names like '%COFFEE%' OR market_and_exchange_names like '%COCOA%' OR market_and_exchange_names like '%OATS%' OR market_and_exchange_names like '%LEAN HOGS%' OR market_and_exchange_names like '%LIVE CATTLE%' OR market_and_exchange_names like '%ROUGH RICE%' OR market_and_exchange_names like '%LUMBER%'", 40),
      fetchCftc("market_and_exchange_names like '%S&P 500%' OR market_and_exchange_names like '%NASDAQ%' OR market_and_exchange_names like '%DOW JONES%' OR market_and_exchange_names like '%NIKKEI%'", 40),
      fetchCftc("market_and_exchange_names like '%S&P 500 STOCK INDEX%' OR market_and_exchange_names like '%NASDAQ-100 STOCK INDEX%' OR market_and_exchange_names like '%RUSSELL 2000%'", 30),
      fetchCftc("market_and_exchange_names like '%BITCOIN%' OR market_and_exchange_names like '%ETHER%'", 20),
      fetchCftc("market_and_exchange_names like '%WHEAT-SRW%' OR market_and_exchange_names like '%CORN%' OR market_and_exchange_names like '%SOYBEANS%'", 30),
    ]);

    const list = [
      ...parseCot(fx, 'Forex', {
        'EURO FX': 'EUR/USD', 'BRITISH POUND': 'GBP/USD', 'JAPANESE YEN': 'USD/JPY',
        'AUSTRALIAN DOLLAR': 'AUD/USD', 'CANADIAN DOLLAR': 'USD/CAD', 'SWISS FRANC': 'USD/CHF',
        'NEW ZEALAND DOLLAR': 'NZD/USD', 'MEXICAN PESO': 'USD/MXN', 'SOUTH AFRICAN RAND': 'USD/ZAR',
        'BRAZILIAN REAL': 'USD/BRL', 'INDIAN RUPEE': 'USD/INR',
      }),
      ...parseCot(comm, 'Commodities', {
        GOLD: 'XAU/USD', SILVER: 'XAG/USD', 'WTI FINANCIAL CRUDE OIL': 'WTI OIL',
        'WHEAT-SRW': 'WHEAT', CORN: 'CORN', PALLADIUM: 'PALLADIUM', SOYBEAN: 'SOYBEANS',
        SUGAR: 'SUGAR', COFFEE: 'COFFEE', COCOA: 'COCOA', OATS: 'OATS',
        'LEAN HOGS': 'LEAN HOGS', 'LIVE CATTLE': 'LIVE CATTLE', 'ROUGH RICE': 'ROUGH RICE', LUMBER: 'LUMBER',
      }),
      ...parseCot(idx, 'Indices', {
        'S&P 500': 'S&P 500', NASDAQ: 'NASDAQ', 'DOW JONES': 'DOW JONES', NIKKEI: 'NIKKEI',
      }),
      ...parseCot(stk, 'Stocks', {
        'S&P 500 STOCK INDEX': 'SPY ETF', 'NASDAQ-100 STOCK INDEX': 'QQQ ETF', 'RUSSELL 2000': 'IWM ETF',
      }),
      ...parseCot(cry, 'Crypto', {
        BITCOIN: 'BTC/USD', 'ETHER CASH SETTLED': 'ETH/USD',
      }),
      ...parseCot(fut, 'Futures', {
        'WHEAT-SRW': 'WHEAT', CORN: 'CORN', SOYBEANS: 'SOYBEANS',
      }),
    ];
    return setCached('cot', list, 30 * 60_000);
  } catch {
    return [];
  }
}

app.get('/api/cot', async (_req, res) => {
  res.json(await loadCot());
});

app.get('/api/cot/history', async (req, res) => {
  const name = String(req.query.name || '').trim();
  if (!name) return res.json([]);
  const key = `coth:${name}`;
  const cached = getCached(key);
  if (cached) return res.json(cached);

  try {
    const rows = await fetchCftc(`market_and_exchange_names = '${name.replace(/'/g, "''")}'`, 160);
    return res.json(setCached(key, rows, 30 * 60_000));
  } catch {
    return res.json([]);
  }
});

// ═══ FRED ECONOMIC CALENDAR ═══
const FOMC_DATES_2026 = [
  '2026-01-28', '2026-03-18', '2026-04-29', '2026-06-17',
  '2026-07-29', '2026-09-16', '2026-10-28', '2026-12-09',
];

async function getFredReleaseDates(releaseId) {
  if (!KEYS.fred) return [];
  try {
    const today = new Date().toISOString().slice(0, 10);
    const url = `https://api.stlouisfed.org/fred/release/dates?release_id=${releaseId}&api_key=${encodeURIComponent(KEYS.fred)}&file_type=json&include_release_dates_with_no_data=true&sort_order=asc&realtime_start=${today}&limit=3`;
    const r = await fetchWithTimeout(url, {}, 12_000);
    if (!r.ok) return [];
    const d = await r.json();
    return d.release_dates || [];
  } catch {
    return [];
  }
}

async function getFredObservations(seriesId) {
  if (!KEYS.fred) return [];
  try {
    const url = `https://api.stlouisfed.org/fred/series/observations?series_id=${seriesId}&api_key=${encodeURIComponent(KEYS.fred)}&file_type=json&sort_order=desc&limit=2`;
    const r = await fetchWithTimeout(url, {}, 12_000);
    if (!r.ok) return [];
    const d = await r.json();
    return d.observations || [];
  } catch {
    return [];
  }
}

app.get('/api/calendar', async (_req, res) => {
  const cached = getCached('calendar');
  if (cached) return res.json(cached);

  const events = [];
  if (KEYS.fred) {
    const [cpiDates, cpiObs, nfpDates, nfpObs, fedObs] = await Promise.all([
      getFredReleaseDates(10),
      getFredObservations('CPIAUCSL'),
      getFredReleaseDates(50),
      getFredObservations('PAYEMS'),
      getFredObservations('FEDFUNDS'),
    ]);

    if (cpiDates.length && cpiObs.length >= 2) {
      const latest = parseFloat(cpiObs[0].value) || 0;
      const prev = parseFloat(cpiObs[1].value) || 0;
      events.push({
        time: `${cpiDates[0].date} 08:30 ET`,
        currency: 'USD',
        event: 'Consumer Price Index (CPI)',
        impact: 'HIGH',
        actual: String(cpiObs[0].value),
        forecast: '',
        previous: String(cpiObs[1].value),
        isBetter: latest >= prev,
        category: 'Forex',
      });
    }

    if (nfpDates.length && nfpObs.length >= 2) {
      const latest = parseFloat(nfpObs[0].value) || 0;
      const prev = parseFloat(nfpObs[1].value) || 0;
      events.push({
        time: `${nfpDates[0].date} 08:30 ET`,
        currency: 'USD',
        event: 'Non-Farm Payrolls (NFP)',
        impact: 'HIGH',
        actual: String(nfpObs[0].value),
        forecast: '',
        previous: String(nfpObs[1].value),
        isBetter: latest >= prev,
        category: 'Forex',
      });
    }

    const now = Date.now() - 86_400_000;
    const nextFomc = FOMC_DATES_2026.find((d) => new Date(d).getTime() > now) || '';
    if (nextFomc) {
      events.push({
        time: `${nextFomc} 14:00 ET`,
        currency: 'USD',
        event: 'FOMC Rate Decision',
        impact: 'HIGH',
        actual: fedObs.length >= 2 ? String(fedObs[0].value) : '',
        forecast: '',
        previous: fedObs.length >= 2 ? String(fedObs[1].value) : '',
        isBetter: null,
        category: 'Forex',
      });
    }
  }

  res.json(setCached('calendar', { source: KEYS.fred ? 'fred' : 'sample', events }, 15 * 60_000));
});

// ═══ RSS NEWS AGGREGATOR ═══
const RSS_FEEDS = [
  { url: 'https://feeds.bbci.co.uk/news/business/rss.xml', source: 'BBC BUSINESS', category: 'Forex' },
  { url: 'https://www.fxstreet.com/rss/news', source: 'FXSTREET', category: 'Forex' },
  { url: 'https://www.forexlive.com/feed/news', source: 'FOREXLIVE', category: 'Forex' },
  { url: 'https://feeds.content.dowjones.io/public/rss/mw_realtimeheadlines', source: 'MARKETWATCH', category: 'Stocks' },
  { url: 'https://www.nasdaq.com/feed/rssoutbound?category=Stocks', source: 'NASDAQ', category: 'Stocks' },
  { url: 'https://finance.yahoo.com/news/rssindex', source: 'YAHOO FINANCE', category: 'Stocks' },
  { url: 'https://search.cnbc.com/rs/search/combinedcms/view.xml?partnerId=wrss01&id=100003114', source: 'CNBC', category: 'Indices' },
  { url: 'https://search.cnbc.com/rs/search/combinedcms/view.xml?partnerId=wrss01&id=15839135', source: 'CNBC MARKETS', category: 'Indices' },
  { url: 'https://feeds.bbci.co.uk/news/business/market-data/rss.xml', source: 'BBC MARKETS', category: 'Indices' },
  { url: 'https://cointelegraph.com/rss', source: 'COINTELEGRAPH', category: 'Crypto' },
  { url: 'https://coindesk.com/arc/outboundfeeds/rss/', source: 'COINDESK', category: 'Crypto' },
  { url: 'https://www.mining.com/feed/', source: 'MINING.COM', category: 'Commodities' },
  { url: 'https://www.kitco.com/rss/kitconews.rss', source: 'KITCO', category: 'Commodities' },
  { url: 'https://oilprice.com/rss/main', source: 'OILPRICE', category: 'Commodities' },
  { url: 'https://www.kitco.com/rss/kitconews.rss', source: 'KITCO', category: 'Futures' },
  { url: 'https://search.cnbc.com/rs/search/combinedcms/view.xml?partnerId=wrss01&id=100003114', source: 'CNBC', category: 'Futures' },
];

function sentimentOf(title) {
  const s = title.toLowerCase();
  const bull = ['surge', 'rise', 'gain', 'bull', 'beat', 'jump', 'rally', 'soar', 'boost', 'high', 'strong', 'record', 'advance'];
  const bear = ['fall', 'drop', 'bear', 'decline', 'crash', 'plunge', 'slide', 'tumble', 'loss', 'weak', 'cut', 'recession'];
  if (bull.some((w) => s.includes(w))) return 'bullish';
  if (bear.some((w) => s.includes(w))) return 'bearish';
  return 'neutral';
}

function detectPairs(title, cat) {
  const s = title.toLowerCase();
  const p = [];
  if (s.includes('euro') || s.includes(' eur ')) p.push('EUR/USD');
  if (s.includes('pound') || s.includes('sterling')) p.push('GBP/USD');
  if (s.includes('yen') || s.includes('japan')) p.push('USD/JPY');
  if (s.includes('aussie') || s.includes('australian dollar')) p.push('AUD/USD');
  if (s.includes('loonie') || s.includes('canadian dollar')) p.push('USD/CAD');
  if (s.includes('swiss franc') || s.includes('franc')) p.push('USD/CHF');
  if (s.includes('bitcoin') || s.includes('btc')) p.push('BTC/USD');
  if (s.includes('ethereum') || s.includes(' eth ')) p.push('ETH/USD');
  if (s.includes('solana') || s.includes(' sol ')) p.push('SOL/USD');
  if (s.includes('gold') || s.includes('xau')) p.push('XAU/USD');
  if (s.includes('silver') || s.includes('xag')) p.push('XAG/USD');
  if (s.includes('crude') || (s.includes('oil') && !s.includes('brent'))) p.push('WTI OIL');
  if (s.includes('brent')) p.push('BRENT');
  if (s.includes('s&p') || s.includes('spx')) p.push('S&P 500');
  if (s.includes('nasdaq')) p.push('NASDAQ');
  if (s.includes('dow jones') || s.includes('dow ')) p.push('DOW JONES');
  if (s.includes('apple') || s.includes('aapl')) p.push('AAPL');
  if (s.includes('tesla') || s.includes('tsla')) p.push('TSLA');
  if (s.includes('nvidia') || s.includes('nvda')) p.push('NVDA');
  if (s.includes('microsoft') || s.includes('msft')) p.push('MSFT');
  if (s.includes('amazon')) p.push('AMZN');
  if (p.length === 0) p.push(cat);
  return p;
}

function timeAgo(dateStr) {
  const dt = new Date(dateStr);
  if (Number.isNaN(dt.getTime())) return 'recent';
  const diffMin = Math.floor((Date.now() - dt.getTime()) / 60_000);
  if (diffMin < 1) return 'just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return `${Math.floor(diffHr / 24)}d ago`;
}

async function fetchRssFeed({ url, source, category }) {
  try {
    const r = await fetchWithTimeout(url, {}, 10_000);
    if (!r.ok) return [];
    const body = await r.text();
    const items = [];
    const itemRegex = /<item[\s\S]*?<\/item>/gi;
    const titleRegex = /<title>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/title>/i;
    const linkRegex = /<link>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/link>/i;
    const pubRegex = /<pubDate>([\s\S]*?)<\/pubDate>/i;

    for (const m of body.matchAll(itemRegex)) {
      const chunk = m[0];
      const title = decodeHtml((titleRegex.exec(chunk)?.[1] || '').trim());
      const link = (linkRegex.exec(chunk)?.[1] || '').trim();
      const pub = (pubRegex.exec(chunk)?.[1] || '').trim();
      if (!title) continue;
      items.push({
        source,
        title,
        timeAgo: timeAgo(pub),
        sentiment: sentimentOf(title),
        pairs: detectPairs(title, category),
        url: link,
        category,
      });
      if (items.length >= 12) break;
    }
    return items;
  } catch {
    return [];
  }
}

async function loadNews() {
  const cached = getCached('news');
  if (cached) return cached;

  const settled = await Promise.allSettled(RSS_FEEDS.map(fetchRssFeed));
  const seen = new Set();
  const unique = [];
  for (const s of settled) {
    if (s.status !== 'fulfilled') continue;
    for (const item of s.value) {
      const k = item.category + item.title.slice(0, 40);
      if (seen.has(k)) continue;
      seen.add(k);
      unique.push(item);
    }
  }
  if (unique.length > 0) {
    return setCached('news', unique, 5 * 60_000);
  }
  return [];
}

app.get('/api/news', async (_req, res) => {
  res.json(await loadNews());
});

// ═══ MYFXBOOK SENTIMENT ═══
app.get('/api/sentiment', async (_req, res) => {
  const cached = getCached('sentiment');
  if (cached) return res.json(cached);

  if (!KEYS.myfxbookEmail || !KEYS.myfxbookPassword) {
    return res.json({ source: 'fallback', data: [] });
  }

  try {
    const loginUrl = `https://www.myfxbook.com/api/login.json?email=${encodeURIComponent(KEYS.myfxbookEmail)}&password=${encodeURIComponent(KEYS.myfxbookPassword)}`;
    const lr = await fetchWithTimeout(loginUrl, {}, 12_000);
    if (!lr.ok) return res.json({ source: 'fallback', data: [] });
    const ld = await lr.json();
    if (ld.error || !ld.session) return res.json({ source: 'fallback', data: [] });

    const sr = await fetchWithTimeout(`https://www.myfxbook.com/api/get-community-outlook.json?session=${encodeURIComponent(ld.session)}`, {}, 12_000);
    if (!sr.ok) return res.json({ source: 'fallback', data: [] });
    const sd = await sr.json();
    const list = (sd.symbols || []).map((s) => {
      const name = String(s.name || '').toUpperCase();
      let category = 'Forex';
      if (['BTCUSD', 'ETHUSD', 'LTCUSD', 'XRPUSD'].includes(name)) category = 'Crypto';
      else if (['XAUUSD', 'XAGUSD', 'USOIL', 'UKOIL'].includes(name)) category = 'Commodities';
      else if (['SPX500', 'NAS100', 'US30', 'UK100', 'GER40', 'JPN225'].includes(name)) category = 'Indices';
      return {
        pair: name,
        longPct: Number(s.longPercentage ?? 50),
        shortPct: Number(s.shortPercentage ?? 50),
        source: 'Myfxbook',
        category,
      };
    });
    return res.json(setCached('sentiment', { source: 'myfxbook', data: list }, 20 * 60_000));
  } catch {
    return res.json({ source: 'fallback', data: [] });
  }
});

// ═══ STATIC PRODUCTION BUILD ═══
const distDir = path.join(__dirname, '..', 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

// Background cache warmer (replaces mobile background timers)
function startBackgroundWorker() {
  setInterval(() => { loadForexRates().catch(() => {}); }, 5 * 60_000);
  setInterval(() => { loadCot().catch(() => {}); }, 30 * 60_000);
  setInterval(() => { loadNews().catch(() => {}); }, 10 * 60_000);
}

app.listen(PORT, () => {
  console.log(`ForexSnipe proxy server running on http://localhost:${PORT}`);
  startBackgroundWorker();
});
