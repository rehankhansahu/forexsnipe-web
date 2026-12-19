import { useMemo, useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight, Info } from 'lucide-react';
import { useData } from '../context/DataContext';
import { CurrencyTag, ImpactBadge, SectionHeader } from '../components/CommonWidgets';
import { CATEGORIES, getCategoryColor, getCategoryEmoji } from '../utils/themeColors';

const IMPACTS = ['ALL', 'HIGH', 'MED', 'LOW'] as const;

function dayLabel(d: Date): string {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const cmp = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const diffDays = Math.round((cmp - today) / 86_400_000);
  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Tomorrow';
  if (diffDays === -1) return 'Yesterday';
  return d.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
}

export function CalendarScreen() {
  const { calendar } = useData();
  const [category, setCategory] = useState<string>('Forex');
  const [impact, setImpact] = useState<string>('ALL');
  const [selectedDate, setSelectedDate] = useState<Date>(() => new Date());

  const isWeekend = selectedDate.getDay() === 0 || selectedDate.getDay() === 6;

  const filtered = useMemo(() => {
    let list = calendar.filter((e) => e.category === category);
    if (impact !== 'ALL') list = list.filter((e) => e.impact === impact);
    return list;
  }, [calendar, category, impact]);

  const changeDay = (delta: number) => {
    setSelectedDate((prev) => new Date(prev.getTime() + delta * 86_400_000));
  };

  return (
    <div className="space-y-4">
      <SectionHeader
        label="FRED / Federal Reserve — CPI, NFP & FOMC"
        title="Economic"
        titleAccent="Calendar"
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
                backgroundColor: sel ? `${cc}2E` : undefined,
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

      {/* Date Navigator */}
      <div className="flex items-center justify-between rounded-xl border border-[#D1D9F0] bg-white px-2 py-2 dark:border-[#1E2D4A] dark:bg-[#111827]">
        <button
          onClick={() => changeDay(-1)}
          className="rounded-lg p-1.5 text-[#00D4FF] hover:bg-[#00D4FF]/10"
          aria-label="Previous day"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
        <div className="flex items-center gap-2 text-sm font-bold">
          <CalendarDays className="h-4 w-4 text-[#00D4FF]" />
          <span className="truncate">{dayLabel(selectedDate)}</span>
        </div>
        <button
          onClick={() => changeDay(1)}
          className="rounded-lg p-1.5 text-[#00D4FF] hover:bg-[#00D4FF]/10"
          aria-label="Next day"
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>

      {/* Impact Filter */}
      <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
        {IMPACTS.map((imp) => {
          const sel = imp === impact;
          const c = imp === 'HIGH' ? '#FF3D5A' : imp === 'MED' ? '#FFB800' : imp === 'LOW' ? '#64748B' : '#00D4FF';
          return (
            <button
              key={imp}
              onClick={() => setImpact(imp)}
              className="rounded-full border px-3.5 py-1.5 text-[11px] font-bold transition-all"
              style={{
                backgroundColor: sel ? `${c}2E` : undefined,
                borderColor: sel ? c : 'rgba(100,116,139,0.28)',
                color: sel ? c : '#64748B',
              }}
            >
              {imp}
            </button>
          );
        })}
      </div>

      {isWeekend && (
        <div className="flex items-center gap-2 rounded-xl border border-[#FFB800]/30 bg-[#FFB800]/10 px-3.5 py-2.5 text-xs text-[#64748B]">
          <Info className="h-4 w-4 shrink-0 text-[#FFB800]" />
          <span>Markets are closed on weekends — fewer events scheduled. Try a weekday for full calendar.</span>
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="py-12 text-center">
          <p className="text-4xl">{getCategoryEmoji(category)}</p>
          <p className="mt-2 text-sm text-[#64748B]">No {category} events for this view</p>
        </div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {filtered.map((ev, i) => {
            const impactColor =
              ev.impact === 'HIGH' ? '#FF3D5A' : ev.impact === 'MED' ? '#FFB800' : '#64748B';
            const isPending = !ev.actual || ev.actual === '—';
            return (
              <div
                key={`${ev.event}-${i}`}
                className="overflow-hidden rounded-xl border border-[#D1D9F0] bg-white dark:border-[#1E2D4A] dark:bg-[#111827]"
              >
                <div className="h-1 w-full" style={{ backgroundColor: impactColor }} />
                <div className="p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[11px] font-bold text-[#64748B]">{ev.time}</span>
                      <CurrencyTag currency={ev.currency} />
                      <ImpactBadge impact={ev.impact} />
                    </div>
                    {isPending && (
                      <span className="rounded bg-[#EEF2FF] px-2 py-0.5 text-[9px] font-bold tracking-wider text-[#64748B] dark:bg-[#1A2235]">
                        PENDING
                      </span>
                    )}
                  </div>
                  <p className="mt-2.5 text-sm font-semibold">{ev.event}</p>
                  <div className="mt-3 grid grid-cols-3 gap-2">
                    <DataCell
                      label="Actual"
                      value={ev.actual || '—'}
                      color={ev.isBetter === true ? '#00E676' : ev.isBetter === false ? '#FF3D5A' : undefined}
                    />
                    <DataCell label="Forecast" value={ev.forecast || '—'} />
                    <DataCell label="Previous" value={ev.previous || '—'} />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function DataCell({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <div>
      <p className="text-[9px] uppercase tracking-wider text-[#64748B]">{label}</p>
      <p className="mt-0.5 font-mono text-xs font-bold" style={color ? { color } : undefined}>
        {value}
      </p>
    </div>
  );
}
