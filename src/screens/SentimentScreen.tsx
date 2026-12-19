import { useMemo, useState } from 'react';
import { Users } from 'lucide-react';
import { useData } from '../context/DataContext';
import { SectionHeader } from '../components/CommonWidgets';
import { CATEGORIES, getCategoryColor, getCategoryEmoji } from '../utils/themeColors';

export function SentimentScreen() {
  const { sentiment } = useData();
  const [category, setCategory] = useState<string>('Forex');

  const color = getCategoryColor(category);
  const filtered = useMemo(
    () => sentiment.filter((s) => s.category === category),
    [sentiment, category]
  );

  const bullishCount = filtered.filter((s) => s.longPct > 50).length;
  const bearishCount = filtered.filter((s) => s.longPct <= 50).length;
  const extremeCount = filtered.filter((s) => s.longPct > 75 || s.longPct < 25).length;

  return (
    <div className="space-y-4">
      <SectionHeader
        label="Myfxbook · IG Group · CME · Finviz"
        title="Market"
        titleAccent="Sentiment"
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

      {/* Info Banner */}
      <div
        className="flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs"
        style={{
          backgroundColor: `${color}14`,
          borderColor: `${color}4D`,
          color,
        }}
      >
        <Users className="h-4 w-4 shrink-0" />
        <span>
          Showing {category} retail positioning — sourced from Myfxbook when configured, falling back to CFTC COT or Momentum.
        </span>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <MiniStat value={String(filtered.length)} label="Total" color={color} />
        <MiniStat value={String(bullishCount)} label="Bullish" color="#00E676" />
        <MiniStat value={String(bearishCount)} label="Bearish" color="#FF3D5A" />
        <MiniStat value={String(extremeCount)} label="Extreme" color="#FFB800" />
      </div>

      {filtered.length === 0 ? (
        <div className="py-12 text-center text-sm text-[#64748B]">
          No sentiment data for {category}
        </div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {filtered.map((s) => {
            const isLongBias = s.longPct > 50;
            const isExtreme = s.longPct > 75 || s.longPct < 25;
            return (
              <div
                key={`${s.category}-${s.pair}`}
                className="rounded-2xl border bg-white p-4 dark:bg-[#111827]"
                style={{
                  borderColor: isExtreme ? 'rgba(255,184,0,0.5)' : undefined,
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-sm font-extrabold">{s.pair}</span>
                  <div className="flex items-center gap-2">
                    {isExtreme && (
                      <span className="rounded border border-[#FFB800]/40 bg-[#FFB800]/15 px-1.5 py-0.5 text-[9px] font-extrabold text-[#FFB800]">
                        ⚠️ EXTREME
                      </span>
                    )}
                    <span className="text-[10px] font-semibold text-[#64748B]">{s.source}</span>
                  </div>
                </div>

                {/* Combined Split Bar */}
                <div className="relative mt-3 flex h-8 w-full overflow-hidden rounded-lg">
                  <div
                    className="flex items-center justify-start bg-[#00E676] pl-2.5 text-[11px] font-extrabold text-white"
                    style={{ width: `${Math.max(10, Math.min(90, s.longPct))}%` }}
                  >
                    <span className="truncate">{s.longPct.toFixed(1)}% LONG</span>
                  </div>
                  <div
                    className="flex flex-1 items-center justify-end bg-[#FF3D5A] pr-2.5 text-[11px] font-extrabold text-white"
                  >
                    <span className="truncate">{s.shortPct.toFixed(1)}% SHORT</span>
                  </div>
                </div>

                <div className="mt-2.5 flex items-center justify-between text-xs">
                  <span className="flex items-center gap-1.5 font-extrabold" style={{ color: isLongBias ? '#00E676' : '#FF3D5A' }}>
                    <span className="h-2 w-2 rounded-full" style={{ backgroundColor: isLongBias ? '#00E676' : '#FF3D5A' }} />
                    Bias: {isLongBias ? 'LONG' : 'SHORT'}
                  </span>
                  <span className="text-[11px] text-[#64748B]">Retail Crowd</span>
                </div>

                {isExtreme && (
                  <div className="mt-3 rounded-lg border border-[#FFB800]/30 bg-[#FFB800]/10 px-3 py-2 text-[11px] leading-relaxed text-[#FFB800]">
                    ⚠️{' '}
                    {isLongBias
                      ? 'Extreme long retail bias — smart money may be positioned SHORT (contrarian signal)'
                      : 'Extreme short retail bias — smart money may be positioned LONG (contrarian signal)'}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function MiniStat({ value, label, color }: { value: string; label: string; color: string }) {
  return (
    <div
      className="rounded-xl border bg-white py-2.5 text-center dark:bg-[#111827]"
      style={{ borderColor: `${color}4D` }}
    >
      <p className="font-mono text-xl font-black" style={{ color }}>
        {value}
      </p>
      <p className="text-[10px] text-[#64748B]">{label}</p>
    </div>
  );
}
