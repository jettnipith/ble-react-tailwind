// Protocol: soil humidity (%), air humidity (%), air temperature (°C), device name.
// A notification is a complete UTF-8 record; angle brackets around fields are optional.
export function parseTelemetry(raw) {
  if (typeof raw !== 'string') throw new Error('ข้อมูลต้องเป็นข้อความ UTF-8');
  const fields = raw
    .trim()
    .split(',')
    .map((field) => {
      const text = field.trim();
      return text.startsWith('<') && text.endsWith('>')
        ? text.slice(1, -1).trim()
        : text;
    });
  if (fields.length !== 4) throw new Error('ต้องมีข้อมูล 4 ช่อง คั่นด้วย comma');
  const [soilText, airText, temperatureText, name] = fields;
  const decimal = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/;
  if (
    ![soilText, airText, temperatureText].every((value) => decimal.test(value))
  ) {
    throw new Error('ค่าความชื้นและอุณหภูมิต้องเป็นตัวเลข');
  }
  const [soil, air, temperature] = [soilText, airText, temperatureText].map(
    Number,
  );
  if (![soil, air, temperature].every(Number.isFinite))
    throw new Error('ค่าตัวเลขไม่ถูกต้อง');
  if (soil < 0 || soil > 100 || air < 0 || air > 100)
    throw new Error('ค่าความชื้นต้องอยู่ระหว่าง 0–100%');
  if (!name || name.length > 120 || /[\r\n\x00-\x1f]/.test(name))
    throw new Error('ชื่ออุปกรณ์ไม่ถูกต้อง');
  return { soil, air, temperature, name };
}

export function normalizeUuid(value) {
  const text = value.trim().toLowerCase();
  if (/^(?:0x)?[a-f0-9]{4}$/.test(text) || /^(?:0x)?[a-f0-9]{8}$/.test(text)) {
    const hex = text.replace(/^0x/, '').padStart(8, '0');
    return `${hex}-0000-1000-8000-00805f9b34fb`;
  }
  if (/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(text)) return text;
  throw new Error('กรุณากรอก UUID แบบ 16-bit, 32-bit หรือ 128-bit ให้ถูกต้อง');
}

// Preserve the exact DataView slice, including invalid UTF-8, for diagnostics.
export function inspectNotification(value) {
  const bytes = new Uint8Array(
    value.buffer,
    value.byteOffset,
    value.byteLength,
  );
  const result = {
    byteLength: bytes.byteLength,
    hex: Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join(
      ' ',
    ),
    text: new TextDecoder('utf-8').decode(bytes),
    parsed: null,
    error: '',
  };
  try {
    const text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    result.parsed = parseTelemetry(text);
  } catch (error) {
    result.error =
      error instanceof TypeError
        ? 'ข้อมูลไม่ใช่ UTF-8 ที่ถูกต้อง ตรวจสอบ HEX ด้านบน'
        : error.message;
  }
  return result;
}
