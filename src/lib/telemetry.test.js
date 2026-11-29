import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeUuid, parseTelemetry } from './telemetry.js';

test('parses the actual notification protocol including Thai names', () => {
  assert.deepEqual(parseTelemetry('65,72.5,28.3,สวนหน้าบ้าน'), {
    soil: 65,
    air: 72.5,
    temperature: 28.3,
    name: 'สวนหน้าบ้าน',
  });
  assert.deepEqual(parseTelemetry(' <0>, <100>, <-5.2>, <Garden-01>\r\n'), {
    soil: 0,
    air: 100,
    temperature: -5.2,
    name: 'Garden-01',
  });
});
test('rejects incomplete, malformed and combined notifications', () => {
  for (const raw of [
    '',
    '65,72,28',
    '65,,28,Garden',
    '65,NaN,28,Garden',
    '101,72,28,Garden',
    '-1,72,28,Garden',
    '65,101,28,Garden',
    '65,72,Infinity,Garden',
    '65,72,28,',
    '65%,72,28,Garden',
    '65,72,28,Garden\n65,72,28,Garden',
    '65,72,28,Gar\nden',
    '0x10,72,28,Garden',
  ]) {
    assert.throws(() => parseTelemetry(raw), undefined, raw);
  }
});
test('decodes full UTF-8 notifications without corrupting Thai text', () => {
  const bytes = new TextEncoder().encode('50,60,27,อุปกรณ์สวน');
  assert.equal(
    parseTelemetry(
      new TextDecoder('utf-8', { fatal: true }).decode(
        new DataView(bytes.buffer),
      ),
    ).name,
    'อุปกรณ์สวน',
  );
});
test('normalizes custom and short UUIDs before requesting permission', () => {
  assert.equal(normalizeUuid('FFE0'), '0000ffe0-0000-1000-8000-00805f9b34fb');
  assert.equal(
    normalizeUuid('0x12345678'),
    '12345678-0000-1000-8000-00805f9b34fb',
  );
  assert.equal(
    normalizeUuid(' 6E400001-B5A3-F393-E0A9-E50E24DCCA9E '),
    '6e400001-b5a3-f393-e0a9-e50e24dcca9e',
  );
  assert.throws(() => normalizeUuid('not-a-uuid'));
});
