# 05. CX/UX/UI Design & CSS Token Plan (`StrataRise`)

> **Reference:** [05-ux-ui-design-rules.md](file:///C:/Users/suppapol/.gemini/config/rules/05-ux-ui-design-rules.md) (Global Rule อัปเดต `2026-12-22`) · [design.md](file:///D:/DevProject/Project/StrataRise/design.md)  
> **Visual Reference:** [Khaojai IT | Business First. Technology Forward.](https://khaojai.it/) (Clean, Sharp, Calm, Zero-Clutter)  
> **Theme Default:** **Light Mode + Monochrome** (60-30-10 Rule, 8pt Spatial Grid)  
> **Project Override (Monochrome Button Lock + Page-Specific Exception):** แม้ Global Rule `05` จะใช้ Sunset Orange (`#f97316`) เป็นค่าเริ่มต้น แต่สำหรับ `StrataRise` **ปุ่มหลัก/ปุ่มมาตรฐานทั้งระบบต้องยังคงเป็น Monochrome สีเดิมเสมอ** อนุญาตให้มีปุ่มหรือสีเฉพาะหน้าได้เฉพาะจุดที่กำหนดเป็นกรณีพิเศษสำหรับหน้านั้นๆ เท่านั้น

---

## 1. AI Slop Blacklist & Hard Prohibitions

1. **No Badge Pills:** ห้าม `<span class="badge">` หรือ `<div class="pill">` พื้นหลังสีพาสเทล/ทึบล้อมข้อความสถานะ ให้ใช้ Shared `status-indicator` (`6px × 6px` dot + Semantic Text) หรือ Typography Weight
2. **No Directional Accent Borders:** ห้าม `border-left`, `border-right`, `border-top`, `border-bottom` แบบแถบสีหนา/สีสถานะ ใช้เส้นขอบบางเสมอกันทั้ง 4 ด้าน `1px solid var(--border-subtle)` เท่านั้น (ยกเว้นเส้นแบ่งตาราง/หัวข้อมาตรฐานของโครงสร้าง Layout)
3. **No Raw Colors / Random Variables:** ห้ามใช้ Hex (`#1e293b`), `rgb()`, `hsl()` หรือตัวแปรเฉพาะกิจ (`--blue-1`, `--my-card-bg`) ใน Component CSS หรือ Inline Style
4. **No Fake Decorative UI:** ห้าม Gradient นีออน, Neon Glow, Emoji ในหัวข้อ/ปุ่ม/เมนู, Pastel Icon Box ซ้ำๆ, AI Buzzwords (*Elevate, Seamless, Unlock, Next-Gen*), หรือ Hover Lift บน Static Card ที่กดไม่ได้
5. **No Spinner Blank Screen:** ห้าม Spinner หมุนกลางจอโล่งๆ หรือ Mock Fallback ให้ใช้ Skeleton Block (Initial Load) / Dim + Thin Progress (Refetch) + Inline Error Banner + ปุ่ม Retry

---

## 2. Central CSS Token Architecture (`frontend/src/styles/`)

- **`_tokens.css`:** นิยาม 3-Tier Tokens (`--<category>-<property>-<variant>`) ตามหลัก 60-30-10 โดย **Default Web เป็น Light Mode + Monochrome** และรองรับ `[data-theme='dark']`
  - **Monochrome Action Tokens (Locked Across Themes — Override Global Sunset Orange):**
    - Spec (`design.md`): Light `#1d1d1f` / Dark `#f5f5f7` (`#0b0b0c` fg)
    - ค่าจริงใน `frontend/src/styles/_tokens.css`: Light `--action-primary-bg: #0f172a`, `--action-primary-hover: #1e293b`, `--action-primary-fg: #ffffff` · Dark `--action-primary-bg: #f5f5f7`, `--action-primary-hover: #e4e4e7`, `--action-primary-fg: #0b0b0c`
    - Secondary/Ghost Buttons: ใช้โทนเทา/โปร่งแสงตาม `--action-secondary-*` และ `--border-strong`
  - **Focus Ring & Semantic Status:** ใช้ `--border-focus` (`#0f172a` Light / `#f5f5f7` Dark) ให้ Contrast `> 17:1` และใช้ `--status-success`, `--status-warning`, `--status-danger`, `--status-info`, `--status-neutral` สำหรับจุด `6px` + ข้อความเท่านั้น *(หมายเหตุ: Token จริงของโปรเจกต์ใช้ `--bg-canvas` / `--bg-surface` / `--action-primary-fg` / `--status-*` ซึ่งต่างชื่อจาก Global Rule บางตัว ให้ยึดชื่อจริงใน `_tokens.css` จนกว่าจะมีการ Refactor รวมทั้งระบบ)*
- **`_utilities.css`:** คลาสกลางที่ใช้ซ้ำทั้งแอป ได้แก่:
  - `.tabular-nums` (บังคับใช้กับตัวเลข/เวลา/เงิน/เปอร์เซ็นต์), `.status-indicator` + `.status-dot`, `.sr-btn*`, `.sr-error-banner`
  - **Skeleton Loading & Refetch Primitives:** `.skeleton-block`, `.skeleton-delayed` (หน่วง `150ms`), `.skeleton-line`, `.skeleton-line--sm`, `.skeleton-line--title`, `.skeleton-avatar` (`32px`), `.skeleton-input` (`40px`), `.skeleton-row` (`48px`), `.skeleton-kpi` (`96px`), `.sr-refetching` (`opacity: 0.6`), `.sr-progress-bar` (`2px`) พร้อม static fallback เมื่อเปิด `prefers-reduced-motion: reduce`
- **`_shared-layout.css` & `_shell.css`:** คลาสโครงสร้างหน้า (`.page-header`, `.page-title`, `.card-header`, `.sr-table-scroll`) และโครงสร้าง Shell แยก Partial เพื่อคุม Component Style Budget (`4kB` warning / `8kB` error) ตาม `angular.json`

---

## 3. High-Density Layout & 5 Mandatory UI States

### 3.1 Layout Ergonomics & 3-Layer IA (Baseline: หน้าจอ 17 นิ้ว ~1440px–1920px)
- **Desktop-First 17" Baseline:** เน้นออกแบบสำหรับเว็บที่ใช้งานบนคอมพิวเตอร์หน้าจอ 17 นิ้วทั่วไป (`~1440px–1920px` ที่ Browser Zoom 100%) เป็นหลัก จัด Density พอดีสายตา ไม่มี Horizontal Scroll ที่ไม่ตั้งใจ และรองรับ Responsive บนจอเล็ก (`1280px–1366px`, Tablet, Mobile)
- **Multi-Shell & 3-Layer IA (`60+ modules ≠ 60+ menus`, `122 features ≠ 122 sidebar items`):**
  1. **Zone A (`/public/*`):** ไม่มี Sidebar (`0` เมนู)
  2. **Layer 1 — Top Navbar App Switcher:** ปุ่ม `⊞ <Workspace> ▾` บน Top Header แยก `Core Portal` และ `Department Workspaces` (กรองด้วย `TenantModuleEntitlement && RBAC`; ถ้าผู้ใช้มีสิทธิ์แค่ `Core` ให้ซ่อนปุ่มสลับ)
  3. **Layer 2 — Contextual Single Sidebar (`240px ↔ 64px` ตาม 8pt Grid):** แสดงเฉพาะ **`4–9` เมนูหลัก** ของ Workspace ที่เปิดอยู่ (เพดานแข็งไม่เกิน `9` ต่อชั้น, มองเห็นพร้อมกันไม่เกิน `12–15` ลิงก์, ตำแหน่งคงที่รักษา Muscle Memory, **ไม่มี Profile ซ้ำท้าย Sidebar**, **ไม่ใช้ Auto-collapse เด้งหนี**, **ไม่ใช้ `border-left` สีเน้น Active**) — ใช้ Component Shell ชุดเดียวทั้ง `CoreShell` และ `DeptShell` (`AppShellComponent`)
  4. **Layer 3 — In-Page Underline Tabs & Slide-over Drawer:** ฟีเจอร์ย่อย รายงาน Config Export และ Rule Engine ทั้งหมดถูกดูดซับเข้า `UnderlineTabs` (`3–6` tabs/หน้า) และ Drawer (`480px–640px`)
- **Top Utility Header (`56px` — 3-Zone Balanced Layout):**
  - **ซ้าย:** `[ ⊞ <Active Workspace> ▾ ]` (App Switcher Grid Popover — ตัด Breadcrumb ซ้ำซ้อนออก)
  - **กลาง:** `[ ⌕ ค้นหาเมนูหรือพนักงาน... ]` (Plain Search Bar ปกติ, `max-width: 440px`, ค้นข้ามเมนู/พนักงานได้จริง, **ห้ามบังคับใช้ `Ctrl+K` Command Palette Modal**)
  - **ขวา:** `[ ● API: ON ]` (Status Dot `6px` + ข้อความ ห้าม Badge Pill — **ต้องตรวจทั้ง Env & RBAC Role Gate:** `APP_CONFIG.enableApiToggle === true && hasPermission('system.api_toggle')` เฉพาะ `PlatformAdmin` / `SuperAdmin` / `IT Admin` ตาม `06-testing-and-api-toggle-plan.md`) + **`[ Profile ]` Popover** (รวม **Company/Branch Switcher**, **Light/Dark Theme**, **`TH | EN` Language**, Settings, Help และ Sign Out)
- **URL as Source of Truth (F5 Safe):** สถานะ Workspace, หน้าย่อย และ In-Page Tab ต้องเก็บใน URL (route / query param) เพื่อให้กด `F5` แล้วกลับมาที่แท็บและบริบทเดิมเสมอ (ห้ามเก็บเฉพาะใน `localStorage` หรือ component state)
- **High-Density Table:** แถวสูง `44px–48px`, ข้อความชิดซ้าย, ตัวเลข/เงินชิดขวาพร้อม `.tabular-nums`, แก้ไข/ดูรายละเอียดผ่าน Slide-over Drawer (`480px–640px`)
- **Dashboard Ergonomics:** 1 KPI Band (การ์ด 3–4 คอลัมน์สมดุล) + 2–3 Active Cards ต่อหน้าจอ แยกข้อมูลลึกเข้า Underline Tabs
- **Canonical 8 Page Layout Archetypes:** ทุกหน้าต้องเลือกใช้ 1 ใน 8 มาตรฐาน (`1. Overview/Dashboard`, `2. List + Slide-over Drawer`, `3. Split-Pane Master–Detail`, `4. Object/Record Detail`, `5. Document/Transaction Builder`, `6. Board/Calendar/Timeline` *ต้องมีปุ่มสลับ Table View*, `7. Settings/Tree + Form`, `8. Focused Task/Standalone`) ตามรายละเอียดใน [design.md](file:///D:/DevProject/Project/StrataRise/design.md) §2.5
- **Core Shared Component Rules (`Table`, `Dropdown`, `Filter`, `Button`, `Drawer`):** ยึดตาม `05-ux-ui-design-rules.md §3.3` —
  - `Table`: แถว `44–48px`, sticky header, server-side paging/sort ซิงก์ URL, ตัวเลขขวา `.tabular-nums`, bulk bar แสดงเฉพาะตอนเลือกแถว
  - `Dropdown`: เกิน `8` รายการต้องค้นหาได้, Keyboard + click-outside, Portal/Overlay กันโดน `overflow: hidden` ตัดขอบ
  - `Filter Bar`: แสดงฟิลเตอร์หลัก `≤ 3` ตัว + ปุ่ม `ตัวกรองเพิ่มเติม`, Search debounce `300ms`, ซิงก์ URL (`F5` safe), ปุ่ม `ล้างตัวกรอง` โชว์เฉพาะตอนกรองอยู่
  - `Button`: **1 Primary CTA ต่อ 1 โซน** (Monochrome Lock), `disabled` + กำลังบันทึกกันกดเบิ้ล, Icon-only ต้องมี `aria-label` + Tooltip
  - `Slide-over Drawer`: **`DR3` Floating Inset Sheet** (`500px` / `640px` 2-col / `100%` บนมือถือ, เว้นขอบ `12px`, `radius: 12px`), Sticky Header/Footer, `Escape` + Focus trap/restore, เตือนเมื่อมี dirty form, **ห้ามเปิด Drawer ซ้อนกัน**
  - `Profile Avatar (<app-avatar>)`: **บังคับใช้ตัวเดียวทุกหน้าที่มีรูป/โปรไฟล์ผู้ใช้** (`frontend/src/app/component/avatar/avatar.component.ts` + helper `initialsOf()` ใน `core-format.ts`) — **ถ้ามีรูป (`src`) และโหลดผ่าน ให้แสดง `<img>` (`object-fit: cover`) · ถ้าไม่มีรูปหรือรูปโหลดพัง (`error`) ให้ fallback เป็นตัวอักษรตัวแรกตัวเดียวเสมอ** (ห้ามเขียนฟังก์ชัน `initialsOf` ซ้ำในแต่ละหน้าและห้ามย่อเป็น 2 ตัว)
- **สไตล์ที่ยืนยันแล้วครบ 100% (18 Shared UI Pieces — รายละเอียดใน [design.md](file:///D:/DevProject/Project/StrataRise/design.md) §2.6):** `Table: T1` *(Import XLSX/CSV ใช้ `T4` `38px`)* · `Dropdown: D2` Searchable ComboBox *(2 โหมด Single/Multi **ไร้กล่อง Radio/Checkbox** ใช้ไฮไลต์ + `✓` + ป้ายโหมดเลือก + เลือก/ล้างทั้งหมด)* · `Button: B2` Soft Rounded `9px` · `Drawer: DR3` Floating Inset · `KPI: K2` Metric + Mini Bar · `Input: I2` Soft Filled · `Tabs: TB1` Hairline Underline *(น้ำหนัก/ระยะเท่า `TB3`)* · `Modal: M1` Minimal *(Delete/เสี่ยงสูงใช้ `M3` Type-to-Confirm)* · `Toast: TO3` Bottom-Center + Undo · `Empty State: ES1` Centered Clean *(Error ใช้ inline `1px` + Retry)* · `Filter: Filter Modal` *(ปุ่ม `ตัวกรอง (N)`)* · `Pagination: PG-A` *(`Prev/Next` + ช่องพิมพ์เลขหน้า)* · `Date Picker: DT-B` Squircle Day-Tile Grid *(+ ช่องกรอก Start–End `DD/MM/YYYY`)* · `Page Header`: List + 4-Tier Detail Stack · `Dropzone`: Diagonal Hatch + Progress/Retry · `Row Menu (⋯)`: Record Header + Icons + Key Hints · `Tooltip`: Inverted 3-tier + Pointer Arrow · `403/404/401`: Radial Grid + Watermark + Layered Motif

### 3.2 Mandatory 5 UI States (ต้องมีครบทุกหน้า Data View)
1. **Default State:** แสดงข้อมูลจริงจาก API Contract อย่างมีลำดับชั้น
2. **Hover & Focus State:**
   - แถวตารางเปลี่ยนพื้นหลังเป็น `var(--surface-hover)` พร้อม Transition `var(--transition-fast)` (Hover style เฉพาะ `@media (hover: hover)` เพื่อเลี่ยง sticky hover บนจอสัมผัส)
   - Input/Button ทุกตัวมี Focus Ring ชัดเจน `outline: 2px solid var(--border-focus); outline-offset: 2px;` (WCAG 2.2 AA Accessibility)
3. **Loading State (Zero CLS — แยก Initial Load กับ Refetch ตาม Global Rule `05` §3.3):**
   - **Initial Load (ยังไม่มีข้อมูล):** ใช้ **Skeleton Shimmer** (`.skeleton-block` + primitive ที่ความสูงตรงข้อมูลจริง เช่น `.skeleton-row` `48px`, `.skeleton-kpi` `96px`, `.skeleton-input` `40px`, `.skeleton-avatar` `32px`) พร้อมหน่วง `~150ms` (`.skeleton-delayed`) เพื่อไม่ให้แวบเวลา API ตอบไว และ fallback เป็น **Static** เมื่อเปิด `prefers-reduced-motion: reduce` — **คง `Top Navbar` และ `Sidebar` ไว้ตลอด ห้ามทำ Skeleton ทับทั้งหน้า**
   - **Refetch (มีข้อมูลเดิมอยู่บนจอแล้ว เช่น Filter/Sort/Paginate):** **ห้ามล้างตารางกลับเป็น Skeleton** ให้คงข้อมูลเดิมไว้แล้วใส่ `.sr-refetching` (`opacity: 0.6`) คู่กับ `.sr-progress-bar` (`2px`) ด้านบนแทน
   - ห้ามแสดง Spinner หมุนกลางหน้าจอโล่งๆ ที่ทำให้เกิด CLS
4. **Empty State:** ไอคอนเส้นบาง + คำอธิบายชัดเจนว่าไม่มีข้อมูลเพราะอะไร + ปุ่ม Action ทางไปต่อ (ถ้าสิทธิ์อนุญาต)
5. **Error State:** ดึง `title` และ `detail` จาก RFC 7807 `ProblemDetails` มาแสดงใน Inline Error Banner (`.sr-error-banner` — กรอบ `1px solid var(--border-subtle)` เสมอกันทั้ง 4 ด้าน + `<app-status-indicator>` สถานะ `danger` **ห้ามใช้ `border-left` สีแดง**) พร้อมปุ่ม **ลองใหม่อีกครั้ง (Retry)**

### 3.3 Cross-Platform, Touch Screen & Mobile-Safe Baseline
- **Click / Touch Targets:** `>= 36px` สำหรับปุ่มในตาราง Desktop และ `>= 44px` บน `@media (pointer: coarse)` / `@media (any-pointer: coarse)` (โทรศัพท์, แท็บเล็ต, โน้ตบุ๊กจอสัมผัส)
- **Viewport & iOS/Android Safe Areas:** ใช้ `100dvh` (พร้อม `100vh` fallback), `viewport-fit=cover` + `env(safe-area-inset-*)`, `touch-action: manipulation`
- **Prevent iOS Auto-Zoom:** ช่อง Input บนมือถือต้องมี `font-size >= 16px`
- **Hover & Scroll Containment:** กั้น Hover-only styles ด้วย `@media (hover: hover)` และครอบตารางที่เลื่อนแนวนอนด้วย `.sr-table-scroll` (`overscroll-behavior-x: contain`)

---

## 4. Pre-Commit UI Verification Checklist

- [ ] ไม่มี `<span class="badge">`, pill พื้นหลังสี, หรือ Directional Accent Border (`border-left/right/top/bottom` แถบสี)
- [ ] ไม่มี Raw Hex/RGB, Custom CSS Variable มั่ว, Emoji หรือ AI Buzzwords
- [ ] ตัวเลข/วันที่/เงิน/โควตา ใช้ `.tabular-nums` และชิดขวาในตาราง
- [ ] ทุกจุดแสดงรูป/โปรไฟล์ผู้ใช้ใช้ `<app-avatar>` กลาง (มีรูปโชว์รูป, ไม่มีรูปหรือโหลดพัง fallback เป็นตัวอักษรตัวเดียว)
- [ ] การนำทางตรงตาม **3-Layer IA**: Contextual Single Sidebar (`240px ↔ 64px`, `4–9` เมนู, ไม่มี Profile ซ้ำท้าย Sidebar), Top Navbar (`56px`) พร้อม App Switcher + Plain Search (ไม่มี `Ctrl+K` modal) + `API: ON/OFF` (RBAC + Env Gate) + Profile Popover, และ Tab/Workspace ซิงก์ URL (`F5` safe)
- [ ] ทุกหน้าจับคู่ได้กับ **1 ใน 8 Canonical Page Layout Archetypes**; หน้า Board/Calendar/Timeline (`#6`) มีปุ่มสลับ `Table View`
- [ ] ครบ 5 UI States โดยแยก **Initial Load** (`.skeleton-block` + `.skeleton-delayed` + reduced-motion static) กับ **Refetch** (`.sr-refetching` + `.sr-progress-bar`) ชัดเจน
- [ ] ผ่านการทดสอบ `API: OFF` Toggle (เข้า Error State ทันทีโดยไม่มีข้อมูล Mock ค้างบนจอ) และตรวจ RBAC Gate (`system.api_toggle`)
- [ ] Touch/click targets `>= 36px` (desktop table) / `>= 44px` (`pointer: coarse`), `touch-action: manipulation`, `100dvh`, `viewport-fit=cover`, `env(safe-area-inset-*)`, input `>= 16px` บนมือถือ, `@media (hover: hover)`, และ `.sr-table-scroll`
- [ ] ก่อนปล่อย Release หรือจบ Slice ใหญ่ รัน Audit ตาม [11-frontend-audit-plan.md](file:///D:/DevProject/Project/StrataRise/plan/11-frontend-audit-plan.md)
