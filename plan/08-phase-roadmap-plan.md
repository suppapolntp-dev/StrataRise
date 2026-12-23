# 08. Phase Roadmap & Vertical Slice Build Plan (`StrataRise`)

> **Scope:** ลำดับการพัฒนาแบบ Vertical Slice สำหรับ **122 Features / 69 Pages** ตามกฎ `Database -> Backend API -> Frontend` (`06-testing-and-api-toggle-plan.md`)  
> **Stack Baseline:** C# .NET 11 (`StrataRise.slnx`), PostgreSQL 17 (FORCE RLS), Angular 22.2.3 Standalone & Signals (`frontend/`)  
> **Core Strategy:** ขึ้นโครง **Platform Core + Core Employee Portal + HR & Payroll (MVP ขายได้ชุดแรก)** ก่อน แล้วค่อยขยาย **Unified Master Data -> Core Operations (Sales, Procurement, WMS, Accounting) -> Industry & Scale**

---

## 1. หลักการหั่นเฟส (Vertical Slice Rules)

1. **ห้ามทำ Horizontal Layer ทั้งระบบทีเดียว:** ห้ามสร้างตารางครบ 122 ฟีเจอร์ก่อนแล้วค่อยทำ API หรือทำหน้าเว็บเปล่าๆ 69 หน้าด้วย Mock Data ให้จบทีละ **Slice** แบบ `DB Migration + Seed -> Backend Endpoint + Tests -> Angular Page + API:ON/OFF Check`
2. **Every Slice Must Be Shippable:** จบ Slice 0–2 ต้องได้ผลิตภัณฑ์ **HRM Standalone SaaS** ที่ขายและใช้งานจริงได้ทันที (Login, Multi-Tenant RLS, ESS พนักงาน, HR & Payroll)
3. **Optional Cross-Module Hooks:** ฟีเจอร์ที่เชื่อมข้ามแผนก (เช่น Expense -> Accounting AP, Payroll -> GL, IT Asset -> HR Welfare) ต้องทำงานได้สมบูรณ์ในโมดูลตัวเองแม้ปลายทางยังไม่เปิด `TenantModuleEntitlement`

---

## 2. ลำดับการพัฒนา (Slices 0 to 6)

| Slice | ชื่อเฟส | ขอบเขตโมดูล & หน้าที่ทำ (`design.md`) | Features (`00-requirements.md`) | เป้าหมายที่ส่งมอบ (Definition of Done) |
| :--- | :--- | :--- | :--- | :--- |
| **Slice 0** | **Platform Foundation & Auth/RLS** | DB Roles (`app_migrator` / `app_runtime`), RLS, Auth, Dynamic RBAC, `TenantModuleEntitlement`, Shared UI Shells (`PublicShell`, `CoreShell`, `DeptShell`), `/auth/login`, `/auth/select-company`, `/platform/tenants`, `/platform/billing-api` | **#109–#113** (`platform-saas`), **#68–#69** (IT RBAC/Config) | Login Cookie + CSRF ผ่าน, สลับบริษัท/สาขาได้, RLS กันข้าม Tenant ระดับ DB ผ่าน Integration Test, Sidebar/Route กรองตาม Entitlement + Permission จริง, `API: ON/OFF` ทำงานครบทุก Shell |
| **Slice 1** | **Core Employee Portal (`/core/*`)** | 12 หน้ากลางพนักงาน: `/core/dashboard`, `/core/attendance`, `/core/leaves`, `/core/approvals`, `/core/requests`, `/core/expenses`, `/core/vault`, `/core/directory`, `/core/goals`, `/core/knowledge`, `/core/settings`, `/core/help` | **#9–#21** (`core`) | พนักงานทุกคนเข้าใช้งาน ESS, ยื่นคำขอ, อนุมัติรวม, รับทราบเอกสาร Vault (Timestamp + IP), ตั้งค่า Theme/TH-EN และอ่าน User Guide ได้บน DB จริง |
| **Slice 2** | **HR & Payroll + Public Careers (MVP 1)** | 6 หน้า HR (`/hrm/employees`, `/hrm/attendance`, `/hrm/payroll`, `/hrm/recruitment`, `/hrm/talent`, `/hrm/welfare-compliance`) + 2 หน้า Public (`/public/careers/:tenantSlug`, `/public/offers/:token`) | **#1–#2** (`public`), **#51–#67** (`hr-payroll`) | ปิดชุด **HRM Standalone SaaS** พร้อมขาย: สมัครงาน, ATS, Roster/OT, Payroll/SSO/PND.1/PVD/Loans, 9-Box และ Export ไฟล์ธนาคาร |
| **Slice 3** | **Shared Kernel & Core Operations (MVP 2)** | `master-data` (Unified Business Partner, Unified Asset Register, UoM, Fiscal Period), IT (`/it/*`), Inventory (`/inventory/*`), Procurement (`/procurement/*` + `/public/rfq/:token`, `/public/vendor-onboarding/:token`), Sales (`/sales/*` + `/public/quotes/:token`, `/public/portal/:token`, `/public/events/:tenantSlug/:eventSlug`), Accounting (`/accounting/*`) | **#3–#4, #6–#8**, **#22–#50**, **#70–#72**, **#121** | ครบวงจร **Quote -> SO -> WMS FIFO/FEFO -> PO 3-Way Match -> GL/AR/AP/Thai Tax/Treasury Cash** และเชื่อม Cross-Module Hooks กับ `/core` + `/hrm` |
| **Slice 4** | **Governance, Quality & Support** | Internal Audit (`/audit/*`), Quality & EHS (`/quality/*`), Customer Service (`/service/*` + `/public/csat/:token`), Legal & Compliance (`/legal/*`), Facility (`/facility/*`) | **#5**, **#73–#76**, **#97–#108**, **#118–#120** | ครบด่าน 4-Gate QC, Immutable Audit Log + SoD Conflict Detector, Support SLA, PDPA DSR และ CMMS บน Unified Asset Register |
| **Slice 5** | **Industry, Growth & BI** | Production & MRP (`/production/*`), Marketing (`/marketing/*`), Content & Creative (`/creative/*`), PMO (`/pmo/*`), Executive BI (`/executive/bi-dashboard`) | **#77–#96**, **#114–#117** | ครบสายการผลิต BOM/MRP/Gantt, แคมเปญ/DAM, Project P&L และ Command Center ผู้บริหาร (Real-time P&L + Cash Runway + What-If) |
| **Slice 6** | **Omnichannel & e-Tax Scale** | POS & Marketplace Sync (`/pos/terminal`), Thai e-Tax XML / PDF/A-3 Engine | **#122** (`pos-omnichannel`, `e-tax`) | รองรับ POS Offline Sync, ดูดออเดอร์ Shopee/Lazada/TikTok และออก e-Tax Invoice มาตรฐาน ETDA |

