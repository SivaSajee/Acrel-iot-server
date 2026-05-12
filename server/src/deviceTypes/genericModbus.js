/**
 * genericModbus.js — Generic Modbus Device (catch-all)
 *
 * Used when the device type is unknown. Reads up to 32 raw registers
 * and stores them as reg_0000, reg_0001, etc.
 * No scaling — raw uint16 values.
 */
export default {
  typeId:       'generic_modbus',
  name:         'Generic Modbus Device',
  manufacturer: 'Any',
  models:       ['Any Modbus RTU device'],
  icon:         '🔧',
  color:        '#64748b',

  // Dynamically generate 32 raw registers
  registers: Array.from({ length: 32 }, (_, i) => ({
    name:  `reg_${String(i).padStart(4, '0')}`,
    index: i,
    type:  'u16',
    scale: 1,
    unit:  'raw',
    label: `Register ${i} (0x${i.toString(16).padStart(4, '0').toUpperCase()})`,
    group: `Registers 0x${Math.floor(i / 8).toString(16).toUpperCase()}x`,
    gauge: false,
    primary: i < 4,
  })),

  kpiParams: ['reg_0000', 'reg_0001', 'reg_0002', 'reg_0003'],
};
