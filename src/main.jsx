import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import Swal from 'sweetalert2';
import { inspectNotification } from './lib/telemetry';
import './styles.css';

// Sensor profile from the device's advertised GATT services.
const SENSOR_SERVICE = '4fafc201-1fb5-459e-8fcc-c5c9c331914b';
const SENSOR_CHARACTERISTIC = 'beb5483e-36e1-4688-b7f5-ea07361b26a8';
const metrics = [
  { key: 'soil', title: 'ความชื้นของดิน', unit: '%', icon: '◒', color: 'purple' },
  { key: 'air', title: 'ความชื้นอากาศ', unit: '%', icon: '≋', color: 'pink' },
  {
    key: 'temperature',
    title: 'อุณหภูมิอากาศ',
    unit: '°C',
    icon: '♨',
    color: 'orange',
  },
];
const formatTime = (value) => new Date(value).toLocaleTimeString('th-TH');
const formatNumber = (value) =>
  value.toLocaleString('th-TH', { maximumFractionDigits: 2 });
const showError = (text) =>
  Swal.fire({
    icon: 'error',
    title: 'ดำเนินการไม่สำเร็จ',
    text,
    confirmButtonText: 'เข้าใจแล้ว',
    confirmButtonColor: '#c13584',
  });

function TrendChart({ records, metric }) {
  const values = records.map((record) => record[metric.key]);
  const min = metric.key === 'temperature' ? Math.min(...values, 0) : 0;
  const max = metric.key === 'temperature' ? Math.max(...values, 40) : 100;
  const points = values
    .map(
      (value, index) =>
        `${20 + (index / Math.max(values.length - 1, 1)) * 660},${160 - ((value - min) / (max - min)) * 140}`,
    )
    .join(' ');
  return (
    <>
      <div className={`chart ${metric.color}`}>
        {records.length ? (
          <svg
            viewBox="0 0 700 190"
            role="img"
            aria-label={`แนวโน้ม${metric.title} ${records.length} รายการ ตามลำดับที่รับข้อมูล`}
          >
            {[20, 90, 160].map((y) => (
              <line
                key={y}
                x1="20"
                x2="680"
                y1={y}
                y2={y}
                className="chart-grid"
              />
            ))}
            <polyline
              points={points}
              fill="none"
              stroke="currentColor"
              strokeWidth="3"
              strokeLinejoin="round"
            />
            {values.map((value, index) => (
              <circle
                key={index}
                cx={20 + (index / Math.max(values.length - 1, 1)) * 660}
                cy={160 - ((value - min) / (max - min)) * 140}
                r="3"
                fill="currentColor"
              >
                <title>
                  {formatTime(records[index].time)}: {value} {metric.unit}
                </title>
              </circle>
            ))}
            <text x="20" y="185">
              {formatTime(records[0].time)}
            </text>
            <text x="680" y="185" textAnchor="end">
              {formatTime(records.at(-1).time)}
            </text>
          </svg>
        ) : (
          <div className="empty-chart">
            <span>≋</span>
            <p>กราฟจะแสดงเมื่อได้รับข้อมูล</p>
            <small>เชื่อมต่ออุปกรณ์ BLE เพื่อเริ่มต้น</small>
          </div>
        )}
      </div>
    </>
  );
}

