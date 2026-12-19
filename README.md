# 🎯 ForexSnipe

**Smart Market Intelligence Web App (PWA)**

ForexSnipe is a responsive web application providing market intelligence across **Forex**, **Indices**, **Stocks**, **Crypto**, **Commodities**, and **Futures**.

---

## ✨ Features

- 🧮 **Lot Calculator** — Position sizing for Forex & Commodities (pips or Entry → SL → TP price mode with R:R ratio, live or manual pip value)
- 📊 **COT Report** — Official CFTC.gov institutional positioning with donut chart, breakdown bars, and 3-year COT Index / RSI / Wil-Co history chart
- 📅 **Economic Calendar** — FRED / Federal Reserve releases (CPI, NFP, FOMC) with category, date, and impact filters
- 📰 **Market News** — Aggregated RSS feeds from BBC, CNBC, MarketWatch, CoinDesk, FXStreet, Kitco, OilPrice & more with keyword sentiment tagging
- 📈 **Seasonal Analysis** — ~13–15 years of monthly historical returns from Yahoo Finance with COT Index overlay
- 📉 **Open Interest** — CFTC open interest rankings with non-commercial long/short splits
- 😊 **Market Sentiment** — Retail trader positioning (Myfxbook when configured, CFTC COT / Momentum fallback) with extreme bias warnings
- 🌓 **Dark & Light Themes**, in-app/browser alerts, URL routing, and installable PWA support

---

## 🛠️ Tech Stack

- **Frontend:** React 18, Vite 6, TypeScript, Tailwind CSS, Recharts, Lucide Icons, React Router
- **Backend Proxy:** Node.js, Express (`server/index.js`) with TTL caching & background refresh worker
- **Data Sources:** Frankfurter / ExchangeRate-API (Forex), Binance (Crypto), Yahoo Finance (Indices, Commodities, Futures, Seasonality), CFTC.gov (COT & Open Interest), FRED (Calendar), RSS Feeds (News), Myfxbook (optional Sentiment)

---

## 📦 Getting Started

### Prerequisites
- Node.js 18+

### Install
```bash
npm install
```

### Environment Variables (Optional)
The app works out of the box using free public APIs. To enable live FRED calendar events, CurrencyFreaks rates, or Myfxbook sentiment, copy `server/.env.example` to `server/.env` and add your keys:
- `FRED_API_KEY`
- `CURRENCY_FREAKS_KEY`
- `GOLD_API_KEY`
- `TIINGO_KEY`
- `FINNHUB_KEY`
- `MYFXBOOK_EMAIL` / `MYFXBOOK_PASSWORD`

### Run in Development (two terminals)
```bash
# Terminal 1 — Backend API proxy (http://localhost:3001)
npm run server

# Terminal 2 — Vite dev server (http://localhost:5173)
npm run dev
```

### Build & Run Production
```bash
npm run build
npm start
```
Open `http://localhost:3001`.

---

## 📚 Documentation
- [ANALYSIS.md](ANALYSIS.md) — Original Dart codebase analysis
- [MIGRATION.md](MIGRATION.md) — Web migration notes & API replacement table

---

## ⚠️ Disclaimer
ForexSnipe is for educational purposes only. Not financial advice. Trade at your own risk.
