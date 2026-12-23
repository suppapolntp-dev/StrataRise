# Error Analysis & Prevention Log

<!-- ERROR_ENTRIES_START -->

## [2026-12-23 08:22] `TS2339`: `Property 'currentLang' does not exist on type 'LanguageService'`

- **จุดที่เกิด (Location):** `hrm-attendance-page`, `hrm-payroll-page`, `hrm-recruitment-page`, `hrm-talent-page`, `hrm-welfare-compliance-page` (`.component.ts`)
- **อาการ / ข้อความ Error:**
  > `TS2339: Property 'currentLang' does not exist on type 'LanguageService'.`
- **วิเคราะห์สาเหตุ (Root Cause):** `LanguageService` ประกาศ signal ภาษาชื่อ `language()` (ไม่ใช่ `currentLang()`)
- **วิธีแก้ (Resolution):** เปลี่ยน `this.language.currentLang() === 'th'` เป็น `this.language.language() === 'th'` ครบทั้ง 5 ไฟล์
- **แนวทางเลี่ยงในครั้งหน้า (Prevention Rule):** ใช้ `this.language.language()` เสมอเมื่ออ่านภาษาปัจจุบันจาก `LanguageService`

## [2026-12-23 07:57] Table Action Column & Toolbar Search Layout Glitch (ERP 14 หน้า)

- **จุดที่เกิด (Location):** `sales/quotations`, `sales/orders`, `procurement/orders`, `accounting/ar-ap` และช่องค้นหาในหน้า ERP ทั้ง 14 หน้า
- **อาการ / ข้อความ Error:**
  > แสดงผลตาราง/ปุ่ม Action เบี้ยวแนวตั้งและช่องค้นหายืดเต็มบรรทัดดัน dropdown ตกบรรทัด ("page เอ๋ออะ")
- **วิเคราะห์สาเหตุ (Root Cause):** (1) ใส่ `style="display: flex; ..."` ตรงบน `<td>` ทำให้เสีย behavior `table-cell` ของ HTML table (ความสูง/เส้นขอบไม่เท่ากัน), (2) `<input class="sr-field-input" type="search">` ข้างใน `.sr-toolbar` ขาดคลาส `.sr-toolbar__search` (`max-width: 320px`) เลยยืดเต็ม 100%
- **วิธีแก้ (Resolution):** หุ้มปุ่มด้วย `<div style="display: inline-flex; gap: 10px; align-items: center; justify-content: flex-end;">` ภายใน `<td>` ปกติ และเติม `.sr-toolbar__search` ครบทั้ง 14 หน้า ยืนยันด้วย `npx ng build` PASS (`0 errors`, `0 warnings`)
- **แนวทางเลี่ยงในครั้งหน้า (Prevention Rule):** ห้ามใส่ `display: flex` บน `<td>`/`<th>` โดยตรงเด็ดขาด ให้ใส่บน `<div>` ข้างในแทน และใช้ `.sr-toolbar__search` กับช่องค้นหาใน `.sr-toolbar` ทุกครั้ง

## [2026-12-23 06:35] `TS2322`: `actionLabel` บน `EmptyStateComponent` ไม่รับค่า `undefined`

- **จุดที่เกิด (Location):** `frontend/src/app/page/audit/logs/audit-logs-page.component.ts` (บรรทัด `156`)
- **อาการ / ข้อความ Error:**
  > `TS2322: Type '"ล้างตัวกรอง" | "Clear filters" | undefined' is not assignable to type 'string | null'.`
- **วิเคราะห์สาเหตุ (Root Cause):** `EmptyStateComponent.actionLabel` ถูกประกาศ type เป็น `input<string | null>(null)` แต่ ternary ใน template คืน `undefined` เมื่อไม่มีตัวกรอง
- **วิธีแก้ (Resolution):** เปลี่ยน fallback ใน ternary จาก `undefined` เป็น `null` แล้วรัน `npx ng build` + `npx ng test --watch=false` ใหม่
- **แนวทางเลี่ยงในครั้งหน้า (Prevention Rule):** เวลาส่งค่าว่างเข้า Angular signal input ที่รับ `string | null` ให้ใช้ `null` เสมอ (ห้ามใช้ `undefined`)

## [2026-12-23 04:39] `GET /api/v1/audit-logs` และ `/api/v1/platform/billing/invoices` คืน `409 Conflict` (`Nullable.Value`) สำหรับ `superadmin`

