/**
 * parser.test.js — Unit tests for the AWT100 hex payload parser
 * Run: npm test
 */

import { parseHexPayload, parseMqttMessage } from '../mqtt/parser.js';

// ── Test fixture ──────────────────────────────────────────────────────────
// Manually crafted hex payload (17 registers = 34 bytes):
//   Reg 0:  0x0898 = 2200 → Ua = 220.0 V
//   Reg 1:  0x0896 = 2198 → Ub = 219.8 V
//   Reg 2:  0x089A = 2202 → Uc = 220.2 V
//   Reg 3:  0x0064 =  100 → Ia = 0.100 A
//   Reg 4:  0x0064 =  100 → Ib = 0.100 A
//   Reg 5:  0x0064 =  100 → Ic = 0.100 A
//   Reg 6:  0x0016 =   22 → Pa = 2.2 kW
//   Reg 7:  0x0016 =   22 → Pb = 2.2 kW
//   Reg 8:  0x0016 =   22 → Pc = 2.2 kW
//   Reg 9:  0x0042 =   66 → Ptotal = 6.6 kW
//   Reg 10: 0x03E8 = 1000 → PFa = 1.000
//   Reg 11: 0x03E8 = 1000 → PFb = 1.000
//   Reg 12: 0x03E8 = 1000 → PFc = 1.000
//   Reg 13: 0x03E8 = 1000 → PFtotal = 1.000
//   Reg 14: 0x1388 = 5000 → Freq = 50.00 Hz
//   Reg 15-16: 0x000F4240 = 1000000 → Energy = 10000.00 kWh
const TEST_HEX =
  '0898' + '0896' + '089A' +   // Voltage
  '0064' + '0064' + '0064' +   // Current
  '0016' + '0016' + '0016' +   // Active power per phase
  '0042' +                      // Total power
  '03E8' + '03E8' + '03E8' + '03E8' + // Power factors
  '1388' +                      // Frequency
  '000F' + '4240';              // Energy (32-bit)

describe('parseHexPayload', () => {
  let result;

  beforeAll(() => {
    result = parseHexPayload(TEST_HEX, 'GW001', 'DEV01', 1715000000);
  });

  test('parses gateway and device IDs', () => {
    expect(result.gatewayId).toBe('GW001');
    expect(result.deviceId).toBe('DEV01');
  });

  test('decodes Phase A voltage correctly', () => {
    expect(result.voltage.ua).toBeCloseTo(220.0, 1);
  });

  test('decodes Phase B voltage correctly', () => {
    expect(result.voltage.ub).toBeCloseTo(219.8, 1);
  });

  test('decodes Phase C voltage correctly', () => {
    expect(result.voltage.uc).toBeCloseTo(220.2, 1);
  });

  test('decodes Phase A current correctly', () => {
    expect(result.current.ia).toBeCloseTo(0.1, 3);
  });

  test('decodes total active power correctly', () => {
    expect(result.activePower.ptotal).toBeCloseTo(6.6, 1);
  });

  test('decodes total power factor correctly', () => {
    expect(result.powerFactor.pftotal).toBeCloseTo(1.0, 3);
  });

  test('decodes frequency correctly', () => {
    expect(result.frequency).toBeCloseTo(50.0, 2);
  });

  test('decodes energy correctly (32-bit register)', () => {
    expect(result.energy).toBeCloseTo(10000.0, 1);
  });

  test('parses Unix timestamp into Date', () => {
    expect(result.timestamp).toBeInstanceOf(Date);
    expect(result.timestamp.getTime()).toBe(1715000000 * 1000);
  });
});

describe('parseMqttMessage', () => {
  test('parses JSON-wrapped payload', () => {
    const envelope = JSON.stringify({
      gwId: 'GW002',
      devId: 'DEV02',
      ts: 1715000000,
      data: TEST_HEX,
    });
    const result = parseMqttMessage(Buffer.from(envelope), 'FALLBACK');
    expect(result.gatewayId).toBe('GW002');
    expect(result.voltage.ua).toBeCloseTo(220.0, 1);
  });

  test('parses bare hex string payload', () => {
    const result = parseMqttMessage(Buffer.from(TEST_HEX), 'GW003');
    expect(result.gatewayId).toBe('GW003');
    expect(result.frequency).toBeCloseTo(50.0, 2);
  });

  test('returns null for malformed payload', () => {
    const result = parseMqttMessage(Buffer.from('not-valid-hex-or-json'), 'GW004');
    expect(result).toBeNull();
  });
});
