import express from 'express';
import { parseMqttMessage, parseHexPayload } from '../mqtt/genericParser.js';
import { archiveReading } from '../services/archiver.js';
import { deviceTypeMap } from '../deviceTypes/index.js';

const router = express.Router();

/**
 * POST /api/inject
 * Accepts:
 *   A) AWT100 JSON envelope: { gwId, devId, ts, data, type }
 *   B) Pre-parsed reading:   { gatewayId, deviceId, deviceTypeId, parameters: {} }
 */
router.post('/', async (req, res) => {
  try {
    let reading = req.body;

    // Format A — AWT100 envelope with hex data field
    if (reading.data && typeof reading.data === 'string') {
      reading = parseMqttMessage(JSON.stringify(reading), reading.gwId, reading.type ?? 'energy_meter_3ph');
      if (!reading) return res.status(400).json({ error: 'Failed to parse AWT100 envelope' });
    }

    // Format B — pre-parsed with parameters map
    if (!reading.gatewayId || !reading.parameters) {
      return res.status(400).json({ error: 'Invalid reading: missing gatewayId or parameters' });
    }

    await archiveReading(reading);
    return res.status(201).json({ ok: true, ts: reading.timestamp, deviceTypeId: reading.deviceTypeId });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

export default router;
