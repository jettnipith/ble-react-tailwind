# BloomSense BLE Dashboard

React + Vite + Tailwind CSS, Prompt font และ SweetAlert2 สำหรับดูข้อมูลเซนเซอร์ผ่าน Web Bluetooth

```sh
npm install
npm run dev
```

เปิด localhost ที่ Vite แสดง ด้วยเบราว์เซอร์ที่รองรับ Web Bluetooth (เช่น Chrome / Edge บนระบบที่รองรับ) เมื่อเผยแพร่ต้องใช้ HTTPS และอนุญาต Bluetooth ในระบบ

## เปิดผ่านเครือข่ายระหว่างพัฒนา

`npm run dev` เปิดรับการเชื่อมต่อบนทุก network interface (`0.0.0.0`) อุปกรณ์ที่อยู่เครือข่ายเดียวกันสามารถเปิด URL ในบรรทัด `Network` ที่ Vite แสดง เช่น `https://192.168.1.10:5173` หาก dev server เปิดอยู่ก่อนแก้ config ให้เริ่มใหม่

### HTTPS

`npm run dev` เปิด HTTPS อัตโนมัติทั้ง localhost และ Network URL โดยใช้ `@vitejs/plugin-basic-ssl` หากยังไม่ได้ตั้งใบรับรองของตัวเอง เบราว์เซอร์จะแจ้งเตือนเพราะเป็น self-signed certificate การกดข้ามคำเตือนไม่รับประกันว่า Web Bluetooth จะทำงาน ต้องใช้ใบรับรองที่เบราว์เซอร์เชื่อถือ

สำหรับ BLE ผ่าน LAN ให้สร้างใบรับรองด้วย mkcert บน Mac (เปลี่ยน `192.168.1.10` เป็น IP ของเครื่องนี้ที่แสดงใน Network URL):

```sh
brew install mkcert
mkcert -install
mkdir -p .certs
mkcert -key-file .certs/dev-key.pem -cert-file .certs/dev.pem localhost 127.0.0.1 ::1 192.168.1.10
npm run dev
```

`mkcert -install` เพิ่ม CA สำหรับพัฒนาใน trust store ของเครื่อง และอาจขอรหัสผ่านผู้ดูแลระบบ Vite จะอ่าน `.certs/dev-key.pem` และ `.certs/dev.pem` อัตโนมัติเมื่อเริ่มใหม่ ไฟล์ใน `.certs/` ถูก gitignore แล้ว หาก IP เปลี่ยนให้สร้างใบรับรองใหม่

สำหรับเครื่องอื่นหรือมือถือ ต้องติดตั้งและเชื่อถือ **rootCA.pem** จากโฟลเดอร์ที่ `mkcert -CAROOT` แสดงบนอุปกรณ์ที่ใช้เปิดเว็บด้วย ห้ามส่งต่อ `rootCA-key.pem` หรือ private key เบราว์เซอร์บนอุปกรณ์นั้นต้องรองรับ Web Bluetooth ด้วย

อ้างอิง: https://vite.dev/config/server-options#server-https และ https://github.com/FiloSottile/mkcert

## เชื่อมต่อ

1. กด “ค้นหาอุปกรณ์ BLE” แล้วเลือกอุปกรณ์เซนเซอร์ในหน้าต่างของเบราว์เซอร์
2. กด Connect เพื่อเริ่มรับข้อมูล ไม่ต้องกรอก UUID
3. กด Disconnect เมื่อต้องการหยุด หากเชื่อมต่อไม่ได้ให้ตัดการเชื่อมต่อจากแอปมือถือก่อนลองใหม่

แอปตั้งค่าโปรไฟล์ของอุปกรณ์ที่ให้มาไว้ใน `src/main.jsx` แล้ว:

- Service: `4fafc201-1fb5-459e-8fcc-c5c9c331914b`
- Notify Characteristic: `beb5483e-36e1-4688-b7f5-ea07361b26a8`

รองรับอุปกรณ์ที่ใช้โปรไฟล์นี้ หากเฟิร์มแวร์เปลี่ยน UUID ให้แก้ค่าคงที่ `SENSOR_SERVICE` และ `SENSOR_CHARACTERISTIC` ในโค้ด

เบราว์เซอร์เป็นผู้แสดงรายการอุปกรณ์ที่ค้นพบ แอปไม่สามารถอ่านรายการอุปกรณ์รอบตัวโดยไม่มีการเลือกและอนุญาตจากผู้ใช้

## โปรโตคอล

หนึ่ง notification = หนึ่งข้อความ UTF-8 ที่สมบูรณ์:

```text
65,72.5,28.3,Garden-01
```

ลำดับ: ความชื้นดิน (%), ความชื้นอากาศ (%), อุณหภูมิอากาศ (°C), ชื่ออุปกรณ์

รองรับตัวเลขทศนิยม อุณหภูมิติดลบ ชื่อภาษาไทย ช่องว่าง และวงเล็บมุมรายช่อง เช่น `<65>,<72.5>,<28.3>,<Garden-01>` ชื่ออุปกรณ์ต้องไม่มี comma หรือ newline ความชื้นต้องเป็น 0–100 ส่วนอุณหภูมิต้องเป็นตัวเลข finite โดยไม่สมมติช่วงเซนเซอร์

ข้อความที่ไม่ถูกต้องจะถูกนับและแสดงข้อผิดพลาด แต่ไม่ทับค่าล่าสุดที่ถูกต้อง ไม่มีการรวมหลาย notifications เพราะเฟิร์มแวร์ส่งหนึ่งชุดต่อหนึ่ง notification

## แดชบอร์ด

- การ์ดค่าล่าสุด กราฟตามลำดับข้อมูล สรุปต่ำสุด/สูงสุด/เฉลี่ย
- ประวัติสูงสุด 100 ชุดต่อการเชื่อมต่อ ตารางแสดงล่าสุด 10 ชุด และส่งออก CSV สูงสุด 100 ชุด
- ชื่อจาก payload แยกจากชื่อ Bluetooth พร้อม raw data และตัวนับข้อมูลผิดพลาด
- แสดงเมื่อไม่มีข้อมูลใหม่เกิน 15 วินาที และระบุเมื่อค่าที่แสดงเป็นค่าก่อนตัดการเชื่อมต่อ
- เชื่อมต่อใหม่จะเริ่มประวัติใหม่ ข้อมูลอยู่ในหน่วยความจำของหน้านี้เท่านั้น รีโหลดแล้วหาย

## ตรวจสอบ

```sh
npm test
npm run build
```

ต้องทดสอบการเชื่อมต่อจริงกับอุปกรณ์และ UUID ของเฟิร์มแวร์อีกครั้ง

## ไฟล์หลัก

- `src/main.jsx` — การเชื่อมต่อ BLE, notifications, dashboard, CSV
- `src/lib/telemetry.js` — parser และ UUID validation
- `src/lib/telemetry.test.js` — ทดสอบโปรโตคอลและ UUID
- `src/styles.css` — CSS ส่วนกลางและ responsive design
- `index.html` — ชื่อหน้าและ metadata

อ้างอิง Web Bluetooth: https://developer.chrome.com/docs/capabilities/bluetooth
