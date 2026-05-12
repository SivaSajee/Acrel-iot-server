/**
 * genericParser.js — Register-map driven Modbus hex decoder
 *
 * Decodes any AWT100 payload using a device type definition's register map.
 * Replaces the old hardcoded parser.js (kept for backward compat via re-export).
 *
 * Supported register types:
 *   u16  — unsigned 16-bit (2 bytes, big-endian)
 *   u32  — unsigned 32-bit (4 bytes, 2 consecutive registers, high word first)
 *   s16  — signed 16-bit (two's complement)
 *   bit  — single bit extracted from a u16 register (bitIndex field required)
 */

import { deviceTypeMap } from '../deviceTypes/index.js';

// ── Low-level buffer readers ──────────────────────────────────────────────────

function readU16(buf, regIndex) {
  const off = regIndex * 2;
  return off + 2 <= buf.length ? buf.readUInt16BE(off) : 0;
}

function readU32(buf, regIndex) {
  return ((readU16(buf, regIndex) << 16) | readU16(buf, regIndex + 1)) >>> 0;
}

function readS16(buf, regIndex) {
  const raw = readU16(buf, regIndex);
  return raw >= 0x8000 ? raw - 0x10000 : raw;
}

function readBit(buf, regIndex, bitIndex) {
  return (readU16(buf, regIndex) >> bitIndex) & 1;
}

// ── Core decoder ──────────────────────────────────────────────────────────────

/**
 * Decode a hex string payload using a device type's register map.
 *
 * @param {string} hexStr       Raw hex string from AWT100 payload data field
 * @param {object} deviceType   Device type definition object from deviceTypes/
 * @param {string} gatewayId
 * @param {string} deviceId
 * @param {Date|number} timestamp
 * @returns {object}  Reading object ready to save to MongoDB
 */
export function parseWithDefinition(hexStr, deviceType, gatewayId, deviceId, timestamp) {
  const buf = Buffer.from(hexStr.trim(), 'hex');
  const parameters = {};

  for (const reg of deviceType.registers) {
    let raw;
    switch (reg.type) {
      case 'u16': raw = readU16(buf, reg.index);              break;
      case 'u32': raw = readU32(buf, reg.index);              break;
      case 's16': raw = readS16(buf, reg.index);              break;
      case 'bit': raw = readBit(buf, reg.index, reg.bitIndex ?? 0); break;
      default:    raw = readU16(buf, reg.index);
    }
    // For bit types, store 0/1 directly; for others apply scale
    const value = reg.type === 'bit' ? raw : +(raw * reg.scale).toFixed(6);
    parameters[reg.name] = value;
  }

  return {
    gatewayId,
    deviceId,
    deviceTypeId: deviceType.typeId,
    timestamp: timestamp instanceof Date ? timestamp : new Date(timestamp * 1000),
    parameters,
    rawHex: hexStr,
  };
}

/**
 * Parse a full AWT100 JSON MQTT message using the correct device type.
 *
 * Expected JSON envelope:
 * { "gwId": "GW001", "devId": "DEV01", "ts": 1715000000, "data": "<hex>", "type": "energy_meter_3ph" }
 *
 * The "type" field is optional — falls back to `fallbackTypeId` (default: energy_meter_3ph).
 *
 * @param {string|Buffer} raw
 * @param {string} topicGwId      Gateway ID from MQTT topic (fallback)
 * @param {string} fallbackTypeId Device type to use if not specified in payload
 * @returns {object|null}
 */
export function parseMqttMessage(raw, topicGwId = 'UNKNOWN', fallbackTypeId = 'energy_meter_3ph') {
  try {
    const str = raw.toString().trim();

    // Bare hex string — no JSON wrapper (legacy mode)
    if (/^[0-9a-fA-F]+$/.test(str)) {
      const deviceType = deviceTypeMap[fallbackTypeId] ?? deviceTypeMap['energy_meter_3ph'];
      return parseWithDefinition(str, deviceType, topicGwId, 'DEV01', new Date());
    }

    const envelope = JSON.parse(str);
    const { gwId, devId, ts, data, type } = envelope;

    if (!data || typeof data !== 'string') {
      throw new Error('Missing or invalid "data" field in payload');
    }

    const typeId     = type || fallbackTypeId;
    const deviceType = deviceTypeMap[typeId] ?? deviceTypeMap['energy_meter_3ph'];

    return parseWithDefinition(data, deviceType, gwId || topicGwId, devId || 'DEV01', ts || new Date());
  } catch {
    return null;
  }
}

// ── Backward-compatible export (old parser.js interface) ──────────────────────

/**
 * Legacy: parse a hex payload as a 3-phase energy meter.
 * Kept so simulate.js and any existing code still compiles.
 */
export function parseHexPayload(hexStr, gatewayId, deviceId, timestamp) {
  const def = deviceTypeMap['energy_meter_3ph'];
  return parseWithDefinition(hexStr, def, gatewayId, deviceId, timestamp);
}
