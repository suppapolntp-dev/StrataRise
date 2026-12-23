# 01. StrataRise Frontend Specification & Architecture (Angular Standalone SaaS)

> **Target Product:** StrataRise Multi-Tenant Composable ERP (`D:\DevProject\Project\StrataRise`)  
> **Framework Baseline:** Angular v18 / v19+ (100% Standalone Components, Signals, `ChangeDetectionStrategy.OnPush`, Strict TypeScript)  
> **Architecture Style:** **Layer-First Modular Structure** (`core/`, `page/`, `component/`, `api/`, `types/`) ภายใน `frontend/src/app/`  
> **Agent Directive:** อ่านไฟล์นี้คู่กับ [AGENTS.md](../AGENTS.md) (กฎ **HrmSaas UI Reuse**: ตรวจและก็อป UI ทั้งโมดูลจาก `HrmSaas\frontend` แปลงเฉพาะ Model/DTO/API/CSS Token) และ `00-requirements.md` ก่อนเขียนโค้ด Angular ทุกครั้ง ห้าม Mock Data ลอยๆ บน UI และห้ามทิ้ง `console.log()` ใน Production

---

## 1. Architectural Overview & Core Directives

1. **System & Repository Boundary:** แยก `frontend/` (Presentation & Client State), `backend/` (API, Business Logic, Data Access), และ `infra/` (Docker Compose, Reverse Proxy, CI/CD) ออกจากกันชัดเจน
2. **100% Standalone & OnPush Everywhere:** ห้ามสร้าง `NgModule` ใช้ Standalone Components, Functional Guards (`CanMatchFn`, `CanActivateFn`), Functional Interceptors (`HttpInterceptorFn`) และกำหนด `changeDetection: ChangeDetectionStrategy.OnPush` ทุก Component
3. **Junior-Friendly Explicit State (เรียบง่าย อ่านตรงๆ ไม่ซ่อนท่ายาก):**
   - ประกาศ `signal()` แยกตัวแปรชัดเจนใน Page/Store เช่น `isLoading = signal(false)`, `items = signal<EmployeeDto[]>([])`, `errorMessage = signal<string | null>(null)` **ห้าม** ห่อด้วย Generic State Wrapper ซับซ้อน
   - ใช้ RxJS เท่าที่จำเป็น (`.pipe(takeUntilDestroyed(this.destroyRef))`, `debounceTime`) **ห้าม** เขียน Operator ซ้อนยาวอ่านยาก
   - เขียน Logic เรียงจากบนลงล่างด้วย `if / else`, `for`, Early Return ห้าม Nested Ternary
4. **Zero Mock Data Rule:** ห้ามฝัง Array ข้อมูลจำลองใน `.ts` หรือ `.html` ทุกหน้าจอต้องดึงจาก Backend API จริงผ่าน `api/` เท่านั้น และต้องรองรับ 5 UI States ครบ (`Default`, `Hover/Focus`, `Loading Skeleton`, `Empty`, `Error`)
5. **Frontend OOP Discipline (`types/`):** คลาสหรือโมเดลใน `types/` ใช้สำหรับ DTO, Enum และ Light UI ViewModel/Formatter เท่านั้น **ห้าม** นำ Business Rules หนัก (เช่น คำนวณภาษี, เงินเดือน, ต้นทุน FIFO, สิทธิ์อนุมัติ) มาคำนวณฝั่ง Frontend
6. **ASCII Kebab-Case Routes & 3 Trust Zones:** เส้นทางทั้งหมดต้องเป็นภาษาอังกฤษพิมพ์เล็กคั่นด้วย `-` (ห้ามใช้ภาษาไทยใน URL) และแยก 3 โซน (`/public/*`, `/core/*`, `/<module>/*`)

---

## 2. Folder Structure (`frontend/` — Layer-First Architecture)

วางโครงสร้างทั้งหมดไว้ภายใต้ `frontend/src/` เพื่อไม่ให้ขัดกับ Angular CLI, `tsconfig`, และ Vite/esbuild bundler โดยแบ่งความรับผิดชอบของแต่ละโฟลเดอร์ดังนี้:

