# 11. Comprehensive Frontend Audit Plan (`StrataRise`)

> **Reference:** [09-frontend-audit-rules.md](file:///C:/Users/suppapol/.gemini/config/rules/09-frontend-audit-rules.md) (Global Rule สร้าง `2026-12-22`) · [SKILL.md](file:///C:/Users/suppapol/.gemini/config/skills/frontend-audit/SKILL.md) (`frontend-audit` 11 Phases)  
> **Source Gist:** `https://gist.github.com/ohmiler/a1695c7dfdfe5bba2019b0ee8794f129`  
> **Report Output:** [FRONTEND-AUDIT.md](file:///D:/DevProject/Project/StrataRise/FRONTEND-AUDIT.md)  
> **Note on File Numbering:** ใช้หมายเลข `11-` เพื่อไม่ชนกับ [09-database-schema-and-rls-plan.md](file:///D:/DevProject/Project/StrataRise/plan/09-database-schema-and-rls-plan.md)

---

## 1. กฎเหล็กของการ Audit (`Non-Negotiable Rules`)

1. **Strict Read-Only Audit:** ห้ามแก้ไขซอร์สโค้ดของแอปพลิเคชัน (`frontend/src/*`) ระหว่างรอบ Audit
2. **Zero Fabricated Evidence:** ห้ามแต่ง File Path, Line Number, Screenshot, Performance Metric หรือคะแนนของหมวดที่ยังไม่ได้ทดสอบจริง — ให้ใส่ **`Not Evaluated`** และระบุ **Evaluated Coverage** ให้ชัด
3. **Runtime + Source Inspection (10 Viewports):** เมื่อมีหน้าจอจริงแล้ว ต้องตรวจทั้งซอร์สโค้ดและเปิด Browser จริงครบ 10 Viewports (`320×568`, `375×812`, `390×844`, `430×932`, `768×1024`, `1024×768`, `1280×800`, `1440×900`, `1920×1080`, `2560×1440`), `200%` zoom, `prefers-reduced-motion`, Light/Dark mode, และ Touch Device
4. **Thai Typography & WCAG 2.2 AA:** ตรวจสระ/วรรณยุกต์ภาษาไทยไม่ขาด/ไม่ชนบรรทัด, การตัดคำ, ความเข้ากันของ `Inter` + `Anuphan`, Focus Ring (`--border-focus`), Contrast, และ `<html lang>`
5. **Respect Brand & Requirements:** ยึด Monochrome Override ของ `StrataRise`, Zero Badge, Zero Directional Accent Border และแยก **Defects** ออกจาก **Optional Creative Enhancements** ชัดเจน

---

## 2. ระดับความรุนแรงและโครงสร้าง Finding

- **P0 — Critical:** บล็อก User Journey สำคัญ หรือพังระดับ Production
- **P1 — High:** กระทบ Usability, Accessibility, Functionality หรือ Performance อย่างมีนัยสำคัญ
- **P2 — Medium:** สร้างแรงเสียดทาน ความไม่สม่ำเสมอ หรือปัญหาการดูแลรักษาระยะยาว
- **P3 — Low:** ข้อบกพร่องด้านภาพหรือจุดขัดเกลาเล็กน้อย

ทุก Finding ต้องมีฟิลด์ครบ: `ID`, `Severity`, `Category`, `Location`, `Viewport`, `File:Line`, `Evidence`, `Observed behavior`, `Expected behavior`, `Steps to reproduce`, `User impact`, `Root cause`, `Recommended fix`, `Estimated effort`, `Acceptance criteria`, `Confidence`

---

## 3. ไฟล์รายงานและรูปแบบตารางสรุปคะแนนในแชท (100 Points)

- **Report File:** `d:\DevProject\Project\StrataRise\FRONTEND-AUDIT.md` (ครบ 25 หัวข้อตาม `frontend-audit` skill)
- **Screenshots:** `frontend-audit/screenshots/` · **Artifacts:** `frontend-audit/reports/`

### รูปแบบตารางบังคับท้ายคำตอบในแชททุกครั้งที่รัน Audit

| หมวดคะแนน | น้ำหนัก | คะแนนที่ได้ | สัดส่วน |
| :--- | :---: | :---: | :---: |
| Visual Design | 15 | ... | ...% |
| Typography and Spacing | 10 | ... | ...% |
| UX and Navigation | 10 | ... | ...% |
| Responsive Design | 10 | ... | ...% |
| Accessibility (WCAG 2.2 AA) | 10 | ... | ...% |
| Functional Correctness | 10 | ... | ...% |
| Performance (Lab + Bundle) | 10 | ... | ...% |
| Code Quality and Architecture | 10 | ... | ...% |
| Design System Consistency | 5 | ... | ...% |
| Motion and Interaction | 5 | ... | ...% |
| SEO and Reliability | 5 | ... | ...% |
| **รวม** | **100** | **...** | **...%** |

*(หากหมวดใดยังไม่มีหน้าจอหรือยังทดสอบไม่ได้จริง ให้ใส่ `Not Evaluated` / `—` และรวมเฉพาะคะแนนส่วนที่ตรวจได้จริง พร้อมระบุ Evaluated Coverage)*

---

## 4. สถานะปัจจุบันใน `StrataRise`

- รอบ Pre-Slice 0 (`2026-12-22`): บันทึกไว้ที่ [FRONTEND-AUDIT.md](file:///D:/DevProject/Project/StrataRise/FRONTEND-AUDIT.md) — พบ **11 Findings** (`FE-001`–`FE-011`, `2× P0`, `3× P1`, `5× P2`, `1× P3`) และคะแนนฐาน `27.0 / 40.0` (`67.5%` Evaluated Coverage)
- **รอบถัดไปที่ต้องรัน:** หลังปิด **Frontend Slice 0** (`/auth/login`, `/auth/select-company`, `AppShellComponent`, `/platform/tenants`, `/platform/billing-api`) ให้รัน **Runtime Audit 10 Viewports + Light/Dark + Touch + Screenshot** เพื่อปิดหมวด `Not Evaluated` ทั้งหมด
