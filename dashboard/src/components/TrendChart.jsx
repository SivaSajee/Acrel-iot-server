import React from 'react';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Legend,
} from 'recharts';
import { format } from 'date-fns';

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={tooltipStyle}>
      <div style={{ color: 'var(--text-muted)', fontSize: '0.72rem', marginBottom: 6 }}>
        {label}
      </div>
      {payload.map((p) => (
        <div key={p.dataKey} style={{ color: p.color, fontSize: '0.82rem', fontFamily: 'var(--font-mono)' }}>
          {p.name}: <strong>{p.value?.toFixed(2)}</strong>
        </div>
      ))}
    </div>
  );
};

/**
 * TrendChart — multi-series line chart for time-series readings.
 *
 * Props:
 *   data    {Array}   Array of reading objects with timestamp
 *   series  {Array}   [{ key: 'voltage.ua', label: 'Ua', color: '#3b82f6' }, ...]
 *   title   {string}
 *   unit    {string}  Y-axis label
 *   height  {number}  Chart height (default 240)
 */
export default function TrendChart({ data = [], series = [], title, unit, height = 240 }) {
  const formatted = data.map((r) => ({
    ...r,
    _ts: format(new Date(r.timestamp), 'HH:mm:ss'),
    // Flatten nested fields for Recharts
    ...flattenReading(r),
  }));

  if (data.length === 0) {
    return (
      <div className="card">
        <div className="card-title">{title}</div>
        <div style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '40px 0', fontSize: '0.85rem' }}>
          No data available for the selected range
        </div>
      </div>
    );
  }

  return (
    <div className="card fade-in">
      <div className="card-title">{title} {unit && <span style={{ color: 'var(--text-muted)' }}>({unit})</span>}</div>
      <ResponsiveContainer width="100%" height={height}>
        <LineChart data={formatted} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
          <XAxis
            dataKey="_ts"
            tick={{ fill: 'var(--text-muted)', fontSize: 11, fontFamily: 'var(--font-mono)' }}
            tickLine={false}
            axisLine={false}
            interval="preserveStartEnd"
          />
          <YAxis
            tick={{ fill: 'var(--text-muted)', fontSize: 11, fontFamily: 'var(--font-mono)' }}
            tickLine={false}
            axisLine={false}
            width={48}
          />
          <Tooltip content={<CustomTooltip />} />
          <Legend
            wrapperStyle={{ fontSize: '0.75rem', color: 'var(--text-secondary)', paddingTop: 8 }}
          />
          {series.map(({ key, label, color }) => (
            <Line
              key={key}
              type="monotone"
              dataKey={key}
              name={label}
              stroke={color}
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 4, strokeWidth: 0 }}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Flatten reading for Recharts — supports both new generic parameters and legacy fields */
function flattenReading(r) {
  const flat = {};
  // New generic format: parameters is a plain object
  if (r.parameters && typeof r.parameters === 'object') {
    for (const [k, v] of Object.entries(r.parameters)) {
      flat[`parameters.${k}`] = v;
    }
  }
  // Legacy format fallback
  if (r.voltage)      { flat['voltage.ua'] = r.voltage.ua; flat['voltage.ub'] = r.voltage.ub; flat['voltage.uc'] = r.voltage.uc; }
  if (r.current)      { flat['current.ia'] = r.current.ia; flat['current.ib'] = r.current.ib; flat['current.ic'] = r.current.ic; }
  if (r.activePower)  { flat['activePower.ptotal'] = r.activePower.ptotal; }
  if (r.powerFactor)  { flat['powerFactor.pftotal'] = r.powerFactor.pftotal; }
  if (r.frequency !== undefined) flat.frequency = r.frequency;
  if (r.energy    !== undefined) flat.energy    = r.energy;
  return flat;
}

const tooltipStyle = {
  background:   'var(--bg-card)',
  border:       '1px solid var(--border-bright)',
  borderRadius: 'var(--radius-sm)',
  padding:      '10px 14px',
  boxShadow:    '0 4px 24px rgba(0,0,0,0.4)',
};
