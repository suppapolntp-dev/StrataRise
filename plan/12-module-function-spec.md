# StrataRise — Master Module, Page & Function Specification

> **Purpose:** แหล่งอ้างอิงกลาง (Single Source of Truth) ว่าแต่ละ **Zone / Module / Page / Feature** ใน `StrataRise` **ต้องมีฟังก์ชันอะไรบ้าง** จึงจะถือว่า **ครบระดับใช้งานจริง (Production-Complete)** ไม่ใช่แค่ `List + Create + Status` แบบ MVP
> **Source Alignment:** อิงผัง 122 Features → 69 หน้าใน [design.md](../design.md) (+ หน้าเสริม `/hrm/approvals` = **70 หน้า**) และสถานะโค้ดจริงใน `frontend/src/app/page/`
> **Status Legend:** `Full` = ใช้งานหลักแน่นแล้ว · `Partial` = ใช้ได้บางส่วน ยังขาดฟังก์ชันลึก · `Thin MVP` = มีแค่ List + Create + 1 Status · `Not Started` = ยังไม่ได้สร้าง

---

## 0. มาตรฐานฟังก์ชันขั้นต่ำที่ "ทุกหน้า" ต้องมี (Baseline Page Contract)

ทุกหน้าข้อมูล (List / Master-Detail / Transaction) **ห้าม** ปิดงานว่า "เสร็จแล้ว" หากขาดข้อใดข้อหนึ่งต่อไปนี้:

1. **5 Mandatory UI States:** `Default`, `Hover/Focus`, `Loading Skeleton` (ห้ามจอขาว/layout shift), `Empty State` (`ES1` + ปุ่ม CTA), `Error State` (`ES3` inline banner + ปุ่ม `Retry` และรองรับโหมด `API: OFF` โดยห้าม subscribe แค่ `next:`)
2. **Full CRUD Lifecycle:** Create (`SlideOverDrawer` `DR3`), Read/Detail (ดูข้อมูลครบทุกฟิลด์ + Timeline/Audit), Edit (แก้ไขแถวเดิมพร้อม dirty-form confirm), Delete/Void/Archive (ต้องใช้ Modal `M3` Type-to-Confirm หรือ Soft-Delete + เหตุผล)
3. **Search, Filter & Pagination:** Search bar, `Filter Modal` (Reset / Cancel / Apply + `ล้างตัวกรอง`), Server-side Sort + Pagination (`PG-A` sync `page` กับ URL)
4. **URL as Source of Truth:** Active tab (`?tab=...`), search/filter, และ `page` ต้องซิงก์ลง URL กด `F5` แล้วกลับมาหน้าเดิม
5. **Action Safety & Permissions:** ปุ่ม Action เช็ก RBAC permission, `disabled`/loading กัน double-submit, แจ้งผลด้วย Toast (`TO3`)
6. **Numeric & Date Standard:** ตัวเลข เงิน วันที่ เปอร์เซ็นต์ใช้ `tabular-nums` ชิดขวาในตาราง, `DD/MM/YYYY` และ `DT-B` Date Picker
7. **Zero Mock Data:** ทุกปุ่มและตัวเลขต้องเชื่อม `/api/v1/...` จริง (หาก Backend ยังไม่มี ให้แจ้งชัดเจน)

### 0.1 ระบบเอกสารและหลักฐานแนบกลาง (Document & Evidence Attachment System)

ทุกโมดูลที่มีการ **ยืม-คืน, เบิกจ่าย, สัญญา, รับรองการใช้งาน, หรือตรวจสอบหลักฐาน** ต้องใช้ระบบแนบไฟล์กลางเดียวกัน (`document_attachments` + `/api/v1/attachments` + `<app-attachment-panel>`):

