# StrataRise — Next Steps (Cross-Module Queue)

> **Purpose:** รวมรายการงาน **Cross-Module** ของ **HRM / Core** ที่ควรรอทำพร้อมโมดูลแผนกอื่น เพื่อไม่ให้แก้ Contract, ผังบัญชี, หรือ Engine กลางซ้ำหลายรอบ  
> **Created:** `2026-12-25`

---

## Accounting (`accounting`)

| งานที่รอทำ | ฝั่งต้นทาง (HRM / Core) | ฝั่งปลายทางที่ต้องทำพร้อมกัน | สิ่งที่ต้องตกลง / Contract ร่วม | สถานะ |
| :--- | :--- | :--- | :--- | :--- |
| Auto-post GL หลัง Finalize งวดเงินเดือน | `/hrm/payroll` (`HrmPayrollRun`, `HrmPayslipRepository`) | `/accounting/gl` | ผังบัญชี (เงินเดือน, ภาษีหัก ณ ที่จ่าย, สปส., PVD, เจ้าหนี้ค่าจ้าง) และโครงสร้าง Journal Voucher (JV) ชุดเดียว | `Pending` |
| เชื่อมใบเบิกพนักงานไปตั้งหนี้เจ้าหนี้อัตโนมัติ | `/core/expenses` | `/accounting/ar-ap` | การสร้าง AP entry เมื่อใบเบิกอนุมัติครบขั้น และตัวเลือกจ่ายทันที vs รวมเข้า payroll งวดถัดไป | `Pending` |
| ไฟล์นำส่ง Bank / ภ.ง.ด.1 / สปส.1-10 แบบ Text/XML ตามสเปกจริง | `/hrm/payroll` (Export tab) | `/accounting/tax-assets` | รอบปิดงวดภาษี, เลขประจำตัวผู้เสียภาษีของนิติบุคคล และโครงสร้างไฟล์นำส่งกรมสรรพากร/สปส./ธนาคาร | `Pending` |

---

## Procurement & Workflow (`procurement` + `it/workflows-reports`)

| งานที่รอทำ | ฝั่งต้นทาง (HRM / Core) | ฝั่งปลายทางที่ต้องทำพร้อมกัน | สิ่งที่ต้องตกลง / Contract ร่วม | สถานะ |
| :--- | :--- | :--- | :--- | :--- |
| รวมคิวอนุมัติทุกประเภท + Delegation จากหน้าเดียว | `/core/approvals`, `/hrm/approvals` | `/procurement/rfq`, `/accounting/*`, `/it/workflows-reports` | Unified Approval Inbox contract (Leave/OT + Expenses + PR + PO) และ Delegation rule กลาง | `Pending` |

---

## IT Admin & Bulk Engine (`it/workflows-reports`)

| งานที่รอทำ | ฝั่งต้นทาง (HRM / Core) | ฝั่งปลายทางที่ต้องทำพร้อมกัน | สิ่งที่ต้องตกลง / Contract ร่วม | สถานะ |
| :--- | :--- | :--- | :--- | :--- |
| Bulk Import CSV/XLSX เฉพาะ HRM (พนักงาน/เวลา/เงินเดือน) | `/hrm/employees`, `/hrm/payroll` | `/it/workflows-reports` (Bulk Importer) | ใช้ Validation & Import Engine ตัวกลางเดียวกัน แสดง error รายแถวก่อน commit ลง DB | `Pending` |

---

## Auth & Security (`auth` + `it/security`)

| งานที่รอทำ | ฝั่งต้นทาง (HRM / Core) | ฝั่งปลายทางที่ต้องทำพร้อมกัน | สิ่งที่ต้องตกลง / Contract ร่วม | สถานะ |
| :--- | :--- | :--- | :--- | :--- |
| 2FA / TOTP และยกเลิก Active Sessions | `/core/settings` | `/auth/login`, `/it/security` | ใช้ TOTP challenge, recovery codes และ session revoke endpoint ชุดเดียวทั้งระบบ | `Pending` |

---

## หมายเหตุการจัดลำดับ

- งานกลุ่ม **Quick Wins** และ **HRM ทำเดี่ยวได้** (แก้ hardcode ชื่อบริษัทใบ 50 ทวิ, อัปเดต `plan/12-module-function-spec.md`, background job กวาดสถานะเด็กฝึกงานครบ `EndDate`, หักสาย/ขาด/LWP, ลดหย่อนภาษีรายคน, `/public/careers/:tenantSlug`, `/public/offers/:token`) ไม่ต้องรอบล็อกในไฟล์นี้ สามารถทำได้ทันที
