import { useState } from 'react';

const PAGES = [
  {
    emoji: '🎯',
    title: 'Snipe the Market\nWith Precision',
    color: '#00E676',
    points: [
      '✅ Real-time prices across 170+ instruments — Forex, Stocks, Crypto, Indices, Commodities & Futures',
      '✅ Animated live ticker with 170+ instruments',
      '✅ Sparkline mini-charts on every card',
      '✅ Auto-updates live via backend proxy',
      '✅ Powered by free & open market APIs',
    ],
  },
  {
    emoji: '🏛️',
    title: 'COT Report —\nTrack Smart Money',
    color: '#FFB800',
    points: [
      '✅ Official CFTC data — 100% free',
      '✅ See what hedge funds & institutions are doing weekly',
      '✅ Net positioning donut charts for all asset classes',
      '✅ Real CFTC data for major forex, exotics & 15 commodities',
      '✅ Updated every Friday via CFTC.gov',
    ],
  },
  {
    emoji: '📅',
    title: 'Economic Calendar\n& Market News',
    color: '#00D4FF',
    points: [
      '✅ HIGH / MED / LOW impact filters for all 6 market categories',
      '✅ NFP, CPI, FOMC & major macro releases tracked',
      '✅ Keyword-powered sentiment on every news article',
      '✅ Bullish / Bearish / Neutral classification',
      '✅ Sources: BBC, CNBC, MarketWatch, CoinDesk, FXStreet & more',
    ],
  },
  {
    emoji: '📊',
    title: 'Retail Sentiment\nTools',
    color: '#FF3D5A',
    points: [
      '✅ Live retail trader sentiment via Myfxbook where covered',
      '✅ Falls back to COT-derived or momentum data, always clearly labeled',
      '✅ Extreme positioning alerts (75%+ long/short warnings)',
    ],
  },
  {
    emoji: '📈',
    title: 'Seasonal Analysis\nHistorical Tendencies',
    color: '#00D4FF',
    points: [
      '✅ About 13–15 years of monthly history pulled live from Yahoo Finance',
      '✅ Average % return per calendar month for any instrument',
      '✅ Shows what share of years were bullish for that month',
      '✅ Current month highlighted so you know where you stand right now',
      '✅ Historical tendency only — not a prediction of future results',
    ],
  },
];

export function OnboardingScreen({ onDone }: { onDone: () => void }) {
  const [page, setPage] = useState(0);
  const current = PAGES[page];

  const handleNext = () => {
    if (page < PAGES.length - 1) setPage((p) => p + 1);
    else onDone();
  };

  return (
    <div className="flex min-h-screen flex-col justify-between bg-[#0A0F1E] px-4 py-6 text-[#E2E8F0]">
      <div className="mx-auto flex w-full max-w-lg flex-col flex-1">
        <div className="flex items-center justify-between">
          <div className="font-orbitron text-base font-black">
            <span className="text-white">Forex</span>
            <span className="text-[#00E676] drop-shadow-[0_0_10px_rgba(0,230,118,0.5)]">Snipe</span>
          </div>
          <button
            onClick={onDone}
            className="text-sm font-medium text-[#64748B] hover:text-[#E2E8F0]"
          >
            Skip
          </button>
        </div>

        {/* Indicator dots */}
        <div className="my-5 flex items-center justify-center gap-1.5">
          {PAGES.map((_, i) => (
            <button
              key={i}
              onClick={() => setPage(i)}
              aria-label={`Slide ${i + 1}`}
              className="h-2 rounded-full transition-all duration-300"
              style={{
                width: i === page ? 28 : 8,
                backgroundColor: i === page ? current.color : 'rgba(100,116,139,0.4)',
                boxShadow: i === page ? `0 0 8px ${current.color}66` : undefined,
              }}
            />
          ))}
        </div>

        <div className="flex flex-1 flex-col items-center justify-center">
          <div
            className="mb-6 flex h-28 w-28 items-center justify-center rounded-full border-2 text-5xl"
            style={{
              backgroundColor: `${current.color}1A`,
              borderColor: `${current.color}59`,
              boxShadow: `0 0 35px ${current.color}40`,
            }}
          >
            {current.emoji}
          </div>

          <h2
            className="mb-7 whitespace-pre-line text-center font-orbitron text-xl font-extrabold leading-snug"
            style={{ color: current.color }}
          >
            {current.title}
          </h2>

          <div className="flex w-full flex-col gap-3">
            {current.points.map((pt, idx) => (
              <div
                key={idx}
                className="rounded-xl border px-4 py-3 text-sm leading-relaxed text-[#E2E8F0]"
                style={{
                  backgroundColor: `${current.color}0F`,
                  borderColor: `${current.color}2E`,
                }}
              >
                {pt}
              </div>
            ))}
          </div>
        </div>

        <button
          onClick={handleNext}
          className="mt-8 w-full rounded-2xl py-4 text-sm font-bold tracking-wide text-white transition-transform active:scale-[0.99]"
          style={{
            background: `linear-gradient(90deg, ${current.color}, ${current.color}B3)`,
            boxShadow: `0 6px 24px ${current.color}55`,
          }}
        >
          {page === PAGES.length - 1 ? '🎯  Start Sniping Markets' : 'Next  →'}
        </button>
      </div>
    </div>
  );
}