---

## 3. กฎการเปิดงานแต่ละ Slice (Slice Execution Gate)

ก่อนขยับจาก Slice `N` ไป Slice `N+1` ต้องผ่านครบ 4 ข้อนี้:
1. **DB Verified:** รัน EF Core Migration บน PostgreSQL 17 จริง + Idempotent Seeder ผ่าน + ตรวจ RLS Policy บนตารางใหม่ทุกตาราง
2. **Backend Verified:** `dotnet test StrataRise.slnx` ผ่านทั้งหมด (รวม Unit Tests ของ Domain Logic และ Integration Tests ของ Auth/RBAC/RLS)
3. **Frontend Verified:** `npx ng build` ผ่าน + ทดสอบทุกหน้าใน Slice ด้วยปุ่ม `API: ON / OFF` (เข้า Error State ทันทีเมื่อปิด API ไม่มี Mock ค้าง)
4. **Logged:** บันทึกผลลง [log.md](file:///D:/DevProject/Project/StrataRise/log.md) (และ [error.md](file:///D:/DevProject/Project/StrataRise/error.md) หากมี Error) เรียบร้อยแล้ว

---

## 4. Future Plan (Backlog หลังปิดระบบตัวหลักเสร็จ)

รายการฟีเจอร์ต่อยอดที่ **ยังไม่บล็อก Core Slices** เก็บไว้ทำหลังปิดฟังก์ชันหลักของระบบครบแล้ว:

| ลำดับ | ฟีเจอร์ | ขอบเขตเทคนิคหลัก | จุดที่เสียบใช้งานได้ |
| :--- | :--- | :--- | :--- |
| **F1** | **ระบบเอกสารและหลักฐานแนบกลาง (`Attachments`)** | ตาราง `document_attachments` (`FORCE RLS`), `multipart/form-data` + `/api/v1/attachments`, `IFileStorageService` เก็บนอก `wwwroot`, เช็ก Magic Bytes/ขนาดไฟล์ ≤ 10 MB, SHA-256 Hash, Shared UI `<app-attachment-panel>` | `/core/requests`, `/core/expenses`, `/core/vault`, `/hrm/welfare-compliance`, `/legal/contracts`, `/procurement/vendors`, `/quality/ehs`, `/service/tickets` |
| **F2** | **Canvas E-Sign + PDF Seal** | Angular `SignaturePad` (วาด/พิมพ์ลายเซ็น) + ปักลายเซ็นลง PDF ฝั่ง .NET + บันทึก `sha256Hash`, Timestamp, IP เพื่อกันแก้ไขย้อนหลัง | `/public/offers/:token`, `/service/dispatch`, ใบยืม-คืนทรัพย์สิน, `/legal/contracts` |
| **F3** | **Zone A Public Magic Link (`/public/*` 8 หน้า)** | `PublicShell` + Signed Token แบบใช้ครั้งเดียว/มีวันหมดอายุ + Rate Limit โดยไม่ต้อง Login | Careers, Offer, RFQ, Quotes, CSAT, Customer Portal, Vendor KYC, Events |
| **F4** | **Visual Approval Workflow Builder + Live SoD Check** | Rule/Flow Builder กำหนดสายอนุมัติตามเงื่อนไข (เช่น ยอดเกิน 50k ผ่าน CFO) + เชื่อมตรวจสิทธิ์ชนกันใน `/audit/monitoring` | `/it/workflows-reports`, `/core/approvals`, `/hrm/approvals`, `/audit/monitoring` |
| **F5** | **2FA (TOTP) + One-Time Recovery Codes** | TOTP มาตรฐาน RFC 6238 ด้วย .NET ล้วน (ไม่พึ่ง SMS รายข้อความ) + QR Setup + Recovery Codes + Audit Log ทุกครั้งที่ตั้ง/ปลดล็อก | `/auth/login`, `/core/settings`, `/it/security` |
