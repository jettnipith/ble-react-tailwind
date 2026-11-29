import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import Swal from 'sweetalert2';
import './styles.css';

const tags = [
  {
    tag: '<h1> – <h6>',
    name: 'Heading',
    category: 'ข้อความ',
    description:
      'กำหนดหัวข้อจากระดับใหญ่ไปเล็ก โดย h1 เป็นหัวข้อหลัก และ h6 เป็นหัวข้อย่อยระดับสุดท้าย',
    code: '<h1>Hello World</h1>',
    note: 'ใช้ h1 เป็นหัวข้อหลักของหน้า และเรียงระดับหัวข้อให้สอดคล้องกับเนื้อหา',
    demo: (
      <div>
        <h1 className="demo-heading">Hello World</h1>
        <h2 className="demo-subheading">เรียนรู้ไปด้วยกัน</h2>
        <h3 className="demo-smallheading">เริ่มต้นจาก HTML</h3>
      </div>
    ),
  },
  {
    tag: '<p>',
    name: 'Paragraph',
    category: 'ข้อความ',
    description:
      'แสดงข้อความแบบย่อหน้า เหมาะสำหรับเนื้อหา คำอธิบาย และเรื่องราวบนหน้าเว็บ',
    code: '<p>Welcome</p>',
    note: 'แต่ละย่อหน้าจะขึ้นบรรทัดใหม่ และมีระยะห่างตามสไตล์ที่กำหนด',
    demo: (
      <p>
        Welcome 👋
        <br />
        ยินดีต้อนรับสู่โลกของการสร้างเว็บไซต์
      </p>
    ),
  },
  {
    tag: '<div>',
    name: 'Division',
    category: 'โครงสร้าง',
    description: 'จัดกลุ่มองค์ประกอบเพื่อสร้าง Layout และกำหนดสไตล์ให้กับเนื้อหาภายในกลุ่ม',
    code: '<div>Content</div>',
    note: 'div เป็นกล่องแบบ block ใช้ร่วมกับ CSS เพื่อจัดวางองค์ประกอบ',
    demo: (
      <div className="demo-box">
        <span className="box-label">div</span>
        <div>Content</div>
        <small>องค์ประกอบในกล่องเดียวกัน</small>
      </div>
    ),
  },
  {
    tag: '<span>',
    name: 'Inline text',
    category: 'ข้อความ',
    description: 'จัดการข้อความหรือองค์ประกอบภายในบรรทัด เช่น เปลี่ยนสีข้อความบางคำ',
    code: '<span>Text</span>',
    note: 'span เป็นองค์ประกอบแบบ inline จึงไม่เริ่มบรรทัดใหม่ด้วยตัวเอง',
    demo: (
      <p>
        เติมสีสันให้ <span className="highlight">Text</span> ในบรรทัดเดียวกัน
      </p>
    ),
  },
  {
    tag: '<a>',
    name: 'Anchor',
    category: 'สื่อและลิงก์',
    description: 'สร้างลิงก์เชื่อมโยงไปยังหน้าเว็บอื่น หรือส่วนต่าง ๆ ภายในหน้าเดียวกัน',
    code: '<a href="#top">Home</a>',
    note: 'href ระบุปลายทาง ตัวอย่างนี้พากลับไปด้านบนของหน้า',
    demo: (
      <a className="demo-link" href="#top">
        Home ↗
      </a>
    ),
  },
  {
    tag: '<img>',
    name: 'Image',
    category: 'สื่อและลิงก์',
    description:
      'แสดงรูปภาพ โดยใช้ src ระบุตำแหน่งไฟล์ และ alt อธิบายภาพสำหรับการเข้าถึง',
    code: '<img src="/photo.svg"\n     alt="ภูเขายามเย็น">',
    note: 'img ไม่มีแท็กปิด และควรเขียน alt ให้สื่อความหมายของภาพ',
    demo: (
      <img
        className="demo-image"
        src="/photo.svg"
        alt="ภาพประกอบภูเขาสีม่วงและพระอาทิตย์ยามเย็น"
      />
    ),
  },
  {
    tag: '<input>',
    name: 'Input',
    category: 'ฟอร์ม',
    description: 'รับข้อมูลจากผู้ใช้ เช่น ข้อความ อีเมล รหัสผ่าน หรือตัวเลือกต่าง ๆ',
    code: '<input type="text"\n       placeholder="พิมพ์ชื่อของคุณ">',
    note: 'ลองพิมพ์ข้อความในช่องด้านบน และใช้ label เพื่อบอกชื่อช่องกรอก',
    demo: (
      <label className="demo-label">
        ชื่อของคุณ
        <input className="demo-input" type="text" placeholder="พิมพ์ชื่อของคุณ" />
      </label>
    ),
  },
  {
    tag: '<button>',
    name: 'Button',
    category: 'ฟอร์ม',
    description: 'สร้างปุ่มสำหรับสั่งงาน เช่น ยืนยันข้อมูล เปิดหน้าต่าง หรือเปลี่ยนสถานะ',
    code: '<button type="button">\n  Submit\n</button>',
    note: 'ใน React ใช้ onClick เพื่อกำหนดสิ่งที่จะเกิดขึ้นเมื่อกดปุ่ม',
    demo: (
      <button
        className="primary-button"
        type="button"
        onClick={() =>
          Swal.fire({
            title: 'เก่งมาก! 🎉',
            text: 'คุณเรียกใช้งานปุ่มด้วย onClick สำเร็จแล้ว',
            icon: 'success',
            confirmButtonText: 'เข้าใจแล้ว',
            confirmButtonColor: '#c13584',
          })
        }
      >
        Submit
      </button>
    ),
  },
  {
    tag: '<form>',
    name: 'Form',
    category: 'ฟอร์ม',
    description: 'จัดกลุ่มและส่งข้อมูลจากผู้ใช้ โดยมีช่องรับข้อมูลและปุ่มสำหรับส่งฟอร์ม',
    code: '<form onSubmit={handleSubmit}>\n  <input name="name" required />\n  <button>ส่งข้อมูล</button>\n</form>',
    note: 'ตัวอย่างใช้ preventDefault() เพื่อไม่ให้หน้ารีโหลด และแสดงผลในหน้าเว็บเท่านั้น',
    demo: <DemoForm />,
  },
  {
    tag: '<table>',
    name: 'Table',
    category: 'โครงสร้าง',
    description: 'แสดงข้อมูลในรูปแบบตาราง แบ่งเป็นแถวและคอลัมน์เพื่อให้อ่านเปรียบเทียบง่าย',
    code: '<table>\n  <tbody>\n    <tr><td>HTML</td><td>โครงสร้าง</td></tr>\n  </tbody>\n</table>',
    note: 'tr คือแถว, th คือเซลล์หัวตาราง และ td คือเซลล์ข้อมูล',
    demo: (
      <table className="demo-table">
        <thead>
          <tr>
            <th>ภาษา</th>
            <th>หน้าที่</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>HTML</td>
            <td>โครงสร้าง</td>
          </tr>
          <tr>
            <td>CSS</td>
            <td>ตกแต่ง</td>
          </tr>
          <tr>
            <td>JavaScript</td>
            <td>การทำงาน</td>
          </tr>
        </tbody>
      </table>
    ),
  },
];
function DemoForm() {
  function submit(event) {
    event.preventDefault();
    const name = new FormData(event.currentTarget).get('name').trim();
    if (!name)
      return Swal.fire({
        icon: 'info',
        text: 'กรุณากรอกชื่อของคุณ',
        confirmButtonColor: '#c13584',
      });
    Swal.fire({
      title: 'ส่งข้อมูลสำเร็จ',
      text: `สวัสดี ${name} 👋 นี่คือตัวอย่างการรับข้อมูลด้วย form`,
      icon: 'success',
      confirmButtonText: 'เข้าใจแล้ว',
      confirmButtonColor: '#c13584',
    });
  }
  return (
    <form onSubmit={submit} className="demo-form">
      <label className="demo-label">
        ลองแนะนำตัว
        <input
          className="demo-input"
          name="name"
          placeholder="ชื่อของคุณ"
          required
          maxLength={80}
        />
      </label>
      <button className="primary-button">ส่งข้อมูล</button>
    </form>
  );
}
function App() {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('ทั้งหมด');
  const filtered = tags.filter(
    (item) =>
      (category === 'ทั้งหมด' || item.category === category) &&
      `${item.tag} ${item.name} ${item.description}`
        .toLowerCase()
        .includes(query.toLowerCase().trim()),
  );
  return (
    <>
      <header id="top" className="border-b border-pink-100 bg-white">
        <div className="page-width flex items-center justify-between py-5">
          <a href="#top" className="brand">
            <span className="brand-icon">&lt;/&gt;</span>Tag
            <span className="brand-light">Lab</span>
          </a>
          <span className="header-label">
            HTML พื้นฐาน <span className="header-divider">/</span> เรียนรู้ด้วย React
          </span>
        </div>
      </header>
      <main className="page-width">
        <section className="hero">
          <div className="eyebrow">
            <span /> A LITTLE CODE, A LOT OF POSSIBILITIES
          </div>
          <h1>
            เริ่มต้นสร้างเว็บ
            <br />
            จาก <span className="gradient-text">HTML ทีละแท็ก.</span>
          </h1>
          <p className="hero-description">
            รู้จักหน้าที่ของแท็กพื้นฐาน ดูตัวอย่างโค้ด
            <br className="hidden sm:block" /> แล้วลองเล่นกับผลลัพธ์จริงได้ในหน้าเดียว
          </p>
          <div className="hero-meta">
            <span>
              <b>10</b> แท็กพื้นฐาน
            </span>
            <span>
              <b>&lt;/&gt;</b> ตัวอย่างพร้อมใช้
            </span>
            <span>
              <b>✦</b> สำหรับผู้เริ่มต้น
            </span>
          </div>
          <div className="hero-decoration" aria-hidden="true">
            &lt;hello /&gt;<span>your first line of code.</span>
          </div>
        </section>
        <section aria-labelledby="library-title">
          <div className="section-heading">
            <div>
              <div className="eyebrow small-eyebrow">THE BUILDING BLOCKS</div>
              <h2 id="library-title">ทำความรู้จักแต่ละแท็ก</h2>
            </div>
            <label className="search-box">
              <span aria-hidden="true">⌕</span>
              <input
                aria-label="ค้นหาแท็ก"
                placeholder="ค้นหาแท็ก เช่น input, หัวข้อ..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </label>
          </div>
          <div className="filter-row">
            <div className="filters" aria-label="หมวดหมู่แท็ก">
              {['ทั้งหมด', 'ข้อความ', 'โครงสร้าง', 'สื่อและลิงก์', 'ฟอร์ม'].map(
                (value) => (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={category === value}
                    onClick={() => setCategory(value)}
                    className={`filter ${category === value ? 'active' : ''}`}
                  >
                    {value}
                    {value === 'ทั้งหมด' && <span>10</span>}
                  </button>
                ),
              )}
            </div>
            <span className="result-count" aria-live="polite">
              แสดง {filtered.length} แท็ก
            </span>
          </div>
          <div className="cards">
            {filtered.map((item) => (
              <article className="tag-card" key={item.tag}>
                <div className="card-title">
                  <h3>{item.tag}</h3>
                  <span className="category-label">{item.category}</span>
                </div>
                <div className="english-name">{item.name}</div>
                <p className="card-description">{item.description}</p>
                <div className="code-panel">
                  <div className="panel-label">
                    <span className="code-dots">
                      <i />
                      <i />
                      <i />
                    </span>
                    <span>ตัวอย่างโค้ด</span>
                    <span>HTML / JSX</span>
                  </div>
                  <pre>
                    <code>{item.code}</code>
                  </pre>
                </div>
                <div className="preview-panel">
                  <div className="preview-label">
                    <span /> ผลลัพธ์จริง
                  </div>
                  <div className="demo-content">{item.demo}</div>
                </div>
                <p className="card-note">
                  <span aria-hidden="true">✧</span>
                  {item.note}
                </p>
              </article>
            ))}
          </div>
          {filtered.length === 0 && (
            <div className="empty-state">
              <h3>ยังไม่พบแท็กที่ค้นหา</h3>
              <p>ลองค้นหาด้วยชื่อแท็ก หรือเลือกหมวดหมู่อื่น</p>
              <button
                className="primary-button"
                onClick={() => {
                  setQuery('');
                  setCategory('ทั้งหมด');
                }}
              >
                แสดงทั้งหมด
              </button>
            </div>
          )}
        </section>
        <aside className="closing-note">
          <span className="closing-icon">&lt;/&gt;</span>
          <div>
            <h2>ทุกเว็บที่ยอดเยี่ยม เริ่มจากแท็กเล็ก ๆ</h2>
            <p>HTML สร้างโครงสร้าง · CSS เติมสไตล์ · React เพิ่มการโต้ตอบ</p>
          </div>
          <a href="#top">กลับด้านบน ↑</a>
        </aside>
      </main>
      <footer className="page-width">
        <span>
          TagLab <span className="footer-dot">✦</span> พื้นที่เล็ก ๆ สำหรับการเรียนรู้
        </span>
        <span>Built with React & Tailwind CSS</span>
      </footer>
    </>
  );
}
createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
