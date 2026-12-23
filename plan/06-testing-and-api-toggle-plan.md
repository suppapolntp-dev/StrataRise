# 06. Testing Workflow & Navbar API Toggle Plan (`StrataRise`)

> **Reference:** [06-testing-and-api-toggle.md](file:///C:/Users/suppapol/.gemini/config/rules/06-testing-and-api-toggle.md) (Global Rule อัปเดต `2026-12-21`) · [11-frontend-audit-plan.md](file:///D:/DevProject/Project/StrataRise/plan/11-frontend-audit-plan.md)  
> **Core Rule:** Database -> Backend API -> Frontend (ห้ามสร้าง Frontend ด้วยข้อมูล Mock ก่อนที่ DB และ Backend API จะพร้อม)

---

## 1. ลำดับการพัฒนาและเทสต์ (Strict Build Order)

### ขั้นที่ 1: Database First (PostgreSQL 17)
1. สร้าง Schema ตาม `03-database-postgres-plan.md` และ `09-database-schema-and-rls-plan.md` ผ่าน EF Core Migrations
2. ตั้งค่า Indexes, Constraints และ `FORCE ROW LEVEL SECURITY` บนตาราง `TenantScopedEntity`
3. รัน Idempotent Seeder ด้วยข้อมูลจริงที่ครอบคลุมทุกสถานะและ Role (รวมสิทธิ์ `system.api_toggle`)
4. **Verification:** ตรวจใน PostgreSQL โดยตรงว่ามีตารางและข้อมูล Seed ครบจริง

### ขั้นที่ 2: Backend API Second (`StrataRise.WebApi`)
1. สร้าง Endpoints ตาม `02-backend-architecture-plan.md` เชื่อม PostgreSQL จริงทั้งหมด
2. **Verification:** รัน Unit Tests (`StrataRise.UnitTests`) + Integration Tests (`StrataRise.IntegrationTests`) ครอบคลุม Happy Path, Auth/IDOR/RLS (401/403) และ RFC 7807 Validation Error (400/409)

### ขั้นที่ 3: Frontend Third (`frontend/`)
1. เชื่อมต่อ `/api/v1/...` ผ่าน HTTP Client ตั้งแต่วันแรก (ห้ามวาง Mock Array ใน Component/Service)
2. **Verification:** ทดสอบทุกหน้าด้วยปุ่ม `API: ON / OFF` บน Top Navbar (รวมตรวจ RBAC Gate) และรัน Frontend Audit ตาม [11-frontend-audit-plan.md](file:///D:/DevProject/Project/StrataRise/plan/11-frontend-audit-plan.md) เมื่อจบ Slice

---

## 2. Top Navbar `API: ON / OFF` Kill-Switch Plan

### 2.1 Double Gate (Environment + RBAC) & Defense-in-Depth
แสดงและอนุญาตให้กดปุ่ม `API: ON / OFF` บน Top Navbar ของ `AppShellComponent` **เฉพาะเมื่อผ่านครบทั้ง 2 เงื่อนไข**:
1. **Environment Flag:** `APP_CONFIG.enableApiToggle === true` (เปิดใน Development/Staging และปิดสนิทใน Production config)
2. **RBAC Permission Check:** ผู้ใช้ต้องมีสิทธิ์ **`system.api_toggle`** (`PlatformAdmin` / `SuperAdmin` / `IT Admin` เท่านั้น) — **ห้าม** แสดงปุ่มให้พนักงานทั่วไป (`User`), `HR`, `Sales`, `Accounting` หรือ `Operation` เด็ดขาด

**Defense-in-Depth:** ห้ามกันแค่ซ่อนปุ่มใน HTML อย่างเดียว — `ApiToggleService.toggle()` / `setEnabled()` และ `apiToggleInterceptor` ต้องตรวจ `canToggleApi()` / `isBlockingActive()` เสมอ

### 2.2 หน้าตาปุ่มและกลไกการทำงานจริงใน `StrataRise`
- **หน้าตาปุ่ม:** `<button type="button">` ขอบบาง `1px solid var(--border-subtle)` พื้นหลัง `var(--action-secondary-bg)` ภายในวาง Status Dot `6px × 6px` (`--status-success` สำหรับ `API: ON`, `--status-danger` สำหรับ `API: OFF`) + ข้อความตรงๆ (**ห้ามใช้ Badge Pill**)
- **`core/http/api-toggle.service.ts`:**
  - เก็บ `isApiEnabled` (default `true`) ใน `sessionStorage` ผ่าน `core/storage/safe-storage.ts` ด้วย key `'stratarise.dev.api_enabled'` (ห่อ `try/catch` กัน iframe/private mode โยน error)
  - มี `canToggleApi = computed(() => config.enableApiToggle && sessionStore.hasPermission('system.api_toggle'))`
  - มี `isBlockingActive = computed(() => canToggleApi() && !isApiEnabled())`
- **`core/http/api-toggle.interceptor.ts`:**
  - ถ้า URL ขึ้นต้นด้วย `APP_CONFIG.apiBaseUrl` หรือ `/api` และ `isBlockingActive()` เป็น `true` ให้บล็อก Network Request แล้วคืน `503 Service Unavailable` รูปแบบ RFC 7807 `ProblemDetails` ทันที
  - ห้ามมี `catchError(() => of(MOCK_DATA))` เด็ดขาด ต้องส่งเข้า Error State (`.sr-error-banner` + `status-indicator` danger + ปุ่ม Retry) เสมอ

### Verification Matrix (`API: ON / OFF` + RBAC)
| ขั้นตอน | สถานะปุ่ม / Role | พฤติกรรมที่ต้องผ่าน | สัญญาณ Fail (ต้องสั่งแก้ทันที) |
| :--- | :---: | :--- | :--- |
| 1. โหลดปกติ | `API: ON` | แสดง Loading Skeleton แล้วแสดงข้อมูลจริงจาก PostgreSQL | ข้อมูลโผล่โดยไม่มี Request ยิง `/api/v1/...` ใน DevTools |
| 2. ปิด API แล้วโหลดซ้ำ/สลับหน้า | `API: OFF` | ทุกส่วนที่ดึง API เข้า Error State (`.sr-error-banner` กรอบ `1px` 4 ด้าน ห้าม `border-left` สีแดง) ไม่มีตัวเลขหรือแถวค้าง | ยังมีรายชื่อ, ยอดเงิน, ตัวเลข, Dropdown หรือสถิติปลอมโผล่ค้าง |
| 3. กด Retry ขณะปิด API | `API: OFF` | ยังอยู่ใน Error State และไม่มีข้อมูลปลอมหลุดออกมา | กด Retry แล้วข้อมูลกลับมา หรือหน้าขาว/พังเงียบ |
| 4. เปิด API แล้วกด Retry | `API: ON` | โหลด Skeleton แล้วกลับมาแสดงข้อมูลจริงจาก DB ได้ทันทีโดยไม่ต้อง Refresh ทั้งหน้า | กด Retry แล้วไม่ดึงข้อมูลใหม่ หรือ Error Banner ไม่ยอมหาย |
| 5. ตรวจสิทธิ์ RBAC ของปุ่ม | Role ทั่วไป vs Admin | Role ทั่วไป **มองไม่เห็นปุ่ม** และเรียก `toggle()` ไม่เปลี่ยนสถานะ (API ยิงได้ปกติ) · `PlatformAdmin` / `SuperAdmin` / `IT Admin` ใน Dev/Staging เห็นและกดสลับได้ | พนักงานทั่วไปเห็นปุ่ม หรือกดปิด API ผ่าน Console ได้ใน Role ที่ไม่มี `system.api_toggle` |

---

## 3. Honest Test Reporting & End-to-End Trace

- รายงานผลทดสอบตาม 4 ระดับจริงหลังแก้ครั้งสุดท้ายเท่านั้น: `PASS` (ระบุจำนวนเคส), `FAIL`, `BLOCKED`, `NOT RUN`
- เมื่อเจอ Error: ชี้จุดเกิดเหตุ -> วิเคราะห์ Root Cause -> แก้หรือเสนอทางเลือก -> บันทึกลง `error.md`
- ตรวจ E2E Data Flow ทุก Feature ก่อนปิดงาน:
  `UI Event -> API Client -> Controller -> Validation -> Handler/UseCase -> DB Query/Tx -> DTO Response -> UI State`
- หลังตรวจผ่านครบแล้ว บันทึกผลลง `log.md` และแสดงตารางสรุปท้ายคำตอบตาม [07-implementation-benchmark-plan.md](file:///D:/DevProject/Project/StrataRise/plan/07-implementation-benchmark-plan.md)
