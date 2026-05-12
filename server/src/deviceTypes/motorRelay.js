/**
 * motorRelay.js — Motor Protection Relay
 * Compatible with: Acrel ARD series (ARD2-5, ARD2-100)
 * Monitors motor current, trip status, overload, and phase loss
 */
export default {
  typeId:       'motor_relay',
  name:         'Motor Protection Relay',
  manufacturer: 'Acrel',
  models:       ['ARD2-5', 'ARD2-100', 'ARD3-800'],
  icon:         '⚙️',
  color:        '#f59e0b',

  registers: [
    // Currents
    { name: 'ia',           index: 0,  type: 'u16', scale: 0.1,   unit: 'A',  label: 'Phase A Current',       group: 'Current',  gauge: true,  min: 0, max: 200, primary: true },
    { name: 'ib',           index: 1,  type: 'u16', scale: 0.1,   unit: 'A',  label: 'Phase B Current',       group: 'Current',  gauge: true,  min: 0, max: 200 },
    { name: 'ic',           index: 2,  type: 'u16', scale: 0.1,   unit: 'A',  label: 'Phase C Current',       group: 'Current',  gauge: true,  min: 0, max: 200 },
    { name: 'avg_i',        index: 3,  type: 'u16', scale: 0.1,   unit: 'A',  label: 'Average Current',       group: 'Current',  gauge: false, primary: true },
    // Thermal memory (% of trip threshold)
    { name: 'thermal',      index: 4,  type: 'u16', scale: 0.1,   unit: '%',  label: 'Thermal Memory',        group: 'Status',   gauge: true,  min: 0, max: 100, warnAt: 80, alertAt: 95 },
    // Status flags (bit-encoded in one register)
    { name: 'run_status',   index: 5,  type: 'u16', scale: 1,     unit: '',   label: 'Run Status (raw bits)', group: 'Status',   gauge: false },
    // Individual decoded status bits (virtual — computed from run_status)
    { name: 'motor_run',    index: 5,  type: 'bit', bitIndex: 0,  unit: '',   label: 'Motor Running',         group: 'Status',   gauge: false, primary: true },
    { name: 'trip',         index: 5,  type: 'bit', bitIndex: 1,  unit: '',   label: 'Trip',                  group: 'Faults',   gauge: false, primary: true },
    { name: 'overload',     index: 5,  type: 'bit', bitIndex: 2,  unit: '',   label: 'Overload Fault',        group: 'Faults',   gauge: false },
    { name: 'phase_loss',   index: 5,  type: 'bit', bitIndex: 3,  unit: '',   label: 'Phase Loss Fault',      group: 'Faults',   gauge: false },
    { name: 'phase_seq',    index: 5,  type: 'bit', bitIndex: 4,  unit: '',   label: 'Phase Sequence Fault',  group: 'Faults',   gauge: false },
    { name: 'undercurrent', index: 5,  type: 'bit', bitIndex: 5,  unit: '',   label: 'Undercurrent Fault',    group: 'Faults',   gauge: false },
    { name: 'ground_fault', index: 5,  type: 'bit', bitIndex: 6,  unit: '',   label: 'Ground Fault',          group: 'Faults',   gauge: false },
    // Running time (hours)
    { name: 'run_hours',    index: 6,  type: 'u32', scale: 0.1,   unit: 'h',  label: 'Running Hours',         group: 'Status',   gauge: false, primary: true },
    // Start count
    { name: 'start_count',  index: 8,  type: 'u16', scale: 1,     unit: '',   label: 'Start Count',           group: 'Status',   gauge: false },
  ],

  kpiParams: ['avg_i', 'thermal', 'motor_run', 'trip'],
};