```text
frontend/
├── proxy.conf.json                     # Dev reverse proxy -> Backend API (Same-Origin Cookie / Relative /api)
└── src/
    ├── styles/
    │   ├── _tokens.css                 # Master CSS Custom Properties (60-30-10 Apple.com Light/Dark, 8pt Grid)
    │   ├── _utilities.css              # Global utilities (tabular-nums, status-dot, buttons, skeleton)
    │   ├── _shared-layout.css          # Shared page/card/section layout classes (@import ใน CSS เฉพาะหน้า)
    │   └── styles.css                  # Global entrypoint importing tokens & base reset
    └── app/
        ├── app.config.ts               # ApplicationConfig, provideRouter, provideHttpClient, APP_CONFIG
        ├── app.routes.ts               # Root lazy-loaded route tree แยก 3 Trust Zones + Guards
        │
        ├── core/                       # Singleton infrastructure, Auth, Guards, HTTP Interceptors, Shells
        │   ├── config/
        │   │   └── app-config.token.ts # InjectionToken<AppConfig> (apiBaseUrl, pageSize — NO secrets)
        │   ├── i18n/
        │   │   └── language.service.ts # Signal-based TH/EN state + localStorage persistence
        │   ├── auth/
        │   │   ├── auth-session.store.ts    # Current user, active tenant/company/branch, modules, permissions
        │   │   ├── auth.guard.ts            # sessionGuard, guestOnlyGuard
        │   │   ├── module-entitlement.guard.ts # เช็ก TenantModuleEntitlement ก่อนเข้า /<module>/*
        │   │   └── permission.guard.ts      # permissionGuard('<domain>.<action>')
        │   ├── http/
        │   │   ├── api-toggle.service.ts        # Signal-based API ON/OFF switch
        │   │   ├── api-toggle.interceptor.ts    # คืน 503 ProblemDetails เมื่อ API toggle = OFF
        │   │   ├── credentials.interceptor.ts   # withCredentials: true + X-XSRF-TOKEN header
        │   │   ├── tenant-context.interceptor.ts # Injects X-Company-Id / X-Branch-Id headers
        │   │   ├── language.interceptor.ts       # Injects Accept-Language (th | en)
        │   │   └── problem-details.interceptor.ts # Maps RFC 7807 ProblemDetails + 401 redirect
        │   ├── directives/
        │   │   └── has-permission.directive.ts # *appHasPermission="'payroll.run'"
        │   └── layout/
        │       ├── public-shell.component.ts    # Shell สำหรับ Zone A (/public/*) ไม่มี Sidebar พนักงาน
        │       ├── core-shell.component.ts      # Shell สำหรับ Zone B (/core/*) ประตูหลักพนักงาน
        │       └── dept-shell.component.ts      # Shell สำหรับ Zone C (/<module>/*) เฉพาะแผนกที่ได้รับสิทธิ์
        │
        ├── page/                       # หน้าเว็บจริง (Smart Containers): .ts logic + .html + .css เฉพาะหน้า
        │   ├── auth/                   # login, select-company
        │   ├── public/                 # careers/:tenantSlug, offers/:token, rfq/:token, quotes/:token, csat/:token
        │   ├── core/                   # dashboard, attendance, leaves, expenses, vault, approvals, requests, directory
        │   ├── hrm/                    # employees, recruitment (ATS), payroll, onboarding, ...
        │   ├── it/                     # assets, helpdesk, licenses
        │   ├── accounting/             # gl, ar, ap, tax, fixed-assets
        │   ├── sales/                  # leads, quotations, orders
        │   ├── procurement/            # vendors, pr, rfq, po
        │   ├── inventory/              # sku, movements, transfers
        │   ├── marketing/              # campaigns, pricing
        │   ├── executive/              # bi-dashboard
        │   └── platform/               # tenants, module-entitlements, billing (SuperAdmin)
        │
        ├── component/                  # Reusable Dumb UI Components (ห้าม Inject HttpClient เด็ดขาด!)
        │   ├── button/                 # Standardized buttons & action bars
        │   ├── table/                  # High-density server-side paginated/sorted data table
        │   ├── sidebar/                # Dynamic menu sidebar (กรองตาม Entitlement + Permission)
        │   ├── navbar/                 # Top bar (company/branch switcher, user menu, API ON/OFF toggle)
        │   ├── drawer/                 # Slide drawer สำหรับดูรายละเอียด/แก้ไขด่วน
        │   ├── modal/                  # Confirm dialog & form modal
        │   ├── search/                 # Autocomplete search (เชื่อม API ผ่าน event) & In-page search bar
        │   ├── state-container/        # Loading skeleton / Empty / Error / Data wrapper
        │   ├── status-indicator/       # 6px dot + semantic text (Strict NO BADGE policy)
        │   └── form-field/             # Label, input wrapper, inline RFC 7807 validation error
        │
        ├── api/                        # HTTP API Services สำหรับคุยกับ Backend (1 ไฟล์หรือ 1 โฟลเดอร์ต่อฝ่าย)
        │   ├── auth.api.ts             # Login, logout, me, switch-context
        │   ├── public.api.ts           # Public careers, offers, rfq, quotes, csat (Anonymous)
        │   ├── core.api.ts             # ESS attendance, leaves, expenses, vault, approvals, requests, directory
        │   ├── hrm.api.ts              # HR & Payroll endpoints
        │   ├── it.api.ts               # IT Asset & Helpdesk endpoints
        │   ├── accounting.api.ts       # GL, AR, AP, Tax endpoints
        │   └── platform.api.ts         # SuperAdmin tenant & entitlement endpoints
        │
        └── types/                      # DTO Interfaces, Enums, และ OOP ViewModels ที่ Frontend ใช้ร่วมกัน
            ├── common/                 # api-response.types.ts (PagedResult<T>, ProblemDetails, LookupItem)
            ├── core/                   # core.types.ts, document-vault.model.ts
            ├── hrm/                    # employee.types.ts, payroll.types.ts
            └── ...                     # แยกตามโดเมนเพื่อไม่ให้ไฟล์เดียวใหญ่เกินไป
```

