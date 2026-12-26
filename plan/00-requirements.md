# 00. StrataRise ERP — Requirements & 122-Feature Master Blueprint (v4.1)

> **Project Name:** StrataRise (`D:\DevProject\Project\StrataRise`) — อ่านได้ทั้ง *สตรา-ต้า-ไรส์* และ *Strat-a-rise* (เริ่มต้นและเติบโต)  
> **Reference Baseline:** `HrmSaas` (ต่อยอดครบทั้ง 26+ ฟีเจอร์และโครงสร้าง Clean Architecture)  
> **Status:** v4.1 Master Blueprint (ครบทั้ง 122 Features: ฐานเดิม 67 + เติมใหม่ 55 เรียงตาม Trust Zones และแผนก)

---

## 1. วิสัยทัศน์และสถาปัตยกรรม 3 Trust Zones (Portal & App Topology)

สร้างระบบ **Multi-Tenant Composable ERP** ชื่อ **StrataRise** บน **Shared Relational Database + PostgreSQL FORCE RLS** ที่สามารถเปิด/ปิดโมดูลรายบริษัทผ่าน **`TenantModuleEntitlement`** เพื่อรองรับทั้งการขาย **Standalone SaaS รายโมดูล** (เช่น ขายเฉพาะ HRM) และการขาย **Full ERP Suite** โดยแบ่งเส้นทางระบบออกเป็น **3 Trust Zones** ด้วย **ASCII Kebab-Case Routes เท่านั้น** (ห้ามใช้ภาษาไทยใน URL และตัดคำว่า `/secondary` ออก):

| Trust Zone | รูปแบบ Route | กลุ่มผู้ใช้งาน | การป้องกัน (Guards, Auth & RLS) |
| :--- | :--- | :--- | :--- |
| **Zone A: Public External** | `/public/careers/:tenantSlug`<br>`/public/offers/:token`<br>`/public/rfq/:token`<br>`/public/quotes/:token`<br>`/public/csat/:token` | บุคคลภายนอก (ผู้สมัครงาน, ซัพพลายเออร์, ลูกค้า) | `PublicShell` + `[AllowAnonymous]` + Rate Limit + Turnstile + Unguessable Token / `:tenantSlug` -> Resolve `tenant_id` แบบ Write-only/Scoped Read (ไม่ใช้ Employee Session Cookie) |
| **Zone B: Core Employee Portal** | `/core/dashboard`, `/core/attendance`, `/core/leaves`, `/core/expenses`, `/core/vault`, `/core/approvals`, `/core/requests`, `/core/directory`, `/core/settings`, `/core/help` | พนักงานทุกคนในองค์กร (เข้าใช้งานเป็นประตูหลักทุกวัน) | `CoreShell` + `sessionGuard` + `permissionGuard` |
| **Zone C: Department Workspaces** | `/hrm/*` (รวม `/hrm/recruitment` ATS หลังบ้าน)<br>`/it/*`, `/accounting/*`, `/sales/*`, `/procurement/*`, `/inventory/*`, `/marketing/*`, `/executive/*`, `/quality/*`, `/platform/*` | เจ้าหน้าที่เฉพาะแผนก, ผู้บริหาร, และ SaaS SuperAdmin | `DeptShell` + `sessionGuard` + `moduleEntitlementGuard` + `permissionGuard` |

---

## 2. โครงสร้างแผนก ระบบ และฟีเจอร์รายฝ่าย (122-Feature Master Blueprint)

> **แผนกหลักตั้งต้น:** `hr` (อิง `HrmSaas`), `it`, `account`, `marketing` — ขยายเป็น `public` + `core` + 4 โซน รวมทั้งหมด **122 Features** (ฐานเดิม 67 + เติมใหม่ 55) ดังนี้:

### โซนที่ 0: ประตูกลางพนักงาน & คนนอก (Public & Core Portal — 21 Features)

* **ฝ่ายคนนอก / Public External (`/public/*`) — 8 Features**
1. **Careers Portal (`/public/careers/:tenantSlug`):** หน้าประกาศตำแหน่งงาน สมัครงาน และอัปโหลดเรซูเม่ (ลง Object Storage แบบปิด Public)
2. **Offer Acceptance (`/public/offers/:token`):** ลิงก์ให้ผู้สมัครกดตอบรับและลงนาม Offer ออนไลน์
3. **Supplier RFQ Portal (`/public/rfq/:token`):** ลิงก์ให้ซัพพลายเออร์กรอกราคาเสนอขายแข่งกัน
4. **Customer Quotation Portal (`/public/quotes/:token`):** ลิงก์ให้ลูกค้ากดยืนยันใบเสนอราคาและแนบสลิปโอนมัดจำ
5. **CSAT Survey (`/public/csat/:token`):** แบบประเมินความพึงพอใจหลังปิดงานบริการ
6. **Customer Self-Service Portal:** ลูกค้าเช็กสถานะออเดอร์ เลขพัสดุ และดาวน์โหลดใบแจ้งหนี้ย้อนหลังเอง
7. **Vendor Onboarding & KYC Form:** ซัพพลายเออร์รายใหม่อัปโหลดเอกสารจดทะเบียน ภ.พ.20 และหน้าบุ๊กแบงก์
8. **Event / Webinar Lead Capture:** หน้าลงทะเบียนกิจกรรม/สัมมนา ยิงข้อมูลผู้สนใจเข้า CRM อัตโนมัติ

* **เว็บกลางพนักงานทุกคน (`/core/*`) — 13 Features**
9. **Employee Self-Service (ESS):** ลงเวลาเข้า-ออกงาน เช็กวันลาคงเหลือ ยื่นใบลา และปฏิทินบริษัท
10. **Unified Approval Inbox (`/core/approvals`):** กล่องอนุมัติรวมทุกเรื่อง (ใบลา, OT, ขอแก้เวลา, เบิกจ่าย, ใบขอซื้อ PR) ในจุดเดียว
11. **Internal Service Portal (`/core/requests`):** ศูนย์ยื่นคำร้องภายในจุดเดียว (แจ้งซ่อม IT/อาคาร, จองห้องประชุม/รถ, ยืมอุปกรณ์สวัสดิการ)
12. **Employee Directory (`/core/directory`):** สมุดรายชื่อพนักงานและผังองค์กร (ซ่อนข้อมูลเงินเดือนและข้อมูลส่วนบุคคลลับ)
13. **Welfare & Expense Claim (`/core/expenses`):** เช็กสิทธิ์สวัสดิการและถ่ายรูปใบเสร็จยื่นเบิกค่าใช้จ่าย/ค่ารักษาพยาบาล
14. **Document Routing & Vault (`/core/vault`):** รับ-ส่งเอกสารสำคัญแบบมี Step พร้อมระบบกดรับทราบ (Read-Receipt เก็บ Timestamp + User ID + IP)
15. **Personal Data Change Request:** พนักงานยื่นขอแก้ข้อมูลส่วนตัว/บัญชีธนาคาร/ผู้ติดต่อฉุกเฉิน รอ HR อนุมัติ
16. **Delegation of Authority:** หัวหน้าตั้งโอนสิทธิ์อนุมัติชั่วคราวให้คนอื่นช่วงลาพักร้อน
17. **Shift Bidding & Swap:** พนักงานขอแลกกะทำงานกันเองผ่านระบบก่อนส่งเข้า Inbox หัวหน้า
18. **Internal Knowledge Base & SOP Wiki:** คลังคู่มือการทำงานและระเบียบบริษัทแยกตามแผนก
19. **Goal & OKR Check-in:** พนักงานอัปเดตความคืบหน้า KPI/OKR รายสัปดาห์
20. **User Profile, Security & Preferences (`/core/settings`):** จัดการโปรไฟล์ส่วนตัว เปลี่ยนรหัสผ่าน/2FA/Active Sessions เลือก Theme (Light/Dark), สลับภาษา TH/EN และตั้งค่า Notification
21. **StrataRise User Guide & Help Center (`/core/help`):** หน้าคู่มือการใช้งานเว็บแอพ StrataRise แยกตามโมดูลที่บริษัทเปิดสิทธิ์ไว้ พร้อม Flow การทำงาน FAQ และ Changelog

---

### โซนที่ 1: แกนหลักหาเงินและคุมของ (Core Operations — 29 Features)

