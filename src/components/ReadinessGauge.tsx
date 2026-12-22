import { EXAM_SPECS } from '../data/domains';

interface ReadinessGaugeProps {
  scaledScore: number;
  percent: number;
  band: string;
}

/**
 * Semicircular CLF-C02 Readiness Instrument (100 to 1000 scale).
 * Shows pass line (700) and recommended booking threshold (750).
 */
export default function ReadinessGauge({ scaledScore, percent, band }: ReadinessGaugeProps) {
  const cx = 140;
  const cy = 128;
  const radius = 104;
  const circumference = Math.PI * radius;

  const ratio = Math.max(0, Math.min(1, (scaledScore - 100) / 900));
  const strokeOffset = circumference * (1 - ratio);

  // Tick angle helper (180 deg left -> 0 deg right)
  const tickPos = (score: number, rInner: number, rOuter: number) => {
    const t = (score - 100) / 900;
    const angle = Math.PI * (1 - t);
    return {
      x1: cx + Math.cos(angle) * rInner,
      y1: cy - Math.sin(angle) * rInner,
      x2: cx + Math.cos(angle) * rOuter,
      y2: cy - Math.sin(angle) * rOuter,
      lx: cx + Math.cos(angle) * (rOuter + 16),
      ly: cy - Math.sin(angle) * (rOuter + 12),
    };
  };

  const passTick = tickPos(EXAM_SPECS.passingScaledScore, radius - 12, radius + 12);
  const bookTick = tickPos(EXAM_SPECS.recommendedBookScore, radius - 9, radius + 9);

  const tone =
    band === 'Exam ready'
      ? 'var(--pass)'
      : band === 'Almost ready'
        ? 'var(--accent)'
        : band === 'Not started'
          ? 'var(--text-muted)'
          : 'var(--info)';

  return (
    <div className="flex flex-col items-center">
      <svg
        viewBox="0 0 280 158"
        className="w-full max-w-[300px] overflow-visible"
        role="img"
        aria-label={`Readiness score ${scaledScore} out of 1000`}
      >
        <defs>
          <filter id="gauge-glow" x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="0" dy="0" stdDeviation="3.5" floodColor={tone} floodOpacity="0.35" />
          </filter>
        </defs>

        {/* Subtle inner reference arc */}
        <path
          d={`M ${cx - (radius - 20)} ${cy} A ${radius - 20} ${radius - 20} 0 0 1 ${cx + (radius - 20)} ${cy}`}
          fill="none"
          stroke="var(--border)"
          strokeWidth="1"
          strokeDasharray="2 5"
          opacity="0.7"
        />

        {/* Background track */}
        <path
          d={`M ${cx - radius} ${cy} A ${radius} ${radius} 0 0 1 ${cx + radius} ${cy}`}
          fill="none"
          stroke="var(--ring-track)"
          strokeWidth="18"
          strokeLinecap="round"
        />

        {/* Progress arc (hide completely at 0% to avoid round-cap dot artifact) */}
        {ratio > 0.005 && (
          <path
            d={`M ${cx - radius} ${cy} A ${radius} ${radius} 0 0 1 ${cx + radius} ${cy}`}
            fill="none"
            stroke={tone}
            strokeWidth="18"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={strokeOffset}
            filter="url(#gauge-glow)"
            style={{ transition: 'stroke-dashoffset 0.7s cubic-bezier(0.22, 1, 0.36, 1)' }}
          />
        )}

        {/* Pass threshold tick (700) */}
        <line
          x1={passTick.x1}
          y1={passTick.y1}
          x2={passTick.x2}
          y2={passTick.y2}
          stroke="var(--text)"
          strokeWidth="2.5"
        />
        <text
          x={passTick.lx - 4}
          y={passTick.ly}
          textAnchor="middle"
          fontSize="10"
          fill="var(--text-muted)"
          className="font-mono-num"
        >
          700
        </text>

        {/* Book threshold tick (750) */}
        <line
          x1={bookTick.x1}
          y1={bookTick.y1}
          x2={bookTick.x2}
          y2={bookTick.y2}
          stroke="var(--pass)"
          strokeWidth="2"
          strokeDasharray="3 2"
        />

        {/* Score readout */}
        <text
          x={cx}
          y={cy - 22}
          textAnchor="middle"
          fontSize="44"
          fontWeight="700"
          fill="var(--text)"
          className="font-mono-num"
        >
          {scaledScore}
        </text>
        <text x={cx} y={cy} textAnchor="middle" fontSize="13" fill="var(--text-muted)">
          of 1000 estimated score ({percent}%)
        </text>

        {/* Endpoints */}
        <text x={cx - radius} y={cy + 20} textAnchor="middle" fontSize="10" fill="var(--text-muted)" className="font-mono-num">
          100
        </text>
        <text x={cx + radius} y={cy + 20} textAnchor="middle" fontSize="10" fill="var(--text-muted)" className="font-mono-num">
          1000
        </text>
      </svg>

      <div
        className="mt-1 inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold"
        style={{
          backgroundColor:
            band === 'Exam ready'
              ? 'var(--pass-soft)'
              : band === 'Almost ready'
                ? 'var(--accent-soft)'
                : 'var(--surface-raised)',
          color: tone,
        }}
      >
        <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: tone }} />
        {band}
      </div>
    </div>
  );
}
