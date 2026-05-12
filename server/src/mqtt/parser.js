/**
 * parser.js — Acrel AWT100 MQTT Payload Decoder
 *
 * The AWT100 gateway forwards Modbus-RTU data as a hex-encoded string.
 * Each register is 2 bytes (big-endian, unsigned 16-bit).
 * 32-bit values (e.g., energy) use two consecutive registers (high word first).
 *
 * ─────────────────────────────────────────────────────────────────────────
 *  Register Map (Acrel ACR / AMC series via AWT100 — 3-phase + totals)
 * ─────────────────────────────────────────────────────────────────────────
 *  Addr   Register        Scale   Unit
 *  0x0000  Ua (Phase A V)  ×0.1    V
 *  0x0001  Ub (Phase B V)  ×0.1    V
 *  0x0002  Uc (Phase C V)  ×0.1    V
 *  0x0003  Ia (Phase A A)  ×0.001  A
 *  0x0004  Ib (Phase B A)  ×0.001  A
 *  0x0005  Ic (Phase C A)  ×0.001  A
 *  0x0006  Pa (Phase A kW) ×0.1    kW
 *  0x0007  Pb (Phase B kW) ×0.1    kW
 *  0x0008  Pc (Phase C kW) ×0.1    kW
 *  0x0009  Ptotal (kW)     ×0.1    kW
 *  0x000A  PFa             ×0.001  —
 *  0x000B  PFb             ×0.001  —
 *  0x000C  PFc             ×0.001  —
 *  0x000D  PFtotal         ×0.001  —
 *  0x000E  Frequency       ×0.01   Hz
 *  0x000F–0x0010  Energy (32-bit)  ×0.01   kWh
 * ─────────────────────────────────────────────────────────────────────────
 *
 * Payload envelope (JSON from AWT100):
 * {
 *   "gwId": "GW001",
 *   "devId": "DEV01",
 *   "ts": 1715000000,
 *   "data": "00640064006400010001000100020002000200030001000100010002001B0000012C"
 * }
 *
 * If the gateway sends a raw hex string (no JSON wrapper), set
 * RAW_HEX_MODE=true in .env and the client will pass the raw buffer.
 */

/**
 * Read a big-endian unsigned 16-bit integer from a Buffer at a given register index.
 * @param {Buffer} buf
 * @param {number} regIndex  - 0-based register index (each register = 2 bytes)
 * @returns {number}
 */
function readU16(buf, regIndex) {
  const offset = regIndex * 2;
  if (offset + 2 > buf.length) return 0;
  return buf.readUInt16BE(offset);
}

/**
 * Read a big-endian unsigned 32-bit integer from a Buffer using two consecutive registers.
 * @param {Buffer} buf
 * @param {number} highRegIndex  - 0-based index of the high word register
 * @returns {number}
 */
function readU32(buf, highRegIndex) {
  const high = readU16(buf, highRegIndex);
  const low = readU16(buf, highRegIndex + 1);
  return (high << 16) | low;
}

/**
 * Parse a hex string from the AWT100 MQTT payload into electrical parameters.
 *
 * @param {string} hexStr   - Raw hex string from the "data" field
 * @param {string} gatewayId
 * @param {string} deviceId
 * @param {number|Date} timestamp  - Unix epoch (seconds) or Date object
 * @returns {object}  Parsed reading ready to save to MongoDB
 */
export function parseHexPayload(hexStr, gatewayId, deviceId, timestamp) {
  const buf = Buffer.from(hexStr, 'hex');

  const ua = readU16(buf, 0) * 0.1;   // Phase A voltage (V)
  const ub = readU16(buf, 1) * 0.1;   // Phase B voltage (V)
  const uc = readU16(buf, 2) * 0.1;   // Phase C voltage (V)

  const ia = readU16(buf, 3) * 0.001; // Phase A current (A)
  const ib = readU16(buf, 4) * 0.001; // Phase B current (A)
  const ic = readU16(buf, 5) * 0.001; // Phase C current (A)

  const pa = readU16(buf, 6) * 0.1;   // Phase A active power (kW)
  const pb = readU16(buf, 7) * 0.1;   // Phase B active power (kW)
  const pc = readU16(buf, 8) * 0.1;   // Phase C active power (kW)
  const ptotal = readU16(buf, 9) * 0.1; // Total active power (kW)

  const pfa = readU16(buf, 10) * 0.001;   // Phase A power factor
  const pfb = readU16(buf, 11) * 0.001;   // Phase B power factor
  const pfc = readU16(buf, 12) * 0.001;   // Phase C power factor
  const pftotal = readU16(buf, 13) * 0.001; // Total power factor

  const frequency = readU16(buf, 14) * 0.01; // Frequency (Hz)
  const energy = readU32(buf, 15) * 0.01;    // Total energy (kWh)

  return {
    gatewayId,
    deviceId,
    timestamp: timestamp instanceof Date ? timestamp : new Date(timestamp * 1000),
    voltage: { ua, ub, uc },
    current: { ia, ib, ic },
    activePower: { pa, pb, pc, ptotal },
    powerFactor: { pfa, pfb, pfc, pftotal },
    frequency,
    energy,
  };
}

/**
 * Parse a full AWT100 JSON MQTT message.
 * Expected format:
 * {
 *   "gwId": "GW001",
 *   "devId": "DEV01",
 *   "ts": 1715000000,
 *   "data": "<hexString>"
 * }
 *
 * @param {string|Buffer} raw  - Raw MQTT message payload
 * @param {string} topicGwId   - Gateway ID extracted from the topic (fallback)
 * @returns {object|null}  Parsed reading or null on error
 */
export function parseMqttMessage(raw, topicGwId = 'UNKNOWN') {
  try {
    const str = raw.toString();

    // Detect if payload is a bare hex string (no JSON wrapper)
    if (/^[0-9a-fA-F]+$/.test(str.trim())) {
      return parseHexPayload(str.trim(), topicGwId, 'DEV01', new Date());
    }

    const envelope = JSON.parse(str);
    const { gwId, devId, ts, data } = envelope;

    if (!data || typeof data !== 'string') {
      throw new Error('Missing or invalid "data" field in payload');
    }

    return parseHexPayload(
      data,
      gwId || topicGwId,
      devId || 'DEV01',
      ts || new Date()
    );
  } catch (err) {
    return null; // Let the caller handle logging
  }
}
