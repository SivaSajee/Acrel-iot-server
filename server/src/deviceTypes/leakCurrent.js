/**
 * leakCurrent.js — Leakage Current / Insulation Monitor
 * Compatible with: Acrel AIM-T series, AKH series CTs
 */
export default {
  typeId:       'leak_current',
  name:         'Leakage Current Monitor',
  manufacturer: 'Acrel',
  models:       ['AIM-T100', 'AIM-T300', 'ACLP10-10'],
  icon:         '⚠️',
  color:        '#f97316',

  registers: [
    { name: 'iac',        index: 0, type: 'u16', scale: 0.1,   unit: 'mA',  label: 'AC Leakage Current',      group: 'Leakage',    gauge: true, min: 0, max: 1000, warnAt: 300, alertAt: 500, primary: true },
    { name: 'idc',        index: 1, type: 'u16', scale: 0.1,   unit: 'mA',  label: 'DC Leakage Current',      group: 'Leakage',    gauge: true, min: 0, max: 500,  warnAt: 200, alertAt: 400 },
    { name: 'insulation', index: 2, type: 'u16', scale: 1,     unit: 'kΩ',  label: 'Insulation Resistance',   group: 'Insulation', gauge: true, min: 0, max: 1000, warnAt: 100, alertAt: 50,  primary: true },
    { name: 'alarm',      index: 3, type: 'bit', bitIndex: 0,  unit: '',    label: 'Alarm Active',            group: 'Status',     gauge: false, primary: true },
    { name: 'fault',      index: 3, type: 'bit', bitIndex: 1,  unit: '',    label: 'Fault Active',            group: 'Status',     gauge: false },
    { name: 'line_v',     index: 4, type: 'u16', scale: 0.1,   unit: 'V',   label: 'Line Voltage',            group: 'Electrical', gauge: false },
  ],

  kpiParams: ['iac', 'insulation', 'alarm', 'fault'],
};
