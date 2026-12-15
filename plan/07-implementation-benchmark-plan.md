# 07. Project Log & Error Prevention Plan (`StrataRise`)

> **Reference:** [07-implementation-benchmark-rules.md](file:///D:/DevProject/Project/gemini%20skill/fullstack-blueprint-skill/references/07-implementation-benchmark-rules.md)  
> **Single Source of Truth:** Root `log.md` และ Root `error.md` (ห้ามสร้างไฟล์ Log แยกย่อยตามโฟลเดอร์)

---

## 1. กติกาการบันทึก `log.md` (Project Work Log)

- **ตำแหน่งไฟล์:** `d:\DevProject\Project\StrataRise\log.md`
- **รูปแบบ:** **Newest First** (แทรกใต้ `<!-- LOG_ENTRIES_START -->` ทันที) และ **Append-Only** (ห้ามลบของเก่า)
- **ครอบคลุมทุกเทิร์น:**
  - **รอบแก้โค้ด / สถาปัตยกรรม:** ระบุไฟล์/Method ที่สร้างหรือแก้, สถานะ Backend/DB, เหตุผล/Trade-off และผลรัน Build/Test จริงหลังแก้ครั้งสุดท้าย + แสดงตารางสรุป 5 คอลัมน์ปิดท้ายคำตอบในแชท
  - **รอบถาม-ตอบ / วางแผน (Read-only / Documentation):** สรุปสิ่งที่ถามและคำตอบ/เอกสารที่ทำ และใส่ `N/A (Read-only)` หรือ `N/A (Documentation)` ในช่องผลตรวจ
- **Secret Hygiene:** ห้ามบันทึก Password, JWT, API Key, PII หรือ Connection String ดิบลง `log.md` (Mask เป็น `***`)

---

## 2. กติกาการวิเคราะห์และบันทึก `error.md` (Error Prevention Log)

- **ตำแหน่งไฟล์:** `d:\DevProject\Project\StrataRise\error.md`
- **ขั้นตอนบังคับเมื่อเกิด Error (Build / Test / Migration / Runtime / Config):**
  1. **Root Cause Analysis:** วิเคราะห์หาสาเหตุที่แท้จริงก่อน (ห้ามแปะ Error ดิบเฉยๆ)
  2. **Fix & Verify:** แก้ไขและรันคำสั่งตรวจซ้ำจนผ่านจริง
  3. **Log to `error.md`:** บันทึกใต้ `<!-- ERROR_ENTRIES_START -->` (Newest First, Append-Only) พร้อมระบุ:
     - จุดที่เกิด (`Location`)
     - อาการ / ข้อความ Error แบบกระชับ (Redact secrets เป็น `***`)
     - วิเคราะห์สาเหตุ (`Root Cause`)
     - วิธีแก้ (`Resolution`)
     - **แนวทางเลี่ยงในครั้งหน้า (`Prevention Rule`)**
- **Pre-Check:** ก่อนเริ่มแก้งานใหญ่หรือเมื่อเจอ Error ที่มีอาการคล้ายเดิม ให้เปิดอ่าน `error.md` ก่อนเพื่อเลี่ยงการเหยียบหลุมซ้ำ
