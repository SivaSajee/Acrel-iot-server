import mongoose from 'mongoose';

const deviceSchema = new mongoose.Schema(
  {
    gatewayId:    { type: String, required: true, unique: true },
    deviceId:     { type: String, default: 'DEV01' },
    deviceTypeId: { type: String, default: 'energy_meter_3ph' }, // which device type to use for parsing
    label:        { type: String, default: '' },      // human-friendly name
    model:        { type: String, default: '' },      // hardware model string
    location:     { type: String, default: '' },
    online:       { type: Boolean, default: false },
    lastSeen:     { type: Date,    default: null },
  },
  { timestamps: true }
);

export default mongoose.models.Device || mongoose.model('Device', deviceSchema);