* **ฝ่ายขาย (`sales-crm`) — 7 Features**
22. **CRM & Lead Pipeline:** ทะเบียน Lead/ลูกค้า บอร์ด Deal Pipeline และบันทึกการนัดหมาย
23. **Quotation, Deposit & Sales Order:** ออกใบเสนอราคา (`/public/quotes/:token`) รับเงินมัดจำ แปลงเป็นใบสั่งขาย (SO) และดึง Price List/ส่วนลดจาก Marketing
24. **Credit Control, Return & Commission:** เช็กวงเงินเครดิตลูกค้าก่อนเปิดบิล ใบลดหนี้/เพิ่มหนี้ (CN/DN) และคำนวณค่าคอมมิชชันเซลส์
25. **Subscription & Recurring Billing:** ระบบออกบิลต่ออายุอัตโนมัติสำหรับสินค้า/บริการรายเดือนหรือรายปี
26. **Sales Quota & Target Tracking:** ตั้งเป้ายอดขายรายบุคคล/รายทีม เทียบยอดขายจริงแบบ Real-time
27. **Rebate & Tiered Discount Engine:** คำนวณส่วนลดขั้นบันไดและเงินคืน (Rebate) ตามยอดซื้อสะสมของลูกค้า
28. **Customer Churn & Health Score:** วิเคราะห์ความถี่การซื้อและยอดค้างชำระเพื่อเตือนลูกค้าเสี่ยงหลุดมือ

* **ฝ่ายจัดซื้อ (`procurement`) — 6 Features**
29. **Vendor Master & RFQ Management:** ทะเบียนซัพพลายเออร์ ใบขอซื้อ (PR) พร้อมสายอนุมัติ และส่งลิงก์ RFQ (`/public/rfq/:token`) ขอราคา
30. **PO, 3-Way Matching & Purchase Return:** ออกใบสั่งซื้อ (PO) เทียบยอด 3 ทาง (PO + GR + Invoice) และส่งคืนของเสียเชื่อมใบลดหนี้เจ้าหนี้
31. **Blanket PO & Contract Pricing:** สัญญาราคาซื้อระยะยาวแบบทยอยเรียกส่งของโดยไม่ต้องเปิด RFQ ใหม่ทุกรอบ
32. **Landed Cost Allocation:** ปันส่วนค่าขนส่ง ค่าประกัน และภาษีนำเข้าเข้าไปในต้นทุนสินค้าแต่ละ SKU
33. **Vendor Performance Scorecard:** ให้คะแนนซัพพลายเออร์อัตโนมัติจากอัตราการส่งตรงเวลาและคุณภาพสินค้า
34. **Automated RFQ Bid Comparison Matrix:** ตารางเปรียบเทียบราคา เครดิตเทอม และวันส่งมอบจากซัพพลายเออร์หลายเจ้าอัตโนมัติ

* **ฝ่ายคลังสินค้าและโลจิสติกส์ (`inventory-wms`) — 7 Features**
35. **SKU, Warehouse & Reorder Point:** ทะเบียน SKU บาร์โค้ด/Lot/Serial คลังและ Bin Location พร้อมแจ้งเตือนจุดสั่งซื้อซ้ำ (Min-Max Alert)
36. **Stock Movement & Multi-Branch Transfer:** รับของเข้า (GR) เบิกของออก (GI) โอนย้ายข้ามสาขา และปรับปรุงสต็อก
37. **FIFO Costing, Reservation & Delivery:** คำนวณต้นทุนแบบ FIFO จองสต็อกตาม SO และติดตามการจัดส่งพัสดุ
38. **Blind Cycle Count:** แผนตรวจนับสต็อกประจำรอบแบบปิดยอดในระบบไม่ให้พนักงานนับเห็นก่อน
39. **FEFO / Expiry Date Picking:** ระบบแนะนำจุดหยิบสินค้าตามวันหมดอายุก่อน (First-Expired, First-Out)
40. **Wave / Batch Picking Optimization:** รวมใบสั่งขายหลายบิลให้พนักงานคลังเดินหยิบของรอบเดียวแล้วแยกแพ็ก
41. **Multi-Warehouse Replenishment Rules:** กฎเติมสินค้าอัตโนมัติจากคลังกลางไปยังคลังสาขาย่อยเมื่อยอดต่ำกว่าเกณฑ์

* **ฝ่ายบัญชีและการเงิน (`accounting-finance`) — 9 Features**
42. **General Ledger (GL) & Period Close:** ผังบัญชี สมุดรายวันบัญชีคู่ และระบบปิดงวดบัญชี
43. **AR, AP & Employee Advances:** ลูกหนี้-เจ้าหนี้ (พร้อมมัดจำ, CN/DN, Aging) และตั้งหนี้จ่ายคืนเงินเบิกพนักงานจาก `/core/expenses`
44. **Thai Tax & Fixed Assets Depreciation:** ภาษีซื้อ-ขาย (ภ.พ.30) หัก ณ ที่จ่าย (ภ.ง.ด.3/53 + 50 ทวิ) และคิดค่าเสื่อมราคาสินทรัพย์จาก Unified Asset Register
45. **Cross-Module Auto-Posting:** รับรายการจาก HR, Sales และ WMS มาลงบัญชีอัตโนมัติ (ทำงานเฉพาะเมื่อเปิดโมดูลบัญชี)
46. **Department & Project Budget Control Gate:** ตั้งงบรายแผนก/โปรเจกต์ และบล็อกหรือเตือนตอนเปิด PR/PO เกินงบ
47. **Multi-Company Consolidation & Elimination:** รวมงบการเงินบริษัทแม่-ลูก และตัดรายการซื้อขายระหว่างกันอัตโนมัติ
48. **Withholding Tax Auto-Match:** ระบบจับคู่กระทบยอดหนังสือรับรอง ภ.ง.ด. ที่ถูกหัก ณ ที่จ่ายฝั่งลูกหนี้
49. **Cost Center & Profit Center Allocation:** ปันส่วนค่าใช้จ่ายส่วนกลาง (เช่น ค่าไฟ ค่าเช่า) ลงแต่ละแผนกหรือสาขา
50. **Multi-Currency Revaluation:** ปรับปรุงกำไร-ขาดทุนจากอัตราแลกเปลี่ยนคงค้างตอนสิ้นงวดบัญชี

---

### โซนที่ 2: โครงสร้างพื้นฐานและคน (Foundation & Governance — 26 Features)

* **ฝ่ายบุคคลและเงินเดือน (`hr-payroll` — อิงฐาน `HrmSaas`) — 17 Features**
51. **Core HR & Org Structure:** ทะเบียนประวัติพนักงาน ผังองค์กร โครงสร้างตำแหน่งและระดับงาน
52. **Time Attendance & Roster Matrix:** ตารางกะงาน/เวร บันทึกเวลาเข้า-ออก คำนวณสาย ขาด ลา และ OT
53. **Payroll, Social Security & PND.1 Engine:** คำนวณเงินเดือน ประกันสังคม และภาษีเงินได้บุคคลธรรมดา
54. **Compensation & Bonus Structure:** บริหารโครงสร้างกระบอกเงินเดือน ค่าตำแหน่ง ปรับเงินเดือน และสูตรคำนวณโบนัส
55. **Welfare & Asset Loan Entitlement:** กำหนดสิทธิ์สวัสดิการและสิทธิ์ยืมอุปกรณ์บริษัทตามตำแหน่ง/อายุงาน
56. **Recruitment ATS (Applicant Tracking):** คัดกรองเรซูเม่ นัดสัมภาษณ์ บันทึก Scorecard และออกใบเสนอจ้างงาน (`/hrm/recruitment`)
57. **Onboarding & Offboarding Checklist:** ติดตามขั้นตอนรับพนักงานใหม่และทวงคืนอุปกรณ์/ปิดสิทธิ์ตอนลาออก
58. **Performance Management (KPI/OKR):** รอบประเมินผลงานประจำปี/ไตรมาส เทียบเป้า KPI และ OKR
59. **LMS & Training Management:** คอร์สอบรมภายใน บันทึกชั่วโมงฝึกอบรม และแจ้งเตือนใบรับรองหมดอายุ
60. **Employee Engagement Survey:** แบบสำรวจความพึงพอใจและสุขภาวะในองค์กรแบบไม่ระบุตัวตน
61. **Workforce & Headcount Planning:** วางแผนอัตรากำลังคนและงบประมาณรับคนเพิ่มรายแผนก
62. **Contingent & Outsource Management:** บริหารสัญญาจ้างฟรีแลนซ์ พนักงานรายวัน และเอาต์ซอร์ส
63. **Labor Relations & Disciplinary:** บันทึกตักเตือนทางวินัย การสอบสวน และข้อพิพาทแรงงาน
64. **Labor Law Compliance Tracker:** ตรวจสอบความสอดคล้องกฎหมายแรงงาน (เช่น สัดส่วนจ้างงานคนพิการ, วันหยุดขั้นต่ำ)
65. **Provident Fund (PVD) Engine:** คำนวณเงินสะสมพนักงานและเงินสมทบนายจ้างตามขั้นบันไดอายุงาน
66. **Employee Loan & Advance Deduction:** บริหารเงินกู้สวัสดิการพนักงานและหักผ่อนชำระรายงวดในสลิปเงินเดือน
67. **Bank Text File & e-Filing Export + 9-Box Talent Grid:** ส่งออกไฟล์โอนเงินเดือนธนาคาร ไฟล์ยื่นภาษี/สปส. และตาราง 9-Box วางตัวตายตัวแทน (Succession Plan)