- **ประเภทเอกสาร (`docKind`):** `BORROW_FORM` (ใบยืม), `RETURN_PROOF` (หลักฐานคืน), `USAGE_CERT` (ใบรับรองการใช้งาน), `RECEIPT` (ใบเสร็จ/สลิป), `CONTRACT` (สัญญา), `KYC` (เอกสารยืนยันตัวตน/คู่ค้า), `EVIDENCE` (รูป/หลักฐานประกอบ), `OTHER`
- **Metadata บังคับ:** `entityType`, `entityId`, `docKind`, `purposeNote` (ระบุชัดเจนว่ายืมอะไร ใช้อะไร ทำอะไร), `fileName`, `mimeType`, `sizeBytes`, `sha256Hash`, `uploadedByName`, `createdAt`
- **ความปลอดภัยไฟล์:** อัปโหลดจริงด้วย `multipart/form-data` (จำกัดนามสกุล PDF/PNG/JPG/WEBP/DOCX/XLSX/TXT/CSV และขนาดไม่เกิน 10 MB), เก็บนอก `wwwroot` ผ่าน `IFileStorageService`, ดาวน์โหลดและลบผ่าน `FORCE RLS` ตาม Tenant เสมอ (ห้ามเก็บเฉพาะชื่อไฟล์เปล่าๆ โดยไม่บันทึกตัวไฟล์จริง)
- **โมดูลที่ต้องเสียบใช้งาน:** `/core/requests` (ยืม-คืนอุปกรณ์/ทรัพยากร), `/core/expenses` (ใบเสร็จเบิกจ่าย), `/hrm/welfare-compliance` (หลักฐานยืมทรัพย์สิน/วินัย), `/legal/contracts`, `/procurement/vendors`, `/quality/ehs`, `/service/tickets`

---

## 1. Auth & Entry (`auth` — 2 หน้า)

| Route | สถานะ | Features | ฟังก์ชันที่ต้องมีครบ |
| :--- | :--- | :--- | :--- |
| `/auth/login` | `Full` | Session Auth, SSO | Login (Email/Password), Validate inline, แสดง Error RFC 7807 ไม่หลุด stack, TH\|EN toggle, Redirect ตาม Role/Company, Remember/Refresh session, *(เพิ่มในอนาคต: SSO/OIDC, Forgot/Reset password, 2FA/TOTP challenge)* |
| `/auth/select-company` | `Full` | Multi-tenant / Branch Switch | แสดงรายการ Company/Branch ที่มีสิทธิ์, ค้นหาสาขา, Switch context ปลอดภัย (ล้าง cache/state เก่า), Sign out |

---

## 2. Zone A: Public External (`/public/*` — 8 หน้า, `PublicShell`)

> **ข้อกำหนดร่วม:** ไม่ต้อง Login (ใช้ signed token หรือ tenant slug), ไม่มี employee sidebar, rate limit + validation ครบ, กัน token หมดอายุ/ถูกใช้แล้ว (แสดงหน้า Expired สวยๆ)

