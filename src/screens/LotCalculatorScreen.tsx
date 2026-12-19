import { useMemo, useState } from 'react';
import { Info } from 'lucide-react';
import { useData } from '../context/DataContext';
import { GlowCard, SectionHeader } from '../components/CommonWidgets';
import type { ForexPair } from '../types/models';

const COMMODITY_CONTRACT_SIZE: Record<string, number> = {
  'XAU/USD': 100,
  'XAG/USD': 5000,
  PLATINUM: 50,
  PALLADIUM: 100,
  COPPER: 25000,
  'WTI OIL': 1000,
  BRENT: 1000,
  'NAT GAS': 10000,
};

const COMMODITY_PIP_SIZE: Record<string, number> = {
  'XAU/USD': 0.01,
  'XAG/USD': 0.001,
  PLATINUM: 0.01,
  PALLADIUM: 0.01,
  COPPER: 0.0001,
  'WTI OIL': 0.01,
  BRENT: 0.01,
  'NAT GAS': 0.001,
};

function getPipSize(pair: string, category: string, refPrice: number): number {
  if (category === 'Commodities') return COMMODITY_PIP_SIZE[pair] ?? 0.01;
  if (pair.includes('JPY')) return 0.01;
  if (refPrice > 50) return 0.01;
  return 0.0001;
}

function getQuoteToUsdRate(pair: string, allPairs: ForexPair[]): number | null {
  const parts = pair.split('/');
  if (parts.length !== 2) return null;
  const quote = parts[1];
  if (quote === 'USD') return 1;
  for (const p of allPairs) {
    if (p.pair === `${quote}/USD`) return p.price;
    if (p.pair === `USD/${quote}`) return p.price > 0 ? 1 / p.price : null;
  }
  return null;
}

