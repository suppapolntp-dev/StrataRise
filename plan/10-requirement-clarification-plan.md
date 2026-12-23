# 10. Requirement Clarification & Decision Plan (`StrataRise`)

> **Reference:** [08-requirement-clarification-rules.md](file:///C:/Users/suppapol/.gemini/config/rules/08-requirement-clarification-rules.md) (Always-On Global Rule สร้าง `2026-12-17`)  
> **Note on File Numbering:** ใช้หมายเลข `10-` เพื่อไม่ชนกับ [08-phase-roadmap-plan.md](file:///D:/DevProject/Project/StrataRise/plan/08-phase-roadmap-plan.md) และ [09-database-schema-and-rls-plan.md](file:///D:/DevProject/Project/StrataRise/plan/09-database-schema-and-rls-plan.md) ที่มีอยู่เดิมในโปรเจกต์ `StrataRise`

---

## 1. หลักการ (Ask Before Acting)

ทุกครั้งที่มีคำสั่งงานใหม่ แก้ไข เพิ่มฟีเจอร์ หรือออกแบบ — ทั้งจาก **ช่องแชท** และจาก **Comment ในโค้ด** (`// TODO`, inline comment, review comment) — ให้ใช้เครื่องมือ **`ask_question`** เพื่อเก็บ Requirement เพิ่มเติม ยืนยันขอบเขตงาน และดัก Edge Case ที่อาจนึกไม่ถึงก่อนลงมือแก้ไขจริง

### เงื่อนไขที่ต้องถาม (`When to Trigger`)
1. ทุกคำสั่งงาน / แก้ไข / เพิ่มฟีเจอร์ / ออกแบบ (แม้คำสั่งจะสั้นหรือพอเดาทางได้)
2. คำสั่งกว้างหรือกำกวม (เช่น "ปรับหน้านี้ให้ดีขึ้น", "อัพกฎตามอันใหม่")
3. มีทางแยกที่มี Trade-off ต่างกัน (เช่น UX Pattern, โครงสร้าง Component, กระทบ Backend/DB หรือใช้ของเดิม)
4. ผู้ใช้ยังไม่ชัวร์ความต้องการและอยากให้ช่วยตกผลึกสเปค

---

## 2. มาตรฐานการตั้งคำถาม (`How to Ask`)

1. **ใช้ `ask_question` เป็นหลัก:** แสดงตัวเลือกแบบ Interactive (พร้อมช่องกรอกเพิ่มเติม `Other` ในตัว)
2. **กระชับ ตรงจุด (1–4 ข้อต่อรอบ):** แต่ละข้อมี 2–5 ตัวเลือกที่แตกต่างกันชัดเจน อ่านเข้าใจใน 3 วินาที
3. **เปิด Multi-Select (`is_multi_select: true`) เมื่อเลือกได้หลายข้อ:** เช่น เลือกหลายไฟล์ หลายฟีเจอร์ หลายกฎ หรือหลายมุมมอง
4. **เพิ่มตัวเลือก `ทุกข้อ` เป็นข้อสุดท้าย:** เมื่อมีตัวเลือกย่อย 3–4 ข้อที่ทำร่วมกันได้
5. **แนะนำตัวเลือกที่ดีที่สุดเสมอ:** ใส่ `(Recommended)` นำหน้าตัวเลือกที่เหมาะกับบริบท `StrataRise` ที่สุด
6. **สรุปสเปคแล้วลงมือทันที:** เมื่อได้คำตอบครบ ให้ยึดตามตัวเลือกนั้นเป็น Requirement หลักแล้วลงมือทำโดยไม่ถามซ้ำเรื่องเดิม

---

## 3. ข้อยกเว้น (`When NOT to Use ask_question`)

- **งาน Read-only / ถาม-ตอบข้อเท็จจริงทั่วไป** ที่ไม่ได้สั่งให้สร้างหรือแก้ไขไฟล์ → ตอบตรงๆ
- **ผู้ใช้สั่งปิดการถามชัดเจน** เช่น *"ทำเลยไม่ต้องถาม"* หรือ *"ลุยเลย"* → ลงมือทำทันทีตามคำสั่ง
