import 'dotenv/config';
import mongoose from 'mongoose';
import logger from '../utils/logger.js';

const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/acrel_iot';

/**
 * Connect to MongoDB (Atlas or local).
 * Uses a 10-second selection timeout — enough for Atlas cold-start.
 * Throws on failure so the caller can decide to fall back to mock mode.
 */
async function connectDB() {
  try {
    await mongoose.connect(MONGO_URI, {
      serverSelectionTimeoutMS: 10000, // 10s — handles Atlas cold-start latency
    });
    const host = mongoose.connection.host;
    logger.info(`MongoDB connected → ${host}`);
  } catch (err) {
    throw new Error(`MongoDB unavailable: ${err.message}`);
  }
}

export default connectDB;
