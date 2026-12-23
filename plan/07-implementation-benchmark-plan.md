# 07. Project Log & Error Prevention Plan (`StrataRise`)

> **Reference:** [07-implementation-benchmark-rules.md](file:///C:/Users/suppapol/.gemini/config/rules/07-implementation-benchmark-rules.md) (Global Rule อัปเดต `2026-12-16`)  
> **Central Log Registry:** [log-registry.md](file:///C:/Users/suppapol/.gemini/config/log-registry.md)  
> **Single Source of Truth:** Root `log.md` และ Root `error.md` (ห้ามสร้างไฟล์ Log แยกย่อยตามโฟลเดอร์)

---

## 1. กติกาการบันทึก `log.md` (Project Work Log)

- **ตำแหน่งไฟล์:** `d:\DevProject\Project\StrataRise\log.md`
- **ตารางกลางใน Root `log.md`:** ส่วนบนของไฟล์ต้องมีตาราง `## Registered Log Files` ระบุ Path ของ `log.md` และ `error.md` ทั้งหมดในโปรเจกต์ เพื่อเป็นจุดอ้างอิงกลางสำหรับ Reset หลัง `git push`
- **รูปแบบ:** **Newest First** (แทรกใต้ `<!-- LOG_ENTRIES_START -->` ทันที) และ **Append-Only ระหว่างรอบพัฒนา** (ห้ามลบของเก่าก่อน `git push`)
- **ครอบคลุมทุกเทิร์น:**
  - **รอบแก้โค้ด / สถาปัตยกรรม:** ระบุไฟล์/Method ที่สร้างหรือแก้, สถานะ Backend/DB, เหตุผล/Trade-off และผลรัน Build/Test จริงหลังแก้ครั้งสุดท้าย (**ห้าม** มโน PASS โดยไม่ได้รัน) + **แสดงตารางสรุป 5 คอลัมน์ปิดท้ายคำตอบในแชท**
  - **รอบถาม-ตอบ / วางแผน (Read-only / Documentation):** สรุปสิ่งที่ถามและคำตอบ/เอกสารที่ทำ และใส่ `N/A (Read-only)` หรือ `N/A (Documentation)` ในช่องผลตรวจ
- **Secret Hygiene:** ห้ามบันทึก Password, JWT, API Key, PII หรือ Connection String ดิบลง `log.md` (Mask เป็น `***`)

---

## 2. Central Log Registry & Post-Push Log Reset

1. **ลงทะเบียนทุกไฟล์ Log:** เมื่อสร้างหรือแก้ไข `log.md` / `error.md` ให้ยืนยันว่ามีรายชื่ออยู่ใน:
   - ตาราง `## Registered Log Files` ใน Root `d:\DevProject\Project\StrataRise\log.md`
   - ตารางกลาง [C:\Users\suppapol\.gemini\config\log-registry.md](file:///C:/Users/suppapol/.gemini/config/log-registry.md)
2. **Trigger การ Reset:** ทันทีที่รัน `git push` สำเร็จ (ถือว่าประวัติงานรอบนั้นถูกเก็บใน Git History แล้ว)
3. **ขั้นตอน Reset หลัง `git push`:**
   - เปิดอ่าน `log-registry.md` และตาราง `Registered Log Files` ใน Root `log.md`
   - *(ทางเลือก)* หากใน `error.md` มี Prevention Rule สำคัญที่ต้องระวังซ้ำ ให้ย้ายไปสรุปไว้ใน `AGENTS.md` ก่อนล้าง
   - ล้างรายการเก่าใต้ `<!-- LOG_ENTRIES_START -->` และ `<!-- ERROR_ENTRIES_START -->` ในทุกไฟล์ที่ลงทะเบียน โดยคง Header, ตาราง `Registered Log Files` และ Marker ไว้ครบถ้วน
   - แทรกรายการตั้งต้นรอบใหม่ 1 บรรทัด: `[YYYY-MM-DD HH:mm] Post-Push Log Reset` (ระบุ Commit Hash สั้นๆ)
   - อัปเดตสถานะใน `C:\Users\suppapol\.gemini\config\log-registry.md` เป็น `Reset on Push` พร้อมเวลาและ Commit Hash ล่าสุด

---

## 3. กติกาการวิเคราะห์และบันทึก `error.md` (Error Prevention Log)

- **ตำแหน่งไฟล์:** `d:\DevProject\Project\StrataRise\error.md`
- **ขั้นตอนบังคับเมื่อเกิด Error (Build / Test / Migration / Runtime / Config / CSS Budget):**
  1. **Root Cause Analysis:** วิเคราะห์หาสาเหตุที่แท้จริงก่อน (ห้ามแปะ Error ดิบเฉยๆ)
  2. **Fix & Verify:** แก้ไขและรันคำสั่งตรวจซ้ำจนผ่านจริง
  3. **Log to `error.md`:** บันทึกใต้ `<!-- ERROR_ENTRIES_START -->` (Newest First, Append-Only) พร้อมระบุ:
     - จุดที่เกิด (`Location`)
     - อาการ / ข้อความ Error แบบกระชับ (Redact secrets เป็น `***`)
     - วิเคราะห์สาเหตุ (`Root Cause`)
     - วิธีแก้ (`Resolution`)
     - **แนวทางเลี่ยงในครั้งหน้า (`Prevention Rule`)**
- **Pre-Check:** ก่อนเริ่มแก้งานใหญ่หรือเมื่อเจอ Error ที่มีอาการคล้ายเดิม ให้เปิดอ่าน `error.md` ก่อนเพื่อเลี่ยงการเหยียบหลุมซ้ำ
