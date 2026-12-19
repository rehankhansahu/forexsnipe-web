import { useEffect, useMemo, useState } from 'react';
import { Info, Loader2 } from 'lucide-react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useData } from '../context/DataContext';
import type { CotIndicesResult } from '../types/models';
import { CotBar, DonutChart, GlowCard, SectionHeader } from '../components/CommonWidgets';
import { CATEGORIES, formatCompact, getCategoryColor, getCategoryEmoji } from '../utils/themeColors';

function badgeColor(v: number | null) {
  if (v === null) return '#64748B';
  if (v >= 80) return '#FF3D5A';
  if (v <= 20) return '#00E676';
  return '#FFB800';
}

export function CotScreen() {
  const { cotData, getCotIndices } = useData();
  const [category, setCategory] = useState<string>('Forex');
  const [view, setView] = useState<'Overview' | 'Index Chart'>('Overview');
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [idxData, setIdxData] = useState<CotIndicesResult | null>(null);
  const [loadingIdx, setLoadingIdx] = useState(false);

  const filtered = useMemo(
    () => cotData.filter((c) => c.category === category),
    [cotData, category]
  );
  const safeIdx = Math.min(selectedIdx, Math.max(0, filtered.length - 1));
  const cot = filtered[safeIdx] ?? null;
  const color = getCategoryColor(category);

  useEffect(() => {
    if (view !== 'Index Chart' || !cot) return;
    let active = true;
    setLoadingIdx(true);
    setIdxData(null);
    getCotIndices(cot.pair).then((res) => {
      if (!active) return;
      setIdxData(res);
      setLoadingIdx(false);
    });
    return () => {
      active = false;
    };
  }, [view, cot, getCotIndices]);

  const ncNet = cot ? cot.nonCommercialLong - cot.nonCommercialShort : 0;
  const bullishPct =
    cot && cot.nonCommercialLong + cot.nonCommercialShort > 0
      ? (cot.nonCommercialLong / (cot.nonCommercialLong + cot.nonCommercialShort)) * 100
      : 50;

  return (
    <div className="space-y-4">
      <SectionHeader label="CFTC.GOV · Barchart · CME Group" title="COT" titleAccent="Report" />

      {/* View Toggle */}
      <div className="grid max-w-md grid-cols-2 gap-2">
        {(['Overview', 'Index Chart'] as const).map((v) => (
          <button
            key={v}
            onClick={() => setView(v)}
            className={`rounded-lg border py-2.5 text-xs font-bold transition-all ${
              view === v
                ? 'border-[#00D4FF] bg-[#00D4FF]/15 text-[#00D4FF]'
                : 'border-[#D1D9F0] text-[#64748B] dark:border-[#1E2D4A]'
            }`}
          >
            {v}
          </button>
        ))}
      </div>

      {/* Category Chips */}
      <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
        {CATEGORIES.map((cat) => {
          const sel = cat === category;
          const cc = getCategoryColor(cat);
          return (
            <button
              key={cat}
              onClick={() => {
                setCategory(cat);
                setSelectedIdx(0);
              }}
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
        className="flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-medium"
        style={{
          backgroundColor: `${color}14`,
          borderColor: `${color}4D`,
          color,
        }}
      >
        <Info className="h-4 w-4 shrink-0" />
        <span>
          {cot
            ? `Data from CFTC.gov — Week ending ${cot.weekEnding} — Released every Friday`
            : 'No COT data available for this category'}
        </span>
      </div>

      {!cot ? (
        <div className="py-12 text-center text-sm text-[#64748B]">No data</div>
      ) : (
        <>
          {/* Pair Selector */}
          <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
            {filtered.map((item, i) => {
              const sel = i === safeIdx;
              return (
                <button
                  key={`${item.pair}-${i}`}
                  onClick={() => setSelectedIdx(i)}
                  className="shrink-0 rounded-full border px-3.5 py-1.5 font-mono text-[11px] font-bold transition-all"
                  style={{
                    backgroundColor: sel ? color : undefined,
                    borderColor: sel ? color : 'rgba(100,116,139,0.28)',
                    color: sel ? '#FFFFFF' : '#64748B',
                  }}
                >
                  {item.pair}
                </button>
              );
            })}
          </div>

          {view === 'Overview' ? (
            <div className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <GlowCard glowColor={color} className="flex flex-col items-center justify-center p-5">
                  <p
                    className="mb-3 text-[10px] font-bold tracking-[0.2em]"
                    style={{ color }}
                  >
                    NET POSITIONING
                  </p>
                  <DonutChart pct={bullishPct / 100} color={color} />
                  <p className="mt-3 text-sm font-extrabold text-[#00E676]">
                    {bullishPct.toFixed(1)}% LONG
                  </p>
                  <p className="text-xs font-semibold text-[#FF3D5A]">
                    {(100 - bullishPct).toFixed(1)}% SHORT
                  </p>
                </GlowCard>

                <GlowCard className="divide-y divide-[#D1D9F0]/60 dark:divide-[#1E2D4A]">
                  <InfoRow label="Open Int." value={formatCompact(cot.openInterest)} />
                  <InfoRow label="NC Long" value={formatCompact(cot.nonCommercialLong)} />
                  <InfoRow label="NC Short" value={formatCompact(cot.nonCommercialShort)} />
                  <InfoRow
                    label="Net"
                    value={formatCompact(ncNet)}
                    color={ncNet >= 0 ? '#00E676' : '#FF3D5A'}
                  />
                  <InfoRow label="Com. Long" value={formatCompact(cot.commercialLong)} />
                  <InfoRow label="Com. Short" value={formatCompact(cot.commercialShort)} />
                  <InfoRow label="Sm. Long" value={formatCompact(cot.smallTraderLong)} />
                  <InfoRow label="Sm. Short" value={formatCompact(cot.smallTraderShort)} />
                </GlowCard>
              </div>

              <GlowCard glowColor={color} className="p-5">
                <p
                  className="mb-4 text-[10px] font-bold tracking-[0.2em]"
                  style={{ color }}
                >
                  COMMITMENTS BREAKDOWN
                </p>
                <CotBar
                  label="Non-Commercial — Long"
                  value={cot.nonCommercialLong}
                  fraction={cot.nonCommercialLong / Math.max(1, cot.openInterest * 0.6)}
                  color="#00E676"
                />
                <CotBar
                  label="Non-Commercial — Short"
                  value={-cot.nonCommercialShort}
                  fraction={cot.nonCommercialShort / Math.max(1, cot.openInterest * 0.6)}
                  color="#FF3D5A"
                />
                <CotBar
                  label="Commercial — Long"
                  value={cot.commercialLong}
                  fraction={cot.commercialLong / Math.max(1, cot.openInterest * 0.6)}
                  color={color}
                />
                <CotBar
                  label="Commercial — Short"
                  value={-cot.commercialShort}
                  fraction={cot.commercialShort / Math.max(1, cot.openInterest * 0.6)}
                  color="rgba(255,61,90,0.75)"
                />
                <CotBar
                  label="Small Traders — Long"
                  value={cot.smallTraderLong}
                  fraction={cot.smallTraderLong / Math.max(1, cot.openInterest * 0.6)}
                  color="#FFB800"
                />
              </GlowCard>

              <GlowCard>
                <p className="mb-3 text-[10px] font-bold tracking-[0.2em] text-[#0088AA] dark:text-[#00D4FF]">
                  HOW TO READ COT
                </p>
                <div className="grid gap-2 text-xs sm:grid-cols-2">
                  <p><span className="font-semibold">🟢 Non-Commercials:</span> <span className="text-[#64748B]">Hedge funds & speculators — strongest signal</span></p>
                  <p><span className="font-semibold">🔴 Commercials:</span> <span className="text-[#64748B]">Hedgers — usually opposite to trend</span></p>
                  <p><span className="font-semibold">🟡 Small Traders:</span> <span className="text-[#64748B]">Retail — contrarian signal at extremes</span></p>
                  <p><span className="font-semibold">📊 Net Position:</span> <span className="text-[#64748B]">Increasing net longs = bullish bias</span></p>
                </div>
              </GlowCard>
            </div>
          ) : loadingIdx ? (
            <GlowCard className="flex items-center gap-3 p-5">
              <Loader2 className="h-4 w-4 animate-spin text-[#00D4FF]" />
              <span className="text-xs text-[#64748B]">Loading COT Index history from CFTC.gov...</span>
            </GlowCard>
          ) : !idxData ? (
            <GlowCard className="p-6 text-center text-xs text-[#64748B]">
              Historical COT Index data is not available for {cot.pair}. Try a major FX pair or commodity.
            </GlowCard>
          ) : (
            <GlowCard glowColor={color} className="space-y-4 p-5">
              <div className="flex items-center justify-between">
                <p className="text-[10px] font-bold tracking-[0.2em]" style={{ color }}>
                  COT INDEX & RSI
                </p>
                <span className="text-[10px] text-[#64748B]">{idxData.weeksOfData} wks</span>
              </div>

              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                <IndexBadge label="COT Index (3yr)" value={idxData.cotIndex} />
                <IndexBadge label="RSI 26wk" value={idxData.cotRsi26} />
                <IndexBadge label="RSI 52wk" value={idxData.cotRsi52} />
                <IndexBadge label="Wil-Co" value={idxData.wilcoIndex} />
              </div>

              {idxData.history.length > 0 && (
                <>
                  <div className="h-64 w-full overflow-x-auto">
                    <div className="h-full min-w-[600px]">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={idxData.history}>
                          <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                          <XAxis
                            dataKey="date"
                            tick={{ fill: '#64748B', fontSize: 10 }}
                            tickFormatter={(d: string) => d.slice(5)}
                            minTickGap={28}
                          />
                          <YAxis domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} tick={{ fill: '#64748B', fontSize: 10 }} width={28} />
                          <Tooltip
                            contentStyle={{
                              backgroundColor: '#111827',
                              border: '1px solid #1E2D4A',
                              borderRadius: 10,
                              fontSize: 11,
                            }}
                            formatter={(val: unknown) => `${Number(val).toFixed(0)}%`}
                          />
                          <Line type="monotone" dataKey="cotIndex" name="COT Index" stroke="#00D4FF" dot={false} strokeWidth={2} />
                          <Line type="monotone" dataKey="cotRsi26" name="RSI 26w" stroke="#FF3D5A" dot={false} strokeWidth={2} />
                          <Line type="monotone" dataKey="wilcoIndex" name="Wil-Co" stroke="#00E676" dot={false} strokeWidth={2} />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-4 text-[11px] text-[#64748B]">
                    <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-[#00D4FF]" /> COT Index</span>
                    <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-[#FF3D5A]" /> RSI 26w</span>
                    <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-[#00E676]" /> Wil-Co</span>
                  </div>
                </>
              )}

              <div className="rounded-lg bg-[#FFB800]/10 px-3 py-2 text-xs font-semibold text-[#FFB800]">
                {idxData.divergence}
              </div>
            </GlowCard>
          )}
        </>
      )}
    </div>
  );
}

function InfoRow({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <div className="flex items-center justify-between py-2 text-xs">
      <span className="text-[#64748B]">{label}</span>
      <span className="font-mono font-bold" style={color ? { color } : undefined}>
        {value}
      </span>
    </div>
  );
}

function IndexBadge({ label, value }: { label: string; value: number | null }) {
  const c = badgeColor(value);
  return (
    <div className="rounded-xl p-2.5 text-center" style={{ backgroundColor: `${c}1A` }}>
      <p className="font-mono text-lg font-black" style={{ color: c }}>
        {value !== null ? `${value.toFixed(0)}%` : '--'}
      </p>
      <p className="text-[10px]" style={{ color: c }}>
        {label}
      </p>
    </div>
  );
}