* **ฝ่ายไอทีองค์กร (`it-admin`) — 5 Features**
68. **RBAC Matrix & Dynamic Permissions:** กำหนดสิทธิ์การเข้าถึงระดับหน้าจอ ปุ่ม และข้อมูลรายแผนก
69. **Document Numbering & Tenant Config:** ตั้งค่ารูปแบบเลขรันเอกสารอัตโนมัติ (เช่น `QT-2026-0001`) และนโยบายบริษัท
70. **IT Asset & Software License Helpdesk:** ดูแลอุปกรณ์ไอทีใน Unified Asset Register คุมวันหมดอายุ License และรับ Ticket แจ้งซ่อมจาก `/core/requests`
71. **Multi-Step Workflow & Escalation Builder:** เครื่องมือลากวางสายอนุมัติตามวงเงิน พร้อมตั้งกฎเด้งข้ามขั้นเมื่อค้างเกินเวลา
72. **Custom Report Builder & Bulk Data Importer:** หน้าจอสร้างรายงาน/Pivot พร้อมตั้งเวลาส่งอีเมล และตัวนำเข้าข้อมูล Excel/CSV แบบตรวจสอบความถูกต้อง

* **ฝ่ายตรวจสอบภายใน (`internal-audit`) — 4 Features**
73. **Immutable Audit Log:** บันทึกประวัติการสร้าง แก้ไข และลบข้อมูลทุกจุดแบบแก้ย้อนหลังไม่ได้ (ใคร ทำอะไร เมื่อไหร่ ค่าเก่า-ค่าใหม่ IP)
74. **Anomaly Detection Alerts:** แจ้งเตือนพฤติกรรมเสี่ยง (เช่น ขายต่ำกว่าทุน โอนเงินซ้ำ แก้ราคาหลังอนุมัติ)
75. **Segregation of Duties (SoD) Conflict Detector:** ตรวจจับและบล็อกคนที่มีสิทธิ์ขัดแย้งกัน (เช่น คนเปิดใบขอซื้อเป็นคนอนุมัติจ่ายเงินเอง)
76. **Continuous Control Monitoring & Stock Reconciliation:** ตรวจสอบยอดสต็อกจริงเทียบยอดบัญชีและกฎควบคุมภายในอัตโนมัติ

---

### โซนที่ 3: อุตสาหกรรมและฝ่ายสนับสนุน (Industry & Support — 32 Features)

* **ฝ่ายผลิต (`production-mrp`) — 8 Features**
77. **Bill of Materials (BOM):** สูตรการผลิตสินค้าและสัดส่วนวัตถุดิบหลัก-วัตถุดิบรอง
78. **Work Center & Routing:** ขั้นตอนการผลิต เวลาเดินเครื่องจักร และต้นทุนค่าแรงต่อหน่วย
79. **Material Requirements Planning (MRP):** คำนวณความต้องการวัตถุดิบอัตโนมัติจากยอดสั่งขายและสต็อกคงเหลือ
80. **Work Order & Shop Floor Tracking:** ใบสั่งผลิต เบิกวัตถุดิบเข้าไลน์ และบันทึกยอดผลิตเสร็จรายกะ
81. **Scrap & Yield Loss Tracking:** บันทึกของเสียระหว่างผลิตและคำนวณต้นทุนสูญเสียจริง
82. **Subcontracting / Outsource MRP:** ส่งวัตถุดิบไปจ้างโรงงานภายนอกผลิตและรับสินค้าสำเร็จรูปกลับเข้าคลัง
83. **Machine Capacity & Gantt Scheduling:** ตารางจัดคิวงานลงเครื่องจักรแบบ Gantt Chart ป้องกันโหลดงานชนกัน
84. **Product Lifecycle & BOM Versioning (PLM):** คุมเวอร์ชันสูตรการผลิต อนุมัติการแก้ไขแบบ (ECO) ก่อนส่งลงไลน์ผลิต

* **ฝ่ายการตลาด (`marketing`) — 3 Features**
85. **Campaign & Marketing ROI Tracker:** วางแผนแคมเปญ คุมงบโฆษณา และวัดผลตอบแทนเทียบยอดขายที่เกิดจริง
86. **Pricing & Promotion Engine:** ตั้งกฎโปรโมชัน ซื้อ 1 แถม 1 คูปอง และ Price List ส่งให้ฝ่ายขายและ POS
87. **Marketing Automation Drip Trigger:** ตั้งเงื่อนไขส่งอีเมลหรือแจ้งเตือนอัตโนมัติตามพฤติกรรมของ Lead

* **ฝ่ายคอนเทนต์และครีเอทีฟ (`content-creative`) — 4 Features**
88. **Creative Production Kanban Board:** บอร์ดติดตามคิวงานออกแบบ กราฟิก และตัดต่อวิดีโอ
89. **Digital Asset Management (DAM):** คลังเก็บไฟล์สื่อ ลิขสิทธิ์ภาพ/ฟอนต์ และประวัติการนำไปใช้งาน
90. **Freelance & Creator Payout:** บันทึกใบส่งมอบงานฟรีแลนซ์เชื่อมไปตั้งเบิกจ่ายกับบัญชีหรือ HR (`contingent`)
91. **Brand Asset Approval & Watermark Protection:** ระบบตรวจอนุมัติงานอาร์ตเวิร์กและใส่ลายน้ำอัตโนมัติก่อนส่งลูกค้า

* **ฝ่ายบริหารโครงการ (`pmo`) — 5 Features**
92. **Project WBS & Milestone Tracking:** แตกโครงสร้างงานย่อย (WBS) กำหนด Milestone และเส้นทางวิกฤต
93. **Project Budget & Cost Control:** คุมงบประมาณรายโปรเจกต์เทียบค่าใช้จ่ายจริงและใบสั่งซื้อ
94. **Team Timesheet & Billable Hours:** บันทึกชั่วโมงทำงานรายโปรเจกต์เพื่อคำนวณต้นทุนหรือเรียกเก็บเงินลูกค้า
95. **Real-Time Project P&L:** รายงานกำไร-ขาดทุนแยกรายโปรเจกต์แบบ Real-time
96. **Resource Capacity Heatmap:** แผนภาพแสดงภาระงานของพนักงานแต่ละคนข้ามทุกโปรเจกต์เพื่อเกลี่ยงาน

* **ฝ่ายบริการหลังการขาย (`customer-service`) — 5 Features**
97. **Omnichannel Support Ticketing:** รับแจ้งปัญหาลูกค้าจากอีเมล แชท และหน้าเว็บ พร้อมจัดลำดับความสำคัญ
98. **RMA & Warranty Claim Management:** จัดการใบรับคืนสินค้าเคลม ซ่อมบำรุง หรือเปลี่ยนตัวใหม่เชื่อมคลังและ QC
99. **Field Service & Technician Dispatch:** จัดตารางคิวช่างซ่อมนอกสถานที่และเบิกอะไหล่ติดรถ
100. **SLA Escalation & Auto-Routing Timer:** นับถอยหลังเวลาแก้ปัญหาตาม SLA และเด้งเตือนหัวหน้าทีมหากใกล้เกินกำหนด
101. **Warranty & Serial Number Tracking Portal:** ตรวจสอบประวัติการซ่อมและวันหมดอายุประกันจากเลข Serial สินค้า

* **ฝ่ายอาคารและยานพาหนะ (`facility-asset`) — 3 Features**
102. **Meeting Room & Company Vehicle Booking:** ระบบจองห้องประชุมและคิวรถบริษัทพร้อมเช็กตารางว่าง (รับคำขอจาก `/core/requests`)
103. **Preventive Maintenance (CMMS):** แผนบำรุงรักษาอาคาร เครื่องจักร และอุปกรณ์ตามรอบระยะเวลาหรือชั่วโมงใช้งานบน Unified Asset Register
104. **Fleet & Fuel Management:** บันทึกเลขไมล์ บัตรเติมน้ำมัน ค่าทางด่วน และรอบจัดส่งของรถขนส่งบริษัท

