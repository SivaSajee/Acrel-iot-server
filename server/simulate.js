/**
 * simulate.js — Generic Multi-Device AWT100 Simulator
 *
 * Simulates any registered device type posting data via HTTP to /api/inject.
 *
 * Usage:
 *   node simulate.js                              (3-phase energy meter, GW001)
 *   node simulate.js --type motor_relay --gateway GW004
 *   node simulate.js --type temp_humidity --gateway GW003
 *   node simulate.js --type energy_meter_3ph --load heavy
 *   node simulate.js --list                       (show all device types)
 */

import { deviceTypeMap } from './src/deviceTypes/index.js';

// ── CLI args ──────────────────────────────────────────────────────────────────
const args   = process.argv.slice(2);
const getArg = (flag, def) => { const i = args.indexOf(flag); return i !== -1 ? args[i+1] : def; };

if (args.includes('--list')) {
  console.log('\nAvailable device types:\n');
  Object.values(deviceTypeMap).forEach(t =>
    console.log(`  ${t.icon} ${t.typeId.padEnd(22)} — ${t.name}`)
  );
  console.log('');
  process.exit(0);
}

const SERVER   = getArg('--server',   'http://localhost:3001');
const GATEWAY  = getArg('--gateway',  'GW001');
const DEVICE   = getArg('--device',   'DEV01');
const TYPE_ID  = getArg('--type',     'energy_meter_3ph');
const INTERVAL = parseInt(getArg('--interval', '2000'), 10);
const LOAD     = getArg('--load',     'normal');  // light | normal | heavy (energy meter only)

const deviceType = deviceTypeMap[TYPE_ID];
if (!deviceType) {
  console.error(`\nUnknown device type: "${TYPE_ID}". Run with --list to see options.\n`);
  process.exit(1);
}

// ── Simulation state — one value per register ─────────────────────────────────
const clamp  = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const rand   = ()           => Math.random() - 0.5;
const walk   = (cur, target, speed, noise) => cur + (target - cur) * speed + rand() * noise;

// Load multiplier for energy meter types
const LOAD_LEVELS = { light: 0.3, normal: 1.0, heavy: 2.4 };
const loadMult    = LOAD_LEVELS[LOAD] ?? 1.0;

// Initialize state for each register
const state = {};
for (const reg of deviceType.registers) {
  if (reg.type === 'bit') { state[reg.name] = 1; continue; }
  const lo  = reg.min ?? 0;
  const hi  = reg.max ?? 1000;
  const mid = lo + (hi - lo) * 0.6 * loadMult;
  state[reg.name] = clamp(mid, lo, hi);
}

// Special physical consistency for 3-phase energy meter
const IS_3PH = TYPE_ID === 'energy_meter_3ph';
const NOM_V  = 220, NOM_I = 25 * loadMult, NOM_PF = 0.92, NOM_F = 50;
if (IS_3PH) {
  state.ua = NOM_V; state.ub = NOM_V - 0.5; state.uc = NOM_V + 0.3;
  state.ia = NOM_I * 0.98; state.ib = NOM_I * 1.02; state.ic = NOM_I;
  state.pfa = NOM_PF; state.pfb = NOM_PF - 0.01; state.pfc = NOM_PF + 0.01;
  state.freq = NOM_F;
  state.energy = 48350;
}

