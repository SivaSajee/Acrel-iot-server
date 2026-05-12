import React, { useState, useEffect, useCallback } from 'react';
import { format, subHours, subDays } from 'date-fns';
import TrendChart from '../components/TrendChart.jsx';
import { fetchReadings, fetchStats } from '../api/client.js';

const PRESETS = [
  { label: 'Last 1 Hour',  hours: 1  },
  { label: 'Last 6 Hours', hours: 6  },
  { label: 'Last 24 Hours',hours: 24 },
  { label: 'Last 7 Days',  hours: 168 },
];

const SERIES_GROUPS = {
  voltage: [
    { key: 'voltage.ua', label: 'Ua', color: '#3b82f6' },
    { key: 'voltage.ub', label: 'Ub', color: '#06b6d4' },
    { key: 'voltage.uc', label: 'Uc', color: '#8b5cf6' },
  ],
  current: [
    { key: 'current.ia', label: 'Ia', color: '#f59e0b' },
    { key: 'current.ib', label: 'Ib', color: '#ef4444' },
    { key: 'current.ic', label: 'Ic', color: '#10b981' },
  ],
  power: [
    { key: 'activePower.pa',     label: 'Pa',     color: '#3b82f6' },
    { key: 'activePower.pb',     label: 'Pb',     color: '#06b6d4' },
    { key: 'activePower.pc',     label: 'Pc',     color: '#8b5cf6' },
    { key: 'activePower.ptotal', label: 'Ptotal', color: '#ffffff' },
  ],
  energy: [
    { key: 'energy', label: 'Energy (kWh)', color: '#10b981' },
  ],
  pf: [
    { key: 'powerFactor.pftotal', label: 'PF Total', color: '#f59e0b' },
  ],
};

export default function History({ gatewayId }) {
  const [readings, setReadings]   = useState([]);
  const [stats,    setStats]      = useState(null);
  const [loading,  setLoading]    = useState(false);
  const [error,    setError]      = useState(null);
  const [preset,   setPreset]     = useState(PRESETS[0]);
  const [from,     setFrom]       = useState('');
  const [to,       setTo]         = useState('');

  const load = useCallback(async () => {
    if (!gatewayId) return;
    setLoading(true);
    setError(null);
    try {
      const fromDate = from
        ? new Date(from).toISOString()
        : subHours(new Date(), preset.hours).toISOString();
      const toDate = to ? new Date(to).toISOString() : new Date().toISOString();

      const [{ readings: r }, s] = await Promise.all([
        fetchReadings({ gatewayId, from: fromDate, to: toDate, limit: 500 }),
        fetchStats(  { gatewayId, from: fromDate, to: toDate }),
      ]);
      setReadings(r || []);
      setStats(s);
    } catch (e) {
      setError('Failed to load historical data.');
    } finally {
      setLoading(false);
    }
  }, [gatewayId, preset, from, to]);

  useEffect(() => { load(); }, [load]);

  if (!gatewayId) {
    return (
      <div className="loading-center">
        <span style={{ fontSize: '2rem' }}>📈</span>
        <p style={{ color: 'var(--text-muted)' }}>Select a gateway to view history</p>
      </div>
    );
  }

  return (
    <div className="fade-in">
      <div className="page-header">
        <h1>Historical Data</h1>
        <p>Gateway: <code style={{ fontFamily: 'var(--font-mono)', color: 'var(--accent)' }}>{gatewayId}</code></p>
      </div>

      {/* Controls */}
      <div className="card" style={{ marginBottom: 24 }}>
        <div style={styles.controls}>
          {/* Presets */}
          <div style={styles.presets}>
            {PRESETS.map((p) => (
              <button
                key={p.label}
                onClick={() => { setPreset(p); setFrom(''); setTo(''); }}
                className="btn"
                style={{
                  ...styles.presetBtn,
                  ...(preset.label === p.label && !from ? styles.presetBtnActive : {}),
                }}
              >
                {p.label}
              </button>
            ))}
          </div>

          {/* Custom range */}
          <div style={styles.customRange}>
            <input
              type="datetime-local"
              className="input"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
              style={{ width: 200 }}
            />
            <span style={{ color: 'var(--text-muted)' }}>to</span>
            <input
              type="datetime-local"
              className="input"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              style={{ width: 200 }}
            />
            <button className="btn btn-primary" onClick={load}>Apply</button>
          </div>
        </div>
      </div>

      {/* Stats summary */}
      {stats && Object.keys(stats).length > 0 && (
        <div className="card" style={{ marginBottom: 24 }}>
          <div className="card-title">Summary for Period</div>
          <div style={styles.statsGrid}>
            {[
              ['Readings',       stats.count,            ''],
              ['Avg Power',      stats.avgPower_kW,      'kW'],
              ['Max Power',      stats.maxPower_kW,      'kW'],
              ['Avg Power Factor', stats.avgPowerFactor, ''],
              ['Energy Consumed', stats.energyDelta_kWh, 'kWh'],
            ].map(([label, val, unit]) => (
              <div key={label} style={styles.statItem}>
                <div style={styles.statLabel}>{label}</div>
                <div style={styles.statVal}>{val ?? '—'} <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>{unit}</span></div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Error */}
      {error && <div className="error-box" style={{ marginBottom: 20 }}>{error}</div>}

      {/* Loading */}
      {loading ? (
        <div className="loading-center"><div className="spinner" /></div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div className="grid-2">
            <TrendChart data={readings} series={SERIES_GROUPS.voltage} title="Voltage" unit="V" />
            <TrendChart data={readings} series={SERIES_GROUPS.current} title="Current" unit="A" />
          </div>
          <TrendChart data={readings} series={SERIES_GROUPS.power}   title="Active Power"  unit="kW"  height={200} />
          <div className="grid-2">
            <TrendChart data={readings} series={SERIES_GROUPS.energy} title="Energy"        unit="kWh" height={180} />
            <TrendChart data={readings} series={SERIES_GROUPS.pf}     title="Power Factor"  unit=""    height={180} />
          </div>
        </div>
      )}
    </div>
  );
}

const styles = {
  controls: {
    display:    'flex',
    flexWrap:   'wrap',
    gap:        16,
    alignItems: 'center',
  },
  presets: {
    display: 'flex',
    gap:     8,
    flexWrap: 'wrap',
  },
  presetBtn: {
    background:   'var(--bg-surface)',
    border:       '1px solid var(--border)',
    color:        'var(--text-secondary)',
    fontSize:     '0.78rem',
    padding:      '7px 14px',
    borderRadius: 6,
    cursor:       'pointer',
    transition:   'all var(--transition)',
    fontFamily:   'var(--font-sans)',
    fontWeight:   500,
  },
  presetBtnActive: {
    background:  'rgba(59,130,246,0.15)',
    borderColor: 'var(--accent)',
    color:       'var(--accent)',
  },
  customRange: {
    display:    'flex',
    gap:        10,
    alignItems: 'center',
    flexWrap:   'wrap',
  },
  statsGrid: {
    display:             'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))',
    gap:                 16,
  },
  statItem: {
    background:    'var(--bg-surface)',
    borderRadius:  'var(--radius-sm)',
    padding:       '12px 16px',
    border:        '1px solid var(--border)',
  },
  statLabel: { fontSize: '0.72rem', color: 'var(--text-muted)', marginBottom: 6, fontWeight: 600 },
  statVal:   { fontSize: '1.2rem', fontWeight: 700, fontFamily: 'var(--font-mono)', color: 'var(--text-primary)' },
};
