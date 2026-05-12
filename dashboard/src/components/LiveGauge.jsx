import React from 'react';

/**
 * LiveGauge — SVG radial arc gauge for a single electrical parameter.
 *
 * Props:
 *   label    {string}
 *   value    {number}
 *   min      {number}  default 0
 *   max      {number}
 *   unit     {string}
 *   color    {string}  CSS color
 *   warnAt   {number}  threshold for yellow (optional)
 *   alertAt  {number}  threshold for red (optional)
 */
export default function LiveGauge({ label, value = 0, min = 0, max = 100, unit, color, warnAt, alertAt }) {
  const SIZE   = 140;
  const STROKE = 8;
  const R      = (SIZE - STROKE) / 2;
  const CX     = SIZE / 2;
  const CY     = SIZE / 2;

  // Arc spans 260° 
  const START_DEG = 140;
  const SWEEP_DEG = 260;
  const circumference = 2 * Math.PI * R;
  const arcLength = (SWEEP_DEG / 360) * circumference;

  const clampedValue = Math.min(Math.max(value, min), max);
  const ratio        = (clampedValue - min) / (max - min);
  const filledLength = ratio * arcLength;
  const dashOffset   = -(START_DEG / 360) * circumference;

  // Dynamic color based on thresholds
  let gaugeColor = color || 'var(--accent)';
  if (alertAt !== undefined && value >= alertAt) gaugeColor = 'var(--red)';
  else if (warnAt !== undefined && value >= warnAt) gaugeColor = 'var(--yellow)';

  // Polar to cartesian helper
  const toXY = (deg) => {
    const rad = ((deg - 90) * Math.PI) / 180;
    return { x: CX + R * Math.cos(rad), y: CY + R * Math.sin(rad) };
  };

  const describeArc = (startDeg, endDeg) => {
    const s = toXY(startDeg);
    const e = toXY(endDeg);
    const largeArc = endDeg - startDeg > 180 ? 1 : 0;
    return `M ${s.x} ${s.y} A ${R} ${R} 0 ${largeArc} 1 ${e.x} ${e.y}`;
  };

  const trackPath = describeArc(START_DEG, START_DEG + SWEEP_DEG);
  const fillPath  = describeArc(START_DEG, START_DEG + ratio * SWEEP_DEG);

  return (
    <div style={styles.wrap} className="fade-in">
      <svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`}>
        <defs>
          <filter id={`glow-${label}`}>
            <feGaussianBlur stdDeviation="3" result="coloredBlur" />
            <feMerge>
              <feMergeNode in="coloredBlur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Track */}
        <path
          d={trackPath}
          fill="none"
          stroke="var(--border)"
          strokeWidth={STROKE}
          strokeLinecap="round"
        />

        {/* Filled arc */}
        {ratio > 0 && (
          <path
            d={fillPath}
            fill="none"
            stroke={gaugeColor}
            strokeWidth={STROKE}
            strokeLinecap="round"
            filter={`url(#glow-${label})`}
            style={{ transition: 'd 0.6s ease, stroke 0.4s ease' }}
          />
        )}

        {/* Center value */}
        <text x={CX} y={CY - 4} textAnchor="middle" style={styles.valueText} fill="var(--text-primary)">
          {clampedValue.toFixed(1)}
        </text>
        <text x={CX} y={CY + 16} textAnchor="middle" style={styles.unitText} fill="var(--text-secondary)">
          {unit}
        </text>
      </svg>

      <div style={styles.label}>{label}</div>

      {/* Min / max labels */}
      <div style={styles.minmax}>
        <span>{min}</span>
        <span>{max}</span>
      </div>
    </div>
  );
}

const styles = {
  wrap: {
    display:        'flex',
    flexDirection:  'column',
    alignItems:     'center',
    gap:            4,
  },
  valueText: {
    fontSize:    '1.6rem',
    fontWeight:  700,
    fontFamily:  'var(--font-mono)',
    dominantBaseline: 'middle',
  },
  unitText: {
    fontSize:   '0.75rem',
    fontWeight: 500,
    fontFamily: 'var(--font-sans)',
    dominantBaseline: 'middle',
  },
  label: {
    fontSize:      '0.8rem',
    fontWeight:    600,
    color:         'var(--text-secondary)',
    textTransform: 'uppercase',
    letterSpacing: '0.06em',
  },
  minmax: {
    display:        'flex',
    justifyContent: 'space-between',
    width:          140,
    fontSize:       '0.68rem',
    color:          'var(--text-muted)',
    fontFamily:     'var(--font-mono)',
  },
};
