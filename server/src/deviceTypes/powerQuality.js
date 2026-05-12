/**
 * powerQuality.js — Power Quality Analyzer
 * Compatible with: Acrel PQ series, ACED series analyzers
 * Adds harmonics (THD), voltage unbalance, and reactive/apparent power
 */
export default {
  typeId:       'power_quality',
  name:         'Power Quality Analyzer',
  manufacturer: 'Acrel',
  models:       ['ACED-A', 'ACED-B', 'PQ3000'],
  icon:         '📊',
  color:        '#8b5cf6',

  registers: [
    // Voltages
    { name: 'ua',       index: 0,  type: 'u16', scale: 0.1,   unit: 'V',   label: 'Phase A Voltage',      group: 'Voltage',         gauge: true,  min: 180, max: 260, primary: true },
    { name: 'ub',       index: 1,  type: 'u16', scale: 0.1,   unit: 'V',   label: 'Phase B Voltage',      group: 'Voltage',         gauge: true,  min: 180, max: 260 },
    { name: 'uc',       index: 2,  type: 'u16', scale: 0.1,   unit: 'V',   label: 'Phase C Voltage',      group: 'Voltage',         gauge: true,  min: 180, max: 260 },
    // Currents
    { name: 'ia',       index: 3,  type: 'u16', scale: 0.001, unit: 'A',   label: 'Phase A Current',      group: 'Current',         gauge: true,  min: 0, max: 100, primary: true },
    { name: 'ib',       index: 4,  type: 'u16', scale: 0.001, unit: 'A',   label: 'Phase B Current',      group: 'Current',         gauge: true,  min: 0, max: 100 },
    { name: 'ic',       index: 5,  type: 'u16', scale: 0.001, unit: 'A',   label: 'Phase C Current',      group: 'Current',         gauge: true,  min: 0, max: 100 },
    // Active power
    { name: 'ptotal',   index: 6,  type: 'u16', scale: 0.1,   unit: 'kW',  label: 'Total Active Power',   group: 'Power',           gauge: true,  min: 0, max: 200, primary: true },
    // Reactive power (signed)
    { name: 'qtotal',   index: 7,  type: 's16', scale: 0.1,   unit: 'kVar',label: 'Total Reactive Power', group: 'Power',           gauge: false },
    // Apparent power
    { name: 'stotal',   index: 8,  type: 'u16', scale: 0.1,   unit: 'kVA', label: 'Total Apparent Power', group: 'Power',           gauge: false },
    // Power factor
    { name: 'pftotal',  index: 9,  type: 'u16', scale: 0.001, unit: '',    label: 'Total Power Factor',   group: 'Power',           gauge: true,  min: 0, max: 1, warnAt: 0.85, primary: true },
    // Frequency
    { name: 'freq',     index: 10, type: 'u16', scale: 0.01,  unit: 'Hz',  label: 'Frequency',            group: 'General',         gauge: false, primary: true },
    // THD — Total Harmonic Distortion (%)
    { name: 'thd_ua',   index: 11, type: 'u16', scale: 0.01,  unit: '%',   label: 'THD Voltage (A)',      group: 'Harmonics',       gauge: true,  min: 0, max: 20, warnAt: 5, alertAt: 8 },
    { name: 'thd_ub',   index: 12, type: 'u16', scale: 0.01,  unit: '%',   label: 'THD Voltage (B)',      group: 'Harmonics',       gauge: false },
    { name: 'thd_uc',   index: 13, type: 'u16', scale: 0.01,  unit: '%',   label: 'THD Voltage (C)',      group: 'Harmonics',       gauge: false },
    { name: 'thd_ia',   index: 14, type: 'u16', scale: 0.01,  unit: '%',   label: 'THD Current (A)',      group: 'Harmonics',       gauge: false },
    // Voltage unbalance
    { name: 'unbal_v',  index: 15, type: 'u16', scale: 0.01,  unit: '%',   label: 'Voltage Unbalance',    group: 'Quality Indices', gauge: true,  min: 0, max: 5, warnAt: 2, alertAt: 4 },
    { name: 'unbal_i',  index: 16, type: 'u16', scale: 0.01,  unit: '%',   label: 'Current Unbalance',    group: 'Quality Indices', gauge: false },
    // Energy
    { name: 'energy',   index: 17, type: 'u32', scale: 0.01,  unit: 'kWh', label: 'Total Active Energy',  group: 'Energy',          gauge: false, primary: true },
  ],

  kpiParams: ['ptotal', 'pftotal', 'thd_ua', 'unbal_v'],
};
