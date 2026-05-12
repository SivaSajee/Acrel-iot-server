import 'dotenv/config';
import mqtt from 'mqtt';
import { parseMqttMessage } from './genericParser.js';
import { archiveReading } from '../services/archiver.js';
import Device from '../models/Device.js';
import logger from '../utils/logger.js';

const BROKER_URL = process.env.MQTT_BROKER_URL || 'mqtt://127.0.0.1:1883';
const CLIENT_ID  = process.env.MQTT_CLIENT_ID  || `acrel-server-${Date.now()}`;
const TOPIC      = process.env.MQTT_TOPIC       || 'acrel/+/+/data';  // gateway/device/data

let client = null;

/**
 * Extract gatewayId and deviceId from topic.
 * Supports two formats:
 *   acrel/{gatewayId}/data           → deviceId defaults to 'DEV01'
 *   acrel/{gatewayId}/{deviceId}/data
 */
function extractIds(topic) {
  const parts = topic.split('/');
  if (parts.length >= 4) return { gatewayId: parts[1], deviceId: parts[2] };
  if (parts.length >= 3) return { gatewayId: parts[1], deviceId: 'DEV01' };
  return { gatewayId: 'UNKNOWN', deviceId: 'DEV01' };
}

/**
 * Look up the device type assigned to this gateway/device in the Device registry.
 * Falls back to 'energy_meter_3ph' if not found.
 */
async function getDeviceTypeId(gatewayId, deviceId) {
  try {
    const dev = await Device.findOne({ gatewayId, deviceId }).lean();
    return dev?.deviceTypeId ?? 'energy_meter_3ph';
  } catch {
    return 'energy_meter_3ph';
  }
}

export function startMqttClient() {
  client = mqtt.connect(BROKER_URL, {
    clientId:        CLIENT_ID,
    clean:           true,
    reconnectPeriod: 5000,
    connectTimeout:  10000,
    keepalive:       60,
  });

  client.on('connect', () => {
    logger.info(`MQTT connected → ${BROKER_URL}`);
    // Subscribe to both topic formats
    const topics = [TOPIC, 'acrel/+/data'];
    topics.forEach(t => {
      client.subscribe(t, { qos: 1 }, (err) => {
        if (err) logger.error(`MQTT subscribe failed (${t}): ${err.message}`);
        else     logger.info(`Subscribed → ${t}`);
      });
    });
  });

  client.on('message', async (topic, payload) => {
    const { gatewayId, deviceId } = extractIds(topic);
    const fallbackTypeId = await getDeviceTypeId(gatewayId, deviceId);

    logger.debug(`MQTT message | ${topic} | ${payload.length} bytes | type: ${fallbackTypeId}`);

    const reading = parseMqttMessage(payload, gatewayId, fallbackTypeId);
    if (!reading) {
      logger.warn(`Failed to parse payload from: ${topic}`);
      return;
    }

    await archiveReading(reading);
  });

  client.on('reconnect', () => logger.warn('MQTT reconnecting...'));
  client.on('offline',   () => logger.warn('MQTT broker offline'));
  client.on('error',     (err) => logger.error(`MQTT error: ${err.message}`));

  return client;
}

export function stopMqttClient() {
  if (client) client.end(true, () => logger.info('MQTT client disconnected'));
}
