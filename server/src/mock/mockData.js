/**
 * mockData.js — In-memory mock data for MOCK_MODE
 * Generates realistic simulated readings for any device type.
 */

import { deviceTypeMap } from '../deviceTypes/index.js';

const clamp  = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const jitter = (v, d, lo, hi) => clamp(v + (Math.random() - 0.5) * 2 * d, lo, hi);

// ── Default mock gateways ─────────────────────────────────────────────────────
const MOCK_DEVICES = [
  { gatewayId: 'GW001', deviceId: 'DEV01', deviceTypeId: 'energy_meter_3ph',  label: 'Main Distribution Panel',  location: 'Building A' },
  { gatewayId: 'GW002', deviceId: 'DEV01', deviceTypeId: 'energy_meter_1ph',  label: 'Sub Panel B',              location: 'Building B' },
  { gatewayId: 'GW003', deviceId: 'DEV01', deviceTypeId: 'temp_humidity',     label: 'Server Room Sensor',       location: 'IT Room' },
  { gatewayId: 'GW004', deviceId: 'DEV01', deviceTypeId: 'motor_relay',       label: 'Pump Motor A',             location: 'Basement' },
];

// Per-gateway simulation state
const simState = {};

function getState(gw) {
  if (!simState[gw.gatewayId]) {
    simState[gw.gatewayId] = { history: [], vals: {} };
    // Seed initial values based on device type registers
    const def = deviceTypeMap[gw.deviceTypeId];
    if (def) {
      for (const reg of def.registers) {
        if (reg.type === 'bit') { simState[gw.gatewayId].vals[reg.name] = 1; continue; }
        const mid = reg.min != null ? (reg.min + (reg.max ?? reg.min * 2)) / 2 : 100;
        simState[gw.gatewayId].vals[reg.name] = mid;
      }
    }
  }
  return simState[gw.gatewayId];
}

function generateReading(gw) {
  const def   = deviceTypeMap[gw.deviceTypeId];
  if (!def) return null;
  const state = getState(gw);
  const parameters = {};

  for (const reg of def.registers) {
    if (reg.type === 'bit') { parameters[reg.name] = state.vals[reg.name]; continue; }
    const current = state.vals[reg.name] ?? 0;
    const range   = reg.max != null ? (reg.max - (reg.min ?? 0)) : current || 100;
    const noise   = range * 0.02; // 2% noise
    const newVal  = jitter(current, noise, reg.min ?? 0, (reg.max ?? (current * 2 || 999)));
    state.vals[reg.name] = newVal;
    parameters[reg.name] = +newVal.toFixed(4);
  }

  const reading = {
    gatewayId:    gw.gatewayId,
    deviceId:     gw.deviceId,
    deviceTypeId: gw.deviceTypeId,
    timestamp:    new Date().toISOString(),
    parameters,
  };

  state.history.push(reading);
  if (state.history.length > 200) state.history.shift();
  return reading;
}

export function getLatestReading(gatewayId, deviceId) {
  const gw = MOCK_DEVICES.find(d => d.gatewayId === gatewayId) ?? { gatewayId, deviceId: deviceId ?? 'DEV01', deviceTypeId: 'energy_meter_3ph', label: gatewayId };
  return generateReading(gw);
}

export function getHistoryReadings({ gatewayId, from, to, limit = 100 }) {
  const state = simState[gatewayId];
  if (!state) return [];
  let rows = state.history;
  if (from) rows = rows.filter(r => new Date(r.timestamp) >= new Date(from));
  if (to)   rows = rows.filter(r => new Date(r.timestamp) <= new Date(to));
  return rows.slice(-limit);
}

export function getStats(gatewayId) {
  const state = simState[gatewayId];
  if (!state || !state.history.length) return {};
  return { count: state.history.length };
}

export function getDevices() {
  return MOCK_DEVICES.map(d => ({ ...d, online: true, lastSeen: new Date().toISOString() }));
}

export function warmupHistory() {
  MOCK_DEVICES.forEach(gw => { for (let i = 0; i < 100; i++) generateReading(gw); });
  console.log = console.log; // suppress output
}
