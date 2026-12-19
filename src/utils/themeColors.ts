export const APP_COLORS = {
  navy: '#0A0F1E',
  navyCard: '#111827',
  navyCard2: '#1A2235',
  navyBorder: '#1E2D4A',
  cyan: '#00D4FF',
  gold: '#FFB800',
  green: '#00E676',
  red: '#FF3D5A',
  orange: '#FF9800',
  magenta: '#E040FB',
  mutedDark: '#64748B',
};

export const CATEGORIES = [
  'Forex',
  'Indices',
  'Stocks',
  'Crypto',
  'Commodities',
  'Futures',
] as const;

export function getCategoryColor(cat: string): string {
  switch (cat) {
    case 'Forex':
      return APP_COLORS.cyan;
    case 'Indices':
      return APP_COLORS.gold;
    case 'Stocks':
      return APP_COLORS.green;
    case 'Crypto':
      return APP_COLORS.orange;
    case 'Commodities':
      return APP_COLORS.magenta;
    case 'Futures':
      return APP_COLORS.red;
    default:
      return APP_COLORS.cyan;
  }
}

export function getCategoryEmoji(cat: string): string {
  switch (cat) {
    case 'Forex':
      return '💱';
    case 'Indices':
      return '📈';
    case 'Stocks':
      return '🏢';
    case 'Crypto':
      return '₿';
    case 'Commodities':
      return '🛢️';
    case 'Futures':
      return '🔮';
    default:
      return '📊';
  }
}

export function formatCompact(v: number): string {
  if (Math.abs(v) >= 1_000_000) return `${(v / 1_000_000).toFixed(1)}M`;
  if (Math.abs(v) >= 1_000) return `${(v / 1_000).toFixed(1)}K`;
  return String(Math.round(v));
}

export function formatOI(oi: number): string {
  if (oi >= 1_000_000) return `${(oi / 1_000_000).toFixed(2)}M`;
  if (oi >= 1_000) return `${(oi / 1_000).toFixed(1)}K`;
  return String(oi);
}