- **จุดที่เกิด (Location):** `backend/src/StrataRise.Infrastructure/Persistence/AppDbContext.cs` (บรรทัด `79–134`) และ `PlatformAdmin` บน tenant-scoped controllers (`RbacController`, `DocumentSequenceController`, `SystemConfigController`, `IntegrationsController`, `OrganizationsController`)
- **อาการ / ข้อความ Error:**
  > `Unhandled exception 409 Method=GET Path=/api/v1/audit-logs` & `/api/v1/platform/billing/invoices` — `System.InvalidOperationException: Cannot read the Value property of a Nullable object that has no value. Check HasValue before reading Value.`
- **วิเคราะห์สาเหตุ (Root Cause):**
  1. Global Query Filter ทั้ง 27 ตารางใน `AppDbContext.OnModelCreating` เขียนเงื่อนไข `!e.IsDeleted && (!_tenantContext.CurrentTenantId.HasValue || e.TenantId == _tenantContext.CurrentTenantId.Value)` ซึ่ง EF Core ดึง expression ของ parameter ออกมาประเมินก่อนส่ง SQL โดย **ไม่ short-circuit `||`** ดังนั้นเมื่อ `CurrentTenantId` เป็น `null` (บัญชี `superadmin@stratarise.local`) EF Core จึงอ่าน `.Value` แล้วโยน `InvalidOperationException` ซึ่ง `GlobalExceptionMiddleware` แปลงเป็น `409 Conflict`
  2. นอกจากนี้ `RbacController`, `DocumentSequenceController`, `SystemConfigController`, `IntegrationsController` และ `OrganizationsController` ยังไม่มี active tenant scope filter สำหรับ `PlatformAdmin` จึงจะโยน `DomainException("Active tenant context is required.")` เมื่อ `superadmin` เรียกใช้ `/it/security` หรือ `/platform/billing-api`
- **วิธีแก้ (Resolution):**
  1. เปลี่ยน Global Query Filter ทั้ง 27 จุดใน `AppDbContext.cs` จาก `_tenantContext.CurrentTenantId.Value` เป็น `_tenantContext.CurrentTenantId.GetValueOrDefault()` (คง PostgreSQL `FORCE RLS` ไว้ 100%)
  2. เพิ่ม `[AllowPlatformAdminTenantScope]` (`PlatformAdminTenantScopeFilter`) ใน `PermissionAuthorization.cs` และติดให้ 5 controllers ดังกล่าว (รองรับ `X-Tenant-Id` หรือ fallback เป็น `stratarise-demo` เฉพาะ `PLATFORM_ADMIN`)
  3. ยืนยันผล: `dotnet test` (`Unit 22/22`, `Integration 7/7`), rebuild `stratarise-api`, และ smoke test `superadmin` (`12/12 = 200 OK`) + `admin` (`10/10 = 200 OK`, `/platform/tenants = 403`)
- **แนวทางเลี่ยงในครั้งหน้า (Prevention Rule):** ใน EF Core `HasQueryFilter` ห้ามใช้ `.Value` กับ `Nullable<T>` หลัง `||` ให้ใช้ `.GetValueOrDefault()` เสมอ และทุก controller ที่ต้องรองรับ `PlatformAdmin` ควรติด `[AllowPlatformAdminTenantScope]` เพื่อบังคับผูก tenant scope ให้ `FORCE RLS` ทำงานอย่างถูกต้อง

## [2026-12-23 03:52] `GET /api/v1/core/*` คืน `400` เมื่อเปิดด้วยบัญชี `PlatformAdmin` (`tenant_id = null`)

- **จุดที่เกิด (Location):** `backend/src/StrataRise.Application/Features/Core/CoreService.cs` (`RequireContext`) & `frontend/src/app/app.routes.ts`
- **อาการ / ข้อความ Error:**
  > `Unhandled exception 400 Method=GET Path=/api/v1/core/approvals` — `DomainException: Active tenant and user context are required for Core Employee Portal.` (ทำให้ผู้ใช้เข้าใจผิดว่า Docker API ล่ม)
