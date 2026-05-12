import React from 'react';

/**
 * StatCard — displays a single electrical parameter with trend indicator.
 *
 * Props:
 *   label    {string}  — e.g. "Total Power"
 *   value    {number}  — numeric value
 *   unit     {string}  — e.g. "kW"
 *   icon     {string}  — emoji or SVG string
 *   color    {string}  — CSS color (defaults to accent)
 *   trend    {string}  — 'up' | 'down' | 'stable'
 *   status   {string}  — 'ok' | 'warn' | 'alert'
 */
export default function StatCard({ label, value, unit, icon, color, trend, status = 'ok' }) {
  const statusColor = {
    ok:    'var(--green)',
    warn:  'var(--yellow)',
    alert: 'var(--red)',
  }[status];

  const trendIcon = { up: '↑', down: '↓', stable: '→' }[trend] || '';
  const trendColor = trend === 'up' ? 'var(--green)' : trend === 'down' ? 'var(--red)' : 'var(--text-muted)';

  return (
    <div className="card fade-in" style={styles.card}>
      {/* Top row */}
      <div style={styles.top}>
        <div style={{ ...styles.iconWrap, background: `${color || 'var(--accent)'}22` }}>
          <span style={{ fontSize: 22 }}>{icon}</span>
        </div>
        <span
          style={{
            ...styles.statusDot,
            background:  statusColor,
            boxShadow:   `0 0 8px ${statusColor}`,
          }}
        />
      </div>

      {/* Value */}
      <div style={styles.valueRow}>
        <span style={styles.value}>
          {value !== undefined && value !== null
            ? typeof value === 'number' ? value.toFixed(value < 10 ? 2 : 1) : value
            : '—'}
        </span>
        <span style={styles.unit}>{unit}</span>
      </div>

      {/* Label + trend */}
      <div style={styles.bottom}>
        <span style={styles.label}>{label}</span>
        {trend && (
          <span style={{ ...styles.trend, color: trendColor }}>
            {trendIcon}
          </span>
        )}
      </div>

      {/* Accent bar */}
      <div
        style={{
          ...styles.accentBar,
          background: color || 'var(--accent)',
        }}
      />
    </div>
  );
}

const styles = {
  card: {
    position:      'relative',
    overflow:      'hidden',
    paddingBottom: 20,
  },
  top: {
    display:        'flex',
    justifyContent: 'space-between',
    alignItems:     'center',
    marginBottom:   16,
  },
  iconWrap: {
    width:          48,
    height:         48,
    borderRadius:   12,
    display:        'flex',
    alignItems:     'center',
    justifyContent: 'center',
  },
  statusDot: {
    width:        10,
    height:       10,
    borderRadius: '50%',
  },
  valueRow: {
    display:    'flex',
    alignItems: 'baseline',
    gap:        6,
    marginBottom: 8,
  },
  value: {
    fontSize:   '2rem',
    fontWeight: 700,
    fontFamily: 'var(--font-mono)',
    color:      'var(--text-primary)',
    lineHeight: 1,
  },
  unit: {
    fontSize:   '0.9rem',
    fontWeight: 500,
    color:      'var(--text-secondary)',
  },
  bottom: {
    display:        'flex',
    justifyContent: 'space-between',
    alignItems:     'center',
  },
  label: {
    fontSize:   '0.8rem',
    color:      'var(--text-secondary)',
    fontWeight: 500,
  },
  trend: {
    fontSize:   '1rem',
    fontWeight: 700,
  },
  accentBar: {
    position:     'absolute',
    bottom:       0,
    left:         0,
    right:        0,
    height:       3,
    opacity:      0.6,
  },
};
