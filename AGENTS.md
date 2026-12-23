# StrataRise — Mandatory Project Rules (`AGENTS.md`)

> **Scope:** กฎเฉพาะโปรเจกต์ `D:\DevProject\Project\StrataRise` (ทำงานร่วมกับ Global Rules `01`–`09` และเอกสารใน `plan/`)  
> **Primary Baseline:** `D:\DevProject\Project\HrmSaas\frontend`

---

## 1. HrmSaas UI Reuse Rule (กฎการตรวจสอบและก็อป UI จาก `HrmSaas`)

> **Core Directive:** ก่อนสร้างหรือแก้ไขหน้า/โมดูลใดๆ ใน `StrataRise/frontend/` **ให้ตรวจสอบก่อนเสมอว่าโมดูลนั้นมีอยู่ใน `D:\DevProject\Project\HrmSaas\frontend\src\app\features\` หรือไม่** — หากมี **ให้ก็อปไฟล์ UI ของโมดูลนั้นมาวางทั้งหมด แล้วแปลงเฉพาะ Model/DTO, API และชื่อ CSS Token ให้เข้ากับ `StrataRise` เท่านั้น**

### 1.1 ขอบเขตการก็อป (UI-Only Scope)
1. **ก็อปเฉพาะ Frontend UI เท่านั้น (`UI-only`):** ดึงไฟล์จาก `D:\DevProject\Project\HrmSaas\frontend\src\app\features\<module>\` ได้แก่:
   - `pages/` (`.ts`, `.html`, `.css`)
   - `ui/` (sub-components เฉพาะโมดูล)
   - `data-access/` (ปรับต่อเข้ากับ `src/app/api/` หรือ `/api/v1/...` ของ `StrataRise`)
   - `models/` (แปลงเป็น/แมปเข้ากับ `src/app/types/` ของ `StrataRise`)
2. **ห้ามก็อป Backend / Database:** ไม่ดึงไฟล์จาก `HrmSaas\backend\` (Domain, Application, Controllers, Migrations, Seeders) มาทับระบบ `StrataRise` Backend/FORCE RLS ที่มีอยู่
3. **คงโครงสร้าง Layout & Logic เดิม 100%:** ก็อปโครงสร้าง `.html`, `.css`, `.ts` จาก `HrmSaas` มาทั้งชุด ห้ามตัดทอนหรือหยิบมาแค่บางชิ้นเล็กๆ (ยกเว้นผู้ใช้สั่งเจาะจง) และห้ามเขียนหน้าใหม่จากศูนย์ถ้าโมดูลนั้นมีอยู่แล้วใน `HrmSaas`

### 1.2 สิ่งที่อนุญาตและต้องแปลงหลังก็อป (Minimal Adaptation Checklist)
1. **Models / DTOs:** แปลง interface/type/enum ให้ตรงกับ contract ของ `StrataRise` (`src/app/types/<domain>/`)
2. **API Endpoints & Services:** ปรับ URL ให้เรียก `/api/v1/...` ของ `StrataRise` ผ่าน `APP_CONFIG` / `src/app/api/` (คง Zero Mock Data เมื่อเปิดใช้จริง; หาก Backend ของหน้านั้นยังไม่สร้าง ให้แจ้งผู้ใช้ชัดเจน)
3. **Imports & Shared UI:** แปลง path ให้ตรงกับ Layer-First ของ `StrataRise` (`core/`, `page/`, `component/`, `api/`, `types/`). ชิ้นส่วน Shared UI ที่ยังไม่มีใน `StrataRise/component/` เมื่อเทียบกับ `HrmSaas/shared/ui/` ได้แก่:
   - `data-table` (ยังไม่มี)
   - `date-picker-modal` (ยังไม่มี)
   - `modal-dialog` (ยังไม่มี)
   - `select-dropdown` (ยังไม่มี)
   - `state-container` (มี `empty-state` แทน)
4. **CSS Token Name Mapping:** แปลงเฉพาะชื่อ CSS custom property ที่ต่างกันระหว่าง `HrmSaas` กับ `StrataRise` เพื่อให้หน้าจอแสดงผลถูกต้องทั้ง Light/Dark Mode และไม่พัง:

| `HrmSaas` Token (`src/styles/_tokens.css`) | `StrataRise` Token (`src/styles/_tokens.css`) | หมายเหตุ |
| :--- | :--- | :--- |
| `--surface-page` | `--bg-canvas` | พื้นหลังหน้า |
| `--surface-card` | `--bg-surface` | พื้นผิวการ์ด |
| `--surface-elevated` | `--bg-surface-elevated` | พื้นผิวยกระดับ / modal / popover |
| `--surface-subtle` | `--surface-hover` | พื้นผิวรอง / input fill |
| `--action-primary-text` | `--action-primary-fg` | สีตัวอักษรปุ่มหลัก |
| `--action-secondary-text` | `--action-secondary-fg` | สีตัวอักษรปุ่มรอง |
| `--status-success-fg` | `--status-success` | สีสถานะสำเร็จ |
| `--status-warning-fg` | `--status-warning` | สีสถานะเตือน |
| `--status-danger-fg` | `--status-danger` | สีสถานะอันตราย |
| `--status-info-fg` | `--status-info` | สีสถานะข้อมูล |
| `--status-neutral-fg` | `--status-neutral` | สีสถานะกลาง |
| `--shadow-overlay` / `--shadow-md` | `--shadow-popover` | เงา popover/modal |
| *(ไม่มีใน StrataRise เช่น `--surface-sidebar`, `--surface-glass`, `--text-tertiary`, `--text-inverse`, `--text-brand`, `--focus-ring-tint`, `--font-display`, `--font-mono`, `--text-*`, `--radius-xs/xl/2xl/full`, `--chart-series-*`)* | เพิ่ม Alias ใน `_tokens.css` หรือแมปเป็น token ใกล้เคียงที่มีอยู่ | ห้ามปล่อย `var(--...)` ที่ไม่ได้นิยามค้างไว้ |

---

## 2. ตารางจับคู่โมดูล (`HrmSaas/frontend` ↔ `StrataRise`)

> ตรวจจริงจาก `D:\DevProject\Project\HrmSaas\frontend\src\app\features\` (ทั้งหมด **28 โมดูล**) เทียบกับผัง 69 หน้าใน [design.md](./design.md)

| # | `HrmSaas` Feature Folder | จำนวนไฟล์ | ปลายทางใน `StrataRise` (`design.md`) | สถานะปัจจุบันใน `StrataRise` |
| :--- | :--- | ---: | :--- | :--- |
| 1 | `auth` | 9 | `/auth/login`, `/auth/select-company` | มีหน้าแล้ว (ทำไว้แล้ว) |
| 2 | `portal` | 109 | Zone B `/core/*` (`dashboard`, `attendance`, `leaves`, `approvals`, `calendar`, `overtime`, `payslips`) | มี `/core/*` เวอร์ชัน StrataRise แล้ว (12 หน้า) |
| 3 | `guide` | 9 | `/core/help` | มีหน้าแล้ว (เวอร์ชัน StrataRise) |
| 4 | `sop` | 8 | `/core/knowledge` | มีหน้าแล้ว (เวอร์ชัน StrataRise) |
| 5 | `expenses` | 7 | `/core/expenses` | มีหน้าแล้ว (เวอร์ชัน StrataRise) |
| 6 | `workflows` | 15 | `/core/approvals`, `/it/workflows-reports` | `/core/approvals` มีแล้ว; `/it/workflows-reports` ยังไม่มี |
| 7 | `performance` | 14 | `/core/goals`, `/hrm/talent` | `/core/goals` มีแล้ว (ยก `kpi-excel-grid` มาแล้ว); `/hrm/talent` ยังไม่มี |
| 8 | `employees` | 18 | `/core/directory`, `/hrm/employees` | `/core/directory` มีแล้ว; `/hrm/employees` ยังไม่มี |
| 9 | `organization` | 23 | `/core/directory` (Org Chart), `/hrm/employees` (Org & Positions) | ยังไม่ได้ก็อปชุด Org Chart/Map/Cards |
| 10 | `attendance` | 21 | `/core/attendance`, `/hrm/attendance` (Roster Matrix & Shift Patterns) | `/core/attendance` มีแล้ว; `/hrm/attendance` ยังไม่มี |
| 11 | `payroll` | 11 | `/hrm/payroll` | ยังไม่มี |
| 12 | `compensation` | 7 | `/hrm/payroll` (แท็บ Comp & Bonus) | ยังไม่มี |
| 13 | `recruitment` | 7 | `/hrm/recruitment` | ยังไม่มี |
| 14 | `offboarding` | 6 | `/hrm/recruitment` (แท็บ Onboarding & Offboarding) | ยังไม่มี |
| 15 | `learning` | 7 | `/hrm/talent` (แท็บ LMS Training) | ยังไม่มี |
| 16 | `engagement` | 7 | `/hrm/talent` (แท็บ Engagement Survey) | ยังไม่มี |
| 17 | `workforce` | 6 | `/hrm/employees` (แท็บ Headcount Plan) | ยังไม่มี |
| 18 | `contingent` | 6 | `/hrm/employees` (แท็บ Contingent & Outsource) | ยังไม่มี |
| 19 | `labor-relations` | 6 | `/hrm/welfare-compliance` (แท็บ Disciplinary) | ยังไม่มี |
| 20 | `compliance` | 6 | `/hrm/welfare-compliance` (แท็บ Labor Law Tracker) | ยังไม่มี |
| 21 | `assets` | 7 | `/it/assets-helpdesk` (แท็บ Unified IT Assets), `/hrm/welfare-compliance` | ยังไม่มี |
| 22 | `helpdesk` | 6 | `/it/assets-helpdesk` (แท็บ Helpdesk Tickets), `/core/requests` | `/core/requests` มีแล้ว; `/it/assets-helpdesk` ยังไม่มี |
| 23 | `settings` | 22 | `/core/settings`, `/it/security` (RBAC Matrix), `/audit/logs` | `/core/settings` มีแล้ว; `/it/security` & `/audit/logs` ยังไม่มี |
| 24 | `imports` | 8 | `/it/workflows-reports` (แท็บ Bulk Importer) | ยังไม่มี |
| 25 | `customization` | 6 | `/it/security` (แท็บ Document Numbering & Policies) | ยังไม่มี |
| 26 | `integrations` | 6 | `/platform/billing-api` (แท็บ API Keys & Webhooks) | ยังไม่มี |
| 27 | `analytics` | 7 | `/executive/bi-dashboard` | ยังไม่มี |
| 28 | `platform` | 6 | `/platform/tenants` | มีหน้าแล้ว (เวอร์ชัน StrataRise) |

---

## 3. Verification Requirement (ก่อนปิดงานทุกครั้งที่ก็อป UI)

1. ตรวจว่าไม่มี `var(--...)` จาก `HrmSaas` ที่ไม่ได้นิยามค้างใน CSS ของ `StrataRise`
2. ตรวจ Angular Component Style Budget (`4kB` warning / `8kB` error ใน `angular.json`) — หากเกินให้ย้ายสไตล์ร่วมไป `frontend/src/styles/_*.css`
3. รัน `npx ng build` และ `npx ng test --watch=false` ใน `frontend/` หลังแปลงเสร็จจริงทุกครั้ง
4. บันทึกผลลง [log.md](./log.md) (และ [error.md](./error.md) หากเจอ Error) ตามกฎ `07-implementation-benchmark-rules.md`

---

## 4. Module & Page Function Completeness Rule (กฎความครบถ้วนของฟังก์ชันต่อหน้า)

> **Reference:** [plan/12-module-function-spec.md](./plan/12-module-function-spec.md)

1. **ก่อนสร้าง อัปเกรด หรือรีวิวหน้าใดๆ:** ต้องเปิดตรวจรายการฟังก์ชันบังคับของหน้านั้นใน `plan/12-module-function-spec.md` ก่อนเสมอ
2. **Baseline Page Contract (ห้ามละเว้น):** ทุกหน้าข้อมูลต้องมีครบ (a) 5 UI States (`Default`, `Hover/Focus`, `Loading Skeleton`, `Empty ES1`, `Error ES3 + Retry`), (b) Full CRUD (`Create`, `Read/Detail`, `Edit`, `Delete/Void` ผ่าน `M3`), (c) Search / Filter Modal / Sort / Pagination (`PG-A`), (d) URL Sync (`?tab=`, `page`), (e) RBAC & Zero Mock Data (ห้าม subscribe เฉพาะ `next:` โดยไม่จัดการ `error`)
3. **ห้ามเคลมว่าหน้า "เสร็จครบ" จากแค่ MVP:** หากหน้าใดมีเฉพาะ `List + Create + 1 Status` ให้ระบุสถานะชัดเจนว่าเป็น `Thin MVP` หรือ `Partial` และอัปเดตสถานะใน `plan/12-module-function-spec.md` เมื่อทำฟังก์ชันครบจริงเท่านั้น

---

## 5. Backend Docker Restart Rule (บังคับ Rebuild & Restart `stratarise-api` หลังแก้ Backend)

> **Core Directive:** **ทุกครั้งที่เขียนหรือแก้ไขโค้ดฝั่ง Backend (`backend/`), Seeder, Entity, Migration หรือ Configuration ของ API** ต้อง rebuild และ restart Docker container **`stratarise-api`** เสมอ (`docker compose -f infra/docker-compose.yml up -d --build backend`) เพื่อให้ API บน `localhost:5086` และ seed data อัปเดตตรงกับโค้ดล่าสุดทันที

1. **ลำดับการทำหลังแก้ Backend:**
   - รัน `dotnet test` / `dotnet build` ให้ผ่านก่อน
   - รัน `docker compose -f infra/docker-compose.yml up -d --build backend` ที่ Root ของโปรเจกต์ `StrataRise`
   - ตรวจว่า container `stratarise-api` ขึ้นสถานะ `Up` และตรวจสอบ `docker logs --tail 30 stratarise-api` (ไม่มี error / exception) รวมถึงยิงเช็ก endpoint หรือ health check ว่าตอบกลับปกติ
2. **ห้ามจบงานโดยไม่ restart Docker:** หากมีการแก้ไฟล์ใต้ `backend/` แล้วไม่ได้ rebuild/restart `stratarise-api` ให้ถือว่างานยังไม่เสร็จ (ต้องแจ้งผล `docker compose` จริงในสรุปงานและ `log.md`)
