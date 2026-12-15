# Project Work Log

## Registered Log Files (จุดรวมไฟล์ Log สำหรับ Reset หลัง `git push`)

| ประเภท | Path ไฟล์ | สถานะ |
| :--- | :--- | :--- |
| Work Log (Root) | `log.md` | Active |
| Error Log (Root) | `error.md` | Active |

<!-- LOG_ENTRIES_START -->

## [2026-12-16 03:57] ตรวจสอบสถานะ Git ก่อน Push (ยังไม่มี `.git` และ Remote Repo)

| คำสั่ง / สิ่งที่ถาม (Request) | สิ่งที่ทำ / ไฟล์ที่แก้ (Done & Files) | แตะ Backend / DB ไหม | เหตุผล / Trade-off | ผลตรวจ (Build / Test / Zero-Hardcode) |
| :--- | :--- | :--- | :--- | :--- |
| push ให้ push plan ขึ้นได้ถ้าโปรเจคเสร็จค่อย ignore | ตรวจสอบ `git status`, [.gitignore](file:///D:/DevProject/Project/StrataRise/.gitignore), `gh auth status` และ `git ls-remote` พบว่า Root ยังไม่ได้ `git init` และยังไม่มี Remote URL (และไม่มี `gh` CLI) จึงถามขอ URL ของ Remote Repository จากผู้ใช้ก่อนเริ่ม `git init` + push | `ไม่มี` | ต้องมี Remote Repository URL ที่สร้างไว้แล้วจึงจะ `git push` ขึ้นได้จริง | `N/A (Read-only)` |

## [2026-12-16 03:55] ปิดงาน Backend Slice 0 ครบชุด (Auth Cookie + CSRF + Dynamic RBAC + Platform/IT Endpoints + Docker E2E)

| คำสั่ง / สิ่งที่ถาม (Request) | สิ่งที่ทำ / ไฟล์ที่แก้ (Done & Files) | แตะ Backend / DB ไหม | เหตุผล / Trade-off | ผลตรวจ (Build / Test / Zero-Hardcode) |
| :--- | :--- | :--- | :--- | :--- |
| ต่อเลย (ทำ Auth Cookie + CSRF + Dynamic RBAC API ของ Slice 0) | **Domain:** เพิ่มเมธอดใน [UserSession.cs](file:///D:/DevProject/Project/StrataRise/backend/src/StrataRise.Domain/Entities/Identity/UserSession.cs), [TenantModuleEntitlement.cs](file:///D:/DevProject/Project/StrataRise/backend/src/StrataRise.Domain/Entities/Tenancy/TenantModuleEntitlement.cs), [SystemConfig.cs](file:///D:/DevProject/Project/StrataRise/backend/src/StrataRise.Domain/Entities/Platform/SystemConfig.cs)<br>**Application (Feature MVVM):** เพิ่ม Interfaces (`IPasswordHasher`, `IAuthRepository`, `IPlatformManagementRepository`, `IRbacRepository`, `ISystemConfigRepository`) และ Feature Services + ViewModels (`Auth/`, `Platform/`, `Rbac/`, `SystemConfigs/`) ใน [DependencyInjection.cs](file:///D:/DevProject/Project/StrataRise/backend/src/StrataRise.Application/DependencyInjection.cs)<br>**Infrastructure:** เพิ่ม [Pbkdf2PasswordHasher.cs](file:///D:/DevProject/Project/StrataRise/backend/src/StrataRise.Infrastructure/Security/Pbkdf2PasswordHasher.cs), [AuthRepository.cs](file:///D:/DevProject/Project/StrataRise/backend/src/StrataRise.Infrastructure/Persistence/Repositories/AuthRepository.cs), [PlatformManagementRepository.cs](file:///D:/DevProject/Project/StrataRise/backend/src/StrataRise.Infrastructure/Persistence/Repositories/PlatformManagementRepository.cs), [RbacRepository.cs](file:///D:/DevProject/Project/StrataRise/backend/src/StrataRise.Infrastructure/Persistence/Repositories/RbacRepository.cs), [SystemConfigRepository.cs](file:///D:/DevProject/Project/StrataRise/backend/src/StrataRise.Infrastructure/Persistence/Repositories/SystemConfigRepository.cs), อัปเดต [AppSettings.cs](file:///D:/DevProject/Project/StrataRise/backend/src/StrataRise.Infrastructure/Options/AppSettings.cs), [DotEnvLoader.cs](file:///D:/DevProject/Project/StrataRise/backend/src/StrataRise.Infrastructure/Options/DotEnvLoader.cs)<br>**WebApi & Tests:** เพิ่ม [CookieSessionAuthHandler.cs](file:///D:/DevProject/Project/StrataRise/backend/src/StrataRise.WebApi/Security/CookieSessionAuthHandler.cs), [PermissionAuthorization.cs](file:///D:/DevProject/Project/StrataRise/backend/src/StrataRise.WebApi/Security/PermissionAuthorization.cs), [TenantContextMiddleware.cs](file:///D:/DevProject/Project/StrataRise/backend/src/StrataRise.WebApi/Middleware/TenantContextMiddleware.cs), [CsrfValidationMiddleware.cs](file:///D:/DevProject/Project/StrataRise/backend/src/StrataRise.WebApi/Middleware/CsrfValidationMiddleware.cs), [AuthController.cs](file:///D:/DevProject/Project/StrataRise/backend/src/StrataRise.WebApi/Controllers/v1/AuthController.cs), [RbacController.cs](file:///D:/DevProject/Project/StrataRise/backend/src/StrataRise.WebApi/Controllers/v1/RbacController.cs), [SystemConfigController.cs](file:///D:/DevProject/Project/StrataRise/backend/src/StrataRise.WebApi/Controllers/v1/SystemConfigController.cs), อัปเดต [PlatformController.cs](file:///D:/DevProject/Project/StrataRise/backend/src/StrataRise.WebApi/Controllers/v1/PlatformController.cs), [Program.cs](file:///D:/DevProject/Project/StrataRise/backend/src/StrataRise.WebApi/Program.cs), เพิ่ม [Slice0AuthSecurityTests.cs](file:///D:/DevProject/Project/StrataRise/backend/tests/StrataRise.UnitTests/Slice0AuthSecurityTests.cs) และบันทึก [error.md](file:///D:/DevProject/Project/StrataRise/error.md) | `Backend + PostgreSQL 17 (Session / RBAC / Platform / Config)` | ใช้ Server-Backed Opaque Session Cookie + `XSRF-TOKEN` Double-Submit ตามกฎ `02-backend-dotnet` และดึง `tenant_id` จาก verified session เท่านั้น (ไม่เชื่อ header จาก client) | `dotnet test StrataRise.slnx` PASS (13/13), `docker compose up -d --build backend` PASS, Live E2E: unauth `/auth/me`=401, login=200 (12 perms/4 modules), switch-context no-CSRF=403 / with-CSRF=200, `/rbac/roles`=6, `/configs`=2, logout=204 -> `/auth/me`=401, SuperAdmin `/platform/tenants`=200 |

## [2026-12-16 03:05] วางโครงสร้าง Backend (Clean Arch + Feature MVVM), Slice 0 DB/FORCE RLS และรัน Docker Compose

| คำสั่ง / สิ่งที่ถาม (Request) | สิ่งที่ทำ / ไฟล์ที่แก้ (Done & Files) | แตะ Backend / DB ไหม | เหตุผล / Trade-off | ผลตรวจ (Build / Test / Zero-Hardcode) |
| :--- | :--- | :--- | :--- | :--- |
| วางโครงสร้าง backend แบบ MVVM, ทำ Slice 0 Database + Migration/Seed และรันขึ้น Docker | **Infra & Docker:** สร้าง [01-roles.sql](file:///D:/DevProject/Project/StrataRise/infra/postgres/init/01-roles.sql) (`app_migrator`, `app_runtime` แบบ `NOSUPERUSER NOBYPASSRLS`) และอัปเดต [docker-compose.yml](file:///D:/DevProject/Project/StrataRise/infra/docker-compose.yml) เพิ่ม service `backend` (`5086:8080`) + อัปเดต [.env.example](file:///D:/DevProject/Project/StrataRise/backend/.env.example), [.env.local](file:///D:/DevProject/Project/StrataRise/backend/.env.local)<br>**Domain (Models):** อัปเดต [BaseEntity.cs](file:///D:/DevProject/Project/StrataRise/backend/src/StrataRise.Domain/Common/BaseEntity.cs), สร้าง [TenantScopedEntity.cs](file:///D:/DevProject/Project/StrataRise/backend/src/StrataRise.Domain/Common/TenantScopedEntity.cs) และ Rich Domain Entities 13 ตาราง (`Tenancy/`, `Identity/`, `Platform/`)<br>**Application (Feature MVVM ViewModels):** สร้าง [ITenantContext.cs](file:///D:/DevProject/Project/StrataRise/backend/src/StrataRise.Application/Common/Interfaces/ITenantContext.cs), [IPlatformOverviewRepository.cs](file:///D:/DevProject/Project/StrataRise/backend/src/StrataRise.Application/Common/Interfaces/IPlatformOverviewRepository.cs), [PlatformOverviewViewModel.cs](file:///D:/DevProject/Project/StrataRise/backend/src/StrataRise.Application/Features/Platform/PlatformOverviewViewModel.cs), [PlatformOverviewService.cs](file:///D:/DevProject/Project/StrataRise/backend/src/StrataRise.Application/Features/Platform/PlatformOverviewService.cs)<br>**Infrastructure (EF Core + RLS + Seeder):** อัปเดต [AppSettings.cs](file:///D:/DevProject/Project/StrataRise/backend/src/StrataRise.Infrastructure/Options/AppSettings.cs), [DotEnvLoader.cs](file:///D:/DevProject/Project/StrataRise/backend/src/StrataRise.Infrastructure/Options/DotEnvLoader.cs), [AppDbContext.cs](file:///D:/DevProject/Project/StrataRise/backend/src/StrataRise.Infrastructure/Persistence/AppDbContext.cs), [DependencyInjection.cs](file:///D:/DevProject/Project/StrataRise/backend/src/StrataRise.Infrastructure/DependencyInjection.cs), สร้าง [TenantContext.cs](file:///D:/DevProject/Project/StrataRise/backend/src/StrataRise.Infrastructure/Persistence/TenantContext.cs), [TenantRlsConnectionInterceptor.cs](file:///D:/DevProject/Project/StrataRise/backend/src/StrataRise.Infrastructure/Persistence/TenantRlsConnectionInterceptor.cs), [DesignTimeDbContextFactory.cs](file:///D:/DevProject/Project/StrataRise/backend/src/StrataRise.Infrastructure/Persistence/DesignTimeDbContextFactory.cs), `Configurations/` (3 ไฟล์), [PlatformOverviewRepository.cs](file:///D:/DevProject/Project/StrataRise/backend/src/StrataRise.Infrastructure/Persistence/Repositories/PlatformOverviewRepository.cs), [Slice0DatabaseSeeder.cs](file:///D:/DevProject/Project/StrataRise/backend/src/StrataRise.Infrastructure/Persistence/Seeders/Slice0DatabaseSeeder.cs) และ Migration [20261215195733_InitialSlice0Foundation.cs](file:///D:/DevProject/Project/StrataRise/backend/src/StrataRise.Infrastructure/Persistence/Migrations/20261215195733_InitialSlice0Foundation.cs) พร้อม `FORCE ROW LEVEL SECURITY` 7 ตาราง<br>**WebApi & Tests:** ลบ `WeatherForecast*`, สร้าง [PlatformController.cs](file:///D:/DevProject/Project/StrataRise/backend/src/StrataRise.WebApi/Controllers/v1/PlatformController.cs) (`GET /api/v1/platform/overview`), อัปเดต [Program.cs](file:///D:/DevProject/Project/StrataRise/backend/src/StrataRise.WebApi/Program.cs) และเพิ่ม [Slice0DomainTests.cs](file:///D:/DevProject/Project/StrataRise/backend/tests/StrataRise.UnitTests/Slice0DomainTests.cs) | `Backend + PostgreSQL 17 (13 ตาราง + FORCE RLS 7 ตาราง + Slice 0 Seed)` | คง Clean Architecture 4 Layers คู่ Feature MVVM (`Models` / `Features/*ViewModel` / `Controllers`) เพื่อให้ไล่โค้ดสมมาตรกับ Frontend และแยก `app_migrator` / `app_runtime` เพื่อบังคับ `FORCE RLS` ระดับ DB จริง | `dotnet test StrataRise.slnx` PASS (`UnitTests`: 9/9), `docker compose up -d --build` PASS (`stratarise-postgres` healthy + `stratarise-backend` up on `5086`), `GET /api/v1/health` = `ok/connected`, `GET /api/v1/platform/overview` = `1 tenant, 12 permissions, 6 roles, 2 configs`, RLS check (`app_runtime`) = `0` without tenant / `1` with tenant |

## [2026-12-16 02:50] ตรวจสอบความพร้อม .NET 11 และ EF Core ใน backend/

| คำสั่ง / สิ่งที่ถาม (Request) | สิ่งที่ทำ / ไฟล์ที่แก้ (Done & Files) | แตะ Backend / DB ไหม | เหตุผล / Trade-off | ผลตรวจ (Build / Test / Zero-Hardcode) |
| :--- | :--- | :--- | :--- | :--- |
| ตอนนี้ dotnet พร้อมในใช่ไหมใน backend อะ | ตรวจสอบ `backend/` (`dotnet --version` = `11.0.100`, `dotnet ef --version` = `11.0.1`), โครงสร้าง [StrataRise.slnx](file:///D:/DevProject/Project/StrataRise/backend/StrataRise.slnx) ครบ 4 Layers + 2 Test Projects และรัน `dotnet test StrataRise.slnx --no-restore` | `ไม่มี (Read-only check)` | ยืนยันความพร้อมของ .NET SDK, EF Core CLI และ Build/Test Pipeline ก่อนเริ่มทำ DB Roles และ Migration แรก | `dotnet test StrataRise.slnx --no-restore` PASS (`UnitTests`: 5/5, `IntegrationTests`: 0 tests) |

## [2026-12-16 02:48] ตอบคำถามลำดับงานแรก (Database-First ใน Slice 0)

| คำสั่ง / สิ่งที่ถาม (Request) | สิ่งที่ทำ / ไฟล์ที่แก้ (Done & Files) | แตะ Backend / DB ไหม | เหตุผล / Trade-off | ผลตรวจ (Build / Test / Zero-Hardcode) |
| :--- | :--- | :--- | :--- | :--- |
| งานแรกคืออะไรเขียน database หรอ | ตรวจสอบ [08-phase-roadmap-plan.md](file:///D:/DevProject/Project/StrataRise/plan/08-phase-roadmap-plan.md) และ [09-database-schema-and-rls-plan.md](file:///D:/DevProject/Project/StrataRise/plan/09-database-schema-and-rls-plan.md) แล้วตอบยืนยันลำดับเริ่มงาน **Slice 0** (`DB Roles -> Slice 0 Schema/Migration/Seed -> Backend Auth/RLS API -> Frontend Shells`) | `ไม่มี (Read-only)` | ยึดหลัก Database-First ตาม [06-testing-and-api-toggle-plan.md](file:///D:/DevProject/Project/StrataRise/plan/06-testing-and-api-toggle-plan.md) และแยก `app_runtime` (`NOBYPASSRLS`) ก่อนรัน Migration แรกเพื่อกัน Superuser ข้าม RLS | `N/A (Read-only)` |

## [2026-12-16 02:44] เพิ่มกติกา Log กลาง (log-registry.md) และรีเซ็ต Log เมื่อ git push

| คำสั่ง / สิ่งที่ถาม (Request) | สิ่งที่ทำ / ไฟล์ที่แก้ (Done & Files) | แตะ Backend / DB ไหม | เหตุผล / Trade-off | ผลตรวจ (Build / Test / Zero-Hardcode) |
| :--- | :--- | :--- | :--- | :--- |
| แก้กฎการ log ให้มี log กลางเก็บตำแหน่งไฟล์ และรีเซ็ตทุก log เมื่อมีการ push | อัปเดต [07-implementation-benchmark-rules.md](file:///C:/Users/suppapol/.gemini/config/rules/07-implementation-benchmark-rules.md) เพิ่มข้อ 4 (กติกา Log กลางและ Reset on Push) และสร้าง [log-registry.md](file:///C:/Users/suppapol/.gemini/config/log-registry.md) พร้อมลงทะเบียน `StrataRise` (`log.md`, `error.md`) | `ไม่มี (Global Rules)` | ให้มีทะเบียนกลางระบุตำแหน่งไฟล์ log ของทุกโปรเจกต์ และล้าง log หลัง `git push` เพื่อไม่ให้ไฟล์บวมเมื่อโค้ดผ่านเข้า Git แล้ว | `N/A (Rule & Registry)` |

## [2026-12-16 02:36] สร้างแผน 08-phase-roadmap-plan.md และ 09-database-schema-and-rls-plan.md

| คำสั่ง / สิ่งที่ถาม (Request) | สิ่งที่ทำ / ไฟล์ที่แก้ (Done & Files) | แตะ Backend / DB ไหม | เหตุผล / Trade-off | ผลตรวจ (Build / Test / Zero-Hardcode) |
| :--- | :--- | :--- | :--- | :--- |
| งั้นจัดจ๋าพี่จ๋า (ร่าง `08-phase-roadmap-plan.md` และ `09-database-schema-and-rls-plan.md`) | สร้าง [08-phase-roadmap-plan.md](file:///D:/DevProject/Project/StrataRise/plan/08-phase-roadmap-plan.md) (แบ่ง 122 Features / 69 Pages เป็น Vertical Slices 0–6 ตามลำดับ `DB -> Backend -> Frontend`) และ [09-database-schema-and-rls-plan.md](file:///D:/DevProject/Project/StrataRise/plan/09-database-schema-and-rls-plan.md) (ออกแบบตารางแกนกลาง Slice 0 และกลไกแยก Role `app_migrator` / `app_runtime` แบบ `NOBYPASSRLS` สำหรับ PostgreSQL FORCE RLS) | `ไม่มี (เอกสารแผน)` | ล็อกขอบเขต Slice 0–2 (HRM Standalone SaaS) และปิดความเสี่ยงที่ `postgres` Superuser ข้าม RLS ก่อนเริ่มเขียน Migration แรก | `N/A (Documentation)` |

## [2026-12-16 02:33] ตรวจสอบช่องว่างเอกสารใน plan/ ก่อนเริ่มเขียนโค้ดจริง

| คำสั่ง / สิ่งที่ถาม (Request) | สิ่งที่ทำ / ไฟล์ที่แก้ (Done & Files) | แตะ Backend / DB ไหม | เหตุผล / Trade-off | ผลตรวจ (Build / Test / Zero-Hardcode) |
| :--- | :--- | :--- | :--- | :--- |
| ตอนนี้ใน `plan` มีแต่กฎ แล้วเหลือ plan อะไรอีกไหมก่อนลุย | ตรวจ [00-requirements.md](file:///D:/DevProject/Project/StrataRise/plan/00-requirements.md) ถึง [07-implementation-benchmark-plan.md](file:///D:/DevProject/Project/StrataRise/plan/07-implementation-benchmark-plan.md), [design.md](file:///D:/DevProject/Project/StrataRise/design.md) และ [docker-compose.yml](file:///D:/DevProject/Project/StrataRise/infra/docker-compose.yml) แล้วสรุป 4 แผนงานจริงที่ยังขาดก่อนลงมือโค้ด (Phase/Vertical Slice Roadmap, Database Schema & Non-Superuser RLS Plan, Auth/RBAC Permission Catalog & API Contract, และ Infra/Storage & Seed Personas) | `ไม่มี` | แยกให้ชัดระหว่าง "กติกามาตรฐาน (`01`–`07`)" ที่มีครบแล้ว กับ "พิมพ์เขียวลงมือสร้างจริง" และจุดที่ยังค้างสถานะรอยืนยันใน `00`, `01`, `02`, `03` | `N/A (Read-only)` |

## [2026-12-15 10:38] ติดตั้ง Frontend (Angular 22.2.3) และ Backend (C# .NET 11 Clean Architecture)

| คำสั่ง / สิ่งที่ถาม (Request) | สิ่งที่ทำ / ไฟล์ที่แก้ (Done & Files) | แตะ Backend / DB ไหม | เหตุผล / Trade-off | ผลตรวจ (Build / Test / Zero-Hardcode) |
| :--- | :--- | :--- | :--- | :--- |
| ติดตั้ง frontend angular backend c#.net 11 | **Frontend (`frontend/`):** รัน `ng new stratarise-web` (Angular 22.2.3 Standalone, Routing, CSS, SSR=false), ตั้งค่า [proxy.conf.json](file:///D:/DevProject/Project/StrataRise/frontend/proxy.conf.json) ชี้ `/api` -> `http://localhost:5086`, เพิ่ม Layer-First (`core/`, `page/`, `component/`, `api/`, `types/`), Design Tokens [\_tokens.css](file:///D:/DevProject/Project/StrataRise/frontend/src/styles/_tokens.css), [app-config.token.ts](file:///D:/DevProject/Project/StrataRise/frontend/src/app/core/config/app-config.token.ts), [language.service.ts](file:///D:/DevProject/Project/StrataRise/frontend/src/app/core/i18n/language.service.ts), [api-toggle.service.ts](file:///D:/DevProject/Project/StrataRise/frontend/src/app/core/http/api-toggle.service.ts)<br>**Backend (`backend/`):** สร้าง [global.json](file:///D:/DevProject/Project/StrataRise/backend/global.json) (`11.0.100`), [StrataRise.slnx](file:///D:/DevProject/Project/StrataRise/backend/StrataRise.slnx) 4 Layers (`Domain`, `Application`, `Infrastructure`, `WebApi`) + 2 Test Projects (`UnitTests`, `IntegrationTests`) บน `net11.0`, ติดตั้ง `Npgsql.EntityFrameworkCore.PostgreSQL` (11.0.0) และ `Microsoft.Extensions.Options.DataAnnotations` (11.0.1), สร้าง `.env`/`.env.example`/`.env.local`, [Dockerfile](file:///D:/DevProject/Project/StrataRise/backend/Dockerfile), [BaseEntity.cs](file:///D:/DevProject/Project/StrataRise/backend/src/StrataRise.Domain/Common/BaseEntity.cs), [AppSettings.cs](file:///D:/DevProject/Project/StrataRise/backend/src/StrataRise.Infrastructure/Options/AppSettings.cs), [DotEnvLoader.cs](file:///D:/DevProject/Project/StrataRise/backend/src/StrataRise.Infrastructure/Options/DotEnvLoader.cs), [AppDbContext.cs](file:///D:/DevProject/Project/StrataRise/backend/src/StrataRise.Infrastructure/Persistence/AppDbContext.cs), [CorrelationIdMiddleware.cs](file:///D:/DevProject/Project/StrataRise/backend/src/StrataRise.WebApi/Middleware/CorrelationIdMiddleware.cs), [GlobalExceptionMiddleware.cs](file:///D:/DevProject/Project/StrataRise/backend/src/StrataRise.WebApi/Middleware/GlobalExceptionMiddleware.cs), [HealthController.cs](file:///D:/DevProject/Project/StrataRise/backend/src/StrataRise.WebApi/Controllers/v1/HealthController.cs) (`/api/v1/health`), [FoundationTests.cs](file:///D:/DevProject/Project/StrataRise/backend/tests/StrataRise.UnitTests/FoundationTests.cs) และบันทึก [error.md](file:///D:/DevProject/Project/StrataRise/error.md) | `Backend + EF Core DbContext (ยังไม่มี Migration)` | ล็อก SDK `.NET 11.0.100` และวางโครงสร้างตรงตาม `plan/01` และ `plan/02` แบบ Clean Arch ไม่มี MediatR/Generic Repo เพื่อลด bloat และพร้อมต่อ DB Migration + Features ทันที | `npx ng build` PASS (`241.42 kB` initial), `dotnet test StrataRise.slnx` PASS (`UnitTests`: 5/5) |

## [2026-12-15 10:11] สร้าง design.md ฉบับสมบูรณ์สำหรับ Stitch AI (69 Pages ครอบคลุม 122 Features)

| คำสั่ง / สิ่งที่ถาม (Request) | สิ่งที่ทำ / ไฟล์ที่แก้ (Done & Files) | แตะ Backend / DB ไหม | เหตุผล / Trade-off | ผลตรวจ (Build / Test / Zero-Hardcode) |
| :--- | :--- | :--- | :--- | :--- |
| เขียนทุกหน้าและ Feature Mapping แยก Navbar, Sidebar, Shared Components และทำ `design.md` สำหรับโยนลง Stitch AI | สร้าง [design.md](file:///D:/DevProject/Project/StrataRise/design.md) ครอบคลุม Design Tokens (60-30-10 Monochrome), AI Slop Blacklist, โครงสร้าง 3 Shells (`PublicShell`, `CoreShell`, `DeptShell`), Top Utility Navbar, Left Sidebar, Shared Components และตารางจับคู่ 122 Features ลง 69 Pages พร้อม Prompt Template สำหรับ Stitch AI | `ไม่มี (เอกสารออกแบบ)` | รวมสเปก UX/UI จาก [05-cx-ux-ui-design-plan.md](file:///D:/DevProject/Project/StrataRise/plan/05-cx-ux-ui-design-plan.md) และ Feature 1–122 จาก [00-requirements.md](file:///D:/DevProject/Project/StrataRise/plan/00-requirements.md) ไว้ในไฟล์เดียวเพื่อให้ Stitch AI เจนหน้าจอได้ตรงกันทุกหน้า | `N/A (Design Spec)` |

## [2026-12-15 10:03] สร้างไฟล์ Figma `StrataRise ERP - Page Architecture` และหาเทมเพลต Enterprise UI Kit

| คำสั่ง / สิ่งที่ถาม (Request) | สิ่งที่ทำ / ไฟล์ที่แก้ (Done & Files) | แตะ Backend / DB ไหม | เหตุผล / Trade-off | ผลตรวจ (Build / Test / Zero-Hardcode) |
| :--- | :--- | :--- | :--- | :--- |
| สร้างไฟล์ Figma สำหรับวางโครงหน้าและหาแบบอ้างอิงจาก Figma Community | สร้างไฟล์ `StrataRise ERP - Page Architecture` ใน Drafts บน Figma พร้อมสร้าง 4 Pages (`Design Tokens & Components`, `Zone A - Public External`, `Zone B - Core Portal`, `Zone C - Department Workspaces`) และคัดเลือก 3 เทมเพลตฟรีสาย Enterprise SaaS/ERP (Orvyn UI Kit, Strata Enterprise Dashboard Kit, Metrix SaaS Dashboard UI Kit) | `ไม่มี` | แยกโครงสร้าง Pages บน Figma ให้ตรงกับ 3 Trust Zones ของ StrataRise เพื่อเตรียมวาง Wireframe/UI ต่อโดยไม่ต้องเริ่มจากศูนย์ทั้งหมด | `N/A (Design / Browser)` |

## [2026-12-15 09:52] ตอบคำถามหลักการแบ่ง Feature เป็น Page (Feature-to-Page Mapping)

| คำสั่ง / สิ่งที่ถาม (Request) | สิ่งที่ทำ / ไฟล์ที่แก้ (Done & Files) | แตะ Backend / DB ไหม | เหตุผล / Trade-off | ผลตรวจ (Build / Test / Zero-Hardcode) |
| :--- | :--- | :--- | :--- | :--- |
| ถามว่าจาก Feature ทั้งหมดจะแบ่งเป็น Page ยังไง | อ่าน [00-requirements.md](file:///D:/DevProject/Project/StrataRise/plan/00-requirements.md) และ [01-frontend-architecture.md](file:///D:/DevProject/Project/StrataRise/plan/01-frontend-architecture.md) แล้วสรุปเกณฑ์การแปลง 122 Features เป็น Pages (ไม่ใช้ 1:1) โดยแบ่งตาม Trust Zone, Actor, Workflow ต่อเนื่อง, แยก Engine ออกจาก UI และแยก Master/Transaction/Analytics | `ไม่มี` | ป้องกันหน้าจอบวมเกิน 100+ หน้า ลดความซ้ำซ้อนของ Route และสอดคล้องกับ Layer-First `page/` ใน Angular | `N/A (Read-only)` |

## [2026-12-15 09:11] เพิ่ม /core/settings และ /core/help ลงใน 00-requirements.md (ครบ 122 Features)

| คำสั่ง / สิ่งที่ถาม (Request) | สิ่งที่ทำ / ไฟล์ที่แก้ (Done & Files) | แตะ Backend / DB ไหม | เหตุผล / Trade-off | ผลตรวจ (Build / Test / Zero-Hardcode) |
| :--- | :--- | :--- | :--- | :--- |
| เพิ่มฟีเจอร์ Theme/Profile Setting และหน้าคู่มือการใช้งานเว็บแอพ | อัปเดต [00-requirements.md](file:///D:/DevProject/Project/StrataRise/plan/00-requirements.md) เป็น v4.1 (122-Feature Master Blueprint): เพิ่ม Route `/core/settings` และ `/core/help` ในตาราง Zone B, เพิ่มข้อ 20 (`User Profile, Security & Preferences`) และข้อ 21 (`StrataRise User Guide & Help Center`) ในโซนที่ 0 (`/core/*` 13 ข้อ, โซน 0 รวม 21 ข้อ) และรันเลขข้อ 22–122 ต่อเนื่อง พร้อมบันทึก [log.md](file:///D:/DevProject/Project/StrataRise/log.md) | `ไม่มี (เอกสารแผน)` | แยก User Preferences และ Platform Documentation ออกมาอยู่ใน Core Portal ให้พนักงานทุกแผนกเข้าถึงได้ทันทีโดยไม่ปนกับ HR Data Change (ข้อ 15) หรือ SOP ภายในบริษัท (ข้อ 18) | `N/A (Documentation)` |

## [2026-12-15 09:04] ตอบคำถามเรื่องฟีเจอร์ Theme/Profile Setting และหน้าคู่มือใช้งานระบบ

| คำสั่ง / สิ่งที่ถาม (Request) | สิ่งที่ทำ / ไฟล์ที่แก้ (Done & Files) | แตะ Backend / DB ไหม | เหตุผล / Trade-off | ผลตรวจ (Build / Test / Zero-Hardcode) |
| :--- | :--- | :--- | :--- | :--- |
| ถามว่ามี Feature จำพวก Theme/Profile Setting และหน้าคู่มือใช้งานเว็บแอพหรือยัง | ตรวจ [00-requirements.md](file:///D:/DevProject/Project/StrataRise/plan/00-requirements.md), [01-frontend-architecture.md](file:///D:/DevProject/Project/StrataRise/plan/01-frontend-architecture.md), [05-cx-ux-ui-design-plan.md](file:///D:/DevProject/Project/StrataRise/plan/05-cx-ux-ui-design-plan.md) พบว่ามีสเปก Theme/i18n ในแผน UI/Frontend และมีข้อ 15 (Personal Data Change) กับข้อ 18 (Internal SOP Wiki ของบริษัทลูกค้า) แต่ยังไม่มี Feature `/core/settings` (Profile, Password/2FA, Theme, Notification) และยังไม่มีหน้า User Guide/Help Center ของตัวเว็บ StrataRise เอง | `ไม่มี` | แยกให้ชัดระหว่างข้อมูล HR ของบริษัท (ข้อ 15/18) กับ User Preferences และ Platform Documentation ของตัวระบบ | `N/A (Read-only)` |

## [2026-12-15 08:50] อัปเดต 00-requirements.md เป็นฉบับ 120-Feature Master Blueprint (v4)

| คำสั่ง / สิ่งที่ถาม (Request) | สิ่งที่ทำ / ไฟล์ที่แก้ (Done & Files) | แตะ Backend / DB ไหม | เหตุผล / Trade-off | ผลตรวจ (Build / Test / Zero-Hardcode) |
| :--- | :--- | :--- | :--- | :--- |
| อัปเดต `00-requirements.md` ให้ครบทั้ง 120 Features เรียงตามโซนและแผนก | อัปเดต [00-requirements.md](file:///D:/DevProject/Project/StrataRise/plan/00-requirements.md) ส่วนหัวเป็น v4 และแทนที่ Section 2 ด้วยรายการ 120 Features ครบทั้ง 5 โซน (โซน 0: 19, โซน 1: 29, โซน 2: 26, โซน 3: 32, โซน 4: 14) โดยคง Section 1, 3, 4, 5 เดิมไว้ครบ | `ไม่มี (เอกสารแผน)` | รวมฐานเดิม 67 + เติมใหม่ 53 เป็น Master Blueprint ฉบับเดียวที่อ้างอิงเลขข้อได้ตรงกันทุกแผนก พร้อมปรับตัวเลขรวมโซน 3 (32 ข้อ) และ Quality & EHS (3 ข้อ) ให้ตรงกับจำนวนจริง | `N/A (Documentation)` |

## [2026-12-13 06:16] เพิ่มสเปกปุ่มภาษา TH/EN และ i18n Architecture ลงในแผน 01 และ 05

| คำสั่ง / สิ่งที่ถาม (Request) | สิ่งที่ทำ / ไฟล์ที่แก้ (Done & Files) | แตะ Backend / DB ไหม | เหตุผล / Trade-off | ผลตรวจ (Build / Test / Zero-Hardcode) |
| :--- | :--- | :--- | :--- | :--- |
| ยืนยันให้เพิ่มกติกาปุ่มภาษา `TH / EN` ลงในแผน | อัปเดต `plan/01-frontend-architecture.md` (เพิ่ม `core/i18n/language.service.ts`, `languageInterceptor` แนบ `Accept-Language`, และ §4.3 State-based `th.json`/`en.json` ไม่ใช้ `/th`/`/en` ใน URL) และอัปเดต `plan/05-cx-ux-ui-design-plan.md` (วางปุ่ม `TH \| EN` Monochrome บน Top Utility Header) | `ไม่มี (เอกสารแผน)` | ได้ระบบ 2 ภาษาที่สลับได้ทันทีและส่ง `Accept-Language` ให้ Backend โดยไม่ทำให้ Route Guards ซับซ้อน | `N/A (Documentation)` |

## [2026-12-13 06:15] ตอบคำถามเรื่องปุ่มภาษา TH/EN และ URL Routing

| คำสั่ง / สิ่งที่ถาม (Request) | สิ่งที่ทำ / ไฟล์ที่แก้ (Done & Files) | แตะ Backend / DB ไหม | เหตุผล / Trade-off | ผลตรวจ (Build / Test / Zero-Hardcode) |
| :--- | :--- | :--- | :--- | :--- |
| ถามว่าปุ่มภาษา TH/EN อยู่ในกฎข้อไหน และต้องใส่ `/th` หรือ `/en` ใน URL ไหม | ตรวจ `plan/01-frontend-architecture.md` (ยังไม่มีกฎ i18n) และแนะนำแนวทางไม่ใช้ `/th`/`/en` ใน URL สำหรับ Enterprise SaaS โดยใช้ `LanguageService` + `localStorage` + `Accept-Language` Header + ปุ่ม Monochrome บน Navbar แทน | `ไม่มี` | ลดความซับซ้อนของ Route Guards และ Deep Links ในระบบที่มี 3 Trust Zones (`/public`, `/core`, `/<module>`) | `N/A (Read-only)` |

## [2026-12-13 06:13] ยืนยันและขยาย Baseline จอคอม 17 นิ้วใน 05-cx-ux-ui-design-plan.md

| คำสั่ง / สิ่งที่ถาม (Request) | สิ่งที่ทำ / ไฟล์ที่แก้ (Done & Files) | แตะ Backend / DB ไหม | เหตุผล / Trade-off | ผลตรวจ (Build / Test / Zero-Hardcode) |
| :--- | :--- | :--- | :--- | :--- |
| ถามว่า UX/UI บอกหรือยังว่าเน้นเว็บใช้บนคอมขนาดจอ 17 นิ้วทั่วไป | ยืนยันว่าใส่ Baseline จอ 17 นิ้วไว้แล้วใน `plan/05-cx-ux-ui-design-plan.md` ข้อ 3.1 และเพิ่มรายละเอียด Desktop-First 17" (`1440px–1920px` Zoom 100%, ไม่มี Horizontal Scroll) ให้ชัดเจนขึ้น | `ไม่มี (เอกสารแผน)` | ย้ำสัดส่วนหลักของหน้าเว็บให้ตรงกับการใช้งานจริงบน Desktop 17 นิ้ว | `N/A (Documentation)` |

## [2026-12-13 06:11] เพิ่ม Visual Reference (Khaojai IT) และข้อยกเว้นปุ่ม/สีเฉพาะหน้าใน 05-cx-ux-ui-design-plan.md

| คำสั่ง / สิ่งที่ถาม (Request) | สิ่งที่ทำ / ไฟล์ที่แก้ (Done & Files) | แตะ Backend / DB ไหม | เหตุผล / Trade-off | ผลตรวจ (Build / Test / Zero-Hardcode) |
| :--- | :--- | :--- | :--- | :--- |
| อ้างอิง `https://khaojai.it/` โดยเว็บมีสีได้แต่ปุ่มหลักคงสี Monochrome เดิม และมีปุ่ม/สีเฉพาะหน้าได้ | อัปเดต `plan/05-cx-ux-ui-design-plan.md` ใส่ `https://khaojai.it/` เป็น Visual Reference พร้อมระบุว่าปุ่มมาตรฐานคง Monochrome เสมอ ยกเว้นปุ่มและสีเฉพาะหน้า | `ไม่มี (เอกสารแผน)` | เปิดความยืดหยุ่นให้บางหน้ามีสีเฉพาะตัวได้โดยไม่ทำลาย Consistency ของปุ่มหลักทั้งระบบ | `N/A (Documentation)` |

## [2026-12-13 06:08] ล็อกค่า Default Light Mode + Monochrome และ Monochrome Buttons ใน 05-cx-ux-ui-design-plan.md

| คำสั่ง / สิ่งที่ถาม (Request) | สิ่งที่ทำ / ไฟล์ที่แก้ (Done & Files) | แตะ Backend / DB ไหม | เหตุผล / Trade-off | ผลตรวจ (Build / Test / Zero-Hardcode) |
| :--- | :--- | :--- | :--- | :--- |
| กำหนดให้เว็บ Default เป็น Light Mode + Monochrome และทุกปุ่มต้องเป็น Monochrome เสมอแม้เปลี่ยน Theme | อัปเดต `plan/05-cx-ux-ui-design-plan.md` เพิ่ม Project Override ล็อก Theme Default เป็น Light Mode + Monochrome และกำหนด `--action-primary-*` / Secondary Buttons ให้เป็น Monochrome ทุก Theme จนกว่าผู้ใช้จะสั่งเปลี่ยน | `ไม่มี (เอกสารแผน)` | คุมความนิ่งระดับ Enterprise SaaS และป้องกัน Theme Switcher ดึงสี Brand Accent มาใส่ปุ่มโดยไม่ตั้งใจ | `N/A (Documentation)` |

## [2026-12-13 06:05] สร้างแผน 03, 05, 06, 07 ครบชุดใน plan/

| คำสั่ง / สิ่งที่ถาม (Request) | สิ่งที่ทำ / ไฟล์ที่แก้ (Done & Files) | แตะ Backend / DB ไหม | เหตุผล / Trade-off | ผลตรวจ (Build / Test / Zero-Hardcode) |
| :--- | :--- | :--- | :--- | :--- |
| นำไฟล์ที่เหลือจาก `fullstack-blueprint-skill\references` มาวางแผนใน `StrataRise\plan` | อ่าน `03`, `05`, `06`, `07` และสร้าง `plan/03-database-postgres-plan.md`, `plan/05-cx-ux-ui-design-plan.md`, `plan/06-testing-and-api-toggle-plan.md`, `plan/07-implementation-benchmark-plan.md` | `ไม่มี (เอกสารแผน)` | วางแผนครบทั้ง 7 หมวด (`01`–`07`) ในโฟลเดอร์ `plan/` ตามบริบทของ `StrataRise` (C# .NET 10 + PostgreSQL 17) | `N/A (Documentation)` |

## [2026-12-13 06:03] ปรับ Override อนุญาต Nested Ternary ใน 04-oop-clean-architecture-plan.md

| คำสั่ง / สิ่งที่ถาม (Request) | สิ่งที่ทำ / ไฟล์ที่แก้ (Done & Files) | แตะ Backend / DB ไหม | เหตุผล / Trade-off | ผลตรวจ (Build / Test / Zero-Hardcode) |
| :--- | :--- | :--- | :--- | :--- |
| อนุญาตให้ใช้ Nested Ternary (`a ? b : c ? d : e`) ได้ | แก้ไข `04-oop-clean-architecture-plan.md` เอา Nested Ternary ออกจากรายการห้ามทำ และเพิ่ม Project Override ให้อนุญาตใช้ในเคสสั้นๆ ที่อ่านเข้าใจทันที | `ไม่มี (เอกสารแผน)` | ยึด Override Precedence ของเจ้าของโปรเจกต์เหนือค่า Default ในสกิล | `N/A (Documentation)` |

## [2026-12-13 06:01] เขียนแผน 04-oop-clean-architecture-plan.md

| คำสั่ง / สิ่งที่ถาม (Request) | สิ่งที่ทำ / ไฟล์ที่แก้ (Done & Files) | แตะ Backend / DB ไหม | เหตุผล / Trade-off | ผลตรวจ (Build / Test / Zero-Hardcode) |
| :--- | :--- | :--- | :--- | :--- |
| ขอแผน `04-oop-clean-architecture-rules` ต่อ | อ่าน `04-oop-clean-architecture-rules.md` และเขียน `04-oop-clean-architecture-plan.md` ครอบคลุม Junior-Friendly Code, Zero-Hardcode 5 ชั้น, Rich Domain OOP, Pragmatic CQRS, Smart/Dumb UI, Local-First/Extract-on-Reuse และ Review Checklist | `ไม่มี (เอกสารแผน)` | วางกติกากลางของ OOP และ Anti-Bloat ให้ชัดทั้ง Backend/Frontend ก่อนลงมือออกแบบ DB และ Feature | `N/A (Documentation)` |

## [2026-12-13 05:58] เขียนแผน 02-backend-architecture-plan.md ตามคำสั่ง

| คำสั่ง / สิ่งที่ถาม (Request) | สิ่งที่ทำ / ไฟล์ที่แก้ (Done & Files) | แตะ Backend / DB ไหม | เหตุผล / Trade-off | ผลตรวจ (Build / Test / Zero-Hardcode) |
| :--- | :--- | :--- | :--- | :--- |
| ให้เขียน plan `02-backend-architecture` ไม่ใช่เขียนโค้ด backend | สร้าง `02-backend-architecture-plan.md` สรุปโครงสร้าง 4 Layers, `.env`, API Contract (RFC 7807 / `camelCase` / `PagedResult`), Security/Logging, Build Roadmap และ Open Decisions | `ไม่มี (เอกสารแผน)` | ผู้ใช้ต้องการวางแผนสถาปัตยกรรมให้ชัดก่อนลงมือเขียนฟีเจอร์จริง | `N/A (Documentation)` |

## [2026-12-13 05:52] จัดขอบเขต Repository (`frontend/`, `backend/`, `infra/`) และโครงสร้างโฟลเดอร์ตามกฎข้อ 1

| คำสั่ง / สิ่งที่ถาม (Request) | สิ่งที่ทำ / ไฟล์ที่แก้ (Done & Files) | แตะ Backend / DB ไหม | เหตุผล / Trade-off | ผลตรวจ (Build / Test / Zero-Hardcode) |
| :--- | :--- | :--- | :--- | :--- |
| ปรับโครงสร้างให้ตรงกับกฎข้อ 1 (`Repository Boundaries & Clean Architecture Structure`) | เพิ่ม `infra/docker-compose.yml` (PostgreSQL 17 + healthcheck), `frontend/.gitkeep`, `backend/Dockerfile` (multi-stage .NET 10) และโฟลเดอร์ย่อย `Behaviors/`, `Persistence/Configurations/`, `Persistence/Repositories/`, `Security/` (`.gitkeep`) | `Infra / Docker (PostgreSQL 17)` | แยกขอบเขต `frontend/`, `backend/`, `infra/` ระดับ Repository และเตรียมโฟลเดอร์ย่อยตาม `02-backend-architecture.md` ข้อ 1 และ `02-backend-dotnet.md` ข้อ 1 | `dotnet test` PASS (`UnitTests`: 6/6, `IntegrationTests`: 1/1), Zero-Hardcode PASS |

## [2026-12-13 05:51] วางโครงสร้าง Clean Architecture 4 Layers สำหรับ StrataRise (C# .NET 10)

| คำสั่ง / สิ่งที่ถาม (Request) | สิ่งที่ทำ / ไฟล์ที่แก้ (Done & Files) | แตะ Backend / DB ไหม | เหตุผล / Trade-off | ผลตรวจ (Build / Test / Zero-Hardcode) |
| :--- | :--- | :--- | :--- | :--- |
| วางโครงสร้าง Backend C# .NET ตาม Default ของ Blueprint | สร้าง `StrataRise.slnx` + 4 Layers + 2 Test Projects, `.gitignore`, `.env`/`.env.example`/`.env.local`, `BaseEntity`, `DomainException`, `PagedQuery`/`PagedResult`, `IAppDbContext`, `AppSettings` (Fail-Fast), `DotEnvLoader`, `AppDbContext` (Npgsql), `CorrelationIdMiddleware`, `GlobalExceptionMiddleware` (RFC 7807), `HealthController` (`/api/v1/health`) และ UnitTests | `Backend (No DB Migration yet)` | ใช้ .NET 10 + Npgsql 10.0.1 พร้อม DI ตรงๆ ไม่มี MediatR/Generic Repo เพื่อลด bloat และเปิดทางต่อ Auth + Features ได้ทันที | `dotnet test` PASS (`UnitTests`: 6/6, `IntegrationTests`: 1/1), Zero-Hardcode PASS |

## [2026-12-13 05:46] เจาะลึกชิ้นส่วนและหน้าที่ใน Layer 2-4

| คำสั่ง / สิ่งที่ถาม (Request) | สิ่งที่ทำ / ไฟล์ที่แก้ (Done & Files) | แตะ Backend / DB ไหม | เหตุผล / Trade-off | ผลตรวจ (Build / Test / Zero-Hardcode) |
| :--- | :--- | :--- | :--- | :--- |
| 2-4 คือ ตัวไหนทำงานอะไร | ระบุชื่อคลาส/ไฟล์จริงและลำดับการทำงานตั้งแต่ HTTP Request เข้า `WebApi` -> `Application` -> `Infrastructure` -> `Domain` | `ไม่มี` | อธิบายด้วย Flow จริงของ C# .NET เพื่อให้เห็นภาพก่อนเริ่มวางโครงสร้างไฟล์ | `N/A (Read-only)` |

## [2026-12-13 05:45] อธิบายหน้าที่ของแต่ละ Layer และบทบาทของ Domain OOP

| คำสั่ง / สิ่งที่ถาม (Request) | สิ่งที่ทำ / ไฟล์ที่แก้ (Done & Files) | แตะ Backend / DB ไหม | เหตุผล / Trade-off | ผลตรวจ (Build / Test / Zero-Hardcode) |
| :--- | :--- | :--- | :--- | :--- |
| อธิบายหน้าที่แต่ละ Layer และตรวจความเข้าใจเรื่อง Domain | อธิบายหน้าที่ 4 Layers (`Domain`, `Application`, `Infrastructure`, `WebApi`) และย้ำจุดต่างระหว่างการ import `Domain` ใช้ภายในกับห้ามโยน Entity ออก API ตรงๆ | `ไม่มี` | ปรับความเข้าใจให้ตรงตาม Clean Arch และกฎ No Raw Entities ใน `02-backend-architecture.md` | `N/A (Read-only)` |

## [2026-12-13 05:43] อธิบายโครงสร้างมาตรฐาน C# .NET Clean Architecture

| คำสั่ง / สิ่งที่ถาม (Request) | สิ่งที่ทำ / ไฟล์ที่แก้ (Done & Files) | แตะ Backend / DB ไหม | เหตุผล / Trade-off | ผลตรวจ (Build / Test / Zero-Hardcode) |
| :--- | :--- | :--- | :--- | :--- |
| ปกติ C# เขาวางโครงสร้างกันยังไง | อธิบายโครงสร้าง Clean Architecture 4 Projects (`.sln` + `Domain`, `Application`, `Infrastructure`, `WebApi` + `tests/`) และ Dependency Direction สำหรับ C# .NET | `ไม่มี` | ตอบเชิงสถาปัตยกรรมตามกฎ `02-backend-dotnet.md` และ `02-backend-architecture.md` แบบไม่ยัดเยียด Library บวม | `N/A (Read-only)` |

## [2026-12-13 05:41] ดึง 02-backend-architecture.md มาเตรียมวางโครงสร้าง Backend

| คำสั่ง / สิ่งที่ถาม (Request) | สิ่งที่ทำ / ไฟล์ที่แก้ (Done & Files) | แตะ Backend / DB ไหม | เหตุผล / Trade-off | ผลตรวจ (Build / Test / Zero-Hardcode) |
| :--- | :--- | :--- | :--- | :--- |
| ดึง `02-backend-architecture.md` จาก `fullstack-blueprint-skill\references` มาวางโครงสร้างโปรเจกต์ `StrataRise` | อ่าน `02-backend-architecture.md` และตรวจโฟลเดอร์ `StrataRise` (ยังว่างเปล่า) พร้อมสรุปโครงสร้าง Clean Arch 4 Layers และถาม Intake 3 ข้อก่อนสร้างไฟล์ | `ไม่มี` | โจทย์ยังไม่ระบุ Stack, Auth Strategy และ API Boundaries จึงถามดักก่อนไม่เดา Stack มั่ว | `N/A (Read-only)` |