### กฎเหล็กการวางไฟล์ในแต่ละ Layer
- **`page/`:** เก็บเฉพาะ Smart Container ของหน้านั้น (`<name>-page.component.ts`, `.html`, `.css`) CSS ในนี้ต้องเป็น Style เฉพาะหน้านั้นจริงๆ ถ้าหน้าอื่นใช้ด้วยให้ย้ายไป `styles/_shared-layout.css` หรือ `component/`
- **`component/`:** เป็น **Pure Presentational (Dumb Component)** เท่านั้น รับข้อมูลผ่าน `input()` และส่ง Event ออกผ่าน `output()` **ห้าม** Inject Service ใน `api/` หรือ `HttpClient` เข้ามาใน `component/` (แม้แต่ `search/` Autocomplete ก็ต้องส่ง search query ผ่าน `output()` ให้ `page/` เป็นคนยิง `api/`)
- **`api/`:** ทำหน้าที่ยิง HTTP และ map Response/Error เท่านั้น ห้ามเก็บ UI state ของหน้าใดหน้าหนึ่ง
- **`types/`:** เก็บ TypeScript `interface`, `type`, `enum` และ OOP ViewModel class ที่ใช้ร่วมกันข้าม `page/`, `component/`, `api/`

---

## 3. Dynamic RBAC, Entitlement & 3 Trust Zones Routing

> **Role vs Permission Rule:** ห้าม Hardcode ชื่อ Role (`'Admin'`, `'HR'`, `'IT'`) ในโค้ด Angular ให้ใช้ **Dynamic Permission Keys** (`*appHasPermission`, `permissionGuard`) ร่วมกับ **Module Entitlement** (`moduleEntitlementGuard`)

1. **Zone A: Public External (`/public/*`)**
   - ใช้ `PublicShellComponent` ไม่ติด `sessionGuard` และไม่ส่ง Employee Session Cookie
   - ใช้สำหรับ `/public/careers/:tenantSlug`, `/public/offers/:token`, `/public/rfq/:token`, `/public/quotes/:token`, `/public/csat/:token`
