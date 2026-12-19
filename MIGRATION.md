# ForexSnipe — Web Migration Guide

## Conversion Path Chosen
**React + Vite + TypeScript + Tailwind CSS** frontend with a **Node.js (Express)** backend proxy in `/server`.

### Why this path?
- **Flutter/Dart SDK is not installed** on this machine.
- The original Flutter app uses Android-only plugins (`flutter_local_notifications` + `timezone`, `webview_flutter`) and makes direct calls to APIs that either **block browser CORS** (Yahoo Finance, RSS feeds, Myfxbook) or **require secret keys** (`FRED_API_KEY`, `FINNHUB_KEY`, `CURRENCY_FREAKS_KEY`, `GOLD_API_KEY`, `TIINGO_KEY`, `MYFXBOOK_EMAIL`, `MYFXBOOK_PASSWORD`).
- Rebuilding with React + Vite + Express keeps every active screen, theme, and calculation intact while protecting secrets server-side and fixing all CORS issues.

## What Changed / Was Replaced

| Original Flutter Piece | Web Equivalent |
|---|---|
| `lib/main.dart` (`IndexedStack` + `BottomNavigationBar`) | `src/components/HomeShell.tsx` with `react-router-dom` URL routing, sticky top bar, desktop sidebar, and mobile bottom nav |
| `ThemeProvider` (`shared_preferences`) | `src/context/ThemeContext.tsx` (`localStorage` key `isDark`, Tailwind `.dark` class) |
| `DataProvider` (`ChangeNotifier` + `Timer.periodic`) | `src/context/DataContext.tsx` (React Context + polling + backend cache) |
| `NotificationService` (`flutter_local_notifications` + `timezone`) | `src/context/NotificationContext.tsx` (in-app toast alerts + optional browser `Notification` API) |
| `webview_flutter` | External links (`target="_blank" rel="noopener noreferrer"`) |
| `fl_chart` (`LineChart`) | `recharts` (`ResponsiveContainer`, `LineChart`) |
| Custom `DonutPainter` & `SplashScreen` painters | Crisp SVG donut (`DonutChart`) & HTML5 `<canvas>` candlesticks |
| Direct HTTP calls in `api_service.dart` | Express proxy server in `server/index.js` with TTL caching & background refresh worker |
| `lib/models/sample_data.dart` | Converted verbatim to `src/data/sampleData.ts` (170 pairs, 29 news, 35 calendar, 23 COT, 35 sentiment) |

### Removed / Not Mounted
- Legacy mobile-only screens already deleted on `main` (`ai_screen.dart`, `quiz_screen.dart`, `sources_screen.dart`).
- Non-tab helper screens present in `lib/screens/` (`prices_screen.dart`, `pair_detail_screen.dart`, `barchart_screen.dart`, `world_screen.dart`, `learn_screen.dart`, `webview_screen.dart`) are preserved in `lib/` for reference but not mounted in `HomeShell`, matching the active Flutter app.

## Environment Variables (`server/.env`)
Copy `server/.env.example` to `server/.env` and fill in any keys you want to enable. The app works out-of-the-box with free public APIs (Frankfurter, ExchangeRate-API, Binance, Yahoo Finance, CFTC, RSS feeds) and falls back gracefully when optional keys are omitted.

| Variable | Purpose | Optional? |
|---|---|---|
| `PORT` | Backend server port (default `3001`) | Yes |
| `FRED_API_KEY` | Live CPI, NFP & FOMC readings from FRED | Yes (falls back to sample calendar) |
| `CURRENCY_FREAKS_KEY` | Primary forex rates | Yes (falls back to Frankfurter / ExchangeRate-API) |
| `GOLD_API_KEY` | Real-time spot metals | Yes (commodities use Yahoo Finance) |
| `TIINGO_KEY` | Stock quotes | Yes |
| `FINNHUB_KEY` | Economic calendar helper | Yes |
| `MYFXBOOK_EMAIL` / `MYFXBOOK_PASSWORD` | Live retail sentiment | Yes (falls back to CFTC COT / Momentum) |

## How to Run

### Development (two terminals)
```bash
# Terminal 1 — Backend API proxy (http://localhost:3001)
npm run server

# Terminal 2 — Vite frontend (http://localhost:5173)
npm run dev
```

### Production Build & Serve
```bash
npm run build
npm start
```
The Express server serves the compiled `dist/` bundle and `/api/*` endpoints from `http://localhost:3001` with SPA fallback routing.

## PWA Support
- Web App Manifest: `public/manifest.webmanifest`
- Icon / Favicon: `public/favicon.svg`
- Service Worker: `public/sw.js` (registered automatically in production builds; caches app shell and leaves `/api/*` network-only).
