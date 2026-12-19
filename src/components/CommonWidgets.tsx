import React from 'react';
import { formatCompact } from '../utils/themeColors';

export function GlowCard({
  children,
  className = '',
  glowColor,
}: {
  children: React.ReactNode;
  className?: string;
  glowColor?: string;
}) {
  return (
    <div
      className={`w-full rounded-2xl border border-[#D1D9F0] bg-white p-4 transition-colors dark:border-[#1E2D4A] dark:bg-[#111827] ${className}`}
      style={
        glowColor
          ? {
              borderColor: `${glowColor}4D`,
              boxShadow: `0 0 24px ${glowColor}14`,
            }
          : undefined
      }
    >
      {children}
    </div>
  );
}

export function LiveDot() {
  return <span className="inline-block h-2 w-2 rounded-full bg-[#00E676] animate-live-dot" title="Live" />;
}

export function SectionHeader({
  label,
  title,
  titleAccent,
}: {
  label: string;
  title: string;
  titleAccent?: string;
}) {
  return (
    <div className="mb-3.5">
      <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#64748B]">
        {label}
      </p>
      <h1 className="mt-1 text-2xl font-extrabold leading-tight text-[#0F172A] dark:text-[#E2E8F0]">
        {title}{' '}
        {titleAccent && <span className="text-[#00E676]">{titleAccent}</span>}
      </h1>
    </div>
  );
}

export function CurrencyTag({ currency }: { currency: string }) {
  return (
    <span className="rounded border border-[#00D4FF]/30 bg-[#00D4FF]/10 px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#00D4FF]">
      {currency}
    </span>
  );
}

export function ImpactBadge({ impact }: { impact: string }) {
  const color =
    impact === 'HIGH' ? '#FF3D5A' : impact === 'MED' ? '#FFB800' : '#64748B';
  return (
    <span
      className="rounded px-1.5 py-0.5 text-[9px] font-extrabold tracking-wider"
      style={{
        color,
        backgroundColor: `${color}26`,
        border: `1px solid ${color}66`,
      }}
    >
      {impact}
    </span>
  );
}

export function SentimentBadge({ sentiment }: { sentiment: string }) {
  const cfg =
    sentiment === 'bullish'
      ? { color: '#00E676', text: '▲ BULLISH' }
      : sentiment === 'bearish'
      ? { color: '#FF3D5A', text: '▼ BEARISH' }
      : { color: '#64748B', text: '● NEUTRAL' };

  return (
    <span
      className="rounded-md px-2 py-1 text-[10px] font-bold tracking-wider"
      style={{
        color: cfg.color,
        backgroundColor: `${cfg.color}1F`,
        border: `1px solid ${cfg.color}4D`,
      }}
    >
      {cfg.text}
    </span>
  );
}

export function CotBar({
  label,
  value,
  fraction,
  color,
}: {
  label: string;
  value: number;
  fraction: number;
  color: string;
}) {
  const pct = Math.max(0, Math.min(100, (Number.isFinite(fraction) ? fraction : 0) * 100));
  return (
    <div className="mb-3 last:mb-0">
      <div className="mb-1 flex items-center justify-between text-[11px]">
        <span className="text-[#64748B]">{label}</span>
        <span
          className="font-mono font-bold"
          style={{ color: value >= 0 ? '#00E676' : '#FF3D5A' }}
        >
          {value >= 0 ? `+${formatCompact(value)}` : formatCompact(value)}
        </span>
      </div>
      <div
        className="h-1.5 w-full overflow-hidden rounded-full"
        style={{ backgroundColor: `${color}1A` }}
      >
        <div
          className="h-full rounded-full transition-all duration-300"
          style={{
            width: `${pct}%`,
            backgroundColor: color,
            boxShadow: `0 0 8px ${color}66`,
          }}
        />
      </div>
    </div>
  );
}

export function DonutChart({ pct, color }: { pct: number; color: string }) {
  const safe = Math.max(0, Math.min(1, Number.isFinite(pct) ? pct : 0.5));
  const size = 128;
  const stroke = 14;
  const r = (size - stroke) / 2 - 2;
  const c = 2 * Math.PI * r;
  const greenLen = c * safe;
  const redLen = c * (1 - safe);

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="mx-auto">
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke="#1A2235"
        strokeWidth={stroke}
      />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke="#00E676"
        strokeWidth={stroke}
        strokeLinecap="round"
        strokeDasharray={`${greenLen} ${c}`}
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
      />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke="#FF3D5A"
        strokeOpacity={0.7}
        strokeWidth={stroke}
        strokeLinecap="round"
        strokeDasharray={`${redLen} ${c}`}
        strokeDashoffset={-greenLen}
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
      />
      <text
        x="50%"
        y="50%"
        textAnchor="middle"
        dominantBaseline="central"
        fill={color}
        className="font-mono text-xl font-black"
      >
        {(safe * 100).toFixed(0)}%
      </text>
    </svg>
  );
}
