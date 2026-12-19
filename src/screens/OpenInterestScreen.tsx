import { useMemo, useState } from 'react';
import { useData } from '../context/DataContext';
import { GlowCard, SectionHeader } from '../components/CommonWidgets';
import { CATEGORIES, formatOI, getCategoryColor } from '../utils/themeColors';

const OI_CATEGORIES = ['All', ...CATEGORIES] as const;

export function OpenInterestScreen() {
  const { cotData } = useData();
  const [category, setCategory] = useState<string>('All');

  const filtered = useMemo(() => {
    const base = category === 'All' ? [...cotData] : cotData.filter((c) => c.category === category);
    return base.sort((a, b) => b.openInterest - a.openInterest);
  }, [cotData, category]);

  const totalOI = useMemo(
    () => filtered.reduce((acc, c) => acc + c.openInterest, 0),
    [filtered]
  );
  const topInstrument = filtered[0]?.pair ?? '-';

  return (
    <div className="space-y-4">
      <SectionHeader label="CFTC.gov · CME Group" title="Open" titleAccent="Interest" />

      {/* Category Chips */}
      <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
        {OI_CATEGORIES.map((cat) => {
          const sel = cat === category;
          const cc = getCategoryColor(cat);
          return (
            <button
              key={cat}
              onClick={() => setCategory(cat)}
              className="shrink-0 rounded-full border px-3.5 py-2 text-xs font-bold transition-all"
              style={{
                backgroundColor: sel ? `${cc}26` : undefined,
                borderColor: sel ? cc : 'rgba(100,116,139,0.28)',
                color: sel ? cc : '#64748B',
              }}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
        <StatCard label="Total OI" value={formatOI(totalOI)} color="#00D4FF" />
        <StatCard label="Instruments" value={String(filtered.length)} color="#FFB800" />
        <StatCard label="Top" value={topInstrument} color="#00E676" small />
      </div>

      {filtered.length === 0 ? (
        <div className="py-12 text-center text-sm text-[#64748B]">
          No open interest data for {category}
        </div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {filtered.map((item, idx) => {
            const color = getCategoryColor(item.category);
            const ncTotal = item.nonCommercialLong + item.nonCommercialShort;
            const longPct = ncTotal > 0 ? (item.nonCommercialLong / ncTotal) * 100 : 50;
            const clampedLong = Math.max(1, Math.min(99, longPct));
            return (
              <GlowCard key={`${item.pair}-${item.category}-${idx}`} glowColor={color}>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-sm font-extrabold">{item.pair}</span>
                    <span
                      className="rounded-full px-2 py-0.5 text-[10px] font-bold"
                      style={{ color, backgroundColor: `${color}1F` }}
                    >
                      {item.category}
                    </span>
                  </div>
                  <span className="font-mono text-base font-black" style={{ color }}>
                    {formatOI(item.openInterest)}
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-[#64748B]">Week ending {item.weekEnding}</p>

                <div className="mt-3 flex h-2 w-full overflow-hidden rounded-full">
                  <div className="bg-[#00E676]" style={{ width: `${clampedLong}%` }} />
                  <div className="bg-[#FF3D5A]" style={{ width: `${100 - clampedLong}%` }} />
                </div>

                <div className="mt-1.5 flex items-center justify-between text-[11px] font-bold">
                  <span className="text-[#00E676]">Spec. Long {longPct.toFixed(1)}%</span>
                  <span className="text-[#FF3D5A]">Spec. Short {(100 - longPct).toFixed(1)}%</span>
                </div>
              </GlowCard>
            );
          })}
        </div>
      )}
    </div>
  );
}

function StatCard({
  label,
  value,
  color,
  small = false,
}: {
  label: string;
  value: string;
  color: string;
  small?: boolean;
}) {
  return (
    <div
      className="rounded-xl border bg-white px-2 py-3 text-center dark:bg-[#111827]"
      style={{ borderColor: `${color}4D` }}
    >
      <p
        className={`truncate font-mono font-black ${small ? 'text-sm sm:text-base' : 'text-lg sm:text-xl'}`}
        style={{ color }}
      >
        {value}
      </p>
      <p className="mt-0.5 text-[10px] text-[#64748B]">{label}</p>
    </div>
  );
}