| Route | สถานะ | Feature | ฟังก์ชันที่ต้องมีครบ |
| :--- | :--- | :--- | :--- |
| `/public/careers/:tenantSlug` | `Not Started` | `#1` Careers Portal | รายการตำแหน่งงานเปิดรับ, ค้นหา/กรองแผนก-สถานที่, ดูรายละเอียดงาน, ฟอร์มสมัคร + อัปโหลด Resume (PDF/DOCX, check size/type), ยืนยันใบสมัคร + รหัสติดตาม, เชื่อมเข้า ATS `/hrm/recruitment` |
| `/public/offers/:token` | `Not Started` | `#2` Offer Acceptance | แสดงเอกสาร Offer (เงินเดือน/วันเริ่มงาน/สวัสดิการ), ดาวน์โหลด PDF, ปุ่ม `Accept` / `Decline` (พร้อมเหตุผล), ลายเซ็น E-Sign/typed consent + บันทึก Timestamp/IP |
| `/public/rfq/:token` | `Not Started` | `#3` Supplier RFQ Portal | แสดงรายการสินค้าที่ขอใบเสนอราคา, กรอกราคาต่อหน่วย/Lead time/เงื่อนไขชำระ/วันยืนราคา, แนบไฟล์ใบเสนอราคา, ส่งคำตอบ (lock ไม่ให้แก้หลังส่งหรือสร้าง revision ใหม่) |
| `/public/quotes/:token` | `Not Started` | `#4` Customer Quotation Portal | แสดงใบเสนอราคา + ยอดรวม/VAT/มัดจำ, อัปโหลดสลิปมัดจำ, ปุ่มอนุมัติยืนยัน/ขอแก้ไข, ดาวน์โหลด PDF, แจ้งเตือนฝ่ายขาย |
| `/public/csat/:token` | `Not Started` | `#5` CSAT Survey | ให้คะแนน 1–5 / NPS, ช่องคอมเมนต์, ส่งครั้งเดียว (กัน submit ซ้ำ), หน้า Thank you, ส่งผลกลับตั๋ว `/service/tickets` |
| `/public/portal/:token` | `Not Started` | `#6` Customer Self-Service Portal | ดู Timeline สถานะคำสั่งซื้อ, เลข Tracking ขนส่ง, ดาวน์โหลดใบแจ้งหนี้/ใบเสร็จ/e-Tax PDF, เปิดตั๋วแจ้งปัญหาได้ |
| `/public/vendor-onboarding/:token` | `Not Started` | `#7` Vendor Onboarding & KYC | ฟอร์มหลายขั้นตอน (ข้อมูลบริษัท/ผู้ติดต่อ/บัญชีธนาคาร/ภาษี), อัปโหลด ภ.พ.20 + หน้าสมุดบัญชี, บันทึก draft และส่งตรวจเข้า `/procurement/vendors` |
| `/public/events/:tenantSlug/:eventSlug` | `Not Started` | `#8` Event / Webinar Lead Capture | รายละเอียดงาน/กำหนดการ/จำนวนที่นั่งคงเหลือ, ฟอร์มลงทะเบียน (เช็กอีเมลซ้ำ), ยืนยันรับสิทธิ์ + ส่ง Lead เข้า `/sales/pipeline` |

---

## 3. Zone B: Core Employee Portal (`/core/*` — 12 หน้า)

