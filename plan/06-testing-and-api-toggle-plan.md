# 06. Testing Workflow & Navbar API Toggle Plan (`StrataRise`)

> **Reference:** [06-testing-and-api-toggle.md](file:///D:/DevProject/Project/gemini%20skill/fullstack-blueprint-skill/references/06-testing-and-api-toggle.md)  
> **Core Rule:** Database -> Backend API -> Frontend (ห้ามสร้าง Frontend ด้วยข้อมูล Mock ก่อนที่ DB และ Backend API จะพร้อม)

---

## 1. ลำดับการพัฒนาและเทสต์ (Strict Build Order)

### ขั้นที่ 1: Database First (PostgreSQL 17)
1. สร้าง Schema ตาม `03-database-postgres-plan.md` ผ่าน EF Core Migrations
2. ตั้งค่า Indexes, Constraints, (และ RLS หากเป็น Multi-Tenant)
3. รัน Idempotent Seeder ด้วยข้อมูลจริงที่ครอบคลุมทุกสถานะและ Role
4. **Verification:** ตรวจใน PostgreSQL โดยตรงว่ามีตารางและข้อมูล Seed ครบจริง

### ขั้นที่ 2: Backend API Second (`StrataRise.WebApi`)
1. สร้าง Endpoints ตาม `02-backend-architecture-plan.md` เชื่อม PostgreSQL จริงทั้งหมด
2. **Verification:** รัน Unit Tests (`StrataRise.UnitTests`) + Integration Tests (`StrataRise.IntegrationTests`) ครอบคลุม Happy Path, Auth/IDOR (401/403) และ RFC 7807 Validation Error (400/409)

### ขั้นที่ 3: Frontend Third (`frontend/`)
1. เชื่อมต่อ `/api/v1/...` ผ่าน HTTP Client ตั้งแต่วันแรก (ห้ามวาง Mock Array ใน Component/Service)
2. **Verification:** ทดสอบทุกหน้าด้วยปุ่ม `API: ON / OFF` บน Top Navbar

---

## 2. Top Navbar `API: ON / OFF` Kill-Switch Plan

- **การแสดงผล:** แสดงเฉพาะเมื่อ `APP_CONFIG.enableApiToggle === true` (เปิดใน Dev/Staging, ปิดใน Production)
- **หน้าตาปุ่ม:** `<button type="button">` ขอบ `1px solid var(--border-subtle)` + Status Dot `6px × 6px` (`--status-success-fg` สำหรับ `API: ON`, `--status-danger-fg` สำหรับ `API: OFF`) ห้ามใช้ Badge Pill
- **กลไกการทำงาน:**
  1. `core/http/api-toggle.service`: เก็บ `isApiEnabled` (default `true`) ใน `sessionStorage` (`dev_api_enabled`)
  2. `core/http/api-toggle.interceptor`: ถ้า URL ขึ้นต้นด้วย `APP_CONFIG.apiBaseUrl` หรือ `/api/` และ `isApiEnabled === false` ให้บล็อก Network Request แล้วคืน `503 Service Unavailable` รูปแบบ RFC 7807 `ProblemDetails` ทันที
  3. ห้ามมี `catchError(() => of(MOCK_DATA))` เด็ดขาด ต้องส่งเข้า `state-container` Error State เสมอ

### Verification Matrix (`API: ON / OFF`)
| ขั้นตอน | สถานะปุ่ม | พฤติกรรมที่ต้องผ่าน |
| :--- | :---: | :--- |
| 1. โหลดปกติ | `API: ON` | แสดง Loading Skeleton แล้วแสดงข้อมูลจริงจาก PostgreSQL |
| 2. ปิด API แล้วโหลดซ้ำ/สลับหน้า | `API: OFF` | ทุกส่วนที่ดึง API เข้า Error State ทันที ไม่มีตัวเลขหรือแถวข้อมูลค้าง |
| 3. กด Retry ขณะปิด API | `API: OFF` | ยังอยู่ใน Error State และไม่มีข้อมูลปลอมหลุดออกมา |
| 4. เปิด API แล้วกด Retry | `API: ON` | โหลด Skeleton แล้วกลับมาแสดงข้อมูลจริงจาก DB ได้ทันที |

---

## 3. Honest Test Reporting & End-to-End Trace

- รายงานผลทดสอบตาม 4 ระดับจริงหลังแก้ครั้งสุดท้ายเท่านั้น: `PASS` (ระบุจำนวนเคส), `FAIL`, `BLOCKED`, `NOT RUN`
- เมื่อเจอ Error: ชี้จุดเกิดเหตุ -> วิเคราะห์ Root Cause -> แก้หรือเสนอทางเลือก -> บันทึกลง `error.md`
- ตรวจ E2E Data Flow ทุก Feature ก่อนปิดงาน:
  `UI Event -> API Client -> Controller -> Validation -> Handler/UseCase -> DB Query/Tx -> DTO Response -> UI State`
