import 'dotenv/config';
import express from 'express';
import cors    from 'cors';
import connectDB                  from './config/db.js';
import { startMqttClient, stopMqttClient } from './mqtt/client.js';
import { markStaleDevicesOffline } from './services/archiver.js';
import readingsRouter    from './routes/readings.js';
import devicesRouter     from './routes/devices.js';
import deviceTypesRouter from './routes/deviceTypes.js';
import injectRouter      from './routes/inject.js';
import logger            from './utils/logger.js';
import { warmupHistory } from './mock/mockData.js';
import ALL_TYPES         from './deviceTypes/index.js';

const PORT = process.env.PORT || 3001;
const app  = express();

app.use(cors());
app.use(express.json());

// Health
app.get('/health', (_req, res) => res.json({
  status: 'ok',
  ts:     new Date().toISOString(),
  mode:   process.env.MOCK_MODE === 'true' ? 'MOCK' : 'LIVE',
  deviceTypes: ALL_TYPES.map(t => t.typeId),
}));

// Routes
app.use('/api/readings',     readingsRouter);
app.use('/api/devices',      devicesRouter);
app.use('/api/device-types', deviceTypesRouter);
app.use('/api/inject',       injectRouter);

app.use((_req, res) => res.status(404).json({ error: 'Route not found' }));
app.use((err, _req, res, _next) => {
  logger.error(`Unhandled error: ${err.message}`);
  res.status(500).json({ error: 'Internal server error' });
});

async function main() {
  if (process.env.MOCK_MODE !== 'true') {
    try {
      await connectDB();
      startMqttClient();
      setInterval(() => markStaleDevicesOffline(120), 60_000);
      logger.info('✅ LIVE MODE — MongoDB Atlas connected');
    } catch (err) {
      logger.warn(`MongoDB unavailable — falling back to MOCK MODE`);
      logger.warn(`Reason: ${err.message}`);
      process.env.MOCK_MODE = 'true';
    }
  }

  if (process.env.MOCK_MODE === 'true') {
    logger.info('🔶 MOCK MODE — simulated data, no DB persistence');
    warmupHistory();
  }

  logger.info(`Device types loaded: ${ALL_TYPES.map(t => t.typeId).join(', ')}`);

  app.listen(PORT, () => {
    logger.info(`─────────────────────────────────────────────`);
    logger.info(`Acrel IoT Server    → http://localhost:${PORT}`);
    logger.info(`Device Types API    → http://localhost:${PORT}/api/device-types`);
    logger.info(`Dashboard           → http://localhost:5173/`);
    logger.info(`─────────────────────────────────────────────`);
  });
}

main().catch(err => { logger.error(`Fatal: ${err.message}`); process.exit(1); });

const shutdown = () => {
  logger.info('Shutting down...');
  if (process.env.MOCK_MODE !== 'true') stopMqttClient();
  process.exit(0);
};
process.on('SIGINT',  shutdown);
process.on('SIGTERM', shutdown);