| Route | สถานะ | Features | ฟังก์ชันที่ต้องมีครบ |
| :--- | :--- | :--- | :--- |
| `/core/dashboard` | `Full` | `#9` ESS Overview, `#19` Quick OKR | สรุปเข้างานวันนี้/ปุ่ม Clock-in ด่วน, วันลาคงเหลือ, คำขอรออนุมัติ, OKR progress ล่าสุด, ประกาศบริษัท, Quick links |
| `/core/attendance` | `Full` | `#9` Attendance, `#17` Shift Swap | Clock-in/out (รองรับ GPS/IP/โน้ต), ประวัติเวลาทำงานรายเดือน, สรุปสาย/ขาด/OT, ขอสลับกะ (`shift-swaps`) + ยกเลิก, ขอ OT + ยกเลิก |
| `/core/leaves` | `Full` | `#9` Leave & Calendar | โควตาวันลาแยกประเภท (ลาป่วย/พักร้อน/ลากิจ), ปฏิทินวันหยุดและวันลาทีม, ยื่นใบลา (เช็กวันซ้อน/โควตา/แนบใบรับรองแพทย์), ยกเลิกใบลา |
| `/core/approvals` | `Partial` | `#10` Unified Approval Inbox, `#16` Delegation | แท็บแยกประเภท (`All`, `Leave/OT`, `Expenses`, `PR`), ค้นหา/กรองสถานะ, ยกเลิกคำขอของตัวเอง, ดู Timeline สายอนุมัติ, *(เพิ่ม: แสดงคำขอ PR/Expenses จริงรวมทุกประเภท + ตั้ง Delegation จากหน้านี้ได้)* |
| `/core/requests` | `Full` | `#11` Internal Service Portal | การ์ดหมวดหมู่คำร้อง (IT/ห้องประชุม/รถ/สวัสดิการ), เปิดตั๋วใหม่ + ติดตามสถานะ, จัดการทรัพยากร (เปิด/ปิด/เพิ่ม) สำหรับผู้ดูแล |
| `/core/expenses` | `Partial` | `#13` Welfare & Expense Claim | สรุปวงเงินสวัสดิการคงเหลือ, ยื่นเบิกค่าใช้จ่าย + อัปโหลดใบเสร็จจริง, แท็บสถานะ, แก้ไข/ยกเลิกใบเบิกที่ยังไม่อนุมัติ |
| `/core/vault` | `Partial` | `#14` Document Routing & Vault | รายการเอกสารบริษัท/สลิปเงินเดือน, ดูตัวอย่าง PDF/เอกสารจริง, ดาวน์โหลด, ปุ่ม `Acknowledge` (บันทึก Timestamp/IP), ค้นหาตามปี/หมวด |
| `/core/directory` | `Partial` | `#12` Directory & Org Chart | ค้นหาเพื่อนร่วมงาน/กรองแผนก-สาขา, แท็บ Org Chart แบบผังต้นไม้, Profile Drawer (ซ่อน PII/เงินเดือน) |
| `/core/goals` | `Full` | `#19` Goal & OKR Check-in | สร้าง OKR/Key Result, ลำดับชั้นเป้าหมาย, Check-in ความคืบหน้ารายสัปดาห์พร้อมคอมเมนต์, กรองตามรอบประเมิน |
| `/core/knowledge` | `Full` | `#18` Knowledge Base & SOP Wiki | Tree หมวดหมู่ซ้าย, ค้นหาบทความ, Markdown reader/editor, สร้าง/แก้ไข/Publish บทความ, *(เพิ่ม: Version history)* |
| `/core/settings` | `Partial` | `#15` Data Change, `#20` Settings | แก้ Preference (ธีม/ภาษา/แจ้งเตือน), ยื่นคำขอแก้ข้อมูลส่วนตัว (ที่อยู่/ธนาคาร/เบอร์โทร), *(เพิ่ม: 2FA/TOTP setup, Active Sessions revoke จากหน้านี้)* |
| `/core/help` | `Full` | `#21` User Guide & Help Center | ค้นหาคู่มือกรองตามโมดูล, FAQ, Changelog, ลิงก์แจ้งปัญหาเข้า `/core/requests` |

---

## 4. Zone C: Department Workspaces (18 โมดูล, 48 หน้า)

### 4.1 Sales & CRM (`sales` — 4 หน้า, Features `#22–#28`)
| Route | สถานะ | ฟังก์ชันที่ต้องมีครบ |
| :--- | :--- | :--- |
| `/sales/pipeline` | `Full` | `Table | Board` toggle, Stage filter strip + totals, Deal Inspector Drawer, Full CRUD (`PUT`/`DELETE` + `M3` Delete), Health score, URL Sync, Export CSV, 5 UI States |
| `/sales/quotations` | `Full` | KPI band, Detail Drawer (VAT 7% breakdown), Full CRUD (`PUT`/`DELETE` + Approve + `M3` Delete), Search + Status filter + `PG-A`, URL Sync, Export CSV, 5 UI States |
| `/sales/orders` | `Full` | Detail Drawer, Full CRUD (`PUT`/`DELETE` + Confirm/Fulfill + `M3` Delete), Search + Status filter + `PG-A`, URL Sync, Export CSV, 5 UI States |
| `/sales/targets` | `Full` | KPI band, thin monochrome progress bar per rep, Full CRUD (`PUT`/`DELETE` + `M3` Delete), Search + Export CSV, 5 UI States |

