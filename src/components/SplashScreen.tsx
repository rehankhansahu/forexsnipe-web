import { useEffect, useRef, useState } from 'react';

interface Candle {
  open: number;
  close: number;
  high: number;
  low: number;
}

export function SplashScreen({ onComplete }: { onComplete: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [progress, setProgress] = useState(0);
  const [fading, setFading] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const candles: Candle[] = [];
    let price = 1.085;
    for (let i = 0; i < 20; i++) {
      const open = price;
      const close = open + (Math.random() - 0.47) * 0.007;
      const high = Math.max(open, close) + Math.random() * 0.003;
      const low = Math.min(open, close) - Math.random() * 0.003;
      candles.push({ open, close, high, low });
      price = close;
    }

    const draw = () => {
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      const maxP = Math.max(...candles.map((c) => c.high));
      const minP = Math.min(...candles.map((c) => c.low));
      const range = maxP - minP || 1;
      const cw = w / candles.length;
      const bw = cw * 0.45;
      const pad = h * 0.08;
      const toY = (p: number) => pad + (1 - (p - minP) / range) * (h - pad * 2);

      candles.forEach((c, i) => {
        const cx = i * cw + cw / 2;
        const col = c.close >= c.open ? 'rgba(0,230,118,0.20)' : 'rgba(255,61,90,0.20)';
        ctx.strokeStyle = col;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(cx, toY(c.high));
        ctx.lineTo(cx, toY(c.low));
        ctx.stroke();

        const top = toY(Math.max(c.open, c.close));
        const bot = Math.max(top + 2, toY(Math.min(c.open, c.close)));
        ctx.fillStyle = col;
        ctx.fillRect(cx - bw / 2, top, bw, bot - top);
      });

      ctx.strokeStyle = 'rgba(0,230,118,0.22)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      candles.forEach((c, i) => {
        const x = i * cw + cw / 2;
        const y = toY(c.close);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();
    };

    draw();
    const candleTimer = setInterval(() => {
      const last = candles[candles.length - 1];
      const open = last.close;
      const close = open + (Math.random() - 0.47) * 0.005;
      const high = Math.max(open, close) + Math.random() * 0.002;
      const low = Math.min(open, close) - Math.random() * 0.002;
      candles.shift();
      candles.push({ open, close, high, low });
      draw();
    }, 350);

    const start = Date.now();
    const duration = 2600;
    const progTimer = setInterval(() => {
      const pct = Math.min(100, ((Date.now() - start) / duration) * 100);
      setProgress(pct);
      if (pct >= 100) {
        clearInterval(progTimer);
        setFading(true);
        setTimeout(onComplete, 350);
      }
    }, 40);

    return () => {
      window.removeEventListener('resize', resize);
      clearInterval(candleTimer);
      clearInterval(progTimer);
    };
  }, [onComplete]);

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#06080E] transition-opacity duration-300 ${
        fading ? 'opacity-0' : 'opacity-100'
      }`}
    >
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'linear-gradient(to bottom, rgba(6,8,14,0.55), rgba(6,8,14,0.82), #06080E 85%)',
        }}
      />

      <button
        onClick={onComplete}
        className="absolute right-5 top-5 z-10 rounded-full border border-[#1E2D4A] px-3.5 py-1.5 text-xs font-medium text-[#64748B] hover:border-[#00E676]/50 hover:text-[#00E676]"
      >
        Skip
      </button>

      <div className="relative z-10 flex w-full max-w-md flex-col items-center px-6 text-center">
        {/* Sniper scope icon */}
        <svg className="mb-5 h-24 w-24" viewBox="0 0 96 96">
          <circle
            cx="48"
            cy="48"
            r="34"
            fill="none"
            stroke="#00E676"
            strokeWidth="3"
            strokeDasharray="214"
            strokeDashoffset={214 - (214 * progress) / 100}
            transform="rotate(-90 48 48)"
          />
          <circle cx="48" cy="48" r="11" fill="none" stroke="#00E676" strokeOpacity="0.6" strokeWidth="2" />
          <line x1="6" y1="48" x2="34" y2="48" stroke="#00E676" strokeWidth="2.2" strokeLinecap="round" />
          <line x1="62" y1="48" x2="90" y2="48" stroke="#00E676" strokeWidth="2.2" strokeLinecap="round" />
          <line x1="48" y1="6" x2="48" y2="34" stroke="#00E676" strokeWidth="2.2" strokeLinecap="round" />
          <line x1="48" y1="62" x2="48" y2="90" stroke="#00E676" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="48" cy="48" r="3.5" fill="#00E676" />
        </svg>

        <h1 className="font-orbitron text-4xl font-black tracking-wide sm:text-5xl">
          <span className="text-white drop-shadow-[0_0_20px_rgba(0,230,118,0.4)]">Forex</span>
          <span className="text-[#00E676] drop-shadow-[0_0_25px_rgba(0,230,118,0.7)]">Snipe</span>
        </h1>

        <div
          className="my-3 h-0.5 rounded-full transition-all duration-300"
          style={{
            width: `${Math.min(260, (progress / 100) * 260)}px`,
            background: 'linear-gradient(90deg, transparent, #00E676, #FFB800, transparent)',
          }}
        />

        <p className="font-orbitron text-[10px] font-medium tracking-[0.3em] text-[#64748B]">
          PRECISION MARKET INTELLIGENCE
        </p>

        <div className="my-8 w-full rounded-r-xl border-l-[3px] border-[#00E676] bg-[#00E676]/[0.05] p-4 text-left">
          <p className="text-sm italic leading-relaxed text-[#E2E8F0]/85">
            &ldquo;Snipers don&apos;t spray bullets.
            <br />
            They wait. They aim. They strike.
            <br />
            Trade like a sniper.&rdquo;
          </p>
          <p className="mt-2 text-[11px] font-semibold text-[#00E676]/75">
            — ForexSnipe Philosophy
          </p>
        </div>

        <div className="w-full px-4">
          <div className="mb-1.5 flex items-center justify-between text-[11px]">
            <span className="text-[#64748B]">Loading markets...</span>
            <span className="font-mono font-bold text-[#00E676]">{Math.floor(progress)}%</span>
          </div>
          <div className="h-1 w-full overflow-hidden rounded-full bg-[#00E676]/15">
            <div
              className="h-full rounded-full transition-all duration-75"
              style={{
                width: `${progress}%`,
                background: 'linear-gradient(90deg, #00E676, #FFB800)',
                boxShadow: '0 0 8px rgba(0,230,118,0.5)',
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
