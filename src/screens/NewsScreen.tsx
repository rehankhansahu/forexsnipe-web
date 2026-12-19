import { useMemo, useState } from 'react';
import { ExternalLink } from 'lucide-react';
import { useData } from '../context/DataContext';
import { SectionHeader, SentimentBadge } from '../components/CommonWidgets';
import { CATEGORIES, getCategoryColor, getCategoryEmoji } from '../utils/themeColors';

const SENTIMENTS = ['ALL', 'bullish', 'bearish', 'neutral'] as const;

export function NewsScreen() {
  const { news } = useData();
  const [category, setCategory] = useState<string>('Forex');
  const [sentiment, setSentiment] = useState<string>('ALL');

  const color = getCategoryColor(category);
  const filtered = useMemo(() => {
    let list = news.filter((n) => n.category === category);
    if (sentiment !== 'ALL') list = list.filter((n) => n.sentiment === sentiment);
    return list;
  }, [news, category, sentiment]);

  return (
    <div className="space-y-4">
      <SectionHeader
        label="Reuters · Bloomberg · CoinDesk · CNBC"
        title="Market"
        titleAccent="News"
      />

      {/* Category Chips */}
      <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
        {CATEGORIES.map((cat) => {
          const sel = cat === category;
          const cc = getCategoryColor(cat);
          return (
            <button
              key={cat}
              onClick={() => setCategory(cat)}
              className="flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-bold transition-all"
              style={{
                backgroundColor: sel ? `${cc}26` : undefined,
                borderColor: sel ? cc : 'rgba(100,116,139,0.28)',
                color: sel ? cc : '#64748B',
              }}
            >
              <span>{getCategoryEmoji(cat)}</span>
              <span>{cat}</span>
            </button>
          );
        })}
      </div>

      {/* Sentiment Filter */}
      <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
        {SENTIMENTS.map((s) => {
          const sel = s === sentiment;
          const sc =
            s === 'bullish' ? '#00E676' : s === 'bearish' ? '#FF3D5A' : s === 'neutral' ? '#64748B' : color;
          return (
            <button
              key={s}
              onClick={() => setSentiment(s)}
              className="rounded-full border px-3.5 py-1.5 text-[11px] font-bold uppercase transition-all"
              style={{
                backgroundColor: sel ? `${sc}26` : undefined,
                borderColor: sel ? sc : 'rgba(100,116,139,0.28)',
                color: sel ? sc : '#64748B',
              }}
            >
              {s}
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <div className="py-12 text-center text-sm text-[#64748B]">No news for {category}</div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {filtered.map((item, idx) => {
            const cc = getCategoryColor(item.category);
            return (
              <a
                key={`${item.title}-${idx}`}
                href={item.url || '#'}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex flex-col justify-between rounded-2xl border border-[#D1D9F0] bg-white p-4 transition-all hover:border-[#00E676]/40 dark:border-[#1E2D4A] dark:bg-[#111827]"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="rounded px-2 py-0.5 text-[10px] font-extrabold tracking-wider"
                      style={{ color: cc, backgroundColor: `${cc}1A` }}
                    >
                      {item.source}
                    </span>
                    <span className="text-[11px] text-[#64748B]">{item.timeAgo}</span>
                  </div>
                  <h3 className="mt-2.5 text-sm font-semibold leading-relaxed group-hover:text-[#00AA55] dark:group-hover:text-[#00E676]">
                    {item.title}
                  </h3>
                </div>

                <div className="mt-3 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <SentimentBadge sentiment={item.sentiment} />
                    <ExternalLink className="h-3.5 w-3.5 text-[#64748B] group-hover:text-[#00E676]" />
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {item.pairs.map((p) => (
                      <span
                        key={p}
                        className="rounded border border-[#D1D9F0] bg-[#EEF2FF] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#64748B] dark:border-[#1E2D4A] dark:bg-[#1A2235]"
                      >
                        {p}
                      </span>
                    ))}
                  </div>
                </div>
              </a>
            );
          })}
        </div>
      )}
    </div>
  );
}