2. **Zone B: Core Employee Portal (`/core/*`)**
   - ใช้ `CoreShellComponent` + `sessionGuard` เปิดให้พนักงานทุกคนที่ Login แล้วใช้งาน ESS, Approval Inbox, Internal Service Portal, Directory และ Document Vault
3. **Zone C: Department Workspaces (`/<module>/*`)**
   - ใช้ `DeptShellComponent` + `sessionGuard` + `moduleEntitlementGuard('<module>')` + `permissionGuard('<domain>.<action>')`
   - หาก Tenant ไม่ได้ซื้อโมดูลนั้น (เช่น ซื้อแค่ HRM) เมนูของโมดูลอื่นจะไม่แสดง และหากพิมพ์ URL ตรงระบบจะกันออกด้วย Guard ทันที

---

## 4. Core Frontend Infrastructure Rules

### 4.1 HTTP Pipeline & Interceptor Order
ทุก Request ไปยัง `/api/*` ต้องผ่านลำดับนี้:
0. **`apiToggleInterceptor`:** หาก `ApiToggleService.isApiEnabled()` เป็น `false` (`API: OFF`) ให้คืนค่า `503 Service Unavailable` (`ProblemDetails`) ทันทีเพื่อพิสูจน์ว่าหน้าเว็บไม่มี Mock/Hardcode Fallback
1. **`credentialsInterceptor`:** แนบ `withCredentials: true` และ Header `X-XSRF-TOKEN` สำหรับ State-Changing Requests (ยกเว้น `/public/*` ที่ไม่ใช้ Session Cookie)
2. **`tenantContextInterceptor`:** แนบ `X-Company-Id` / `X-Branch-Id` จาก `AuthSessionStore`
3. **`languageInterceptor`:** แนบ Header `Accept-Language: th | en` จาก `LanguageService` เพื่อให้ Backend คืนข้อความ Validation / `ProblemDetails` ตรงภาษาที่ผู้ใช้เลือก
4. **`problemDetailsInterceptor`:** ดัก `401` ล้าง Session State แล้วพาไป `/auth/login`, ดัก `403` แจ้งเตือนสุภาพ, และแปลง Error ทั้งหมดเป็น `ProblemDetails`

### 4.2 Development Proxy & Runtime Config (`APP_CONFIG`)
- เรียก Backend ผ่าน **Relative Path** (`/api/v1/...`) ผ่าน `proxy.conf.json` ในเครื่อง Dev เพื่อเลี่ยงปัญหา CORS และรองรับ `HttpOnly` Same-Origin Cookie
- **ห้าม** Hardcode URL (`http://localhost:...`) ลงใน `api/` หรือ `page/` ให้ดึง `apiBaseUrl` จาก `APP_CONFIG` และ **ห้าม** อ่านไฟล์ `.env` ฝั่ง Backend หรือเก็บ Secret ไว้ใน Frontend

### 4.3 Bilingual Support (`TH / EN`) — State-Based Switching (No URL Prefix)
- **ไม่ใช้ `/th` หรือ `/en` ใน URL:** เพื่อรักษาความเรียบง่ายของ 3 Trust Zones (`/public/*`, `/core/*`, `/<module>/*`), Route Guards และ Deep Links
- **`LanguageService` (`core/i18n/language.service.ts`):** จัดเก็บ `currentLang = signal<'th' | 'en'>('th')` ลง `localStorage` (`stratarise_lang`) และรองรับการสลับภาษาแบบ Instant โดยไม่ต้อง Reload หน้า
- **Translation Assets:** แยกไฟล์คำแปลไว้ที่ `frontend/src/assets/i18n/th.json` และ `en.json` (ห้าม Hardcode ข้อความป้ายกำกับสลับภาษาปนกันใน Template)

---

## 5. Screen Inventory (รอเติมเต็มหลังจบ Stage 1.1 & Stage 2)

> ตาราง Screen Inventory รายหน้า (Route, Page Component, Permission Key, Entitlement) จะถูกสร้างเพิ่มเติมในไฟล์นี้หลังจากสรุป **Phase 1 MVP Scope (Stage 1.1)** และยืนยัน **Stage 2** ใน `fullstack-blueprint-skill`