### 4.2 Procurement (`procurement` — 3 หน้า, Features `#29–#34`)
| Route | สถานะ | ฟังก์ชันที่ต้องมีครบ |
| :--- | :--- | :--- |
| `/procurement/vendors` | `Full` | Scorecard Drawer + `<app-attachment-panel entityType="ERP_VENDOR" defaultKind="KYC">`, Full CRUD (`PUT`/`DELETE` + `M3` Delete), Search + Status filter + Export CSV, 5 UI States |
| `/procurement/rfq` | `Full` | PR/RFQ type filter, Full CRUD (`PUT`/`DELETE` + Approve + `M3` Delete), Search + Export CSV, 5 UI States |
| `/procurement/orders` | `Full` | 3-Way Match status filter & dot indicator, Full CRUD (`PUT`/`DELETE` + Mark Matched + `M3` Delete), Search + Export CSV, 5 UI States |

### 4.3 Inventory & WMS (`inventory` — 3 หน้า, Features `#35–#41`)
| Route | สถานะ | ฟังก์ชันที่ต้องมีครบ |
| :--- | :--- | :--- |
| `/inventory/sku` | `Full` | KPI band, Reorder-Point alert dot + `Below ROP Only` toggle, FIFO unit cost & expiry, Full CRUD (`PUT`/`DELETE` + `M3` Delete), Search + Export CSV, 5 UI States |
| `/inventory/movements` | `Full` | GR/GI/PICKING/TRANSFER filter, automatic stock balance update, Create + Void (`M3`), Search + Export CSV, 5 UI States |
| `/inventory/counts` | `Full` | Blind Mode toggle (mask system qty), variance highlighting in `tabular-nums`, Full CRUD (`PUT`/`DELETE` + Verify + `M3` Delete), Search, 5 UI States |

### 4.4 Accounting & Finance (`accounting` — 4 หน้า, Features `#42–#50, #121, #122`)
| Route | สถานะ | ฟังก์ชันที่ต้องมีครบ |
| :--- | :--- | :--- |
| `/accounting/gl` | `Full` | KPI band + live Debit/Credit `Balanced` indicator, Post JV (immutable posted entries), Full CRUD for Draft (`PUT`/`DELETE` + `M3` Delete), Search + Export CSV, 5 UI States |
| `/accounting/ar-ap` | `Full` | KPI band (Open AR / AP / Net), Settle balance action, Full CRUD (`PUT`/`DELETE` + `M3` Delete), Search + AR/AP filter + Export CSV, 5 UI States |
| `/accounting/tax-assets` | `Full` | VAT 7% / WHT / Fixed Asset type filter, Full CRUD (`PUT`/`DELETE` + `M3` Delete), Search + Export CSV, 5 UI States |
| `/accounting/budgets` | `Full` | KPI band, thin monochrome utilization bar + threshold status, Full CRUD (`PUT`/`DELETE` + `M3` Delete), Search + Export CSV, 5 UI States |

