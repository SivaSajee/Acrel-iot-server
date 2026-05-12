import mongoose from 'mongoose';

/**
 * Generic Reading schema — stores any device's parameter set.
 * 'parameters' is a flexible key→value map populated by the generic parser.
 * Old energy-meter readings (with voltage/current/power) are still readable
 * via the legacy path in the API.
 */
const readingSchema = new mongoose.Schema(
  {
    gatewayId:    { type: String, required: true, index: true },
    deviceId:     { type: String, required: true, index: true },
    deviceTypeId: { type: String, required: true, default: 'energy_meter_3ph', index: true },
    timestamp:    { type: Date,   required: true, index: true },

    /** Flexible parameter map — key is register name, value is decoded number */
    parameters:   { type: Map, of: Number, required: true },

    /** Raw hex payload for debugging / re-parsing */
    rawHex:       { type: String, default: '' },
  },
  {
    timeseries: {
      timeField:   'timestamp',
      metaField:   'gatewayId',
      granularity: 'seconds',
    },
    autoCreate: false,   // created manually on first connect
    collection: 'readings',
  }
);

readingSchema.index({ gatewayId: 1, deviceId: 1, timestamp: -1 });

export default mongoose.models.Reading || mongoose.model('Reading', readingSchema);