* **ฝ่ายกฎหมายและกำกับดูแล (`legal-compliance`) — 4 Features**
105. **Contract Repository & Expiry Alert:** คลังเก็บสัญญาลูกค้า/คู่ค้า พร้อมแจ้งเตือนล่วงหน้าก่อนหมดอายุ
106. **Corporate Licenses & Permits Tracker:** ทะเบียนใบอนุญาตประกอบกิจการและเอกสารราชการที่ต้องต่ออายุ
107. **PDPA Consent & Data Subject Request:** บันทึกความยินยอมข้อมูลส่วนบุคคลและคำขอใช้สิทธิ์ของเจ้าของข้อมูล
108. **Contract Redline & Data Anonymization:** เปรียบเทียบการแก้ไขร่างสัญญาแต่ละเวอร์ชัน และระบบลบ/อำพรางข้อมูลส่วนบุคคลอัตโนมัติเมื่อครบกำหนดจัดเก็บ

---

### โซนที่ 4: โครงสร้างกลางและส่วนขยาย (Platform, Quality & Scale — 14 Features)

* **ศูนย์บัญชาการเจ้าของระบบ (`platform-saas`) — 5 Features**
109. **Multi-Tenant & Company Onboarding:** สร้างบริษัทผู้เช่าใหม่ แยกข้อมูลด้วย PostgreSQL FORCE RLS
110. **Module Entitlement & Plan Switcher:** เปิด-ปิดโมดูลรายบริษัทเพื่อขายแยกหรือขายยกชุด
111. **Usage Quota & Automated SaaS Billing:** คุมโควตาจำนวนพนักงาน/พื้นที่เก็บไฟล์ ออกบิลค่าบริการ และระงับสิทธิ์เมื่อค้างชำระ
112. **Webhook & Public API Key Management:** ออก API Key และตั้งค่า Webhook ให้ลูกค้าเชื่อมระบบภายนอก
113. **Tenant Sandbox & Data Cloning:** โคลนข้อมูลบริษัทจำลองแยกออกมาให้ลูกค้าทดสอบก่อนใช้งานจริง

* **ห้องบัญชาการผู้บริหาร (`executive-bi`) — 4 Features**
114. **Real-Time P&L & Cash Runway Dashboard:** รวมรายได้ ต้นทุน FIFO ค่าแรง และเงินสดคงเหลือในหน้าจอเดียว
115. **Business Early Warning Radar:** จับคู่ลูกหนี้ค้างนานกับวงเงินขาย สต็อกจม (Dead Stock) และสัดส่วนค่าแรงต่อรายได้
116. **What-If Financial Simulator:** จำลองสถานการณ์ปรับราคาขาย ต้นทุน หรือรับคนเพิ่ม เพื่อดูผลกระทบต่อ Cash Runway
117. **Automated Executive Anomaly Digest:** สรุปความผิดปกติและตัวเลขสำคัญส่งตรงถึงผู้บริหารอัตโนมัติทุกเช้า

* **ฝ่ายควบคุมคุณภาพและความปลอดภัย (`quality-ehs`) — 3 Features**
118. **4-Gate Quality Control (Incoming, In-Process, Final, RMA):** ด่านตรวจคุณภาพตั้งแต่รับของเข้า ระหว่างผลิต ก่อนส่งขาย และรับของเคลม
119. **EHS Incident & Safety Investigation:** บันทึกอุบัติเหตุในสถานที่ทำงาน สอบสวนหาสาเหตุ และส่งต่อเคสเข้า HR
120. **CAPA (Corrective & Preventive Action) Tracking:** ติดตามการแก้ไขและป้องกันปัญหาคุณภาพซ้ำซากแบบครบวงจร

* **ส่วนขยายข้อมูลกลาง การเงิน ค้าปลีก และภาษี (`master-data`, `treasury-cash`, `pos-omnichannel`, `e-tax`) — 2 Features**
121. **Unified Master Data & Treasury Cash:** คู่ค้ากลางหักกลบหนี้ AR/AP, ทะเบียนทรัพย์สินกลาง 3 ฝ่าย, แปลงหน่วย UoM, พิกัดศุลกากร, กระทบยอด Bank Statement, เช็คล่วงหน้า (PDC) และเงินสดย่อย
122. **POS Omnichannel & Thai e-Tax Invoice:** หน้าจอขายหน้าร้าน (รองรับ Offline Sync), เชื่อมสต็อก Shopee/Lazada/TikTok และออกใบกำกับภาษีอิเล็กทรอนิกส์ XML / PDF/A-3 ตามมาตรฐาน ETDA

---

## 3. รายละเอียดเชิงลึกของฝ่ายที่เพิ่มใหม่และฟีเจอร์ข้ามแผนก (Deep-Dive Blueprint)

> ส่วนนี้เขียนรายละเอียดแบบ **End-to-End Scenario และ Business Rules** เพื่อใช้เป็นคู่มืออ้างอิงตอนออกแบบ Database Schema และ Flow การทำงานจริงของทุกฝ่ายที่เพิ่มเข้ามา

### 3.1 `platform-saas` — ศูนย์บัญชาการเจ้าของแพลตฟอร์ม (SaaS SuperAdmin & Entitlement Engine)
- **ทำไมต้องแยกออกจาก `it-admin`:** `it-admin` คือผู้ดูแลระบบของ "บริษัทลูกค้า" (Tenant) แต่ `platform-saas` คือพื้นที่ของเจ้าของผลิตภัณฑ์ StrataRise (ต่อยอดจาก `/platform` ใน `HrmSaas`) สำหรับบริหารลูกค้าหลายร้อยบริษัทพร้อมกัน
- **การทำงานของ Module Entitlement (หัวใจการแยกขายรายโมดูล):**
  - เมื่อมีบริษัทใหม่สมัครใช้งาน ระบบจะสร้าง Tenant และผูก **Subscription Plan** ที่ระบุรายการโมดูลที่เปิดใช้ได้ (เช่น แพ็กเกจ *HRM Starter* จะเปิดเฉพาะ `core` + `hr-payroll` ส่วนแพ็กเกจ *Enterprise ERP* จะเปิดครบทุกโซน)
  - ทุกครั้งที่พนักงานหรือแอดมินกดเข้าหน้าเว็บ หรือยิง API ของโมดูลใดก็ตาม Middleware ฝั่ง .NET และ `moduleEntitlementGuard` ฝั่ง Angular จะตรวจสิทธิ์จาก `TenantModuleEntitlement` ก่อนเป็นด่านแรก ถ้าบริษัทไม่ได้ซื้อโมดูลนั้น เมนูใน Sidebar จะไม่แสดง และ API จะตอบกลับ `403 Forbidden (Module Not Entitled)`
  - **Optional Cross-Module Hooks:** เมื่อเกิดเหตุการณ์ที่ปกติต้องคุยข้ามแผนก (เช่น HR กดปิดงวดเงินเดือนแล้วต้องส่งยอดลงบัญชี GL หรือ IT ยืนยันเครื่องว่างแล้วส่งให้ HR อนุมัติยืม) ระบบจะเช็ก Entitlement ของโมดูลปลายทางก่อนเสมอ ถ้าปลายทางเปิดใช้อยู่ -> ยิง Event เชื่อมอัตโนมัติบน DB เดียวกัน, ถ้าไม่ได้ซื้อโมดูลปลายทาง -> จบขั้นตอนในโมดูลต้นทางอย่างสมบูรณ์และเปิดปุ่ม Export Excel/CSV/PDF ให้ผู้ใช้ดาวน์โหลดไปทำต่อภายนอกได้โดยระบบไม่พัง
- **การคุมโควตาและบิลค่าบริการ:** จำกัดจำนวน Active Employees, พื้นที่เก็บเอกสารใน Vault/Storage (GB), แจ้งเตือนเมื่อใกล้เต็มโควตา, และออกใบแจ้งหนี้ค่าบริการแพลตฟอร์มรายเดือน/รายปีพร้อมระบบระงับชั่วคราว (Grace Period -> Read-Only -> Suspended) เมื่อค้างชำระ