### 4.5 HR & Payroll (`hrm` — 11 หน้า, Features `#51–#67` + `/hrm/approvals` + 4 หน้าเพิ่มใหม่)
| Route | สถานะ | ฟังก์ชันที่ต้องมีครบ |
| :--- | :--- | :--- |
| `/hrm/employees` | `Full` | แท็บ `Employees` / `Org & Positions` / `Headcount Plan` / `Contingent`, Full CRUD (Create/Detail/Edit/Soft-Delete `M3`), `<app-attachment-panel>` เอกสารแนบจริง, Search + Filter Modal + Sort + `PG-A`, URL Sync, Export CSV |
| `/hrm/attendance` | `Full` | แท็บ `Shift Roster` (Matrix Grid + Table toggle, Quick Assign) / `Attendance Logs` / `Overtime`, Full CRUD (`PUT`/`DELETE` + Detail Drawer + `M3` Delete), Search + Filter Modal + Sort + `PG-A`, URL Sync, Export CSV, 5 UI States |
| `/hrm/payroll` | `Full` | แท็บ `Payroll Runs` / `Employee Loans` / `Bank & e-Filing` (รวมออกใบ 50 ทวิ / หนังสือรับรองเงินเดือนดึงชื่อบริษัทจาก session จริง), Full CRUD (`PUT`/`DELETE` draft & loans + Detail Summary Drawer + Finalize + `M3` Delete), Export Bank CSV / ภ.ง.ด.1 CSV / สปส.1-10 CSV, Search + Filter Modal + `PG-A`, URL Sync, 5 UI States |
| `/hrm/recruitment` | `Full` | แท็บ `Candidates` (Stage filter strip + `Table | Board` toggle) / `Job Openings` / `Onboarding & Offboarding`, Full CRUD (`PUT`/`DELETE` + Candidate Inspector Drawer + Stage select + Task toggle + `M3` Delete), Search + Filter Modal + `PG-A`, URL Sync, Export CSV, 5 UI States |
| `/hrm/talent` | `Full` | แท็บ `KPI/OKR Cycles` (monochrome progress bar) / `9-Box Grid` (plot จากข้อมูลจริง) / `LMS Courses` / `Engagement Surveys` (privacy banner), Full CRUD (`PUT`/`DELETE` courses & surveys + `M3` Delete), Search + URL Sync + Export CSV, 5 UI States |
| `/hrm/welfare-compliance` | `Full` | แท็บ `All` / `Welfare` / `Disciplinary` / `Labor Law`, Full CRUD (`PUT`/`DELETE` + Detail Drawer + `<app-attachment-panel entityType="HRM_COMPLIANCE">` + Close/Reopen + `M3` Delete), Search + Filter Modal + `PG-A`, URL Sync, Export CSV, 5 UI States |
| `/hrm/approvals` | `Full` | คิวอนุมัติคำขอพนักงาน, กรองตามประเภท/แผนก/สถานะ, Approve/Reject พร้อมหมายเหตุ, Bulk approve, ตั้งค่า Delegation |
| `/hrm/internships` | `Full` | ทะเบียนนักศึกษาฝึกงาน/สหกิจ (`INTERNSHIP`/`CO_OP`), ผูก Mentor/Team Lead/HR Owner, ตั้งค่าเกณฑ์และน้ำหนักคะแนน + Prefix/Signer ใบรับรอง, กรองสถานะ/`Mine as HR`, Search, HR Review/Override, ออกใบรับรอง A4 ที่ `/hrm/internships/:id/certificate` (พร้อม Background Job กวาด `ACTIVE` → `PENDING_EVALUATION` เมื่อถึง `EndDate`) |
| `/hrm/kpi` | `Full` | แท็บ `Criteria` / `Scoreboard` / `Submissions`, สร้างรอบประเมิน KPI, กำหนดเกณฑ์และน้ำหนักการโหวต, คำนวณคะแนนรวมจากเวลาเข้างาน งานจริง และผลโหวตอัตโนมัติ, KPI Band, Error + Retry |
| `/hrm/calendar` | `Partial` | ปฏิทินบริษัทและวันหยุดนักขัตฤกษ์/กิจกรรม, Search, Create/Edit/Delete ผ่าน Drawer, Empty/Error + Retry *(ยังไม่มีมุมมอง Grid รายเดือนและ Filter/Sort/PG-A)* |
| `/hrm/announcements` | `Partial` | ประกาศบริษัทและข่าวสาร (หมวด `ANNOUNCEMENT` บน `KnowledgeArticle`), Search, Loading skeleton, Create/Edit/Delete ผ่าน Drawer, Empty/Error + Retry *(ยังไม่มี Filter Modal/Sort/PG-A และ URL Sync)* |