- **วิเคราะห์สาเหตุ (Root Cause):** Docker (`stratarise-api`, `stratarise-db`, `stratarise-caddy`) ทำงานปกติและ `/api/v1/health` ตอบ `connected` ปกติ แต่เบราว์เซอร์เปิด `/core/*` ด้วย Session ของ `superadmin@stratarise.local` (`PlatformAdmin` ซึ่ง `tenant_id = null` ไม่ผูกกับบริษัทใด) และ Route `/core/*` ยังไม่มี Guard กันไว้ จึงยิง `/api/v1/core/*` แล้วโดน `RequireContext()` ปฏิเสธด้วย `400`
- **วิธีแก้ (Resolution):** เพิ่ม `tenantPortalGuard` ใน `frontend/src/app/core/auth/auth.guard.ts` และครอบ route group `/core` ใน `frontend/src/app/app.routes.ts` เพื่อพาผู้ใช้ `PlatformAdmin` ที่ไม่มี `tenantId` กลับไป `/platform/tenants` อัตโนมัติแทนการยิง API ที่ไม่รองรับบัญชีนี้
- **แนวทางเลี่ยงในครั้งหน้า (Prevention Rule):** ทุกกลุ่ม route ที่บังคับ `tenant_id` (`Zone B /core/*`, `Zone C /<dept>/*`) ต้องมี route guard เช็ก `user.tenantId` แยกจาก `PlatformAdmin` เสมอ และในการทดสอบควรแยกบัญชีชัด (`superadmin@stratarise.local` → `/platform/*`, `admin@stratarise.local` → `/core/*`)

## [2026-12-23 01:34] Overlay Backdrop บัง Popover ใน Top Navbar (`z-index` Stacking Context Trap)

- **จุดที่เกิด (Location):** `frontend/src/styles/_shell.css` (`.sr-overlay-dismiss` + `.sr-topbar` + `.sr-popover-panel`)
- **อาการ / ข้อความ Error:**
  > คลิกเมนูใน App Switcher popover และ Profile popover ด้วยเมาส์ไม่ได้ เพราะ `div.sr-overlay-dismiss` ทับอยู่ข้างบนแล้วปิด popover แทนที่จะกดปุ่มเมนู
- **วิเคราะห์สาเหตุ (Root Cause):** `.sr-topbar` มี `position: sticky; z-index: var(--z-topbar)` (`30`) จึงสร้าง Stacking Context ใหม่ ทำให้ `.sr-popover-panel` (`z-index: 50`) ถูกขังอยู่ภายในชั้น `30` ขณะที่ `.sr-overlay-dismiss` เป็น sibling นอก `.sr-topbar` ที่มี `z-index: calc(var(--z-popover) - 1)` (`49`) จึงลอยทับทั้ง Topbar และ Popover
- **วิธีแก้ (Resolution):** ลด `z-index` ของ `.sr-overlay-dismiss` (desktop popover) เป็น `calc(var(--z-topbar) - 1)` (`29`) เพื่อให้กดด้านนอกปิดได้โดยไม่ทับ Popover ใน `.sr-topbar` และคง `calc(var(--z-sidebar) - 1)` (`39`) เฉพาะ `.is-mobile-backdrop`
- **แนวทางเลี่ยงในครั้งหน้า (Prevention Rule):** เวลาสร้าง overlay/backdrop สำหรับปิด popover ต้องเทียบ `z-index` กับ Stacking Context ชั้นนอกสุดของ Container ที่ห่อ popover เสมอ ไม่ใช่แค่เทียบกับ `z-index` ของตัว popover เอง

## [2026-12-22 02:58] Angular Component Style Budget Exceeded (`app-shell.component.css`)

- **จุดที่เกิด (Location):** `frontend/src/app/core/layout/app-shell.component.css` (คำสั่ง `npx ng build`)
- **อาการ / ข้อความ Error:**
  > `X [ERROR] src/app/core/layout/app-shell.component.css exceeded maximum budget. Budget 8.00 kB was not met by 184 bytes with a total of 8.18 kB.`
- **วิเคราะห์สาเหตุ (Root Cause):** วางสไตล์โครงสร้าง Global Shell (Topbar, Sidebar, Popovers, Search dropdown และ Responsive breakpoints) ทั้งหมดไว้ใน component-scoped stylesheet (`app-shell.component.css`) ซึ่งเกิน `anyComponentStyle` budget ของ `angular.json` (`4kB` warning / `8kB` error)
- **วิธีแก้ (Resolution):** ย้ายสไตล์โครงสร้าง Shell ที่ใช้ร่วมกันไปไว้ที่ `frontend/src/styles/_shell.css` (prefix `.sr-*`) แล้ว import ใน `frontend/src/styles.css` ทำให้ `app-shell.component.css` เหลือเฉพาะ `:host` และ `.content` (~100 bytes) โดยไม่ต้องขยาย budget
- **แนวทางเลี่ยงในครั้งหน้า (Prevention Rule):** สไตล์ระดับ App Shell, Layout กลาง, และ Popovers ที่ใช้ร่วมทั้งระบบให้แยกเป็น partial ใน `frontend/src/styles/_*.css` และ import ผ่าน `styles.css` เสมอ ส่วน `*.component.css` เก็บเฉพาะสไตล์เฉพาะตัวของ Component นั้นเพื่อให้ผ่าน budget `4kB`