### 3.2 `executive-bi` — ห้องบัญชาการผู้บริหารระดับสูง (CEO / CFO Workspace)
- **โจทย์ที่แก้:** ผู้บริหารระดับสูงไม่เปิดดูรายงานแยกทีละ 6 แผนก พวกเขาต้องการหน้าจอเดียวที่ดึงตัวเลขจริงจากทุกโมดูลมาวางเทียบกันแบบ Real-time เพื่อตัดสินใจเชิงกลยุทธ์ใน 30 วินาที
- **เรื่องราวการไหลของข้อมูลในหน้าจอเดียว:**
  1. **ภาพรวมกำไร-ขาดทุนและกระแสเงินสด (Real-time P&L & Cash Runway):** ดึงรายได้จากการขาย (`sales-crm` + `accounting-finance`), หักต้นทุนสินค้า FIFO ที่ตัดออกจากคลัง (`inventory-wms`), หักต้นทุนค่าแรงและสวัสดิการ (`hr-payroll`), และหักค่าใช้จ่ายแคมเปญ (`marketing`) เทียบกับเงินสดคงเหลือในบัญชีธนาคารและเช็คที่กำลังจะถึงกำหนด (`treasury-cash`) เพื่อคำนวณว่าบริษัทมี Cash Runway เหลือกี่เดือน
  2. **สัญญาณเตือนสุขภาพธุรกิจ (Early Warning Signals):**
     - **ลูกหนี้ค้างนาน vs วงเงินขาย:** จับคู่ยอด Aging AR ที่ค้างเกิน 60 วัน เทียบกับยอดขายใหม่ที่ฝ่ายขายกำลังเปิดดีลอยู่ เพื่อสั่งเบรกการปล่อยเครดิตเพิ่ม
     - **เงินจมในคลัง (Dead Stock & Overstock):** ชี้เป้า SKU ที่ไม่มีการเคลื่อนไหวเกิน 90 วัน พร้อมมูลค่าเงินที่จมอยู่ เพื่อให้ Marketing จัดแคมเปญลดราคาหรือระบายของ
     - **Payroll-to-Revenue Ratio:** เปรียบเทียบต้นทุนคนทั้งหมดกับรายได้ที่บริษัททำได้รายเดือน ช่วยเตือนผู้บริหารก่อนเปิดรับคนเพิ่มเกินกำลัง

### 3.3 `quality-ehs` — ฝ่ายควบคุมคุณภาพและความปลอดภัย (QA/QC & EHS)
- **ทำไมต้องแยกจากท้ายสายการผลิต:** ในบริษัทจริง QC ไม่ได้ตรวจแค่ตอนผลิตเสร็จ แต่ต้องยืนขวางอยู่ทุกจุดที่สินค้าเข้า-ออก และต้องดูแลความปลอดภัยของคนทำงาน (จป. / EHS) ควบคู่กัน
- **4 จุดตรวจจับในวงจรธุรกิจ (Quality Gates):**
  1. **Incoming QC (ด่านรับของเข้าจากจัดซื้อ):** เมื่อรถซัพพลายเออร์มาส่งของที่คลัง ของจะยังไม่เข้าสถานะ `Available` ให้ขายได้ทันที แต่จะถูกพักไว้ในโซน `Pending Inspection` เจ้าหน้าที่ QC จะเปิดใบตรวจเช็กตาม Checklist (เช่น สุ่มตรวจ 10%, วัดขนาด, ตรวจวันหมดอายุ) ถ้า **ผ่าน** สต็อกจะปลดล็อกเข้าคลังพร้อมขาย ถ้า **ไม่ผ่าน** ระบบจะสร้างใบส่งคืน (`Purchase Return`) เด้งกลับไปให้ฝ่ายจัดซื้อทำเรื่องเคลมหรือหักหนี้ซัพพลายเออร์ทันที
  2. **In-Process & Final QC (ด่านสายการผลิต):** ตรวจคุณภาพระหว่างผลิตและสินค้าสำเร็จรูปก่อนรับเข้าคลังขาย พร้อมบันทึกเหตุผลของเสีย (Scrap Reason Code) เพื่อคำนวณต้นทุนจริง
  3. **RMA Inspection (ด่านของเคลมจากลูกค้า):** เมื่อฝ่ายบริการหลังการขายรับของเคลมคืนมาจากลูกค้า QC ต้องเป็นคนชี้ขาดว่าของชิ้นนี้ "ซ่อมแล้วขายต่อได้ (Refurbish)", "คืนสต็อกปกติ" หรือ "ตัดทิ้งเป็นของเสีย (Write-off)" ก่อนส่งผลต่อตัวเลขบัญชี
  4. **EHS & Workplace Safety (ความปลอดภัยและอาชีวอนามัย):** บันทึกเหตุการณ์อุบัติเหตุในสถานที่ทำงาน/คลัง/โรงงาน, การสอบสวนหาสาเหตุ, บันทึกการอบรมความปลอดภัย (ส่งต่อประวัติไปเก็บใน `hr-payroll` -> `learning`), และเชื่อมโยงการลาป่วยจากอุบัติเหตุในงานเข้ากับ HR เพื่อยื่นเรื่องกองทุนเงินทดแทน

### 3.4 `master-data` & `treasury-cash` — โครงกระดูกข้อมูลกลางและการคุมเงินสด
- **`master-data` (Shared Kernel กลาง):**
  - **Unified Business Partner:** คู่ค้า 1 บริษัทเก็บไว้ที่ตารางกลางเดียว แล้วติด Flag ว่าบริษัทนี้เป็น `Customer`, `Vendor` หรือเป็นทั้งคู่ เวลาบริษัทเดียวกันซื้อของจากเราด้วยและขายวัตถุดิบให้เราด้วย บัญชีจะสามารถดึงยอดมาหักกลบหนี้ (Offset AR/AP) กันได้โดยข้อมูลไม่แตกเป็น 2 รหัส
  - **Unified Asset Register (แก้ปัญหาซ้ำซ้อน 3 แผนก):** ทรัพย์สินทุกชิ้นในบริษัท (Notebook, รถยนต์, เครื่องจักร, ห้องประชุม) มีทะเบียนกลางใบเดียว แยกด้วย `asset_type` (`IT`, `FACILITY`, `VEHICLE`, `MACHINERY`):
    - ฝ่าย **IT / Facility** ถือสิทธิ์อัปเดตสถานะกายภาพ (`Ready`, `In Use`, `Under Repair`, `Retired`) และตารางซ่อมบำรุง
    - ฝ่าย **HR** ถือสิทธิ์อนุมัติการยืมเป็นสวัสดิการพนักงานและผูกกับ Employee ID
    - ฝ่าย **Accounting** ถือสิทธิ์คำนวณค่าเสื่อมราคา (Depreciation) และ Book Value เพื่อปิดงบการเงิน
  - **UoM Conversion, Multi-Currency & Fiscal Period Lock:** แปลงหน่วยซื้อ-ขาย-เก็บ (ซื้อเข้าเป็นลัง 12 ชิ้น, ขายออกเป็นชิ้น), รองรับอัตราแลกเปลี่ยนเงินตราต่างประเทศ ณ วันที่เกิดรายการ, และระบบล็อกงวดบัญชีห้ามแผนกใดๆ ย้อนแก้เอกสารย้อนหลังงวดที่ปิดไปแล้ว
- **`treasury-cash` (การบริหารเงินสดและธนาคาร):**
  - นำเข้า Bank Statement เพื่อทำ **Bank Reconciliation** กระทบยอดเงินเข้า-ออกจริงเทียบกับสมุดบัญชี, จัดการ **เช็ครับ-เช็คจ่ายล่วงหน้า (PDC)** ที่นิยมใช้มากในธุรกิจไทย พร้อมแจ้งเตือนวันครบกำหนดขึ้นเงิน, คุมวงเงิน **เงินสดย่อย (Petty Cash)** ประจำสาขา, และคาดการณ์กระแสเงินสดรับ-จ่ายล่วงหน้า 30-90 วัน

### 3.5 `pos-omnichannel` & `e-tax` — ส่วนขยายค้าปลีกและภาษีอิเล็กทรอนิกส์ (Scale Phase)
- **`pos-omnichannel`:** หน้าจอขายหน้าร้าน (POS) ที่รองรับสแกนบาร์โค้ด, พักบิล, ปิดกะนับเงินสดส่งเข้า GL และตัวเชื่อมต่อ Marketplace (Shopee / Lazada / TikTok Shop) เพื่อดูดออเดอร์เข้ามาตัดสต็อกกลางแบบ Real-time ป้องกันขายเกินสต็อก
- **`e-tax`:** สร้างไฟล์ XML / PDF/A-3 สำหรับ **e-Tax Invoice & e-Receipt** ตามมาตรฐาน ETDA/กรมสรรพากร พร้อมระบบลงลายมือชื่อดิจิทัล (Digital Signature) และส่งให้ลูกค้าทางอีเมลอัตโนมัติ