### 4.6 IT Admin (`it` — 3 หน้า, Features `#68–#72`)
| Route | สถานะ | ฟังก์ชันที่ต้องมีครบ |
| :--- | :--- | :--- |
| `/it/security` | `Full` | RBAC Permission Matrix, CRUD Roles/Users, Assign/Revoke Role, Document Numbering Sequence (prefix/running/reset), Tenant System Config *(ตรวจซ้ำ: เพิ่ม confirmation/audit log ทุกการแก้สิทธิ์)* |
| `/it/assets-helpdesk` | `Partial` | แท็บ `Helpdesk Tickets` / `Unified IT Assets` / `Software Licenses`, Assignment/Return ประวัติอุปกรณ์, License seat utilization & วันหมดอายุ, SLA tracking *(ทบทวน Route Guard ว่าจะแยกหน้า Employee แจ้งซ่อมกับ IT จัดการหรือไม่)* |
| `/it/workflows-reports` | `Partial` | แท็บ `Workflow & Escalation Builder` / `Report Builder` / `Bulk Importer`, Visual/Rule-based approval routing, Custom report query + scheduled export, Bulk CSV/XLSX Importer (`T4`) พร้อม validation error รายแถวก่อน commit ลง DB |

### 4.7 Internal Audit (`audit` — 2 หน้า, Features `#73–#76`)
| Route | สถานะ | ฟังก์ชันที่ต้องมีครบ |
| :--- | :--- | :--- |
| `/audit/logs` | `Full` | High-density read-only Audit Log (ห้ามแก้/ลบ), Filter ตาม User/Entity/Action/Date range (`DT-B`), Old/New JSON Diff Drawer, Export CSV/JSON |
| `/audit/monitoring` | `Full` | Anomaly Alerts (เช่น login นอกเวลา, แก้ราคา/บัญชีผิดปกติ), SoD Conflict Detector (ตรวจสิทธิ์ชนกัน + assign ผู้รับผิดชอบแก้), Control & Stock Reconciliation summary |

### 4.8 Production & MRP (`production` — 3 หน้า, Features `#77–#84`)
| Route | สถานะ | ฟังก์ชันที่ต้องมีครบ |
| :--- | :--- | :--- |
| `/production/bom` | `Full` | BOM & Routing list, Search, Full CRUD (`PUT`/`DELETE` + `M3` Delete), Standard cost `tabular-nums`, 5 UI States |
| `/production/mrp-schedule` | `Full` | MRP Production schedule, Search, Full CRUD (`PUT`/`DELETE` + `M3` Delete), Status transitions, 5 UI States |
| `/production/work-orders` | `Full` | Work Orders with live Yield %, Planned/Done/Scrap `tabular-nums`, Full CRUD (`PUT`/`DELETE` + `M3` Delete), 5 UI States |

### 4.9 Service, Quality, Legal, Facility (`service`, `quality`, `legal`, `facility` — 9 หน้า)
| Route | สถานะ | ฟังก์ชันที่ต้องมีครบ |
| :--- | :--- | :--- |
| `/service/tickets` | `Full` | Ticket queue, SLA hours, Priority dot, Detail Drawer + `<app-attachment-panel entityType="OPS_TICKET">`, Full CRUD (`PUT`/`DELETE` + `M3` Delete), Export CSV, 5 UI States |
| `/service/rma-warranty` | `Full` | RMA claims with Serial lookup/search, Full CRUD (`PUT`/`DELETE` + `M3` Delete), 5 UI States |
| `/service/dispatch` | `Full` | Field technician dispatch list, Search, Full CRUD (`PUT`/`DELETE` + `M3` Delete), 5 UI States |
| `/quality/qc-gates` | `Full` | QC Gates & CAPA, Severity dot, Full CRUD (`PUT`/`DELETE` + `M3` Delete), 5 UI States |
| `/quality/ehs` | `Full` | EHS incident tracker, Detail Drawer + `<app-attachment-panel entityType="OPS_EHS">`, Full CRUD (`PUT`/`DELETE` + `M3` Delete), 5 UI States |
| `/legal/contracts` | `Full` | Contracts repository with expiry countdown (`Days Left`), Detail Drawer + `<app-attachment-panel entityType="OPS_LEGAL" defaultKind="CONTRACT">`, Full CRUD (`PUT`/`DELETE` + `M3` Delete), 5 UI States |
| `/legal/compliance` | `Full` | Licenses & PDPA/DSR tracker, Full CRUD (`PUT`/`DELETE` + `M3` Delete), 5 UI States |
| `/facility/bookings` | `Full` | Room & fleet bookings, Search, Full CRUD (`PUT`/`DELETE` + `M3` Delete), 5 UI States |
| `/facility/maintenance` | `Full` | CMMS maintenance & fleet cost logs, Full CRUD (`PUT`/`DELETE` + `M3` Delete), 5 UI States |

