# 02. Backend Architecture Plan (`StrataRise`)

> **Reference:** [02-backend-architecture.md](file:///D:/DevProject/Project/gemini%20skill/fullstack-blueprint-skill/references/02-backend-architecture.md)  
> **Target Stack:** C# / ASP.NET Core Web API (.NET 10), EF Core + Npgsql (PostgreSQL 17)  
> **Style:** Junior-Friendly OOP, Clean Architecture 4 Layers, Zero-Hardcode, Anti-Bloat

---

## 1. Repository Boundaries & Clean Architecture Structure

แยกขอบเขตระดับ Repository เป็น 3 ส่วนหลัก:
- `frontend/` : Presentation & Client State (ห้ามอ่าน `.env` ของ Backend)
- `backend/` : API, Business Logic, Data Access (`StrataRise.slnx`)
- `infra/` : Docker Compose (PostgreSQL 17), Reverse Proxy, CI/CD

### Dependency Direction (ล็อกด้วย `.csproj` References)

| Layer | Project | หน้าที่หลัก | สิ่งที่ห้ามทำ |
| :--- | :--- | :--- | :--- |
| **1. Domain** | `StrataRise.Domain` | Pure OOP Entities (`BaseEntity`), Value Objects, Domain Exceptions, Repository Interfaces | ห้าม `using` EF Core, ASP.NET, HTTP หรือ Library ภายนอก |
| **2. Application** | `StrataRise.Application` | Use Cases / Handlers, Input/Output DTOs, Validators, `PagedQuery` / `PagedResult<T>`, Service Interfaces (`IAppDbContext`) | ห้ามเขียน SQL/EF Core หรือแตะ HTTP `HttpContext` |
| **3. Infrastructure** | `StrataRise.Infrastructure` | `AppDbContext` (EF Core + Npgsql), Fluent API Configurations (`snake_case`), Concrete Repositories, Security/Session Providers, `DotEnvLoader` + `AppSettings` | ห้ามใส่ Business Rule หลักของ Domain |
| **4. WebApi** | `StrataRise.WebApi` | Thin Controllers (`/api/v1/...`), Middleware Pipeline (`CorrelationId`, `GlobalException`), `Program.cs` DI Wiring | ห้ามใส่ Business `if/else`, ห้ามเรียก `AppDbContext` ตรงๆ |

---

## 2. Global Environment & Secret Management

### ลำดับความสำคัญของการโหลด Config (Override Order)
1. `backend/.env` (Commit) : ค่า Default กลางที่ไม่ใช่ความลับ (`APP_NAME`, `API_PREFIX`, `LOG_LEVEL`, `DEFAULT_PAGE_SIZE`)
2. `backend/.env.local` (**Gitignored**) : ความลับและค่าเครื่อง Dev (`DATABASE_URL`, `CORS_ORIGINS`, Auth Secrets)
3. OS / Container Environment Variables (Runtime) : ใช้ใน Staging / Production เพื่อทับทุกไฟล์
4. `backend/.env.example` (Commit) : แม่แบบรวมชื่อตัวแปรทั้งหมดที่ระบบต้องใช้

### Fail-Fast Startup Validation
- โหลดเข้า Strongly-Typed `IOptions<AppSettings>` เพียงชุดเดียว
- ใช้ `.ValidateDataAnnotations().ValidateOnStart()` ใน `DependencyInjection.cs` เพื่อบังคับให้แอป Fail-Fast ทันทีตอนสตาร์ทถ้าขาดค่าสำคัญ

---

## 3. API Contract, Pagination & Error Standard

- **JSON Naming:** API Boundary ใช้ `camelCase` ทั้ง Request และ Response
- **Pagination Standard (`PagedResult<T>`):**
  ```json
  {
    "items": [],
    "totalCount": 0,
    "page": 1,
    "pageSize": 20
  }
  ```
- **Baseline Endpoints (`/api/v1`):**
  - `GET /api/v1/health` (Public) : ตรวจสถานะ API และทดสอบ Query DB จริง (`SELECT 1`)
  - `POST /api/v1/auth/login` (Public + Rate Limit) : ตรวจ Credentials และออก Session/Token *(รอระบุ Strategy)*
  - `POST /api/v1/auth/register` (Public, Optional) : สมัครสมาชิกใหม่ *(รอระบุว่าเปิด Self-Registration หรือไม่)*
  - `GET /api/v1/auth/me` (Authenticated) : คืน User DTO + Active Context + Permissions
- **RFC 7807 `ProblemDetails`:** Global Exception Middleware จับ Error ทั้งหมดแปลงเป็น `application/problem+json` พร้อม `correlationId` (`X-Correlation-Id`) และ `errors` dictionary สำหรับ Validation (Single Source of Truth จาก Backend)

---

## 4. Security, Concurrency & Runtime Logging Plan

1. **Backend-First Authorization:** ตรวจสิทธิ์ RBAC และ Object-Level Ownership (กัน IDOR/BOLA) ที่ Backend ทุก Endpoint
2. **Concurrency & Data Integrity:** Critical Writes ใช้ Database Constraints + Atomic Transaction / Optimistic Concurrency (`409 Conflict`)
3. **N+1 Prevention & Read/Write Separation:** Query อ่านข้อมูลใช้ Projection / Eager Loading แยกจาก Write Transaction
4. **Password & Token Hygiene:** ใช้ `argon2` หรือ `bcrypt`, Secret จาก Config เท่านั้น, ห้าม Raw DB Entities ออกทาง API (Map ผ่าน Explicit DTO เสมอ)
5. **CORS & Structured Logging:** อ่าน `CORS_ORIGINS` จาก `AppSettings` (ห้าม `*` คู่กับ Credentials), ใช้ Structured Logger แนบ `X-Correlation-Id` และ Mask ข้อมูลลับ (`password`, `JWT`, `Cookie`, `DATABASE_URL`) เป็น `***`

---

## 5. Build Roadmap & Open Decisions (รอ Confirm ก่อนขึ้น Feature)

### ลำดับการพัฒนา (Build Order)
1. **Phase 1 — Foundation & Config:** Repo boundaries (`frontend/`, `backend/`, `infra/`), `.env*`, `StrataRise.slnx` 4 Layers, `AppSettings` Fail-Fast, `CorrelationId` + `GlobalExceptionMiddleware`, `GET /api/v1/health`
2. **Phase 2 — Database & Migrations (`03-database-postgres`):** ออกแบบ Schema (`snake_case`, UUIDv7, `timestamptz`), EF Core Configurations และ Migrations
3. **Phase 3 — Auth & Core Domain Features:** Implement Auth Strategy + RBAC/IDOR + Domain Entities/UseCases + DTOs
4. **Phase 4 — Verification & Logging:** Unit Tests (Domain/Application) + Integration Tests (WebApi + Postgres) + บันทึก `log.md` / `error.md`

### Open Decisions (สิ่งที่ต้องเคาะก่อนเริ่ม Phase 2–3)
| หัวข้อ | ตัวเลือก | สถานะ |
| :--- | :--- | :--- |
| **Auth Strategy** | `HttpOnly` Cookie Session + CSRF vs JWT Bearer vs OAuth2/OIDC | รอยืนยัน |
| **Self-Registration** | เปิด `POST /api/v1/auth/register` หรือให้ Admin สร้าง User เท่านั้น | รอยืนยัน |
| **Domain & Endpoints กลุ่มแรก** | รายชื่อ Entities และ Endpoints หลักของระบบ `StrataRise` | รอยืนยัน |
| **Upload / Background Jobs / Webhooks** | มีไฟล์อัปโหลด (Size/Type limit) หรือ Background Worker หรือไม่ | รอยืนยัน |
