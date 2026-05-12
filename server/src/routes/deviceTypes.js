import express from 'express';
import ALL_TYPES, { deviceTypeMap } from '../deviceTypes/index.js';

const router = express.Router();

// GET /api/device-types — list all available device type definitions
router.get('/', (_req, res) => {
  const summary = ALL_TYPES.map(t => ({
    typeId:       t.typeId,
    name:         t.name,
    manufacturer: t.manufacturer,
    models:       t.models,
    icon:         t.icon,
    color:        t.color,
    paramCount:   t.registers.length,
    kpiParams:    t.kpiParams,
  }));
  return res.json(summary);
});

// GET /api/device-types/:typeId — full definition including register map
router.get('/:typeId', (req, res) => {
  const def = deviceTypeMap[req.params.typeId];
  if (!def) return res.status(404).json({ error: `Device type '${req.params.typeId}' not found` });
  return res.json(def);
});

export default router;
