import React, { useEffect, useState, useCallback, useRef } from 'react';
import LiveGauge    from '../components/LiveGauge.jsx';
import TrendChart   from '../components/TrendChart.jsx';
import AlertBanner  from '../components/AlertBanner.jsx';
import { fetchLatest, fetchReadings, fetchDeviceType } from '../api/client.js';
import { format } from 'date-fns';

const POLL_MS = 5000;
let alertId = 0;

export default function Dashboard({ gatewayId, deviceTypeId = 'energy_meter_3ph' }) {
  const [reading,    setReading]    = useState(null);
  const [history,    setHistory]    = useState([]);
  const [alerts,     setAlerts]     = useState([]);
  const [loading,    setLoading]    = useState(true);
  const [error,      setError]      = useState(null);
  const [lastUpdate, setLastUpdate] = useState(null);
  const [typeDef,    setTypeDef]    = useState(null);
  const timerRef = useRef(null);

  // Load device type definition
  useEffect(() => {
    if (!deviceTypeId) return;
    fetchDeviceType(deviceTypeId).then(setTypeDef).catch(() => {});
  }, [deviceTypeId]);

  const addAlert = useCallback((regName, msg, level = 'warn') => {
    setAlerts(prev => prev.some(a => a.reg === regName) ? prev : [...prev, { id: ++alertId, reg: regName, message: msg, level }]);
  }, []);

  const checkThresholds = useCallback((r, def) => {
    if (!r?.parameters || !def) return;
    for (const reg of def.registers) {
      const val = r.parameters[reg.name];
      if (val === undefined) continue;
      if (reg.alertAt !== undefined && val >= reg.alertAt)
        addAlert(reg.name, `${reg.label}: ${val.toFixed(2)} ${reg.unit} (ALERT threshold: ${reg.alertAt})`, 'alert');
      else if (reg.warnAt !== undefined && val >= reg.warnAt)
        addAlert(reg.name, `${reg.label}: ${val.toFixed(2)} ${reg.unit} (WARN threshold: ${reg.warnAt})`, 'warn');
    }
  }, [addAlert]);

  const loadData = useCallback(async () => {
    if (!gatewayId) return;
    try {
      const latest = await fetchLatest(gatewayId);
      setReading(latest);
      setLastUpdate(new Date());
      setError(null);
      if (typeDef) checkThresholds(latest, typeDef);
    } catch { setError('Unable to fetch data — is the server running?'); }
    finally   { setLoading(false); }
  }, [gatewayId, typeDef, checkThresholds]);

  const loadHistory = useCallback(async () => {
    if (!gatewayId) return;
    try {
      const from = new Date(Date.now() - 30 * 60 * 1000).toISOString();
      const { readings } = await fetchReadings({ gatewayId, from, limit: 200 });
      setHistory(readings || []);
    } catch {}
  }, [gatewayId]);

  useEffect(() => {
    setLoading(true); setReading(null); setHistory([]);
    loadData(); loadHistory();
  }, [gatewayId, loadData, loadHistory]);

  useEffect(() => {
    timerRef.current = setInterval(() => { loadData(); loadHistory(); }, POLL_MS);
    return () => clearInterval(timerRef.current);
  }, [loadData, loadHistory]);

  if (!gatewayId) return (
    <div className="loading-center">
      <span style={{ fontSize: '2.5rem' }}>⚡</span>
      <p style={{ color: 'var(--text-muted)', marginTop: 12 }}>Select a gateway from the sidebar</p>
    </div>
  );

  if (loading) return (
    <div className="loading-center"><div className="spinner" /><p>Loading live data…</p></div>
  );

  const params   = reading?.parameters ?? {};
  const meta     = reading?.parameterMeta ?? {};
  const def      = typeDef;

  // ── Group registers by their 'group' field ──────────────────────────────────
  const groups = {};
  if (def) {
    for (const reg of def.registers) {
      if (!groups[reg.group]) groups[reg.group] = [];
      groups[reg.group].push(reg);
    }
  }

  // ── KPI stat cards (primary parameters) ────────────────────────────────────
  const kpiRegs = def?.registers.filter(r => r.primary && r.type !== 'bit') ?? [];

  // ── Gauge registers ─────────────────────────────────────────────────────────
  const gaugeGroups = {};
  if (def) {
    for (const reg of def.registers.filter(r => r.gauge && r.type !== 'bit')) {
      if (!gaugeGroups[reg.group]) gaugeGroups[reg.group] = [];
      gaugeGroups[reg.group].push(reg);
    }
  }

  // ── Status bit registers ────────────────────────────────────────────────────
  const bitRegs = def?.registers.filter(r => r.type === 'bit') ?? [];

  // ── Chart series for primary numeric registers ──────────────────────────────
  const COLORS = ['#3b82f6','#06b6d4','#8b5cf6','#f59e0b','#10b981','#ef4444','#f97316'];
  const chartRegs = def?.registers.filter(r => r.primary && r.type !== 'bit' && !r.gauge).slice(0, 6) ?? [];

  return (
    <div className="fade-in">
      {/* ── Header ── */}
      <div className="page-header" style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start' }}>
        <div>
          <h1 style={{ display:'flex', alignItems:'center', gap:10 }}>
            {def ? <span>{def.icon}</span> : '⚡'}
            Live Dashboard
          </h1>
          <p>
            Gateway: <code style={{ color:'var(--accent)', fontFamily:'var(--font-mono)' }}>{gatewayId}</code>
            {def && <span className="badge" style={{ marginLeft:10, background: def.color + '33', color: def.color, border:`1px solid ${def.color}55`, padding:'2px 10px', borderRadius:20, fontSize:'0.75rem' }}>{def.name}</span>}
          </p>
        </div>
        <div style={{ textAlign:'right' }}>
          <div style={{ display:'flex', alignItems:'center', gap:8, justifyContent:'flex-end' }}>
            <span className="dot dot-green dot-pulse" />
            <span style={{ fontSize:'0.8rem', color:'var(--green)' }}>Live</span>
          </div>
          {lastUpdate && <div style={{ fontSize:'0.7rem', color:'var(--text-muted)', fontFamily:'var(--font-mono)', marginTop:4 }}>{format(lastUpdate,'HH:mm:ss')}</div>}
        </div>
      </div>

      <AlertBanner alerts={alerts} onDismiss={id => setAlerts(p => p.filter(a => a.id !== id))} />
      {error && <div className="error-box" style={{ marginBottom:20 }}>{error}</div>}

      {/* ── KPI Cards ── */}
      {kpiRegs.length > 0 && (
        <div className="grid-4" style={{ marginBottom:24 }}>
          {kpiRegs.slice(0, 4).map((reg, i) => {
            const val = params[reg.name];
            return (
              <div key={reg.name} className="card stat-card" style={{ borderTop:`3px solid ${COLORS[i % COLORS.length]}` }}>
                <div style={{ fontSize:'1.5rem', marginBottom:6 }}>{def?.icon ?? '📊'}</div>
                <div style={{ fontFamily:'var(--font-mono)', fontSize:'1.8rem', fontWeight:700, color:'var(--text-primary)' }}>
                  {val != null ? val.toFixed(reg.scale < 0.01 ? 4 : 2) : '——'}
                  <span style={{ fontSize:'0.9rem', color:'var(--text-muted)', marginLeft:6 }}>{reg.unit}</span>
                </div>
                <div style={{ fontSize:'0.8rem', color:'var(--text-muted)', marginTop:4 }}>{reg.label}</div>
              </div>
            );
          })}
        </div>
      )}

      {/* ── Status bits (motor relay, leak monitor etc.) ── */}
      {bitRegs.length > 0 && (
        <div className="card" style={{ marginBottom:24 }}>
          <div className="card-title">Status Flags</div>
          <div style={{ display:'flex', flexWrap:'wrap', gap:12 }}>
            {bitRegs.map(reg => {
              const val = params[reg.name];
              const on  = val === 1;
              return (
                <div key={reg.name} style={{ display:'flex', alignItems:'center', gap:8, padding:'8px 16px', background:'var(--bg-surface)', borderRadius:'var(--radius-sm)', border:`1px solid ${on ? 'var(--green)' : 'var(--border)'}` }}>
                  <span className={`dot ${on ? 'dot-green' : ''}`} style={{ background: on ? undefined : 'var(--text-muted)' }} />
                  <span style={{ fontSize:'0.85rem', color: on ? 'var(--green)' : 'var(--text-muted)' }}>{reg.label}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ── Gauges per group ── */}
      {Object.entries(gaugeGroups).map(([grp, regs]) => (
        <div key={grp} className="card" style={{ marginBottom:24 }}>
          <div className="card-title">{grp}</div>
          <div style={{ display:'flex', justifyContent:'space-around', flexWrap:'wrap', gap:24, padding:'8px 0' }}>
            {regs.map((reg, i) => (
              <LiveGauge
                key={reg.name}
                label={reg.label}
                value={params[reg.name]}
                min={reg.min ?? 0}
                max={reg.max ?? 100}
                unit={reg.unit}
                color={COLORS[i % COLORS.length]}
                warnAt={reg.warnAt}
                alertAt={reg.alertAt}
              />
            ))}
          </div>
        </div>
      ))}

      {/* ── Trend chart for primary non-gauge params ── */}
      {history.length > 0 && chartRegs.length > 0 && (
        <div className="card" style={{ marginBottom:24 }}>
          <div className="card-title">Trend — {chartRegs.map(r => r.label).join(' / ')}</div>
          <TrendChart
            data={history}
            series={chartRegs.map((reg, i) => ({ key: `parameters.${reg.name}`, label: reg.label, color: COLORS[i] }))}
            title=""
            unit={chartRegs[0]?.unit}
            height={220}
          />
        </div>
      )}

      {/* ── Full parameter table ── */}
      {reading && Object.keys(params).length > 0 && (
        <div className="card" style={{ marginTop:8 }}>
          <div className="card-title">All Parameters</div>
          <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill, minmax(160px, 1fr))', gap:8 }}>
            {Object.entries(params).map(([k, v]) => {
              const m = meta[k] ?? {};
              return (
                <div key={k} style={{ padding:'10px 14px', background:'var(--bg-surface)', borderRadius:'var(--radius-sm)', border:'1px solid var(--border)' }}>
                  <div style={{ fontSize:'0.7rem', fontWeight:700, color:'var(--text-muted)', fontFamily:'var(--font-mono)', marginBottom:4 }}>{k}</div>
                  <div style={{ fontSize:'0.75rem', color:'var(--text-muted)', marginBottom:4 }}>{m.label ?? k}</div>
                  <div style={{ fontSize:'0.95rem', fontWeight:600, fontFamily:'var(--font-mono)', color:'var(--text-primary)' }}>
                    {typeof v === 'number' ? v.toFixed(3) : String(v)}
                    {m.unit && <span style={{ fontSize:'0.75rem', color:'var(--text-muted)', marginLeft:4 }}>{m.unit}</span>}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
