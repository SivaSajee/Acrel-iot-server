/**
 * deviceTypes/index.js — Device Type Registry
 *
 * Loads all built-in device type definitions and exports them as a map.
 * To add a new device type, create a file in this folder and import it here.
 */

import energyMeter3Ph  from './energyMeter3Ph.js';
import energyMeter1Ph  from './energyMeter1Ph.js';
import powerQuality    from './powerQuality.js';
import motorRelay      from './motorRelay.js';
import dcMeter         from './dcMeter.js';
import tempHumidity    from './tempHumidity.js';
import leakCurrent     from './leakCurrent.js';
import genericModbus   from './genericModbus.js';

const ALL_TYPES = [
  energyMeter3Ph,
  energyMeter1Ph,
  powerQuality,
  motorRelay,
  dcMeter,
  tempHumidity,
  leakCurrent,
  genericModbus,
];

/** Map of typeId → definition for fast lookup */
export const deviceTypeMap = Object.fromEntries(ALL_TYPES.map(t => [t.typeId, t]));

export default ALL_TYPES;