### 3.6 เรื่องราวการทำงานของฟีเจอร์ข้ามแผนกที่เติมใหม่ (End-to-End Cross-Department Journeys)
1. **วงจรยืมอุปกรณ์สวัสดิการ (`IT -> HR -> Core`):**
   - ฝ่าย IT ซื้อ Notebook เข้ามาและลงทะเบียนใน Unified Asset Register -> ช่าง IT ตรวจเช็กเครื่องลงโปรแกรมมาตรฐานเสร็จแล้วกดเปลี่ยนสถานะเป็น `Ready for Welfare` -> พนักงานกดขอยืมผ่าน `/core/requests` -> คำขอวิ่งเข้า Inbox ของหัวหน้างาน (ถ้าตั้งเงื่อนไขไว้) และส่งต่อไปยังฝ่าย HR ใน `/hrm` เพื่อตรวจสิทธิ์ตามอายุงาน/ตำแหน่ง -> เมื่อ HR กดอนุมัติ สถานะเครื่องจะเปลี่ยนเป็น `Assigned` ผูกกับพนักงานคนนั้น, ฝั่ง IT ได้รับคิวส่งมอบเครื่องพร้อมเซ็นรับในระบบ, และหน้า `/core` ของพนักงานจะโชว์รายการ Notebook ที่ถือครองอยู่ทันที (พร้อมเชื่อมขั้นตอนทวงคืนอัตโนมัติในวัน Offboarding ถ้าพนักงานลาออก)
2. **วงจรเอกสารสำคัญแบบมีหลักฐานรับทราบ (`Account -> HR -> Core Vault`):**
   - ฝ่ายบัญชีสร้างเอกสารคำนวณเงินเดือนหรือหนังสือรับรองภาษีในระบบ -> ส่งเข้า Document Routing ไปยัง HR -> HR ตรวจความถูกต้องและกดอนุมัติส่งต่อ -> เอกสารเด้งเข้า `/core/vault` ของพนักงานคนนั้นพร้อม Notification -> พนักงานเปิดอ่านและกดปุ่ม **"รับทราบ / Acknowledge"** -> ระบบประทับ Timestamp, User ID และ IP ลงใน Immutable Log เพื่อใช้เป็นหลักฐานทางกฎหมายแรงงาน
3. **วงจรเบิกจ่ายพนักงานสู่บัญชีเจ้าหนี้ (`Core Expense -> Approval -> Accounting AP`):**
   - พนักงานถ่ายรูปใบเสร็จยื่นเบิกค่าเดินทางผ่าน `/core/expenses` -> ระบบวิ่งเข้า `/core/approvals` ของหัวหน้าแผนก -> เมื่ออนุมัติครบขั้น ยอดเงินจะถูกส่งไปสร้างรายการตั้งหนี้รอจ่ายใน `accounting-finance` (AP) อัตโนมัติ โดยบัญชีเลือกได้ว่าจะโอนจ่ายทันทีผ่านรอบจ่ายเงินหรือรวมไปจ่ายพร้อมเงินเดือนในงวดถัดไปโดยไม่ตกหล่น
4. **วงจรขายแบบมีมัดจำและใบลดหนี้ (`Public Quote -> Sales -> WMS -> Accounting`):**
   - เซลส์ส่งใบเสนอราคาผ่าน `/public/quotes/:token` -> ลูกค้ากดยืนยันและแนบสลิปโอนเงินมัดจำ 30% -> ฝ่ายบัญชีตรวจยอดเข้าธนาคารและกดรับเงินมัดจำ (บันทึกรายได้รอรับรู้) -> คลังสินค้าแพ็กของตัดสต็อกส่งให้ลูกค้า -> บัญชีออกใบแจ้งหนี้ยอดเต็มพร้อมหักลบเงินมัดจำ 30% อัตโนมัติ -> หากลูกค้าส่งคืนสินค้าบางส่วน QC ตรวจรับคืนเข้าคลัง -> เซลส์/บัญชีออก **ใบลดหนี้ (Credit Note)** เพื่อปรับลดยอดภาษีขายและยอดลูกหนี้ให้ตรงกันทั้งระบบ
5. **วงจรสั่งซื้ออัตโนมัติและส่งคืนของเสีย (`Inventory Min-Max -> Procurement -> QC -> AP`):**
   - เมื่อสินค้าในคลังถูกตัดสต็อกจนต่ำกว่าจุดสั่งซื้อซ้ำ (Reorder Point) ระบบ `inventory-wms` แจ้งเตือนและสร้างร่างใบขอซื้อ (Draft PR) -> ฝ่ายจัดซื้อกดส่ง `/public/rfq/:token` ให้ซัพพลายเออร์ 3 เจ้ากรอกราคาแข่งกัน -> เลือกเจ้าที่คุ้มสุดแล้วออก PO -> ของมาส่งเข้า Incoming QC -> หากพบล็อตเสีย 20% QC สั่งตีกลับ -> ระบบสร้าง **Purchase Return** ตัดยอดรับเข้าและออกใบลดหนี้ฝั่งเจ้าหนี้ (AP) เพื่อไม่ให้บัญชีจ่ายเงินเกินจำนวนของดีที่รับจริง

---

## 4. การตัดสินใจที่ยืนยันแล้ว (Confirmed Decisions)

- [x] **โครงสร้าง URL & Trust Zones:** ใช้ **3 Trust Zones** (`/public/*`, `/core/*`, `/<module>/*`) ด้วย **ASCII Kebab-Case** เท่านั้น ยกเลิก `/secondary/*` และ URL ภาษาไทย, ส่วนโดเมน/Subdomain ตอน Deploy จริงค่อยตัดสินใจตอนขึ้น Server (โค้ดใช้ Relative Path และ Environment Config)
- [x] **กลยุทธ์แยกขาย SaaS รายโมดูล:** ใช้ **Modular Monolith + `TenantModuleEntitlement`** ฝั่ง Backend และ **Monorepo Workspace** ฝั่ง Frontend พร้อม **Optional Cross-Module Hooks** เพื่อขายแยกเฉพาะโมดูล (เช่น HRM เดี่ยว) หรือขายครบชุดบน DB เดียวกันได้
- [x] **ระบบรับสมัครงาน:** แยก `/public/careers/:tenantSlug` + `/public/offers/:token` (คนนอก, Rate Limit + Turnstile + Object Storage + Signed URL) ออกจาก `/hrm/recruitment` (ATS หลังบ้านสำหรับ HR/หัวหน้างาน)
- [x] **ระบบเอกสารสำคัญใน `/core/vault`:** ใช้ **Document Routing + Vault + Read-Receipt/Acknowledge**
- [x] **ระบบจัดการนักศึกษาฝึกงาน (Internship Management — ต่อยอด `hr-payroll` + `/core` + `RBAC`):**
  - **ทะเบียนและผู้รับผิดชอบ:** แยกประเภท `INTERN` (รองรับฝึกงานทั่วไป `INTERNSHIP` และสหกิจ `CO_OP`), เก็บข้อมูลมหาวิทยาลัย, คณะ/สาขา, รหัสนักศึกษา, วันเริ่ม-วันสิ้นสุดฝึกงาน, หัวข้อโปรเจกต์, พี่เลี้ยงหลัก (`mentorEmployeeId`), หัวหน้าทีม (`teamLeadEmployeeId`, optional), และ **HR ประจำตัว (`hrOwnerEmployeeId`)**
  - **การลงเวลา การลา และเบี้ยเลี้ยง:** Reuse `/core/attendance` และ `/core/leaves` (ไม่ตัดโควตาลาพนักงานประจำ) และใช้ `hrm-payslips-panel` โหมด `DAILY` สำหรับเบี้ยเลี้ยงรายวัน (รองรับอัตรา `0` บาท และล็อกไม่หัก SSO / PVD)
  - **การประเมินผล (Mentor Evaluation):**
    - ย้ายหน้าประเมินผลไปอยู่ฝั่ง **`/core`** (เช่น `/core/interns`) เพื่อให้พี่เลี้ยงและหัวหน้าทีมประเมินเฉพาะน้องในความดูแล (`mentorEmployeeId` / `teamLeadEmployeeId`)
    - ฝั่ง **`/hrm/internships`** กำหนดหัวข้อ เกณฑ์ผ่าน และค่าน้ำหนักการประเมินเองได้ มี **HR ประจำตัว** คอยตรวจ/ยืนยัน/ตีกลับ และ HRM สามารถ Override ผลได้พร้อมบันทึกเหตุผลลง Audit Log
    - สถานะ: `ACTIVE` -> `PENDING_EVALUATION` -> `HR_REVIEW` -> `PASSED` / `FAILED`
  - **หน้าพิมพ์ใบรับรองผ่านฝึกงาน (Printable Certificate):** หน้า A4 (`@media print` / Save PDF) แสดงเลขที่เอกสาร (`CERT-INT-YYYY-NNNN`), โลโก้บริษัท, ชื่อ-นามสกุล, มหาวิทยาลัย/คณะ, ตำแหน่ง/แผนก, ช่วงวันที่และจำนวนวัน/ชั่วโมงจริง, สรุปผลงาน, ผู้ลงนาม, วันที่ออกเอกสาร และ Verification Code / QR — ล็อกให้ออกได้เฉพาะสถานะ **`PASSED`**, ทำ Snapshot ข้อมูลตอนออกครั้งแรก และเก็บ Audit Trail การออก/พิมพ์ซ้ำ
  - **สิทธิ์การเข้าถึง:** ใช้ **RBAC Matrix** ที่มีอยู่เป็นตัวคุมสิทธิ์ระดับหน้าจอ ปุ่ม และขอบเขตข้อมูล (เช่น `core.interns.evaluate`, `hrm.internships.manage`, `hrm.internships.config`, `hrm.internships.certificate.issue`)
  - **วันหมดอายุของบัญชี/ID (Account & Role Expiration):** บังคับรองรับ `AccessExpiresAt` (วันหมดอายุสิทธิ์) บน `User` / `UserRole` และวันสิ้นสุดสัญญา (`EndDate`) ของ `INTERN` / `HrmContingentWorker` เมื่อเลยกำหนดต้องบล็อก Login, Revoke `UserSession` ที่ค้างอยู่ และตัดสิทธิ์อัตโนมัติ (โดยไม่ลบประวัติย้อนหลัง)
