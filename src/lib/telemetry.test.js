import test from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizeUuid,
  parseTelemetry,
  inspectNotification,
} from './telemetry.js';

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

test('raw diagnostics preserve failed packets and exact view bytes', () => {
  const bytes = new Uint8Array([99, 0x6f, 0x6c, 99]);
  const result = inspectNotification(new DataView(bytes.buffer, 1, 2));
  assert.equal(result.text, 'ol');
  assert.equal(result.hex, '6f 6c');
  assert.equal(result.byteLength, 2);
  assert.ok(result.error);
  assert.equal(result.parsed, null);
});
test('raw diagnostics expose invalid UTF-8 and empty notifications', () => {
  const result = inspectNotification(
    new DataView(new Uint8Array([0xff]).buffer),
  );
  assert.equal(result.hex, 'ff');
  assert.match(result.error, /UTF-8/);
  assert.equal(
    inspectNotification(new DataView(new ArrayBuffer(0))).byteLength,
    0,
  );
});
test('raw diagnostics retain escaped characters and valid parsed data', () => {
  const bytes = new TextEncoder().encode('65,72.5,28.3,สวน\r\n');
  const result = inspectNotification(new DataView(bytes.buffer));
  assert.equal(result.parsed.name, 'สวน');
  assert.equal(result.error, '');
  assert.ok(result.text.endsWith('\r\n'));
});
