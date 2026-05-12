import Reading from '../models/Reading.js';
import Device  from '../models/Device.js';
import logger  from '../utils/logger.js';

/**
 * Persist a generic reading to MongoDB and upsert the device registry.
 * Works with both old-style readings (with voltage/current fields) and
 * new generic readings (with parameters map).
 */
export async function archiveReading(reading) {
  const { gatewayId, deviceId, deviceTypeId = 'energy_meter_3ph', timestamp, parameters } = reading;

  // Save reading
  await Reading.create({ gatewayId, deviceId, deviceTypeId, timestamp, parameters, rawHex: reading.rawHex ?? '' });

  // Upsert device registry — mark online, update lastSeen
  await Device.findOneAndUpdate(
    { gatewayId },
    { $set: { deviceId, deviceTypeId, online: true, lastSeen: new Date() } },
    { upsert: true, new: true }
  );

  // Log a concise summary using the first few primary parameters
  const paramEntries = Object.entries(parameters ?? {}).slice(0, 3);
  const summary = paramEntries.map(([k, v]) => `${k}=${v}`).join(' ');
  logger.debug(`Archived | GW:${gatewayId} DEV:${deviceId} [${deviceTypeId}] ${summary}`);
}

/**
 * Mark devices as offline if not seen within `thresholdSeconds`.
 */
export async function markStaleDevicesOffline(thresholdSeconds = 120) {
  const cutoff = new Date(Date.now() - thresholdSeconds * 1000);
  const result = await Device.updateMany(
    { online: true, lastSeen: { $lt: cutoff } },
    { $set: { online: false } }
  );
  if (result.modifiedCount > 0) {
    logger.info(`Marked ${result.modifiedCount} device(s) offline (stale > ${thresholdSeconds}s)`);
  }
}
