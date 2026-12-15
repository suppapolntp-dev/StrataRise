# 05. CX/UX/UI Design & CSS Token Plan (`StrataRise`)

> **Reference:** [05-cx-ux-ui-design-rules.md](file:///D:/DevProject/Project/gemini%20skill/fullstack-blueprint-skill/references/05-cx-ux-ui-design-rules.md)  
> **Visual Reference:** [Khaojai IT | Business First. Technology Forward.](https://khaojai.it/) (Clean, Sharp, Calm, Zero-Clutter)  
> **Theme Default:** **Light Mode + Monochrome** (`--surface-page`, `--surface-card`, 60-30-10 Rule, 8pt Spatial Grid)  
> **Project Override (Monochrome Button Lock + Page-Specific Exception):** แม้ตัวเว็บจะมีสีสันหรือ Theme ต่างๆ ได้ แต่ **ปุ่มหลัก/ปุ่มมาตรฐานทั้งระบบต้องยังคงเป็น Monochrome สีเดิมเสมอ** อนุญาตให้มีปุ่มหรือสีเฉพาะหน้าได้เฉพาะจุดที่กำหนดเป็นกรณีพิเศษสำหรับหน้านั้นๆ เท่านั้น

---

## 1. AI Slop Blacklist & Hard Prohibitions

1. **No Badge Pills:** ห้าม `<span class="badge">` หรือ `<div class="pill">` พื้นหลังสีพาสเทล/ทึบล้อมข้อความสถานะ ให้ใช้ Shared `status-indicator` (`6px × 6px` dot + Semantic Text) หรือ Typography Weight
2. **No Directional Accent Borders:** ห้าม `border-left`, `border-right`, `border-top`, `border-bottom` แบบแถบสีหนา/สีสถานะ ใช้เส้นขอบบางเสมอกันทั้ง 4 ด้าน `1px solid var(--border-subtle)` เท่านั้น
3. **No Raw Colors / Random Variables:** ห้ามใช้ Hex (`#1e293b`), `rgb()`, หรือตัวแปรเฉพาะกิจ (`--blue-1`) ใน Component CSS หรือ Inline Style
4. **No Fake Decorative UI:** ห้าม Gradient นีออน, Neon Glow, Emoji ในหัวข้อ/ปุ่ม/เมนู, Pastel Icon Box ซ้ำๆ, AI Buzzwords (*Elevate, Seamless, Unlock, Next-Gen*), หรือ Hover Lift บน Static Card ที่กดไม่ได้
5. **No Spinner Blank Screen:** ห้าม Spinner หมุนกลางจอโล่งๆ หรือ Mock Fallback ให้ใช้ Skeleton Block + Inline Error Banner + ปุ่ม Retry

---

## 2. Central CSS Token Architecture (`frontend/src/styles/`)

- **`_tokens.css`:** นิยาม 3-Tier Tokens (`--<category>-<property>-<variant>`) ตามหลัก 60-30-10 โดย **Default Web เป็น Light Mode + Monochrome** และรองรับ `[data-theme='dark']` / `@media (prefers-color-scheme: dark)`
  - **Monochrome Action Tokens (Locked Across Themes):**
    - Light Mode: `--action-primary-bg: #1d1d1f`, `--action-primary-hover: #333336`, `--action-primary-text: #ffffff`
    - Dark Mode: `--action-primary-bg: #f5f5f7`, `--action-primary-hover: #e5e5ea`, `--action-primary-text: #0b0b0c`
    - Secondary/Ghost Buttons: ใช้โทนเทา/โปร่งแสงตาม `--surface-subtle` / `--border-strong` (ปุ่มหลักทั้งระบบเป็น Monochrome เสมอ ยกเว้นปุ่ม/สีเฉพาะหน้าที่กำหนดแยกตามหน้านั้นๆ)
- **`_utilities.css`:** คลาสกลางที่ใช้ซ้ำทั้งแอป ได้แก่ `.tabular-nums` (บังคับใช้กับตัวเลข/เวลา/เงิน), `.status-indicator`, `.surface-card`, `.skeleton-block`
- **`_shared-layout.css`:** คลาสโครงสร้างหน้า (`.page-header`, `.page-title`, `.card-header`, `.table-scroll`) แยก Partial เพื่อคุม Style Budget ของแต่ละ Component

---

## 3. High-Density Layout & 5 Mandatory UI States

### 3.1 Layout Ergonomics (Baseline: หน้าจอ 17 นิ้ว ~1440px–1920px)
- **Desktop-First 17" Baseline:** เน้นออกแบบสำหรับเว็บที่ใช้งานบนคอมพิวเตอร์หน้าจอ 17 นิ้วทั่วไป (`~1440px–1920px` ที่ Browser Zoom 100%) เป็นหลัก จัด Density พอดีสายตา ไม่มี Horizontal Scroll ที่ไม่ตั้งใจ และรองรับ Responsive บนจอเล็ก (13–14 นิ้ว, Tablet, Mobile)
- **App Shell:** Fixed Left Sidebar (`240px`) + Top Utility Header (`56px`) พร้อมปุ่ม **`TH | EN` Language Switcher** (Monochrome button ขอบ `1px solid var(--border-subtle)`, ไม่ใช้ Badge Pill) และปุ่ม `API: ON / OFF` Toggle (Status Dot + ข้อความ ห้าม Badge Pill)
- **High-Density Table:** แถวสูง `44px–48px`, ข้อความชิดซ้าย, ตัวเลข/เงินชิดขวาพร้อม `.tabular-nums`, แก้ไข/ดูรายละเอียดผ่าน Slide-over Drawer (`480px–640px`)
- **Dashboard Ergonomics:** 1 KPI Band (การ์ด 3–4 คอลัมน์สมดุล) + 2–3 Active Cards ต่อหน้าจอ แยกข้อมูลลึกเข้า Underline Tabs

### 3.2 Mandatory 5 UI States (ต้องมีครบทุกหน้า Data View)
1. **Default State:** แสดงข้อมูลจริงจาก API Contract อย่างมีลำดับชั้น
2. **Hover & Focus State:** แถวเปลี่ยนเป็น `var(--surface-hover)`, Input/Button มี Focus Ring `2px solid var(--border-focus)`
3. **Loading State (Zero CLS):** Skeleton Rows/Cards สูงเท่าข้อมูลจริง
4. **Empty State:** ไอคอนเส้นบาง + คำอธิบายชัดเจน + ปุ่ม Action ทางไปต่อ
5. **Error State:** ดึง `title` และ `detail` จาก RFC 7807 `ProblemDetails` มาแสดงใน Inline Error Banner (`1px solid var(--border-subtle)` + `status-indicator` สี danger) พร้อมปุ่ม Retry

---

## 4. Pre-Commit UI Verification Checklist

- [ ] ไม่มี `<span class="badge">`, pill พื้นหลังสี, หรือ Directional Accent Border
- [ ] ไม่มี Raw Hex/RGB, Custom CSS Variable มั่ว, Emoji หรือ AI Buzzwords
- [ ] ตัวเลข/วันที่/เงิน ใช้ `.tabular-nums` และชิดขวา
- [ ] ครบ 5 UI States และผ่านการทดสอบ `API: OFF` Toggle (เข้า Error State ทันทีโดยไม่มีข้อมูล Mock ค้างบนจอ)
- [ ] ขนาดปุ่ม/Click Target เป็นไปตาม Ergonomics (`>= 36px` desktop table / `>= 44px` mobile/CTA)
