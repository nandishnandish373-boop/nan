interface RingProgressProps {
  value: number;
  max: number;
  size?: number;
  stroke?: number;
  label: string;
  valueText: string;
  sublabel?: string;
}

export function RingProgress({
  value,
  max,
  size = 112,
  stroke = 8,
  label,
  valueText,
  sublabel,
}: RingProgressProps) {
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const pct = max > 0 ? Math.max(0, Math.min(1, value / max)) : 0;
  const offset = circumference * (1 - pct);

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            style={{ stroke: 'rgba(var(--accent-rgb), 0.16)' }}
            strokeWidth={stroke}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="url(#emeraldRingGrad)"
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            className="transition-[stroke-dashoffset] duration-500 ease-out"
          />
          <defs>
            <linearGradient id="emeraldRingGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" style={{ stopColor: 'var(--accent)' }} />
              <stop offset="100%" style={{ stopColor: 'var(--accent-2)' }} />
            </linearGradient>
          </defs>
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="font-mono text-lg font-semibold text-white tabular-nums leading-tight">
            {valueText}
          </span>
          {sublabel && <span className="text-[11px] text-zinc-400">{sublabel}</span>}
        </div>
      </div>
      <span className="text-xs font-medium text-zinc-300">{label}</span>
    </div>
  );
}
