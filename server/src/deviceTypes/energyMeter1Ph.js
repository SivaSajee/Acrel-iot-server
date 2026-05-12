/**
 * energyMeter1Ph.js — Single-Phase Energy Meter
 * Compatible with: Acrel DDM15C, DDSF1352-D, ACR10R series single-phase
 */
export default {
  typeId:       'energy_meter_1ph',
  name:         'Single-Phase Energy Meter',
  manufacturer: 'Acrel',
  models:       ['DDM15C', 'DDSF1352-D', 'ACR10R-1P'],
  icon:         '🔌',
  color:        '#06b6d4',

  registers: [
    { name: 'voltage',  index: 0, type: 'u16', scale: 0.1,   unit: 'V',   label: 'Voltage',       group: 'Electrical', gauge: true,  min: 180, max: 260, warnAt: 242, alertAt: 253, primary: true },
    { name: 'current',  index: 1, type: 'u16', scale: 0.001, unit: 'A',   label: 'Current',       group: 'Electrical', gauge: true,  min: 0,   max: 100, warnAt: 80,  alertAt: 100, primary: true },
    { name: 'power',    index: 2, type: 'u16', scale: 0.1,   unit: 'kW',  label: 'Active Power',  group: 'Electrical', gauge: true,  min: 0,   max: 25, primary: true },
    { name: 'pf',       index: 3, type: 'u16', scale: 0.001, unit: '',    label: 'Power Factor',  group: 'Electrical', gauge: true,  min: 0,   max: 1,   warnAt: 0.85 },
    { name: 'freq',     index: 4, type: 'u16', scale: 0.01,  unit: 'Hz',  label: 'Frequency',     group: 'Electrical', gauge: false },
    { name: 'energy',   index: 5, type: 'u32', scale: 0.01,  unit: 'kWh', label: 'Active Energy', group: 'Energy',     gauge: false, primary: true },
  ],

  kpiParams: ['power', 'energy', 'pf', 'freq'],
};