function App() {
  const [selected, setSelected] = useState(null);
  const [status, setStatus] = useState('idle');
  const [records, setRecords] = useState([]);
  const [received, setReceived] = useState(0);
  const [invalid, setInvalid] = useState(0);
  const [notifications, setNotifications] = useState([]);
  const [dataError, setDataError] = useState('');
  const [metricIndex, setMetricIndex] = useState(0);
  const [now, setNow] = useState(Date.now());
  const session = useRef(null);
  const mounted = useRef(true);
  const supported = Boolean(navigator.bluetooth && window.isSecureContext);
  const busy = status === 'scanning' || status === 'connecting';
  const connected = status === 'connected';
  const latest = records.at(-1);
  const stale = connected && latest && now - latest.time > 15000;

  function release() {
    const current = session.current;
    session.current = null;
    if (!current) return;
    current.characteristic?.removeEventListener(
      'characteristicvaluechanged',
      current.onValue,
    );
    current.device.removeEventListener(
      'gattserverdisconnected',
      current.onDisconnect,
    );
    if (current.device.gatt?.connected) current.device.gatt.disconnect();
  }

  useEffect(() => {
    mounted.current = true;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => {
      mounted.current = false;
      clearInterval(timer);
      release();
    };
  }, []);

  async function scan() {
    if (!supported)
      return showError(
        'เปิดหน้านี้ผ่าน HTTPS หรือ localhost ด้วยเบราว์เซอร์ที่รองรับ Web Bluetooth เช่น Chrome หรือ Edge',
      );
    try {
      setStatus('scanning');
      const device = await navigator.bluetooth.requestDevice({
        acceptAllDevices: true,
        optionalServices: [SENSOR_SERVICE],
      });
      if (!mounted.current) return;
      setSelected({
        device,
        service: SENSOR_SERVICE,
        characteristic: SENSOR_CHARACTERISTIC,
      });
      setStatus('selected');
    } catch (error) {
      if (!mounted.current) return;
      setStatus(selected ? 'selected' : 'idle');
      if (error.name !== 'NotFoundError') showError(error.message);
    }
  }

  async function connect() {
    if (!selected || busy || connected) return;
    setStatus('connecting');
    release();
    const current = { device: selected.device };
    session.current = current;
    current.onDisconnect = () => {
      if (session.current !== current) return;
      release();
      if (mounted.current) setStatus('disconnected');
    };
    current.onValue = (event) => {
      if (session.current !== current || !mounted.current) return;
      // Capture bytes before parsing so malformed / non-UTF-8 packets stay visible.
      const packet = {
        ...inspectNotification(event.target.value),
        time: Date.now(),
      };
      setNotifications((previous) => [packet, ...previous].slice(0, 50));
      if (packet.error) {
        setInvalid((value) => value + 1);
        setDataError(packet.error);
      } else {
        setRecords((previous) => [
          ...previous.slice(-99),
          { ...packet.parsed, time: packet.time },
        ]);
        setReceived((value) => value + 1);
        setDataError('');
      }
    };
    current.device.addEventListener(
      'gattserverdisconnected',
      current.onDisconnect,
    );
    try {
      const server = await current.device.gatt.connect();
      if (session.current !== current) {
        if (server.connected) server.disconnect();
        return;
      }
      const service = await server.getPrimaryService(selected.service);
      const characteristic = await service.getCharacteristic(
        selected.characteristic,
      );
      if (session.current !== current) return;
      if (
        !characteristic.properties.notify &&
        !characteristic.properties.indicate
      )
        throw new Error('อุปกรณ์นี้ไม่รองรับการส่งข้อมูลเซนเซอร์แบบเรียลไทม์');
      current.characteristic = characteristic;
      // Reset before subscribing so the first notification is retained.
      setRecords([]);
      setReceived(0);
      setInvalid(0);
      setNotifications([]);
      setDataError('');
      characteristic.addEventListener(
        'characteristicvaluechanged',
        current.onValue,
      );
      await characteristic.startNotifications();
      if (session.current === current && mounted.current)
        setStatus('connected');
    } catch (error) {
      if (session.current !== current) return;
      release();
      if (mounted.current) {
        setStatus('disconnected');
        showError(
          `${error.message} — กรุณาเลือกอุปกรณ์เซนเซอร์ของคุณ ตรวจสอบว่าอุปกรณ์เปิดอยู่ และตัดการเชื่อมต่อจากแอปมือถือก่อนลองใหม่`,
        );
      }
    }
  }

  function disconnect() {
    release();
    setStatus('disconnected');
  }
  function exportCsv() {
    const quote = (value) => `"${String(value).replace(/"/g, '""')}"`;
    const content = [
      'time,soil_humidity,air_humidity,air_temperature,device_name',
      ...records.map((record) =>
        [
          new Date(record.time).toISOString(),
          record.soil,
          record.air,
          record.temperature,
          /^[=+@\-\t\r]/.test(record.name) ? `'${record.name}` : record.name,
        ]
          .map(quote)
          .join(','),
      ),
    ].join('\r\n');
    const url = URL.createObjectURL(
      new Blob(['\uFEFF', content], { type: 'text/csv;charset=utf-8;' }),
    );
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'ble-sensor-data.csv';
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  const statusText = {
    idle: 'ยังไม่เชื่อมต่อ',
    scanning: 'กำลังเลือกอุปกรณ์',
    selected: 'พร้อมเชื่อมต่อ',
    connecting: 'กำลังเชื่อมต่อ',
    connected: 'เชื่อมต่อแล้ว',
    disconnected: 'ตัดการเชื่อมต่อแล้ว',
  }[status];

  return (
    <>
      <header className="border-b border-pink-100 bg-white">
        <div className="page-width flex items-center justify-between gap-4 py-5">
          <a href="#top" className="brand">
            <span className="brand-icon">ᛒ</span>
            <span>
              Bloom<span className="brand-light">Sense</span>
            </span>
          </a>
          <span className={`status-badge ${connected ? 'online' : ''}`}>
            <i />
            {statusText}
          </span>
        </div>
      </header>
      <main id="top" className="page-width dashboard">
        <section className="dashboard-heading">
          <div>
            <p className="eyebrow">YOUR LITTLE CONNECTED GARDEN</p>
            <h1>
              รู้จักสวนของคุณ <span className="gradient-text">ให้มากขึ้น.</span>
            </h1>
            <p className="muted">ติดตามความชื้นและอุณหภูมิจากอุปกรณ์ BLE แบบเรียลไทม์</p>
          </div>
          <div className="session-info">
            <span>ข้อมูลล่าสุด</span>
            <strong>
              {latest ? formatTime(latest.time) : 'รอข้อมูลจากอุปกรณ์'}
            </strong>
            <small>
              {latest
                ? connected
                  ? stale
                    ? 'ยังไม่มีข้อมูลใหม่เกิน 15 วินาที'
                    : 'ข้อมูลจากการเชื่อมต่อปัจจุบัน'
                  : 'ข้อมูลก่อนตัดการเชื่อมต่อ'
                : 'ยังไม่มีข้อมูลเซนเซอร์'}
            </small>
          </div>
        </section>
        {!supported && (
          <div className="notice" role="status">
            เบราว์เซอร์นี้ยังใช้ Web Bluetooth ไม่ได้ กรุณาเปิดผ่าน HTTPS หรือ localhost ด้วย
            Chrome / Edge ที่รองรับ
          </div>
        )}
        <section
          className="panel connection-panel"
          aria-labelledby="connection-title"
        >
          <div className="section-header">
            <div>
              <p className="eyebrow">BLUETOOTH LOW ENERGY</p>
              <h2 id="connection-title">เชื่อมต่ออุปกรณ์ของคุณ</h2>
            </div>
            <span className="step-label">เลือกอุปกรณ์ · Connect · ดูข้อมูล</span>
          </div>
          <div className="connection-content">
            <div className="device-tile">
              <span className="device-icon">ᛒ</span>
              <div>
                <strong>
                  {selected?.device.name ||
                    (selected ? 'อุปกรณ์ไม่มีชื่อ' : 'ยังไม่ได้เลือกอุปกรณ์')}
                </strong>
                <p>
                  {connected
                    ? 'กำลังรับข้อมูลผ่าน Notifications'
                    : selected
                      ? 'กด Connect เพื่อเริ่มรับข้อมูล'
                      : 'ค้นหาและเลือกอุปกรณ์ BLE ที่อยู่ใกล้คุณ'}
                </p>
              </div>
            </div>
            <div className="connection-actions">
              <button
                className="secondary-button"
                onClick={scan}
                disabled={busy || connected || !supported}
              >
                {status === 'scanning' ? 'กำลังค้นหา…' : 'ค้นหาอุปกรณ์ BLE'}
              </button>
              {connected ? (
                <button className="disconnect-button" onClick={disconnect}>
                  Disconnect
                </button>
              ) : (
                <button
                  className="primary-button"
                  onClick={connect}
                  disabled={!selected || busy}
                >
                  {status === 'connecting' ? 'กำลังเชื่อมต่อ…' : 'Connect'}
                </button>
              )}
            </div>
          </div>
        </section>
        <section
          className="panel notification-panel"
          aria-labelledby="raw-title"
        >
          <div className="section-header">
            <div>
              <p className="eyebrow">LIVE NOTIFICATIONS</p>
              <h2 id="raw-title">ข้อมูลดิบจาก BLE</h2>
            </div>
            <span className="subtle" aria-live="polite">
              รับแล้ว {received + invalid} · ผ่าน {received} · ไม่ผ่าน {invalid}
            </span>
          </div>
          <p className="raw-help">
            แสดงทุก notification แม้ parse ไม่ผ่าน · ล่าสุด 50 ชุด · ใหม่สุดอยู่ด้านบน
          </p>
          {notifications.length === 0 ? (
            <p className="raw-empty">
              {connected
                ? 'เชื่อมต่อแล้ว กำลังรอ notification แรกจากอุปกรณ์…'
                : 'ยังไม่ได้รับ notification — เลือกอุปกรณ์และกด Connect'}
            </p>
          ) : (
            <div className="notification-list">
              {notifications.map((packet, index) => (
                <article
                  className="notification-item"
                  key={`${packet.time}-${index}`}
                >
                  <div className="packet-heading">
                    <time>{formatTime(packet.time)}</time>
                    <span>{packet.byteLength} bytes</span>
                    <span
                      className={
                        packet.error ? 'packet-invalid' : 'packet-valid'
                      }
                    >
                      {packet.error ? 'Parse ไม่ผ่าน' : 'Parse สำเร็จ'}
                    </span>
                  </div>
                  <div className="packet-field">
                    <span>TEXT</span>
                    <pre>
                      {packet.text.length ? packet.text : '(ข้อความว่าง)'}
                    </pre>
                  </div>
                  <div className="packet-field">
                    <span>ESCAPED</span>
                    <code>{JSON.stringify(packet.text)}</code>
                  </div>
                  <div className="packet-field">
                    <span>HEX</span>
                    <code>{packet.hex || '(ไม่มี bytes)'}</code>
                  </div>
                  {packet.error && (
                    <p className="packet-error">{packet.error}</p>
                  )}
                </article>
              ))}
            </div>
          )}
          <p className="raw-help">
            รูปแบบที่แดชบอร์ดรองรับ: <code>65,72.5,28.3,Garden-01</code> (1 ชุดต่อ
            notification)
          </p>
        </section>
        <div className="metrics-grid">
          {metrics.map((metric) => (
            <section className={`metric-card ${metric.color}`} key={metric.key}>
              <div className="metric-top">
                <span>{metric.title}</span>
                <span className="metric-icon">{metric.icon}</span>
              </div>
              <div className="metric-value">
                {latest ? formatNumber(latest[metric.key]) : '—'}
                <span>{metric.unit}</span>
              </div>
              {metric.key !== 'temperature' && (
                <div
                  className="meter"
                  role="meter"
                  aria-label={metric.title}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  {...(latest
                    ? { 'aria-valuenow': latest[metric.key] }
                    : { 'aria-valuetext': 'ยังไม่มีข้อมูล' })}
                >
                  <span style={{ width: `${latest?.[metric.key] ?? 0}%` }} />
                </div>
              )}
              <p>
                {latest
                  ? connected
                    ? stale
                      ? 'รอข้อมูลใหม่ · ค่าล่าสุดที่ได้รับ'
                      : 'ค่าล่าสุดจากเซนเซอร์'
                    : 'ค่าล่าสุดก่อนตัดการเชื่อมต่อ'
                  : 'รอรับข้อมูลจากอุปกรณ์'}
              </p>
            </section>
          ))}
        </div>
        <div className="content-grid">
          <section className="panel">
            <div className="section-header">
              <div>
                <p className="eyebrow">SENSOR TRENDS</p>
                <h2>แนวโน้มเซนเซอร์</h2>
              </div>
              <span className="subtle">ล่าสุด {records.length} / 100 รายการ</span>
            </div>
            <div className="chart-tabs" aria-label="เลือกกราฟ">
              {metrics.map((metric, index) => (
                <button
                  key={metric.key}
                  aria-pressed={metricIndex === index}
                  className={metricIndex === index ? 'active' : ''}
                  onClick={() => setMetricIndex(index)}
                >
                  {metric.title}
                </button>
              ))}
            </div>
            <TrendChart records={records} metric={metrics[metricIndex]} />
            <div className="chart-summary">
              <span>
                ต่ำสุด{' '}
                <b>
                  {records.length
                    ? formatNumber(
                        Math.min(
                          ...records.map(
                            (record) => record[metrics[metricIndex].key],
                          ),
                        ),
                      )
                    : '—'}{' '}
                  {metrics[metricIndex].unit}
                </b>
              </span>
              <span>
                สูงสุด{' '}
                <b>
                  {records.length
                    ? formatNumber(
                        Math.max(
                          ...records.map(
                            (record) => record[metrics[metricIndex].key],
                          ),
                        ),
                      )
                    : '—'}{' '}
                  {metrics[metricIndex].unit}
                </b>
              </span>
              <span>
                เฉลี่ย{' '}
                <b>
                  {records.length
                    ? formatNumber(
                        records.reduce(
                          (sum, record) =>
                            sum + record[metrics[metricIndex].key],
                          0,
                        ) / records.length,
                      )
                    : '—'}{' '}
                  {metrics[metricIndex].unit}
                </b>
              </span>
            </div>
          </section>
          <section className="panel device-details">
            <p className="eyebrow">DEVICE INSIGHTS</p>
            <h2>ข้อมูลอุปกรณ์</h2>
            <div className="detail-item">
              <span>ชื่อจากข้อมูลเซนเซอร์</span>
              <strong>{latest?.name || '—'}</strong>
            </div>
            <div className="detail-item">
              <span>ชื่อ Bluetooth</span>
              <strong>{selected?.device.name || '—'}</strong>
            </div>
            <div className="detail-item">
              <span>ข้อมูลที่รับสำเร็จ</span>
              <strong>
                {received} <small>ชุด</small>
              </strong>
            </div>
            <div className="detail-item">
              <span>ข้อมูลที่ไม่ถูกต้อง</span>
              <strong>
                {invalid} <small>ชุด</small>
              </strong>
            </div>
            <div className="protocol-note">
              <strong>รูปแบบข้อมูล</strong>
              <code>ความชื้นดิน,ความชื้นอากาศ,อุณหภูมิ,ชื่อ</code>
              <p>
                UTF-8 · 1 ชุดต่อ 1 notification
                <br />
                เช่น 65,72.5,28.3,Garden-01
              </p>
            </div>
          </section>
        </div>
        <section className="panel history-panel">
          <div className="section-header">
            <div>
              <p className="eyebrow">INCOMING DATA</p>
              <h2>ข้อมูลที่ได้รับล่าสุด</h2>
            </div>
            <button
              className="secondary-button"
              onClick={exportCsv}
              disabled={!records.length}
            >
              ดาวน์โหลด CSV
            </button>
          </div>
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>เวลาที่รับ</th>
                  <th>ชื่ออุปกรณ์</th>
                  <th>ความชื้นดิน</th>
                  <th>ความชื้นอากาศ</th>
                  <th>อุณหภูมิ</th>
                </tr>
              </thead>
              <tbody>
                {records.length ? (
                  records
                    .slice(-10)
                    .reverse()
                    .map((record, index) => (
                      <tr key={`${record.time}-${index}`}>
                        <td>{formatTime(record.time)}</td>
                        <td>{record.name}</td>
                        <td>{formatNumber(record.soil)} %</td>
                        <td>{formatNumber(record.air)} %</td>
                        <td>{formatNumber(record.temperature)} °C</td>
                      </tr>
                    ))
                ) : (
                  <tr>
                    <td colSpan={5} className="empty-table">
                      ยังไม่มีข้อมูล · กดค้นหาอุปกรณ์ BLE แล้ว Connect เพื่อเริ่มต้น
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {dataError && (
            <p className="data-error" role="status">
              ข้ามข้อมูลที่ไม่ถูกต้อง: {dataError} — ค่าบนแดชบอร์ดยังคงเป็นชุดล่าสุดที่ถูกต้อง
            </p>
          )}
        </section>
      </main>
      <footer className="page-width">
        <span>BloomSense · ใกล้ชิดธรรมชาติ ผ่านข้อมูล</span>
        <span>React + Web Bluetooth · ข้อมูลเก็บเฉพาะในหน้านี้</span>
      </footer>
    </>
  );
}
createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
