import { useMemo, useState } from 'react';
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
import type { CotIndicesResult, SeasonalityStat } from '../types/models';
import { GlowCard, SectionHeader } from '../components/CommonWidgets';
import { CATEGORIES } from '../utils/themeColors';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function badgeColor(v: number | null) {
  if (v === null) return '#64748B';
  if (v >= 80) return '#FF3D5A';
  if (v <= 20) return '#00E676';
  return '#FFB800';
}

export function SeasonalScreen() {
  const { pairs, getSeasonality, getCotIndices } = useData();
  const [category, setCategory] = useState<string>('Commodities');
  const [view, setView] = useState<'Overview' | 'Index Chart'>('Overview');
  const [selectedPair, setSelectedPair] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [seasonData, setSeasonData] = useState<Record<number, SeasonalityStat>>({});
  const [cotIdx, setCotIdx] = useState<CotIndicesResult | null>(null);

  const catPairs = useMemo(
    () => pairs.filter((p) => p.category === category),
    [pairs, category]
  );
  const currentMonth = new Date().getMonth() + 1;

  const loadPair = async (pair: string) => {
    setLoading(true);
    setSelectedPair(pair);
    setSeasonData({});
    setCotIdx(null);
    const [sd, ci] = await Promise.all([
      getSeasonality(pair, category),
      getCotIndices(pair),
    ]);
    setSeasonData(sd);
    setCotIdx(ci);
    setLoading(false);
  };

  return (
    <div className="space-y-4">
      <SectionHeader label="Historical Tendency" title="Seasonal" titleAccent="Analysis" />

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
          return (
            <button
              key={cat}
              onClick={() => {
                setCategory(cat);
                setSelectedPair(null);
                setSeasonData({});
                setCotIdx(null);
              }}
              className={`shrink-0 rounded-full border px-3.5 py-2 text-xs font-bold transition-all ${
                sel
                  ? 'border-[#00D4FF] bg-[#00D4FF]/15 text-[#00D4FF]'
                  : 'border-transparent bg-[#EEF2FF] text-[#64748B] dark:bg-[#1A2235]'
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {/* Pair Chips */}
      <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
        {catPairs.map((p) => {
          const sel = p.pair === selectedPair;
          return (
            <button
              key={p.pair}
              onClick={() => loadPair(p.pair)}
              className={`shrink-0 rounded-full border px-3 py-1.5 font-mono text-[11px] font-bold transition-all ${
                sel
                  ? 'border-[#FFB800] bg-[#FFB800]/15 text-[#FFB800]'
                  : 'border-[#D1D9F0] bg-white text-[#64748B] dark:border-[#1E2D4A] dark:bg-[#111827]'
              }`}
            >
              {p.pair}
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="flex items-center justify-center gap-2 py-14 text-sm text-[#64748B]">
          <Loader2 className="h-5 w-5 animate-spin text-[#00D4FF]" />
          <span>Loading historical data...</span>
        </div>
      ) : !selectedPair ? (
        <div className="py-14 text-center text-sm text-[#64748B]">
          Pick an instrument above to see its monthly seasonal tendency
        </div>
      ) : Object.keys(seasonData).length === 0 ? (
        <div className="py-14 text-center text-sm text-[#64748B]">
          Not enough historical data for {selectedPair}
        </div>
      ) : (
        <div className="space-y-4">
          <GlowCard className="flex items-start gap-2.5 p-3.5">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#64748B]" />
            <p className="text-[11px] leading-relaxed text-[#64748B]">
              Monthly returns for <span className="font-semibold text-[#0F172A] dark:text-[#E2E8F0]">{selectedPair}</span>{' '}
              averaged across all available years (~13–15y) from Yahoo Finance. Past patterns do not guarantee future results.
            </p>
          </GlowCard>

          {view === 'Index Chart' ? (
            !cotIdx ? (
              <GlowCard className="p-6 text-center text-xs text-[#64748B]">
                No institutional COT Index history is available for {selectedPair}.
              </GlowCard>
            ) : (
              <GlowCard glowColor="#FFB800" className="space-y-4 p-5">
                <p className="text-[10px] font-bold tracking-[0.15em] text-[#64748B]">
                  COT POSITIONING (INSTITUTIONAL)
                </p>
                <div className="grid grid-cols-2 gap-3 text-center">
                  <div>
                    <p
                      className="font-mono text-2xl font-black"
                      style={{ color: badgeColor(cotIdx.cotIndex) }}
                    >
                      {cotIdx.cotIndex !== null ? `${cotIdx.cotIndex.toFixed(0)}%` : '--'}
                    </p>
                    <p className="text-[10px]" style={{ color: badgeColor(cotIdx.cotIndex) }}>
                      COT Index (Speculators)
                    </p>
                  </div>
                  <div>
                    <p
                      className="font-mono text-2xl font-black"
                      style={{ color: badgeColor(cotIdx.wilcoIndex) }}
                    >
                      {cotIdx.wilcoIndex !== null ? `${cotIdx.wilcoIndex.toFixed(0)}%` : '--'}
                    </p>
                    <p className="text-[10px]" style={{ color: badgeColor(cotIdx.wilcoIndex) }}>
                      Wil-Co Index (Hedgers)
                    </p>
                  </div>
                </div>

                {cotIdx.history.length > 0 && (
                  <div className="h-60 w-full overflow-x-auto">
                    <div className="h-full min-w-[600px]">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={cotIdx.history}>
                          <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                          <XAxis dataKey="date" tick={{ fill: '#64748B', fontSize: 10 }} tickFormatter={(d: string) => d.slice(5)} minTickGap={28} />
                          <YAxis domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} tick={{ fill: '#64748B', fontSize: 10 }} width={28} />
                          <Tooltip
                            contentStyle={{ backgroundColor: '#111827', border: '1px solid #1E2D4A', borderRadius: 10, fontSize: 11 }}
                            formatter={(val: unknown) => `${Number(val).toFixed(0)}%`}
                          />
                          <Line type="monotone" dataKey="cotIndex" name="COT Index" stroke="#00D4FF" dot={false} strokeWidth={2} />
                          <Line type="monotone" dataKey="cotRsi26" name="RSI 26w" stroke="#FF3D5A" dot={false} strokeWidth={2} />
                          <Line type="monotone" dataKey="wilcoIndex" name="Wil-Co" stroke="#00E676" dot={false} strokeWidth={2} />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                )}
                <p className="text-xs font-semibold text-[#FFB800]">{cotIdx.divergence}</p>
              </GlowCard>
            )
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              {MONTHS.map((mName, idx) => {
                const m = idx + 1;
                const stat = seasonData[m];
                if (!stat) return null;
                const isCurrent = m === currentMonth;
                const bullPct = stat.total > 0 ? (stat.positive / stat.total) * 100 : 0;
                const color = stat.avg >= 0 ? '#00E676' : '#FF3D5A';
                return (
                  <GlowCard
                    key={mName}
                    glowColor={isCurrent ? '#FFB800' : color}
                    className="flex items-center gap-3 p-3.5"
                  >
                    <div className="w-11 shrink-0">
                      <p
                        className="text-sm font-black"
                        style={isCurrent ? { color: '#FFB800' } : undefined}
                      >
                        {mName}
                      </p>
                      {isCurrent && (
                        <p className="text-[9px] font-bold text-[#FFB800]">NOW</p>
                      )}
                    </div>
                    <div className="h-5 flex-1 overflow-hidden rounded-md bg-[#FF3D5A]/15">
                      <div
                        className="h-full bg-[#00E676]/70 transition-all duration-300"
                        style={{ width: `${Math.max(0, Math.min(100, bullPct))}%` }}
                      />
                    </div>
                    <div className="w-24 shrink-0 text-right">
                      <p className="font-mono text-xs font-extrabold" style={{ color }}>
                        {stat.avg >= 0 ? '+' : ''}
                        {stat.avg.toFixed(2)}%
                      </p>
                      <p className="text-[10px] text-[#64748B]">
                        {bullPct.toFixed(0)}% bull ({stat.positive}/{stat.total})
                      </p>
                    </div>
                  </GlowCard>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
