/**
 * tempHumidity.js — Temperature & Humidity Sensor
 * Compatible with: Generic Modbus RTU temperature/humidity sensors
 */
export default {
  typeId:       'temp_humidity',
  name:         'Temperature & Humidity Sensor',
  manufacturer: 'Generic',
  models:       ['SHT20-Modbus', 'RS-WS-N01', 'Acrel ENV-01'],
  icon:         '🌡️',
  color:        '#ef4444',

  registers: [
    { name: 'temperature', index: 0, type: 's16', scale: 0.1, unit: '°C', label: 'Temperature',       group: 'Environment', gauge: true, min: -20, max: 80,  warnAt: 35, alertAt: 45, primary: true },
    { name: 'humidity',    index: 1, type: 'u16', scale: 0.1, unit: '%',  label: 'Relative Humidity', group: 'Environment', gauge: true, min: 0,   max: 100, warnAt: 80, alertAt: 95, primary: true },
    { name: 'dew_point',   index: 2, type: 's16', scale: 0.1, unit: '°C', label: 'Dew Point',         group: 'Environment', gauge: false },
    { name: 'heat_index',  index: 3, type: 's16', scale: 0.1, unit: '°C', label: 'Heat Index',        group: 'Environment', gauge: false },
  ],

  kpiParams: ['temperature', 'humidity', 'dew_point', 'heat_index'],
};
