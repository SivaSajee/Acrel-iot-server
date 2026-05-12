/**
 * dcMeter.js — DC Energy Meter
 * Compatible with: Acrel DTAC series, PM series DC meters
 */
export default {
  typeId:       'dc_meter',
  name:         'DC Energy Meter',
  manufacturer: 'Acrel',
  models:       ['DTAC1088-RU', 'PMAC625A'],
  icon:         '🔋',
  color:        '#10b981',

  registers: [
    { name: 'dc_voltage',  index: 0, type: 'u16', scale: 0.1,   unit: 'V',   label: 'DC Voltage',       group: 'Electrical', gauge: true,  min: 0,   max: 1500, primary: true },
    { name: 'dc_current',  index: 1, type: 'u16', scale: 0.01,  unit: 'A',   label: 'DC Current',       group: 'Electrical', gauge: true,  min: 0,   max: 500,  primary: true },
    { name: 'dc_power',    index: 2, type: 'u16', scale: 0.1,   unit: 'kW',  label: 'DC Power',         group: 'Electrical', gauge: true,  min: 0,   max: 500,  primary: true },
    { name: 'dc_energy',   index: 3, type: 'u32', scale: 0.01,  unit: 'kWh', label: 'DC Energy',        group: 'Energy',     gauge: false, primary: true },
    { name: 'soc',         index: 5, type: 'u16', scale: 0.1,   unit: '%',   label: 'State of Charge',  group: 'Battery',    gauge: true,  min: 0,   max: 100,  warnAt: 20 },
    { name: 'temp',        index: 6, type: 's16', scale: 0.1,   unit: '°C',  label: 'Temperature',      group: 'Battery',    gauge: true,  min: -20, max: 80,   warnAt: 55, alertAt: 70 },
  ],

  kpiParams: ['dc_power', 'dc_energy', 'dc_voltage', 'soc'],
};
