# ForexSnipe — Codebase Analysis

## 1. Overview
**ForexSnipe** (`pubspec.yaml`: `forexsnipe` v1.0.0+1) is a Flutter mobile application for Forex and multi-asset market intelligence across 6 categories: **Forex**, **Indices**, **Stocks**, **Crypto**, **Commodities**, and **Futures**.

> **Note on current git state:** The working tree on `main` already had several legacy screens deleted (`ai_screen.dart`, `quiz_screen.dart`, `sources_screen.dart`, `quiz_data.dart`, `quiz_models.dart`). The active shell (`lib/main.dart`) wires **7 bottom-navigation tabs** plus splash and onboarding.

## 2. Active Screens & Routing Flow

### Startup Sequence
1. **`SplashScreen`** (`lib/screens/splash_screen.dart`): 5-second animated splash screen with live-updating candlestick canvas, progressive crosshair/scope arc, `ForexSnipe` Orbitron logo, underline gradient, motivational quote, and linear loading bar.
2. **`OnboardingScreen`** (`lib/screens/onboarding_screen.dart`): 5-slide onboarding carousel (shown once via `SharedPreferences` key `forexsnipe_onboarding`) with skip button, animated indicator pills, and per-page accent colors.
3. **`HomeShell`** (`lib/main.dart`): Top AppBar with `ForexSnipe` Orbitron title, live pulsing dot / loading spinner, refresh button, dark/light theme toggle pill, and 7-tab `IndexedStack` navigation:

| # | Tab Label | Screen File | Features |
|---|---|---|---|
| 1 | `Lot Calc` | `lot_calculator_screen.dart` | Position size calculator for Forex & Commodities; account balance & risk %, instrument selector chips, Auto (Live) vs Manual pip value, Pips vs Entry→SL→TP price mode with R:R ratio, recommended Standard/Mini/Micro lots & units |
| 2 | `COT` | `cot_screen.dart` | CFTC Commitments of Traders report; **Overview** / **Index Chart** view toggle, 6 category chips, pair selector, net positioning SVG/Canvas donut chart, stats table (Open Interest, NC Long/Short/Net, Commercial Long/Short, Small Traders), COT breakdown bars, **How to Read COT** legend; **Index Chart** fetches ~160 weeks of CFTC history and computes COT Index (3yr), RSI 26wk, RSI 52wk, Wil-Co Index, divergence alert, and scrollable multi-line chart |
| 3 | `Calendar` | `calendar_screen.dart` | Economic calendar backed by FRED (CPI, NFP) + hardcoded 2026 FOMC dates + sample fallback; category chips, date navigator (prev/next/date picker) with weekend notice, impact filter (`ALL`, `HIGH`, `MED`, `LOW`), pending badge, Actual/Forecast/Previous grid |
| 4 | `News` | `news_screen.dart` | Aggregated market news from 15+ RSS feeds; category chips, sentiment filter (`ALL`, `bullish`, `bearish`, `neutral`), keyword-based sentiment tagging, auto-detected instrument tags, external article link launching |
| 5 | `Seasonal` | `seasonal_screen.dart` | Historical monthly seasonality (~13–15 years via Yahoo Finance monthly bars); **Overview** / **Index Chart** view toggle, category & pair selectors, monthly horizontal bars showing % bullish years & avg return, current month highlighted (`NOW`), optional COT Index overlay in Index Chart view |
| 6 | `Open Int.` | `open_interest_screen.dart` | Open Interest rankings sorted descending from CFTC COT data; `All` + 6 category chips, Total OI / Instruments / Top stat cards, per-instrument OI card with Non-Commercial Long vs Short split bar |
| 7 | `Sentiment` | `sentiment_screen.dart` | Contrarian retail sentiment monitor; category chips, Total / Bullish / Bearish / Extreme summary stats, long/short split bars, source label (`Myfxbook`, `CFTC COT`, or `Momentum`), extreme warning banners (`>75%` or `<25%` long) |

### Additional Non-Tab Screens Present in `lib/screens/`
These exist in the folder but are not mounted in `HomeShell`:
- `prices_screen.dart`, `pair_detail_screen.dart`
- `barchart_screen.dart`, `world_screen.dart`, `learn_screen.dart`, `webview_screen.dart`

## 3. State Management & Persistence
- **State management:** `provider` (`ChangeNotifierProvider`) with two providers:
  - `ThemeProvider` (`lib/theme/theme_provider.dart`): Dark/light mode (`isDark` persisted in `SharedPreferences`, defaults to `true`).
  - `DataProvider` (`lib/services/data_provider.dart`): Central store holding `pairs`, `news`, `worldEvents`, `calendar`, `cotData`, `sentiment`, `isLoading`, `lastUpdated`, `apiStatus`. Runs periodic background timers:
    - Prices: every 30s
    - News & World Events: every 5m
    - Calendar: every 15m
    - Sentiment: every 20m
    - COT: every 30m
- **Persistence:** `shared_preferences` (`isDark`, `forexsnipe_onboarding`).
- **Fallback data:** `lib/models/sample_data.dart` provides initial/offline values for pairs, news, calendar, COT, sentiment, and data sources.

## 4. Theme & Design System (`lib/theme/app_theme.dart`)
- **Fonts:** `Orbitron` (branding/titles/onboarding headings), `Inter` (body text), monospace (prices/metrics).
- **Dark palette:** Navy `#0A0F1E`, Card `#111827`, Card2 `#1A2235`, Border `#1E2D4A`, Text `#E2E8F0`, Muted `#64748B`.
- **Light palette:** Bg `#F0F4FF`, Card `#FFFFFF`, Card2 `#EEF2FF`, Border `#D1D9F0`, Text `#0F172A`, Muted `#64748B`.
- **Accents:** Green `#00E676`, Cyan `#00D4FF`, Gold `#FFB800`, Red `#FF3D5A`, Crypto Orange `#FF9800`, Commodities Magenta `#E040FB`.