// ── Tick — advance one interval ───────────────────────────────────────────────
function tick() {
  const dt_hr = INTERVAL / 3_600_000;

  if (IS_3PH) {
    // Physics-accurate 3-phase energy meter
    state.ua   = clamp(walk(state.ua,   NOM_V,        0.05, 0.8),  196, 253);
    state.ub   = clamp(walk(state.ub,   NOM_V - 0.5,  0.05, 0.8),  196, 253);
    state.uc   = clamp(walk(state.uc,   NOM_V + 0.3,  0.05, 0.8),  196, 253);
    state.ia   = clamp(walk(state.ia,   NOM_I * 0.99, 0.08, NOM_I * 0.04), 0.5, 100);
    state.ib   = clamp(walk(state.ib,   NOM_I * 1.02, 0.08, NOM_I * 0.04), 0.5, 100);
    state.ic   = clamp(walk(state.ic,   NOM_I,        0.08, NOM_I * 0.04), 0.5, 100);
    state.pfa  = clamp(walk(state.pfa,  0.93,  0.02, 0.003), 0.7, 1.0);
    state.pfb  = clamp(walk(state.pfb,  0.91,  0.02, 0.003), 0.7, 1.0);
    state.pfc  = clamp(walk(state.pfc,  0.92,  0.02, 0.003), 0.7, 1.0);
    state.freq = clamp(walk(state.freq, NOM_F, 0.1,  0.05),  49.5, 50.5);
    state.pa   = (state.ua * state.ia * state.pfa) / 1000;
    state.pb   = (state.ub * state.ib * state.pfb) / 1000;
    state.pc   = (state.uc * state.ic * state.pfc) / 1000;
    state.ptotal  = state.pa + state.pb + state.pc;
    state.pftotal = (state.pfa + state.pfb + state.pfc) / 3;
    state.energy += state.ptotal * dt_hr;
  } else {
    // Generic random walk for all other device types
    for (const reg of deviceType.registers) {
      if (reg.type === 'bit') {
        // Occasionally toggle status bits
        if (Math.random() < 0.01) state[reg.name] = state[reg.name] ? 0 : 1;
        continue;
      }
      const lo    = reg.min ?? 0;
      const hi    = (reg.max ?? (state[reg.name] * 2 || 100));
      const range = hi - lo;
      state[reg.name] = clamp(walk(state[reg.name], lo + range * 0.6, 0.05, range * 0.02), lo, hi);
    }
  }

  // Build parameters map
  const parameters = {};
  for (const reg of deviceType.registers) {
    if (reg.type === 'bit') { parameters[reg.name] = state[reg.name]; continue; }
    parameters[reg.name] = +state[reg.name].toFixed(4);
  }

  return { gatewayId: GATEWAY, deviceId: DEVICE, deviceTypeId: TYPE_ID, timestamp: new Date(), parameters };
}

// ── HTTP injection ────────────────────────────────────────────────────────────
async function post(reading) {
  const res = await fetch(`${SERVER}/api/inject`, {
    method:  'POST',
    headers: { 'Content-Type': 'application/json' },
    body:    JSON.stringify(reading),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}: ${await res.text()}`);
}

// ── Banner ────────────────────────────────────────────────────────────────────
console.log(`
╔══════════════════════════════════════════════════════════╗
║        Acrel AWT100 — Multi-Device IoT Simulator         ║
╚══════════════════════════════════════════════════════════╝
  Device Type : ${deviceType.icon} ${deviceType.name}
  Gateway     : ${GATEWAY}   Device: ${DEVICE}
  Interval    : ${INTERVAL}ms    Load: ${LOAD}
  Server      : ${SERVER}
  Tip: node simulate.js --list  to see all device types
`);

// ── Main loop ─────────────────────────────────────────────────────────────────
let count = 0, errors = 0;

const loop = setInterval(async () => {
  try {
    const r = tick();
    await post(r);
    count++; errors = 0;
    // Show first 3 primary params
    const kpi = deviceType.kpiParams.slice(0, 3)
      .map(k => `${k}=${r.parameters[k]?.toFixed ? r.parameters[k].toFixed(2) : r.parameters[k]}`)
      .join('  ');
    process.stdout.write(`\r  #${String(count).padStart(5)} | ${kpi}   `);
  } catch (err) {
    errors++;
    if (errors <= 3) process.stdout.write(`\n  [ERR] ${err.message}\n`);
    if (errors >= 10) { console.error('\nToo many errors, stopping.'); process.exit(1); }
  }
}, INTERVAL);

process.on('SIGINT', () => { clearInterval(loop); console.log(`\n\n  Stopped after ${count} readings.`); process.exit(0); });
