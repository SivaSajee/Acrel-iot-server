import express from 'express';
import Device from '../models/Device.js';
import { getDevices } from '../mock/mockData.js';

const router = express.Router();
const MOCK   = () => process.env.MOCK_MODE === 'true';

// GET /api/devices
router.get('/', async (req, res) => {
  try {
    if (MOCK()) return res.json(getDevices());
    const devices = await Device.find().sort({ lastSeen: -1 }).lean();
    return res.json(devices);
  } catch (err) { return res.status(500).json({ error: err.message }); }
});

// GET /api/devices/:gatewayId
router.get('/:gatewayId', async (req, res) => {
  try {
    if (MOCK()) {
      const d = getDevices().find(x => x.gatewayId === req.params.gatewayId);
      return d ? res.json(d) : res.status(404).json({ error: 'Not found' });
    }
    const device = await Device.findOne({ gatewayId: req.params.gatewayId }).lean();
    if (!device) return res.status(404).json({ error: 'Not found' });
    return res.json(device);
  } catch (err) { return res.status(500).json({ error: err.message }); }
});

// PATCH /api/devices/:gatewayId — update label, location, model, deviceTypeId
router.patch('/:gatewayId', async (req, res) => {
  try {
    if (MOCK()) return res.json({ message: 'Mock mode: acknowledged' });
    const { label, location, model, deviceTypeId } = req.body;
    const update = {};
    if (label !== undefined)        update.label = label;
    if (location !== undefined)     update.location = location;
    if (model !== undefined)        update.model = model;
    if (deviceTypeId !== undefined) update.deviceTypeId = deviceTypeId;
    const device = await Device.findOneAndUpdate(
      { gatewayId: req.params.gatewayId },
      { $set: update },
      { new: true, upsert: true }
    ).lean();
    return res.json(device);
  } catch (err) { return res.status(500).json({ error: err.message }); }
});

export default router;
