# TagLab

หน้าเรียนรู้ HTML ภาษาไทย สร้างด้วย React, Vite และ Tailwind CSS พร้อมตัวอย่างใช้งานจริง 10 แท็ก ค้นหาและกรองตามหมวดหมู่ได้

## เริ่มต้น

```sh
npm install
npm run dev
```

เปิด URL ที่ Vite แสดงใน terminal

## Build

```sh
npm run build
npm run preview
```

## ไฟล์หลัก

- `src/main.jsx` — เนื้อหาแท็ก ตัวกรอง การค้นหา และตัวอย่างที่โต้ตอบได้
- `src/styles.css` — CSS ส่วนกลาง และนำเข้า Tailwind โทนสีแบบ Instagram รองรับมือถือ
- `public/photo.svg` — ภาพประกอบสำหรับแท็ก img ใช้งานได้โดยไม่พึ่งเว็บภายนอก
- `vite.config.js` — ตั้งค่า React และ Tailwind
- `index.html` — จุดเริ่มต้นหน้าเว็บ ภาษาและข้อมูลหน้าเว็บ

ตัวอย่างฟอร์มแสดงผลด้วย SweetAlert2 ภายในเบราว์เซอร์ ไม่บันทึกหรือส่งข้อมูลไปยังเซิร์ฟเวอร์ ตัวอย่างโค้ดใช้ HTML และ JSX ตามการทำงานใน React
