/**
 * energyMeter3Ph.js — 3-Phase Energy Meter
 * Compatible with: Acrel ACR10R-D16TE4, DTSD1352, AMC series
 *
 * Register map: 17 registers starting at 0x0000
 * Encoding: big-endian, unsigned 16-bit (32-bit for energy)
 */
export default {
  typeId:       'energy_meter_3ph',
  name:         '3-Phase Energy Meter',
  manufacturer: 'Acrel',
  models:       ['ACR10R-D16TE4', 'DTSD1352', 'AMC72L-E4/KC', 'ACR220ELH'],
  icon:         '⚡',
  color:        '#3b82f6',

  // Ordered list of registers (index = register address offset from base)
  registers: [
    { name: 'ua',      index: 0,  type: 'u16', scale: 0.1,    unit: 'V',   label: 'Phase A Voltage',   group: 'Voltage',      gauge: true,  min: 180, max: 260, warnAt: 242, alertAt: 253 },
    { name: 'ub',      index: 1,  type: 'u16', scale: 0.1,    unit: 'V',   label: 'Phase B Voltage',   group: 'Voltage',      gauge: true,  min: 180, max: 260, warnAt: 242, alertAt: 253 },
    { name: 'uc',      index: 2,  type: 'u16', scale: 0.1,    unit: 'V',   label: 'Phase C Voltage',   group: 'Voltage',      gauge: true,  min: 180, max: 260, warnAt: 242, alertAt: 253 },
    { name: 'ia',      index: 3,  type: 'u16', scale: 0.001,  unit: 'A',   label: 'Phase A Current',   group: 'Current',      gauge: true,  min: 0,   max: 100, warnAt: 80,  alertAt: 100 },
    { name: 'ib',      index: 4,  type: 'u16', scale: 0.001,  unit: 'A',   label: 'Phase B Current',   group: 'Current',      gauge: true,  min: 0,   max: 100, warnAt: 80,  alertAt: 100 },
    { name: 'ic',      index: 5,  type: 'u16', scale: 0.001,  unit: 'A',   label: 'Phase C Current',   group: 'Current',      gauge: true,  min: 0,   max: 100, warnAt: 80,  alertAt: 100 },
    { name: 'pa',      index: 6,  type: 'u16', scale: 0.1,    unit: 'kW',  label: 'Phase A Power',     group: 'Active Power', gauge: false },
    { name: 'pb',      index: 7,  type: 'u16', scale: 0.1,    unit: 'kW',  label: 'Phase B Power',     group: 'Active Power', gauge: false },
    { name: 'pc',      index: 8,  type: 'u16', scale: 0.1,    unit: 'kW',  label: 'Phase C Power',     group: 'Active Power', gauge: false },
    { name: 'ptotal',  index: 9,  type: 'u16', scale: 0.1,    unit: 'kW',  label: 'Total Active Power',group: 'Active Power', gauge: true,  min: 0, max: 100, primary: true },
    { name: 'pfa',     index: 10, type: 'u16', scale: 0.001,  unit: '',    label: 'Phase A Power Factor', group: 'Power Factor', gauge: false },
    { name: 'pfb',     index: 11, type: 'u16', scale: 0.001,  unit: '',    label: 'Phase B Power Factor', group: 'Power Factor', gauge: false },
    { name: 'pfc',     index: 12, type: 'u16', scale: 0.001,  unit: '',    label: 'Phase C Power Factor', group: 'Power Factor', gauge: false },
    { name: 'pftotal', index: 13, type: 'u16', scale: 0.001,  unit: '',    label: 'Total Power Factor', group: 'Power Factor', gauge: true,  min: 0, max: 1,   warnAt: 0.85, primary: true },
    { name: 'freq',    index: 14, type: 'u16', scale: 0.01,   unit: 'Hz',  label: 'Frequency',          group: 'General',      gauge: true,  min: 45, max: 55, warnAt: 49.5, alertAt: 51, primary: true },
    { name: 'energy',  index: 15, type: 'u32', scale: 0.01,   unit: 'kWh', label: 'Total Active Energy',group: 'Energy',       gauge: false, primary: true },
  ],

  /** KPI cards to show on the dashboard header */
  kpiParams: ['ptotal', 'energy', 'pftotal', 'freq'],
};
