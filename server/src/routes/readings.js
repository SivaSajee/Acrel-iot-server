import express from 'express';
import Reading from '../models/Reading.js';
import { getLatestReading, getHistoryReadings, getStats } from '../mock/mockData.js';
import { deviceTypeMap } from '../deviceTypes/index.js';

const router = express.Router();
const MOCK   = () => process.env.MOCK_MODE === 'true';

/** Attach parameterMeta (unit+label) from device type definition to a reading */
function withMeta(reading) {
  if (!reading) return null;
  const def = deviceTypeMap[reading.deviceTypeId];
  const parameterMeta = {};
  if (def) {
    for (const reg of def.registers) {
      parameterMeta[reg.name] = { unit: reg.unit, label: reg.label, group: reg.group };
    }
  }
  return { ...reading, parameterMeta };
}

// GET /api/readings/latest
router.get('/latest', async (req, res) => {
  try {
    const { gatewayId, deviceId } = req.query;
    if (!gatewayId) return res.status(400).json({ error: 'gatewayId required' });
    if (MOCK()) return res.json(withMeta(getLatestReading(gatewayId, deviceId)));

    const filter = { gatewayId };
    if (deviceId) filter.deviceId = deviceId;
    const reading = await Reading.findOne(filter).sort({ timestamp: -1 }).lean();
    if (!reading) return res.status(404).json({ error: 'No readings found' });
    // Convert Map to plain object if necessary (lean() usually returns a plain object)
    reading.parameters = reading.parameters instanceof Map 
      ? Object.fromEntries(reading.parameters) 
      : (reading.parameters || {});
    return res.json(withMeta(reading));
  } catch (err) { return res.status(500).json({ error: err.message }); }
});

// GET /api/readings
router.get('/', async (req, res) => {
  try {
    const { gatewayId, deviceId, from, to, limit = 100, skip = 0 } = req.query;
    if (!gatewayId) return res.status(400).json({ error: 'gatewayId required' });
    if (MOCK()) {
      const readings = getHistoryReadings({ gatewayId, from, to, limit: Number(limit) });
      return res.json({ total: readings.length, count: readings.length, readings });
    }
    const filter = { gatewayId };
    if (deviceId) filter.deviceId = deviceId;
    if (from || to) {
      filter.timestamp = {};
      if (from) filter.timestamp.$gte = new Date(from);
      if (to)   filter.timestamp.$lte = new Date(to);
    }
    const safeLimit = Math.min(Number(limit), 500);
    const raw = await Reading.find(filter).sort({ timestamp: 1 }).skip(Number(skip)).limit(safeLimit).lean();
    const total = await Reading.countDocuments(filter);
    const readings = raw.map(r => ({ 
      ...r, 
      parameters: r.parameters instanceof Map ? Object.fromEntries(r.parameters) : (r.parameters || {}) 
    }));
    return res.json({ total, count: readings.length, readings });
  } catch (err) { return res.status(500).json({ error: err.message }); }
});

// GET /api/readings/stats
router.get('/stats', async (req, res) => {
  try {
    const { gatewayId, from, to } = req.query;
    if (!gatewayId) return res.status(400).json({ error: 'gatewayId required' });
    if (MOCK()) return res.json(getStats(gatewayId));
    const match = { gatewayId };
    if (from || to) {
      match.timestamp = {};
      if (from) match.timestamp.$gte = new Date(from);
      if (to)   match.timestamp.$lte = new Date(to);
    }
    // Aggregate any numeric parameter — returns count and doc range
    const [stats] = await Reading.aggregate([
      { $match: match },
      { $group: { _id: null, count: { $sum: 1 }, first: { $min: '$timestamp' }, last: { $max: '$timestamp' } } },
    ]);
    return res.json(stats ?? {});
  } catch (err) { return res.status(500).json({ error: err.message }); }
});

// GET /api/readings/parameters — list available parameter names for a device
router.get('/parameters', async (req, res) => {
  try {
    const { gatewayId, deviceId } = req.query;
    const filter = { gatewayId };
    if (deviceId) filter.deviceId = deviceId;
    const sample = await Reading.findOne(filter).sort({ timestamp: -1 }).lean();
    if (!sample) return res.json([]);
    const def = deviceTypeMap[sample.deviceTypeId];
    const params = def ? def.registers.map(r => ({ name: r.name, label: r.label, unit: r.unit, group: r.group })) : [];
    return res.json(params);
  } catch (err) { return res.status(500).json({ error: err.message }); }
});

export default router;