## 5. External APIs & Authentication

| Service | Endpoint | Auth | Notes / CORS |
|---|---|---|---|
| CurrencyFreaks | `api.currencyfreaks.com/v2.0/rates/latest` | `CURRENCY_FREAKS_KEY` | Primary forex rates |
| Frankfurter | `api.frankfurter.app/latest?from=USD` | None | Free fallback forex rates |
| ExchangeRate-API | `open.er-api.com/v6/latest/USD` | None | Fallback forex rates |
| Fixer.io | `data.fixer.io/api` | `FIXER_KEY` | HTTP (mixed content blocked on HTTPS web) |
| GoldAPI.io | `www.goldapi.io/api/{metal}/USD` | `GOLD_API_KEY` (`x-access-token`) | Defined in `api_service.dart` (commodities currently use Yahoo) |
| Binance | `api.binance.com/api/v3` | None | Crypto 24hr ticker + 1h klines sparkline |
| CoinCap / CoinGecko | `api.coincap.io/v2`, `api.coingecko.com/api/v3` | None | Crypto fallbacks (note: URL strings in Dart had missing base prefixes) |
| Yahoo Finance | `query1/query2.finance.yahoo.com/v8/finance/chart` | None | Indices, Commodities, Futures, Stocks, 15y monthly history; **blocked by CORS in browsers** |
| Tiingo | `api.tiingo.com/iex/{sym}` | `TIINGO_KEY` | Stock quotes |
| FRED (St. Louis Fed) | `api.stlouisfed.org/fred/...` | `FRED_API_KEY` | CPI (`release_id=10`, `CPIAUCSL`), NFP (`release_id=50`, `PAYEMS`), FOMC (`FEDFUNDS`) |
| Finnhub | `finnhub.io/api/v1/calendar/economic` | `FINNHUB_KEY` | Economic calendar helper |
| CFTC Public Reporting | `publicreporting.cftc.gov/resource/6dca-aqww.json` | None | COT weekly & ~160-week historical data |
| Myfxbook | `www.myfxbook.com/api/login.json` & `get-community-outlook.json` | `MYFXBOOK_EMAIL`, `MYFXBOOK_PASSWORD` | Retail sentiment; **blocked by CORS + requires credentials** |
| RSS Feeds | BBC, FT, MarketWatch, Nasdaq, CNBC, FXStreet, CoinTelegraph, Yahoo Finance, Mining.com, ForexLive, CoinDesk, Kitco, OilPrice | None | XML RSS; **blocked by CORS in browsers** |
| USGS Earthquakes | `earthquake.usgs.gov/.../significant_week.geojson` | None | World events |
| NASA EONET | `eonet.gsfc.nasa.gov/api/v3/events` | None | Disasters |
| GDELT | `api.gdeltproject.org/api/v2/doc/doc` | None | Geopolitical events (rate-limited, 20m cache) |
| NewsAPI / Mediastack | `newsapi.org`, `api.mediastack.com` | `NEWS_API_KEY`, `MEDIASTACK_KEY` | Declared via `dart-define`; current news functions route to RSS instead |

## 6. Dependencies (`pubspec.yaml`)
- `http` (`^1.2.0`) — HTTP requests
- `flutter_local_notifications` (`^17.2.2`) + `timezone` (`^0.9.4`) — **Android-only** local scheduled/instant notifications
- `shared_preferences` (`^2.2.2`) — Local key-value storage
- `provider` (`^6.1.2`) — State management
- `fl_chart` (`^0.68.0`) — Charts (`LineChart`)
- `intl` (`^0.19.0`) — Date/number formatting
- `url_launcher` (`^6.2.5`) — External browser links
- `cached_network_image` (`^3.3.1`) — Image caching
- `shimmer` (`^3.0.0`) — Loading shimmer
- `google_fonts` (`^6.2.1`) — Orbitron & Inter fonts
- `cupertino_icons` (`^1.0.6`) — Icons
- `webview_flutter` (`^4.7.0`) — **Mobile-only** embedded WebView

## 7. Web Incompatibilities & Replacements
| Mobile / Dart Piece | Why It Cannot Run in Browser | Web Replacement |
|---|---|---|
| `flutter_local_notifications` + `timezone` | Native Android notification channels & exact alarms | In-app toast/alert banner center + optional browser Notification API permission |
| `webview_flutter` | Native Android/iOS WebView | External links (`target="_blank" rel="noopener noreferrer"`) |
| `shared_preferences` | Native platform storage | `localStorage` |
| Direct API calls with keys (`FRED_API_KEY`, `FINNHUB_KEY`, `CURRENCY_FREAKS_KEY`, `GOLD_API_KEY`, `TIINGO_KEY`, `MYFXBOOK_*`) | Would expose secrets in client JS bundle | Node/Express backend proxy in `/server` reading keys from `process.env` |
| CORS-blocked APIs (Yahoo Finance, RSS feeds, Myfxbook) | Browser blocks cross-origin requests without CORS headers | Node/Express proxy endpoints in `/server` with caching |
| Background `Timer.periodic` in Dart | Mobile lifecycle assumptions | Browser polling intervals + server-side cache / background refresh |
| `SystemChrome` orientation/status bar | Mobile-only UI chrome | Responsive CSS viewport + PWA `manifest.json` theme color |