export function LotCalculatorScreen() {
  const { pairs } = useData();
  const [balance, setBalance] = useState('1000');
  const [riskPct, setRiskPct] = useState('1');
  const [pipsInput, setPipsInput] = useState('');
  const [entry, setEntry] = useState('');
  const [sl, setSl] = useState('');
  const [tp, setTp] = useState('');
  const [manualPipValueInput, setManualPipValueInput] = useState('');
  const [manualPipValue, setManualPipValue] = useState(false);
  const [selectedPair, setSelectedPair] = useState('EUR/USD');
  const [priceMode, setPriceMode] = useState(false);

  const calcPairs = useMemo(
    () => pairs.filter((p) => p.category === 'Forex' || p.category === 'Commodities'),
    [pairs]
  );
  const selected = calcPairs.find((p) => p.pair === selectedPair) ?? calcPairs[0];
  const refPrice = selected?.price ?? 0;
  const category = selected?.category ?? 'Forex';

  const balNum = parseFloat(balance) || 0;
  const riskNum = parseFloat(riskPct) || 0;
  const riskAmount = (balNum * riskNum) / 100;

  const pipSize = getPipSize(selectedPair, category, refPrice);

  let pips: number | null = null;
  if (priceMode) {
    const e = parseFloat(entry);
    const s = parseFloat(sl);
    if (!Number.isNaN(e) && !Number.isNaN(s) && e !== s) {
      pips = Math.abs(e - s) / pipSize;
    }
  } else {
    const p = parseFloat(pipsInput);
    pips = Number.isNaN(p) ? null : p;
  }

  let pipValuePerStdLot: number | null = null;
  if (manualPipValue) {
    const m = parseFloat(manualPipValueInput);
    pipValuePerStdLot = Number.isNaN(m) ? null : m;
  } else if (category === 'Commodities') {
    pipValuePerStdLot = pipSize * (COMMODITY_CONTRACT_SIZE[selectedPair] ?? 100);
  } else {
    const quoteRate = getQuoteToUsdRate(selectedPair, pairs);
    if (quoteRate !== null) pipValuePerStdLot = pipSize * 100_000 * quoteRate;
  }

  const lots =
    pips !== null && pips > 0 && pipValuePerStdLot !== null && pipValuePerStdLot > 0 && riskAmount > 0
      ? riskAmount / (pips * pipValuePerStdLot)
      : null;

  let rr: number | null = null;
  if (priceMode) {
    const e = parseFloat(entry);
    const s = parseFloat(sl);
    const t = parseFloat(tp);
    if (!Number.isNaN(e) && !Number.isNaN(s) && !Number.isNaN(t) && Math.abs(e - s) > 0) {
      rr = Math.abs(t - e) / Math.abs(e - s);
    }
  }

  const unitsPerLot =
    category === 'Commodities' ? COMMODITY_CONTRACT_SIZE[selectedPair] ?? 100 : 100_000;

  return (
    <div className="space-y-4">
      <SectionHeader label="Risk Management" title="Lot" titleAccent="Calculator" />

      <div className="grid gap-4 lg:grid-cols-12">
        {/* Left Inputs Column */}
        <div className="space-y-4 lg:col-span-7">
          <GlowCard>
            <p className="mb-3 text-[11px] font-bold tracking-[0.15em] text-[#64748B]">
              ACCOUNT & RISK
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              <LabeledInput label="Account Balance ($)" value={balance} onChange={setBalance} />
              <LabeledInput label="Risk per Trade (%)" value={riskPct} onChange={setRiskPct} />
            </div>
            <p className="mt-2.5 text-xs font-semibold text-[#FFB800]">
              Risking ${riskAmount.toFixed(2)} on this trade
            </p>
          </GlowCard>

          <GlowCard>
            <p className="mb-3 text-[11px] font-bold tracking-[0.15em] text-[#64748B]">
              INSTRUMENT
            </p>
            <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
              {calcPairs.map((p) => {
                const isSel = p.pair === selectedPair;
                const col = p.category === 'Commodities' ? '#E040FB' : '#00D4FF';
                return (
                  <button
                    key={p.pair}
                    onClick={() => setSelectedPair(p.pair)}
                    className="shrink-0 rounded-full px-3 py-1.5 text-[11px] font-bold transition-all"
                    style={{
                      backgroundColor: isSel ? `${col}26` : undefined,
                      border: `1px solid ${isSel ? col : 'transparent'}`,
                      color: isSel ? col : '#64748B',
                    }}
                  >
                    <span className={!isSel ? 'dark:text-[#94A3B8]' : ''}>{p.pair}</span>
                  </button>
                );
              })}
            </div>
            <p className="mt-2.5 font-mono text-[11px] text-[#64748B]">
              Current price: {refPrice.toFixed(refPrice > 50 ? 2 : 4)} &bull; {category}
            </p>
          </GlowCard>

          <GlowCard>
            <p className="mb-3 text-[11px] font-bold tracking-[0.15em] text-[#64748B]">
              PIP VALUE
            </p>
            <div className="grid grid-cols-2 gap-2">
              <ModeButton
                label="Auto (Live)"
                active={!manualPipValue}
                onClick={() => setManualPipValue(false)}
              />
              <ModeButton
                label="Manual"
                active={manualPipValue}
                onClick={() => setManualPipValue(true)}
              />
            </div>
            {manualPipValue ? (
              <div className="mt-3">
                <LabeledInput
                  label="Pip Value per Standard Lot ($)"
                  value={manualPipValueInput}
                  onChange={setManualPipValueInput}
                  placeholder="e.g. 10"
                />
                <p className="mt-1.5 text-[11px] text-[#64748B]">
                  No live data needed — enter the pip value your broker quotes.
                </p>
              </div>
            ) : (
              <p className="mt-2.5 text-xs font-semibold text-[#00D4FF]">
                {pipValuePerStdLot !== null
                  ? `Live pip value: $${pipValuePerStdLot.toFixed(2)} per standard lot`
                  : 'Waiting for live price data...'}
              </p>
            )}
          </GlowCard>

          <GlowCard>
            <p className="mb-3 text-[11px] font-bold tracking-[0.15em] text-[#64748B]">
              STOP LOSS
            </p>
            <div className="grid grid-cols-2 gap-2">
              <ModeButton
                label="Pips/Points"
                active={!priceMode}
                onClick={() => setPriceMode(false)}
              />
              <ModeButton
                label="Entry → SL Price"
                active={priceMode}
                onClick={() => setPriceMode(true)}
              />
            </div>
            <div className="mt-3 space-y-3">
              {!priceMode ? (
                <LabeledInput
                  label="Stop Loss (pips/points)"
                  value={pipsInput}
                  onChange={setPipsInput}
                  placeholder="e.g. 20"
                />
              ) : (
                <>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <LabeledInput label="Entry Price" value={entry} onChange={setEntry} placeholder="e.g. 1.0850" />
                    <LabeledInput label="Stop Loss Price" value={sl} onChange={setSl} placeholder="e.g. 1.0830" />
                  </div>
                  <LabeledInput
                    label="Take Profit Price (optional)"
                    value={tp}
                    onChange={setTp}
                    placeholder="e.g. 1.0890"
                  />
                  {pips !== null && (
                    <p className="text-xs font-bold text-[#00D4FF]">= {pips.toFixed(1)} pips/points</p>
                  )}
                  {rr !== null && (
                    <p className="text-xs font-bold text-[#00E676]">Risk:Reward = 1:{rr.toFixed(2)}</p>
                  )}
                </>
              )}
            </div>
          </GlowCard>
        </div>

        {/* Right Result Column */}
        <div className="space-y-4 lg:col-span-5">
          <GlowCard glowColor="#00E676" className="p-6 text-center lg:sticky lg:top-20">
            <p className="text-[11px] font-bold tracking-[0.15em] text-[#64748B]">
              RECOMMENDED POSITION SIZE
            </p>
            <p className="mt-3 font-mono text-5xl font-black text-[#00E676]">
              {lots !== null ? lots.toFixed(2) : '--'}
            </p>
            <p className="mt-1 text-xs text-[#64748B]">Standard Lots</p>

            {lots !== null ? (
              <div className="mt-5 grid grid-cols-3 gap-2">
                <ResultChip label="Mini Lots" value={(lots * 10).toFixed(1)} color="#00D4FF" />
                <ResultChip label="Micro Lots" value={(lots * 100).toFixed(1)} color="#FFB800" />
                <ResultChip
                  label={category === 'Commodities' ? 'Units/oz' : 'Units'}
                  value={Math.round(lots * unitsPerLot).toLocaleString()}
                  color="#FF3D5A"
                />
              </div>
            ) : (
              <p className="mt-4 text-xs text-[#64748B]">
                Fill in balance, risk % and stop loss to calculate
              </p>
            )}

            <div className="mt-5 flex items-start gap-2.5 rounded-xl bg-[#EEF2FF] p-3 text-left dark:bg-[#1A2235]">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#64748B]" />
              <p className="text-[11px] leading-relaxed text-[#64748B]">
                {category === 'Commodities'
                  ? 'Commodity contract sizes (oz/lbs per lot) vary by broker. Values shown use common industry defaults — always confirm your broker’s exact contract specification before trading.'
                  : 'Pip value is derived from live prices in this app. Exotic pairs use an approximation. Always double-check against your broker before placing a trade.'}
              </p>
            </div>
          </GlowCard>
        </div>
      </div>
    </div>
  );
}

function LabeledInput({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[11px] font-semibold text-[#64748B]">{label}</span>
      <input
        type="number"
        step="any"
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-lg bg-[#EEF2FF] px-3 py-2.5 font-mono text-sm font-bold text-[#0F172A] outline-none ring-1 ring-transparent transition-all focus:ring-[#00D4FF] dark:bg-[#1A2235] dark:text-[#E2E8F0]"
      />
    </label>
  );
}

function ModeButton({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`rounded-lg py-2.5 text-xs font-bold transition-all ${
        active
          ? 'border border-[#00D4FF] bg-[#00D4FF]/15 text-[#00D4FF]'
          : 'border border-transparent bg-[#EEF2FF] text-[#64748B] dark:bg-[#1A2235]'
      }`}
    >
      {label}
    </button>
  );
}

function ResultChip({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div className="rounded-lg p-2" style={{ backgroundColor: `${color}1A` }}>
      <p className="font-mono text-sm font-black" style={{ color }}>
        {value}
      </p>
      <p className="text-[10px] font-medium" style={{ color }}>
        {label}
      </p>
    </div>
  );
}