### 4.10 Growth, Projects, POS & Executive (`marketing`, `creative`, `pmo`, `pos`, `executive` — 8 หน้า)
| Route | สถานะ | ฟังก์ชันที่ต้องมีครบ |
| :--- | :--- | :--- |
| `/marketing/campaigns` | `Full` | KPI band (Spend / Revenue / Blended ROI%), Full CRUD (`PUT`/`DELETE` + `M3` Delete), 5 UI States |
| `/marketing/pricing` | `Full` | Pricing & promo rules, Full CRUD (`PUT`/`DELETE` + `M3` Delete), 5 UI States |
| `/creative/board` | `Full` | `Board | Table` toggle, inline stage switcher, Full CRUD (`PUT`/`DELETE` + `M3` Delete), 5 UI States |
| `/creative/dam` | `Full` | Media Library (DAM) + creator payouts, Detail Drawer + `<app-attachment-panel entityType="OPS_DAM">`, Full CRUD (`PUT`/`DELETE` + `M3` Delete), 5 UI States |
| `/pmo/projects` | `Full` | Project budget vs actual cost, monochrome progress bars, Full CRUD (`PUT`/`DELETE` + `M3` Delete), 5 UI States |
| `/pmo/resources` | `Full` | Timesheets & capacity utilization %, Full CRUD (`PUT`/`DELETE` + `M3` Delete), 5 UI States |
| `/pos/terminal` | `Full` | Split-pane POS checkout + live cash change calculator + recent receipts ledger + Void (`M3`), 5 UI States |
| `/executive/bi-dashboard` | `Full` | Live cross-module KPI band (Sales + POS, AR/AP, FIFO Inventory, Runway & Payroll%) + interactive **What-If Simulator** |

### 4.11 Platform SaaS (`platform` — 2 หน้า, Features `#109–#113`)
| Route | สถานะ | ฟังก์ชันที่ต้องมีครบ |
| :--- | :--- | :--- |
| `/platform/tenants` | `Full` | CRUD Tenants, สลับ `TenantModuleEntitlement`, ดู Usage Quota, Clone Sandbox Tenant, Suspend/Reactivate Tenant |
| `/platform/billing-api` | `Full` | แท็บ `Usage & Billing` / `API Keys & Webhooks`, ออก/บันทึกชำระบิล SaaS, สร้าง/เพิกถอน API Keys (โชว์ secret ครั้งเดียว), CRUD Webhooks *(เพิ่ม: Webhook real HTTP delivery + retry log)* |

---

## 5. ลำดับความสำคัญในการปิดช่องว่าง (Recommended Upgrade Order)

1. **P0 (บังคับก่อน Demo/ใช้งานจริง):** Apply Migrations + Role Sync ใน DB จริง, เติม 5 UI States (Loading/Error/Empty/Retry) ให้ครบทุกหน้าใน `ops` และ `erp`
2. **P1 (Zone C แกนกลางทำเงิน):** อัปเกรด `sales`, `procurement`, `inventory`, `accounting` จาก `Thin MVP` → Edit/Delete + Filter/Pagination + Line-item Document Builder + VAT/WHT/3-Way Match
3. **P2 (Zone A Public External):** สร้าง `PublicShell` + 8 หน้า `/public/*` พร้อม token verification
4. **P3 (Enterprise Deep Ops):** อัปเกรด `hrm` (Export สปส./ภ.ง.ด.1/Bank, 9-Box จริง) และ `ops` (Kanban Drag, Split-pane Ticket Chat, File Upload/PDF, e-Tax XML, Webhook Sender)