- [x] **กลุ่มเป้าหมายและ Tech Stack:**
  - **Multi-Tenant SaaS** ด้วย Stack จาก `HrmSaas`: **ASP.NET Core (.NET 8/9+ Clean Architecture) + PostgreSQL 16+ (FORCE RLS) + Angular Standalone & Signals**
  - โครงสร้าง Monorepo (`frontend/`, `backend/`, `infra/`) และรายละเอียดโครงสร้างโฟลเดอร์ Frontend แยกเก็บไว้ใน [`01-frontend-architecture.md`](./01-frontend-architecture.md)
- [x] **CRM Scope & Anti-Bloat Requirements (เทียบเกณฑ์ Venio CRM B2B):**

#### ก. สิ่งที่มีอยู่แล้วใน StrataRise (Existing Baseline)

| ฟีเจอร์ / โมดูล | ตำแหน่งจริงใน StrataRise | สถานะปัจจุบัน |
| :--- | :--- | :--- |
| Leads & Deals Pipeline | `/sales/pipeline` (`ErpDealLead`) | มี Table + Board view, Health Score, Expected Value, Stage filter |
| ตั้งเป้าการขาย (Sales Targets) | `/sales/targets` (`ErpSalesTarget`) | เทียบ Quota vs Actual รายคน/ทีม และคำนวณ % ความสำเร็จ |
| เคสลูกค้า / Support / RMA | `/service/tickets`, `/service/rma-warranty`, `/service/dispatch` | มี Ticket, SLA Hours, Priority, Assignee, Serial Number ครบ |
| เบิกค่าใช้จ่าย | `/core/expenses` | ระบบเบิกจ่ายกลางใช้งานได้แล้ว |
| รายงานและวิเคราะห์ผล | `/executive/bi-dashboard` + KPI Band รายหน้า | มีโครง BI และสรุปยอดรวมหน้าโมดูล |
| แคมเปญและราคา | `/marketing/campaigns`, `/marketing/pricing` | เก็บ Budget, Revenue, คำนวณ ROI % และกฎราคา |
| Customer / Vendor Master (Backend) | `ErpBusinessPartner` | มี Entity แล้ว (`IsCustomer`, `CreditLimit`, `PaymentTermsDays`) |
| Cloud, Security & Integration | `/it/security`, `/platform/billing-api`, `IntegrationsController` | Multi-tenant, `FORCE RLS`, RBAC, AuditLog, API Keys และ Webhooks |

#### ข. สิ่งที่ขาดและต้องเติม (Missing Gaps)

| สิ่งที่ขาด | อาการจริงในโค้ดปัจจุบัน | ผลกระทบ |
| :--- | :--- | :--- |
| หน้าจัดการลูกค้า `/sales/customers` | มี Entity `ErpBusinessPartner` แต่ไม่มีหน้า UI ฝั่ง Sales | เซลส์ดูประวัติลูกค้า วงเงินเครดิต และผู้ติดต่อรวมที่เดียวไม่ได้ |
| Contact Persons (ผู้ติดต่อฝั่งลูกค้า) | ยังไม่มีตารางเก็บรายชื่อผู้ติดต่อภายใต้บริษัทลูกค้า | B2B มีหลายผู้มีอำนาจตัดสินใจต่อบริษัท เก็บข้อมูลไม่ครบ |
| การผูก FK ลูกค้าข้ามตาราง | `ErpDealLead` และ `ErpSalesDocument` เก็บ `CustomerName` เป็น string ลอยๆ | ชื่อสะกดต่างกันนิดเดียว รายงานยอดขายและประวัติลูกค้าแตก |
| Activity Timeline กลาง | ยังไม่มีตารางเก็บ Call / Meeting / Visit / Note / Task | ตามไม่ได้ว่าคุยอะไรล่าสุด และเสียประวัติเมื่อเซลส์ลาออก |
| Quotation Line Items & PDF | `ErpSalesDocument` เก็บแค่ยอดรวม (`TotalAmount`, `DepositAmount`) | ออกใบเสนอราคาจริงแบบมีรายการสินค้า ส่วนลด VAT และส่ง PDF ยังไม่ได้ |
| Conversion Flow อัตโนมัติ | ยังไม่เชื่อม `Deal -> Quotation -> Sales Order -> AR Invoice` | พนักงานต้องกรอกข้อมูลซ้ำหลายรอบ |
| Board Drag-and-Drop & Loss Reason | `/sales/pipeline` สลับสเตจผ่าน Edit Drawer และยังไม่มีเหตุผลที่แพ้ดีล | UX ช้าลง และวิเคราะห์สาเหตุการแพ้ดีลไม่ได้ |
| Visit Plan / บันทึกเข้าพบลูกค้า | มีแค่ `/core/calendar` ทั่วไป ยังไม่มี Event ประเภทเข้าพบลูกค้า | ทีมเซลส์ออกหน้างานบันทึกนัดหมายและสรุปผลหลังพบไม่สะดวก |

#### ค. สิ่งที่ไม่นำเข้า / Out of Scope (Anti-Bloat Guardrails)

| ฟีเจอร์จาก Venio | เหตุผลที่ไม่ทำเองใน StrataRise | ทางออกที่สะอาดกว่า |
| :--- | :--- | :--- |
| จัดการ Chat ไว้ที่เดียว (Omnichannel Chat) | คนละโดเมนกับ ERP ต้องแบก WebSocket, Meta/LINE webhook, rate limit, ไฟล์รูปมหาศาล พา Core DB และเสถียรภาพระบบร่วง | ต่อ Webhook กับ LINE OA / Chatwoot / Respond.io แทน |
| Sales Page / Landing Page Builder | กลายเป็นโปรเจกต์ CMS เต็มตัว เพิ่มงานดูแล SEO, CDN และช่องโหว่ XSS โดยไม่ช่วยแกน ERP | เปิด API / Webhook เดียวให้ฟอร์มเว็บภายนอกยิง Lead เข้ามา |
| Marketing Suite เต็มรูปแบบ (Broadcast / Drip) | กิน Queue/Worker, เสี่ยงโดเมนอีเมลติด Blacklist และเปลืองค่า infra | เก็บแค่ `Campaign Code -> Attributed Revenue -> ROI` |
| AI Sales Assistant (ระยะนี้) | หากข้อมูลยังเป็น string ลอยๆ และไม่มี Timeline ยัด LLM ไปจะได้คำตอบมั่วและเปลืองค่า API | ทำ Data Model ให้สะอาดและมี Timeline ก่อนค่อยพิจารณา |

#### ง. ลำดับแผนเสริมสำหรับ StrataRise (Prioritized Enhancements)

| ลำดับ | สิ่งที่ควรเสริม | รายละเอียดการทำ | ทำไมคุ้มกว่า CRM เดี่ยว |
| :--- | :--- | :--- | :--- |
| 1 | `/crm/customers` + Contact Persons + FK | เพิ่มหน้า CRM ลูกค้า ผูก `partnerId` เข้ากับ `ErpDealLead` และ `ErpSalesDocument` | ทำให้ข้อมูลลูกค้าเป็น Single Source of Truth ทั้ง Sales และ Accounting |
| 2 | Activity Timeline (`crm_activities`) | ตารางกลางเก็บ Call / Meeting / Visit / Note / Task ผูกได้กับ `partnerId`, `dealId`, `ticketId` | ใช้ร่วมกันได้ทั้งทีมเซลส์และทีม Support |
| 3 | Quotation Line Items + PDF + Auto Convert | ดึงสินค้าจาก `/inventory/sku`, คำนวณส่วนลด/VAT, Export PDF และกด Convert จาก `WON Deal -> Quotation -> SO -> AR` | ปิด Flow ขายจนถึงบัญชีและตัดสต็อกในระบบเดียว |
| 4 | ผูก Expense Claim กับ `dealId` / `partnerId` | เพิ่มฟิลด์อ้างอิงดีล/ลูกค้าใน `/core/expenses` เดิม | เห็นกำไรจริงหลังหักค่าเดินทางและค่าเลี้ยงรับรองลูกค้า จุดนี้ ERP ชนะ CRM เดี่ยว |
| 5 | Visit Plan เบาๆ บน `/core/calendar` | เพิ่ม Event ประเภท `CUSTOMER_VISIT` พร้อมบันทึกผลเข้าพบและแนบรูป/โลเคชัน | ไม่ต้องสร้างแอปแยก ตอบโจทย์ทีมเซลส์ภาคสนามได้ทันที |

#### จ. มาตรฐาน Frontend Routes (`crm/*`) & Redirect Compatibility

- **Frontend Routes (เปลี่ยนจาก `sales/*` เป็น `crm/*`):**
  - `/crm/customers` — ทะเบียนลูกค้า B2B (`ErpBusinessPartner`)
  - `/crm/customers/:id` — รายละเอียดลูกค้า + Contact Persons + Activity Timeline
  - `/crm/pipeline` — Deals & Leads (Table / Board)
  - `/crm/pipeline/:id` — รายละเอียดดีล + Activity Timeline + Convert Quote
  - `/crm/quotations` — ใบเสนอราคา
  - `/crm/quotations/:id` — รายละเอียดใบเสนอราคา + Line Items + PDF
  - `/crm/orders` — ใบสั่งขาย (SO)
  - `/crm/targets` — เป้าหมายการขาย & Quota
- **Backward-Compatible Redirects:** คง route เดิม `sales/pipeline`, `sales/quotations`, `sales/orders`, `sales/targets` แบบ `redirectTo` ไปยัง `/crm/*` เพื่อกันลิงก์เก่าเสีย
- **Backend API & Permission:** คง REST API ใต้ `/api/v1/erp/*` (`partners`, `deals`, `sales-docs`, `sales-targets`, และเพิ่ม `partners/{id}/contacts`, `activities`, `sales-docs/{id}/items`, `sales-docs/{id}/convert`, `sales-docs/{id}/pdf`, `deals/{id}/convert-to-quote`) และใช้ permission `sales.manage` เดิมไม่ต้องรื้อ Backend

### 4.4 ข้อกำหนดเพิ่มแผนก & Role: Marketing และ Business Analyst (BA)

> **ที่มา:** อ้างอิงโครงสร้างทีมจริงจาก **Khaojai IT (บริษัท เข้าใจ ไอที จำกัด)** เพื่อเติมแผนก/Role ที่ยังขาดใน StrataRise โดยยึดหลัก **Zero-Bloat** (ต่อยอดจากโมดูลที่มีอยู่แล้ว ไม่สร้าง Workspace ใหม่ถ้ายังไม่จำเป็น)

#### ก. โครงสร้างแผนก, Role และสิทธิ์ (RBAC Mapping)

| แผนก (Department) | Role Code / Name | Permission ที่ได้รับ (Least Privilege) | Workspace ที่เข้าใช้งานได้ |
| :--- | :--- | :--- | :--- |
| **`Marketing`** (การตลาด) | `MARKETING` (`Marketing`) | `core.*` (พื้นฐานพนักงาน), `marketing.manage`, `creative.manage`, `sales.manage` *(เชื่อมแคมเปญกับ Leads/Pipeline)* | `/core/*`, `/marketing/*` (`campaigns`, `pricing`), `/creative/*` (`board`, `dam`), `/crm/*` |
| **`Business Analysis`** (วิเคราะห์ธุรกิจ) | `BA` (`Business Analyst`) | `core.*` (พื้นฐานพนักงาน), `pmo.manage`, `executive.view`, `sales.manage` *(เก็บ Requirement และวิเคราะห์เป้าธุรกิจ)* | `/core/*`, `/pmo/*` (`projects`, `resources`), `/executive/bi-dashboard`, `/crm/*` |

*(หมายเหตุ: ไม่แจกสิทธิ์ `admin`, `platform.*`, หรือ `it.rbac.manage` ให้ทั้ง 2 Role)*

#### ข. ขอบเขตข้อมูล Demo Seed (Idempotent)

| รหัสพนักงาน | อีเมล | ตำแหน่ง | แผนก | สายบังคับบัญชา | Role |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `EMP-0012` | `marketing.lead@stratarise.local` | Marketing Manager | `Marketing` | ขึ้นตรง `EMP-0001` (CEO) | `MARKETING` |
| `EMP-0013` | `marketing@stratarise.local` | Content & Campaign Specialist | `Marketing` | ขึ้นตรง `EMP-0012` | `MARKETING` |
| `EMP-0014` | `ba.lead@stratarise.local` | Lead Business Analyst | `Business Analysis` | ขึ้นตรง `EMP-0001` (CEO) | `BA` |
| `EMP-0015` | `ba@stratarise.local` | Business Analyst | `Business Analysis` | ขึ้นตรง `EMP-0014` | `BA` |

#### ค. ขอบเขตงาน (Scope) & Out-of-Scope รอบแรก

- **In Scope (เฟส 1 — เติมทีมและสิทธิ์จริง):**
  - เพิ่ม Role `MARKETING` และ `BA` พร้อมผูก `RolePermission` ใน `Slice0DatabaseSeeder.cs`
  - เพิ่ม `EmployeeProfiles`, `Users`, `UserRoles`, `UserPreferences` 4 คน และตัวอย่าง `CoreWorkTasks` ข้ามแผนก 2 รายการใน `Slice1CoreSeeder.cs`
  - ตรวจสอบการแสดงผลบน `/core/directory` (My Team / Org Chart) และการกรองเมนู Sidebar ตามสิทธิ์จริง
  - Rebuild & Restart `stratarise-api` และทดสอบ Login จริงทั้ง 2 Role
- **Out of Scope (ตัดไว้เฟสถัดไป):**
  - ยังไม่สร้าง Workspace แยกเฉพาะ `BA` (ใช้ `/pmo/*` และ `/executive/bi-dashboard` ร่วมกันก่อน หากจำเป็นค่อยเพิ่มแท็บ `Requirements / Spec` ใน `/pmo/projects`)
  - ยังไม่ทำ Marketing Automation Drip / Broadcast Email เต็มรูปแบบ (คงขอบเขตตามข้อ 4.3 ค.)

#### ง. คำถามเปิด (Open Decision)

- [ ] **Role `SALES`:** จะเพิ่ม Role `SALES` และบัญชีพนักงานขายพร้อมกันในรอบเดียวกับ `MARKETING` และ `BA` หรือแยกทำทีหลัง?

## 5. คำถามที่เหลือสำหรับ Plan 01 (Next Step)

- [ ] **ลำดับเฟส MVP (Phase 1):** จะขึ้นโครง `Platform Core + /core + /hrm` (ต่อยอดจาก `HrmSaas` ให้สมบูรณ์เป็นชุดแรกพร้อมขาย) แล้วค่อยต่อ `master-data + accounting + inventory + sales` หรือขึ้นพร้อมกัน?
