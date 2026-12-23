# FRONTEND-AUDIT — StrataRise Web (`frontend/`)

> **Audit Standard:** Comprehensive 11-Phase Frontend Audit (Post-Slice 0 Foundation & 18-Piece Design Gap Audit)  
> **Audit Date:** 2026-12-23  
> **Mode:** Strict Read-Only Audit (Zero application source files modified during audit)  
> **Production Readiness Verdict:** **NOT READY (Slice 0 Shell & Platform UI Built — Missing Shared Components, Mobile Search, Error Pages & Runtime Verification)**

---

## 1. Executive Summary

Since the previous Pre-Slice 0 audit (`2026-12-22`), **9 of 11 original findings (`FE-001`, `FE-002`, `FE-004`, `FE-005`, `FE-007`, `FE-008`, `FE-009`, `FE-010`, `FE-011`) have been resolved.** The app now ships a working Angular 22.2.3 Shell (`AppShellComponent`), cookie/CSRF/`API: ON-OFF` interceptor pipeline, `ThemeService`, `LanguageService` with `<html lang>` sync, `safe-storage.ts`, Google Fonts (`Inter` + `Anuphan`), and 4 implemented screens (`/auth/login`, `/auth/select-company`, `/core/dashboard`, `/platform/tenants`).

Production build (`ng build`) and unit tests (`ng test --watch=false`) pass cleanly (**`5/5` test files, `13/13` tests**), with **zero badge pills**, **zero directional accent borders**, and **zero raw hex colors outside `_tokens.css`**.

However, answering the core audit question (*"design has table, search, sidebar, navbar — what's missing?"*):
- In **Design Spec (`design.md` §2.6)**, all **18/18** shared UI pieces are already locked.
- In **Actual Code (`frontend/src/app/component/`)**, only **3 primitives** (`FormFieldComponent`, `StatusIndicatorComponent`, `SlideOverDrawerComponent`) plus `AppShellComponent` and plain CSS classes (`.sr-table`, `.sr-btn*`) exist — **~14 locked components/patterns are still missing**, alongside **4 × P1**, **6 × P2**, and **3 × P3** active defects.
- **Browser runtime inspection & 10-viewport screenshots** remain **`Not Evaluated`** in this pass (static source + build + Vitest only).

---

## 2. Project Overview

| Item | Verified Value |
| :--- | :--- |
| Product | StrataRise Multi-Tenant Composable ERP (122 Features → 69 Planned Pages across 3 Trust Zones) |
| Framework | Angular `^22.2.0` (`@angular/cli ^22.2.3`, `@angular/build ^22.2.3`), TypeScript `~6.0.2` |
| Reactivity / Testing | Signals + OnPush + RxJS `~7.8.0`, Vitest `v5.1.2`, jsdom `^30.0.0` |
| Styling Strategy | Pure CSS + 3-Tier Design Token Partials (`_tokens.css`, `_utilities.css`, `_shared-layout.css`, `_shell.css`, `_auth.css`) |
| External UI Kits | None (zero bloated component dependencies) |
| Specifications | [design.md](file:///d:/DevProject/Project/StrataRise/design.md) (18/18 locked UI styles), [05-cx-ux-ui-design-plan.md](file:///d:/DevProject/Project/StrataRise/plan/05-cx-ux-ui-design-plan.md), `05-ux-ui-design-rules.md` |
| Backend Proxy | Caddy Dev HTTPS (`infra/caddy/Caddyfile` → `https://localhost/api/*` → `backend:8080`) |

---

## 3. Audit Scope

**Audited (Evidence-Backed):**
- All files under `frontend/src/` (HTML, CSS, TS, specs)
- `frontend/package.json`, `frontend/angular.json`, `frontend/proxy.conf.json`, `infra/caddy/Caddyfile`
- Gap comparison against all 18 locked shared UI pieces in `design.md` §2.6
- Rule scans (badge/pill, directional accent borders, raw hex, inline `style=`)
- Production build (`npx ng build`) and unit tests (`npx ng test --watch=false`)

**Out of Scope / Not Yet Built:**
- Zone A (`PublicShell`, 8 `/public/*` pages), remaining 11 Zone B pages, all 47 Zone C department pages
- Live browser screenshots across 10 viewports, Core Web Vitals (`LCP`, `CLS`, `INP`), screen-reader manual walkthrough

---

## 4. Testing Environment

- **OS / Shell:** Windows (PowerShell 5.1)
- **Production Build:** `npx ng build` — **PASS (`BUILD_EXIT=0`, `13.238s`)**
  - Initial chunk `main-O5DCR6TT.js`: `297.86 kB` raw / `79.90 kB` est. transfer
  - Initial chunk `styles-FHRHMUKD.css`: `22.56 kB` raw / `4.04 kB` est. transfer
  - **Initial Total:** **`320.42 kB` raw / `83.94 kB` est. transfer** (well under `500 kB` warning budget)
  - Lazy chunks: `tenants-page` (`41.12 kB` / `9.42 kB`), `login-page` (`16.87 kB` / `4.82 kB`), `core-dashboard` (`5.65 kB` / `1.96 kB`), `select-company` (`5.22 kB` / `1.86 kB`), shared chunk (`49.56 kB` / `10.94 kB`)
- **Unit Tests:** `npx ng test --watch=false` (Vitest `v5.1.2`) — **PASS (`TEST_EXIT=0`, `5/5` files, `13/13` tests, `15.77s`)**
- **Browser Runtime Inspection:** **Not Performed** (static source + build + unit test pass)

---

## 5. Tested Pages and Routes

| Route | Component | Status |
| :--- | :--- | :--- |
| `/auth/login` | `LoginPageComponent` | Implemented (4/4 unit tests pass) |
| `/auth/select-company` | `SelectCompanyPageComponent` | Implemented (no dedicated spec yet) |
| `/core/dashboard` | `CoreDashboardPageComponent` | Implemented (session summary only — no KPI band/approvals yet) |
| `/platform/tenants` | `TenantsPageComponent` | Implemented (2/2 unit tests pass) |
| `/public/*`, `/401`, `/403`, `/404`, other `/core/*` & Zone C | — | **Not Implemented** (`**` redirects to `/auth/login`) |

---

## 6. Tested Viewports

**Not Evaluated at Runtime.**  
Static CSS breakpoint coverage verified in `_shell.css`, `_shared-layout.css`, `_auth.css`, and `tenants-page.component.css`: `<= 1024px`, `<= 960px`, `<= 640px`, `@media (pointer: coarse)`, `@media (any-pointer: coarse)`, `@media (hover: hover)`, `@media (prefers-reduced-motion: reduce)`, `100dvh`, `viewport-fit=cover`, `env(safe-area-inset-bottom)`.

---

## 7. Audit Coverage

| Phase | Coverage Status | Notes |
| :--- | :--- | :--- |
| Phase 1 — Project Discovery | **Complete** | All `frontend/src/` files, configs, specs inspected |
| Phase 2 — Runtime Inspection | **Not Evaluated** | No browser automation screenshots captured in this pass |
| Phase 3 — Visual Design Audit | **Partial (Static CSS/Spec)** | Zero badges, zero accent borders, zero raw hex verified |
| Phase 4 — UX & Navigation | **Partial (Source Only)** | `3-Layer IA`, URL sync, search/drawer flows audited |
| Phase 5 — Responsive & Touch | **Partial (CSS Only)** | Found mobile search hidden at `<= 1024px` (`FE-012`) |
| Phase 6 — Accessibility | **Partial (Static HTML/CSS/TS)** | Focus ring fixed; found drawer focus trap & ARIA gaps |
| Phase 7 — Performance & Build | **Partial (Bundle Only)** | `83.94 kB` initial transfer verified; CWV `Not Evaluated` |
| Phase 8 — Engineering & Security | **Complete (Existing Code)** | Interceptors, CSRF, RBAC, storage, error paths checked |

---

## 8. Overall Quality Score

> **Evaluated Coverage:** **60.0 / 100 weight points** (static source, design-system parity, build bundle, and unit tests). Runtime visuals, live CWV, and 10-viewport screenshots (`40.0` weight points) remain **`Not Evaluated`**.  
> **Earned Score (evaluated scope only):** **`40.0 / 60.0` (`66.7%`)** — Full 100-point release score is withheld until runtime browser testing completes.

---

## 9. Category Score Breakdown

| Category | Max Points | Evaluated Scope | Earned | Notes / Deductions |
| :--- | :---: | :---: | :---: | :--- |
| Visual Design | 15 | **Not Evaluated** | — | Runtime screenshots not captured yet |
| Typography and Spacing | 10 | 5.0 *(+5 N/E)* | **4.0 / 5.0** | `Inter`+`Anuphan` loaded, 8pt grid, `tabular-nums`; `-0.5` CDN vs self-host/Thai runtime unverified, `-0.5` `B2 9px`/`I2` drift |
| UX and Navigation | 10 | 5.0 *(+5 N/E)* | **3.0 / 5.0** | Clean `3-Layer IA` + `App Switcher` + `Profile Popover`; `-1.0` `FE-012` mobile search hidden, `-0.5` `FE-013` no `403/404` & `returnUrl`, `-0.5` `FE-016` partial URL sync |
| Responsive Design | 10 | 5.0 *(+5 N/E)* | **3.5 / 5.0** | `100dvh`, `viewport-fit=cover`, touch targets fixed; `-1.0` `FE-012` search hidden `<= 1024px`, `-0.5` drawer not floating inset sheet |
| Accessibility (WCAG 2.2 AA) | 10 | 5.0 *(+5 N/E)* | **3.0 / 5.0** | High-contrast `--border-focus`, synced `<html lang>`, reduced-motion; `-1.0` `FE-014` drawer trap/restore missing, `-0.5` `FE-017` ARIA keyboard gaps, `-0.5` no skip link |
| Functional Correctness | 10 | 10.0 | **7.5 / 10.0** | `13/13` tests pass, real API + CSRF + `API: ON/OFF`; `-1.0` `FE-018` `maxStorageMb` default race, `-0.5` `FE-019` silent overview/usage errors, `-0.5` `FE-013` missing `403/404`, `-0.5` `FE-003` stale proxy |
| Performance (Lab + Bundle) | 10 | 5.0 *(+5 N/E)* | **4.5 / 5.0** | `320.42 kB` raw / `83.94 kB` transfer initial, tight lazy chunks; `-0.5` external Google Fonts CDN dependency |
| Code Quality and Architecture | 10 | 10.0 | **8.5 / 10.0** | Angular 22 standalone + Signals + OnPush, clean interceptors, zero raw hex; `-0.5` `FE-018` form hydrate race, `-0.5` `FE-020` dead `theme-color` selector, `-0.5` `FE-021` 6 inline styles |
| Design System Consistency | 5 | 5.0 | **2.5 / 5.0** | `-1.5` `FE-015` ~14/18 locked shared components not yet built, `-0.5` `FE-006` token naming/radius drift, `-0.5` `FE-021` `I2`/`B2 9px` not applied |
| Motion and Interaction | 5 | 2.5 *(+2.5 N/E)* | **2.0 / 2.5** | `150ms` transitions, static reduced-motion, refetch progress bar; `-0.5` missing `TO3` undo toast & drawer exit polish |
| SEO and Reliability | 5 | 2.5 *(+2.5 N/E)* | **1.5 / 2.5** | `safe-storage.ts`, RFC 7807 normalizer, correlation ID; `-0.5` `FE-013` missing `404/403` error pages, `-0.5` `PublicShell`/SEO pages not built |
| **Total Evaluated** | **100** | **60.0** | **40.0 / 60.0 (66.7%)** | *40.0 pts Not Evaluated* |

### Previously Audited Findings — Resolved (9/11)
`FE-001` (routes & shell built), `FE-002` (interceptors + CSRF + `API: ON/OFF` wired), `FE-004` (`enableApiToggle` + `system.api_toggle` RBAC + `sessionStorage`), `FE-005` (`Inter`+`Anuphan` loaded in `index.html`), `FE-007` (`--border-focus` high-contrast), `FE-008` (`<html lang>` synced), `FE-009` (`safe-storage.ts` + `ThemeService` + pre-paint script), `FE-010` (narrowed `min-width: 44px` to icon buttons), `FE-011` (`app.spec.ts` updated).

---

## 10. Critical Findings (P0)

**None (0 active P0 findings).** Both prior P0 blockers (`FE-001`, `FE-002`) are resolved.

---

## 11. High-Priority Findings (P1)

### [P1] FE-003 — `proxy.conf.json` Still Targets Legacy HTTP Port `5086`
- **Category:** Engineering / Local Dev Environment
- **Location:** Dev Server Proxy
- **Viewport:** All
- **File:** `frontend/proxy.conf.json:3` vs `infra/caddy/Caddyfile:11-15`
- **Evidence:** `"target": "http://localhost:5086"` while Caddy routes `https://localhost/api/*` to `backend:8080`.
- **Observed behavior:** Direct `npm start` on `localhost:4200` proxies to port `5086` instead of Caddy HTTPS.
- **Expected behavior:** Proxy target matches active dev backend URL or docs clearly enforce `https://localhost` entry.
- **Steps to reproduce:** Compare `frontend/proxy.conf.json` and `infra/caddy/Caddyfile`.
- **User impact:** Confusing local API errors when devs open `:4200` directly.
- **Root cause:** Legacy file not updated after Caddy TLS setup.
- **Recommended fix:** Align `proxy.conf.json` target to the active HTTPS/API endpoint or add a README note.
- **Estimated effort:** Trivial (15 min)
- **Acceptance criteria:** `/api/v1/health` resolves cleanly from the documented dev command.
- **Confidence:** Confirmed (100%)

### [P1] FE-012 — Global Search Hidden on Tablet & Mobile (`<= 1024px`)
- **Category:** Responsive / UX & Navigation
- **Location:** Top Utility Navbar
- **Viewport:** `320×568` – `1024×768`
- **File:** `frontend/src/styles/_shell.css:458-460`, `frontend/src/app/core/layout/app-shell.component.html:165-199`
- **Evidence:** `@media (max-width: 1024px) { .sr-topbar__center { display: none; } }` with no fallback search trigger or search input inside the mobile sidebar drawer.
- **Observed behavior:** Users on tablets/phones (or split-screen windows `<= 1024px`) lose global menu search completely. Also, search only queries menu labels, not employees (`design.md` §2.2).
- **Expected behavior:** Render a compact search icon button on `<= 1024px` (opening a clean search bar/sheet) or embed the search input inside the mobile sidebar drawer.
- **Steps to reproduce:** Narrow browser width to `<= 1024px` inside `AppShellComponent`.
- **User impact:** Navigation friction on mobile/tablet and narrow desktop windows.
- **Root cause:** Center grid column hidden without alternate entry point.
- **Recommended fix:** Add mobile search trigger or include search inside `.sr-sidebar.is-mobile-open`.
- **Estimated effort:** Small (30–60 min)
- **Acceptance criteria:** Search is reachable and functional across `320px–2560px`.
- **Confidence:** Confirmed (100%)

### [P1] FE-013 — Missing `403` / `404` / `401` System Pages & `returnUrl` Recovery
- **Category:** UX / Reliability / Security Feedback
- **Location:** Routing, Permission Guard & HTTP Interceptor
- **Viewport:** All
- **File:** `frontend/src/app/app.routes.ts:48-51`, `frontend/src/app/core/auth/permission.guard.ts:14`, `frontend/src/app/core/http/problem-details.interceptor.ts:58-61`
- **Evidence:** Wildcard `**` silently redirects to `auth/login`; `permissionGuard` redirects to `/core/dashboard` with zero explanation; `401` interceptor clears session and navigates to `/auth/login` without preserving `returnUrl` or displaying a session-expired state.
- **Observed behavior:** Users hitting a missing link, unauthorized route, or expired session get silently bounced away without understanding why or returning to their work.
- **Expected behavior:** Dedicated `403` / `404` / `401` screens using the locked `design.md` §2.6 Radial Grid + Watermark + Dual Recovery Actions pattern, plus `returnUrl` preservation on `401`.
- **Steps to reproduce:** Navigate to `/nonexistent` or `/platform/tenants` without permission.
- **User impact:** Confusing silent redirects and lost navigation context.
- **Root cause:** Error routes and recovery flows not yet implemented.
- **Recommended fix:** Create standalone error-state component for `401`/`403`/`404` routes and pass `returnUrl` query param safely (same-origin path only).
- **Estimated effort:** Medium (2–3 hours)
- **Acceptance criteria:** Bad URL renders `404`, unauthorized route renders `403`, and `401` shows clear session-expired recovery preserving the original route.
- **Confidence:** Confirmed (100%)

### [P1] FE-014 — `SlideOverDrawerComponent` Missing Focus Trap, Focus Restore, Dirty-Form Guard & `DR3` Inset Styling
- **Category:** Accessibility (WCAG 2.2 AA) / Design System
- **Location:** Shared Slide-over Drawer
- **Viewport:** All
- **File:** `frontend/src/app/component/drawer/slide-over-drawer.component.ts:12-157`
- **Evidence:** Has `role="dialog"`, `aria-modal="true"`, and `Escape`, **but** contains no focus move-in, no Tab focus trap, no focus restore to trigger button, no sticky footer slot, no dirty-form confirmation, and uses flush `top: 0; right: 0; bottom: 0; border-left` instead of locked `DR3` Floating Inset Sheet (`12px` margin, `12px` radius, `500px`/`640px`, `100%` mobile).
- **Observed behavior:** Keyboard users can Tab behind the open drawer into obscured table controls; closing leaves focus stranded; unsaved edits are silently discarded on backdrop click or `Esc`.
- **Expected behavior:** Full WCAG dialog focus management + sticky header/body/footer anatomy + dirty-form confirm + `DR3` visual spec (`design.md` §2.6).
- **Steps to reproduce:** Open drawer via keyboard on `/platform/tenants`, press `Tab` repeatedly.
- **User impact:** Severe keyboard/screen-reader barrier and accidental data loss.
- **Root cause:** Minimal first-pass drawer stub.
- **Recommended fix:** Add focus trap/restore (CDK `FocusTrap` or lightweight pure helper), `slot="footer"`, `dirty` confirmation hook, and `DR3` inset styling.
- **Estimated effort:** Medium (2–3 hours)
- **Acceptance criteria:** Tab stays trapped inside drawer, focus returns to opener on close, dirty forms confirm before dismiss, and desktop shows `12px` inset floating sheet.
- **Confidence:** Confirmed (100%)

---

## 12. Medium-Priority Findings (P2)

### [P2] FE-006 — CSS Token Naming, Primary Hex & Radius Drift
- **Category:** Design System Consistency
- **Location:** Design Tokens
- **Viewport:** All
- **File:** `frontend/src/styles/_tokens.css:1-63` vs `design.md` (§1.1, §2.6) vs `05-ux-ui-design-rules.md` (§2.1)
- **Evidence:** `_tokens.css` uses `--bg-canvas`, `--action-primary-bg: #0f172a`, `--radius-sm: 6px`; `design.md` specifies `#1d1d1f` and `B2` button radius `9px` / `I2` Soft Filled input; Global rule `05` defines Sunset Orange (`#f97316`) + `--surface-page`.
- **Expected behavior:** Reconcile `design.md` ↔ `_tokens.css` values (keep StrataRise Monochrome Lock explicitly, align button radius `9px`, add `--surface-overlay` token).
- **Estimated effort:** Small (30–45 min)
- **Confidence:** Confirmed (100%)

### [P2] FE-015 — Only ~4 of 18 Locked Shared UI Components Exist in Code
- **Category:** Design System Consistency / Reuse Readiness
- **Location:** `frontend/src/app/component/`
- **Viewport:** All
- **File:** `frontend/src/app/component/` (contains only `drawer`, `form-field`, `status-indicator`)
- **Evidence:** Missing reusable implementations for **14 locked items** in `design.md` §2.6: `DataTable (T1/T4)`, `Pagination (PG-A)`, `Filter Modal`, `Searchable ComboBox (D2)`, `Date/Range Picker (DT-B)`, `KPI Band (K2)`, `Underline Tabs (TB1)`, `Confirm Modal (M1/M3)`, `Toast (TO3)`, `Empty/State Container (ES1)`, `4-Tier Detail Page Header`, `File Upload Dropzone`, `Row Menu (⋯)`, `Tooltip` (plus `PublicShell`).
- **User impact:** Building the next 65 pages without these primitives will cause copy-paste drift and duplicate CSS across screens.
- **Recommended fix:** Build shared primitives incrementally starting with Slice 0/1 highest-reuse tier (`DataTable + PG-A`, `FilterModal`, `ComboBox D2`, `Tabs TB1`, `KpiBand K2`, `ConfirmModal M1/M3`, `Toast TO3`, `EmptyState ES1`, `Tooltip`, `RowMenu ⋯`).
- **Estimated effort:** Large (multi-day shared kit)
- **Confidence:** Confirmed (100%)

### [P2] FE-016 — Filter, Search, Page & Drawer Tab Not Synced to URL (`F5` Loses Context)
- **Category:** UX & Navigation
- **Location:** Tenants List & Detail Drawer
- **Viewport:** All
- **File:** `frontend/src/app/page/platform/tenants/tenants-page.component.ts:79-82, 229-254, 328-331, 587-594`
- **Evidence:** Only `tenantId` is synced to query params; `search`, `status`, `page`, `pageSize`, and `drawerTab` live solely in component signals.
- **User impact:** Pressing `F5` or sharing a link resets search, filters, pagination, and active tab — contradicting `design.md` §2.3 (`URL as Source of Truth`).
- **Recommended fix:** Sync `search`, `status`, `page`, `sortBy`, `sortDir`, and `tab` into URL query params with `replaceUrl: true` (and restore on `ngOnInit`).
- **Estimated effort:** Small (1 hour)
- **Confidence:** Confirmed (100%)

### [P2] FE-017 — Keyboard Navigation & ARIA Gaps in Search, Popovers, Tabs & Missing Skip Link
- **Category:** Accessibility (WCAG 2.2 AA)
- **Location:** AppShell & TenantsPage
- **Viewport:** All
- **File:** `frontend/src/app/core/layout/app-shell.component.html:111-198, 217-277`, `frontend/src/app/page/platform/tenants/tenants-page.component.html:205-236`
- **Evidence:**
  1. Global search input has `role="listbox"`/`role="option"` dropdown but lacks `aria-expanded`, `aria-controls`, `aria-activedescendant`, and `ArrowUp`/`ArrowDown`/`Enter` support.
  2. `role="menu"` popovers have `<a>`/`<button>` children without `role="menuitem"` consistently on Profile items or roving keyboard navigation.
  3. Drawer `tablist` lacks `aria-controls`, `id`, and Left/Right arrow switching.
  4. No Skip-to-content link (`<a href="#main-content">`) before sidebar/topbar.
- **Recommended fix:** Add skip link + complete ARIA combobox/tablist keyboard handlers.
- **Estimated effort:** Medium (1.5–2 hours)
- **Confidence:** Confirmed (100%)

### [P2] FE-018 — Hardcoded `maxStorageMb: 10240` Race Risk in `TenantsPage.hydrateTenantForms()`
- **Category:** Functional Correctness / Data Integrity
- **Location:** Tenants Detail Drawer Edit Form
- **Viewport:** All
- **File:** `frontend/src/app/page/platform/tenants/tenants-page.component.ts:534-541, 566-569`
- **Evidence:** `maxStorageMb: this.tenantUsage()?.maxStorageMb ?? 10240` runs **before** `loadUsage(tenant.id)` finishes; if a user without `platform.billing.manage` or before the usage response arrives clicks "Save changes", it sends `10240` and could overwrite the real tenant storage quota!
- **Expected behavior:** Keep `maxStorageMb` disabled/readonly until live usage loads, or omit it from the update payload when unchanged / unavailable.
- **Estimated effort:** Small (30 min)
- **Confidence:** Confirmed (100%)

### [P2] FE-019 — Silent Error Swallowing on Overview KPIs & Tenant Usage
- **Category:** Reliability / `API: OFF` Compliance
- **Location:** TenantsPage KPI Band & Usage Section
- **Viewport:** All
- **File:** `frontend/src/app/page/platform/tenants/tenants-page.component.ts:175-177, 570-572`
- **Evidence:** `loadOverview()` sets `overview.set(null)` on error (rendering `—` silently with no error indicator or retry), and `loadUsage()` sets `tenantUsage.set(null)` silently.
- **Expected behavior:** Expose explicit error state + retry trigger per `05-ux-ui-design-rules.md` §3.4 and `06-testing-and-api-toggle.md`.
- **Estimated effort:** Small (30 min)
- **Confidence:** Confirmed (100%)

---

## 13. Low-Priority Findings (P3)

### [P3] FE-020 — `ThemeService.applyTheme()` Queries Wrong `meta[name="theme-color"]` Selector
- **File:** `frontend/src/app/core/theme/theme.service.ts:43` vs `frontend/src/index.html:9-10`
- **Evidence:** `index.html` only declares `meta[name="theme-color"]` **with** `[media]`, whereas `ThemeService` queries `:not([media])`, which always returns `null`.
- **Recommended fix:** Add a single dynamic `<meta name="theme-color">` (or update both / remove `[media]` when manually overridden).
- **Estimated effort:** Trivial (10 min)
- **Confidence:** Confirmed (100%)

### [P3] FE-021 — 6 Inline `style="..."` Attributes & `B2`/`I2` Visual Spec Gap
- **File:** `frontend/src/app/page/core/dashboard/core-dashboard-page.component.ts:75,120`, `frontend/src/app/page/platform/tenants/tenants-page.component.html:93,328,335,345`
- **Evidence:** 6 inline `style=` strings remain; `.sr-btn` still uses `--radius-sm` (`6px`) instead of locked `B2` (`9px`); `.sr-input` uses `1px solid var(--border-strong)` instead of locked `I2` Soft Filled.
- **Recommended fix:** Move inline styles to utility classes and apply `B2` (`9px`) + `I2` Soft Filled tokens globally.
- **Estimated effort:** Small (20 min)
- **Confidence:** Confirmed (100%)

### [P3] FE-022 — Backdrop Uses `bg-canvas` + `opacity` Instead of `--surface-overlay` Token
- **File:** `frontend/src/styles/_shell.css:16-20`, `frontend/src/app/component/drawer/slide-over-drawer.component.ts:53-59`
- **Evidence:** Uses `background-color: var(--bg-canvas); opacity: 0.72;` instead of a dedicated translucent dark scrim token (`--surface-overlay`).
- **Recommended fix:** Add `--surface-overlay` to `_tokens.css` (Light & Dark) for clearer depth contrast behind drawers/modals.
- **Estimated effort:** Trivial (10 min)
- **Confidence:** Confirmed (100%)

---

## 14. Visual Design Review

**Not Evaluated at Runtime** (no screenshots captured in this pass). Static audit confirms full adherence to StrataRise hard prohibitions:
- **Zero `<span class="badge">` / pill wrappers**
- **Zero directional colored accent borders** (all `border-left/right/top/bottom` hits are `1px solid var(--border-subtle)` layout dividers or `2px` underline tabs)
- **Zero raw hex / `rgb()` / `rgba()` outside `_tokens.css`**

---

## 15. UX Review — Complete Missing Inventory ("Design Has Table, Search, Sidebar, Navbar — What's Missing?")

| # | Item (from `design.md` §2.6 & ERP UX) | In Spec? | In Real Code? | Status / Priority |
| :-: | :--- | :---: | :---: | :--- |
| 1 | `AppShell` (Navbar + App Switcher + Sidebar + Profile Popover) | Yes | Yes | Partial (mobile search missing `FE-012`, keyboard gaps `FE-017`) |
| 2 | `StatusIndicator` (`6px` dot + text) | Yes | Yes | **Done** |
| 3 | `FormField` (label + hint + error) | Yes | Yes | **Done** |
| 4 | `SlideOverDrawer` (`DR3` Floating Inset Sheet) | Yes | Partial | Needs `DR3` styling, sticky footer, focus trap/restore, dirty guard (`FE-014`) |
| 5 | `DataTable` (`T1` + `T4` import grid) | Yes | CSS only | **Missing reusable component** (sorting, sticky header, bulk bar) |
| 6 | `Pagination` (`PG-A` Prev/Next + Jump Input) | Yes | Basic Prev/Next | **Missing `X–Y of Z`, jump input, URL sync** (`FE-016`) |
| 7 | `FilterBar` + `Filter Modal` (`ตัวกรอง (N)`) | Yes | Inline `<select>` | **Missing Filter Modal, clear `×`, active count** |
| 8 | `Searchable ComboBox` (`D2` Single/Multi, Boxless) | Yes | Native `<select>` | **Missing** (search `> 8`, multi-select, Overlay portal) |
| 9 | `Date / Date Range Picker` (`DT-B` Squircle Grid + Inputs) | Yes | No | **Missing** |
| 10 | `KPI Band` (`K2` Metric + 7-Bar Mini Sparkline) | Yes | Plain card | **Missing sparkline & shared component** |
| 11 | `Input` (`I2` Soft Filled) & `Button` (`B2` `9px` + Loading/Ghost/Danger) | Yes | Partial | **Missing `9px`, Ghost/Danger, fixed-width spinner, `I2` style** |
| 12 | `UnderlineTabs` (`TB1` + URL sync) | Yes | Page-local CSS | **Missing shared component + URL sync + arrow nav** |
| 13 | `Confirm Modal` (`M1` Minimal + `M3` Type-to-Confirm Delete) | Yes | No | **Missing** |
| 14 | `Toast Notification` (`TO3` Bottom-Center + Undo) | Yes | No | **Missing** |
| 15 | `Empty State` (`ES1`) & `StateContainer` (Skeleton/Empty/Error) | Yes | Partial | **Missing thin-line icon + shared wrapper** |
| 16 | `4-Tier Detail Page Header` (Breadcrumb + Monogram + Meta + Actions) | Yes | No | **Missing** |
| 17 | `File Upload / Dropzone` (Diagonal Hatch + Progress/Retry) | Yes | No | **Missing** |
| 18 | `Row Action Menu (⋯)` (Record Header + Icons + Key Hints) | Yes | No | **Missing** |
| 19 | `Tooltip` (Inverted 3-tier + Pointer Arrow) | Yes | Native `title=` | **Missing** |
| 20 | `Global Error Pages` (`401` / `403` / `404`) + `PublicShell` | Yes | No | **Missing** (`FE-013`) |
| 21 | *Extra UX Guards:* Skip link, `CanDeactivate` unsaved guard, Mobile search, Offline banner, Employee global search, Export/Bulk action bar | Partial | No | **Missing** |

---

## 16. Accessibility Review

- **Verified Strengths:** `--border-focus` high contrast (`> 17:1`), `<html lang>` synced dynamically, `prefers-reduced-motion: reduce` fallback, `16px` mobile inputs on coarse pointers.
- **Confirmed Gaps:** `FE-014` (drawer focus trap/restore), `FE-017` (combobox/popover/tablist keyboard + skip link).
- **Not Evaluated:** Screen-reader (NVDA/VoiceOver) live test, rendered contrast audit on dark/light screenshots.

---

## 17. Performance Measurements

- **Verified Production Build (`npx ng build`):**
  - Initial: `320.42 kB` raw / **`83.94 kB` transfer** (`main`: `79.90 kB`, `styles`: `4.04 kB`)
  - All 4 pages lazy-loaded cleanly (`1.86 kB`–`9.42 kB` transfer each)
- **Runtime CWV (LCP, INP, CLS, TTFB):** **Not Evaluated** (no live browser trace yet).

---

## 18. Engineering Review

- **Strengths:** Clean Angular 22 standalone + Signals + OnPush architecture, well-ordered functional HTTP interceptors, RBAC-gated `API: ON/OFF` kill-switch, `safe-storage.ts`, RFC 7807 `ProblemDetails` sanitizer preventing secret/stack leaks (`login-page.component.spec.ts`), `13/13` passing Vitest tests.
- **Gaps:** `FE-003` (stale proxy), `FE-018` (`maxStorageMb` default race), `FE-019` (silent KPI/usage errors), `FE-020` (dead `theme-color` selector), `FE-021` (6 inline styles).

---

## 19. Edge Case Results

- `API: OFF` on `/platform/tenants`: Table enters error state with retry (`tenants-page.component.spec.ts`), **but** overview KPIs show `—` silently (`FE-019`).
- `401` / `500` on `/auth/login`: Safe Thai message + Correlation ID shown without leaking raw backend detail (`PASS`).
- Narrow screen (`<= 1024px`) global search: **Hidden / unreachable** (`FE-012`).
- Fast save in Tenants edit drawer before usage loads: **Risk of sending `10240`** (`FE-018`).
- `F5` on filtered `/platform/tenants`: **Resets search/status/page/tab** (`FE-016`).

---

## 20. Screenshot Evidence

**Not Captured in This Pass.** Runtime browser automation across the 10 standard viewports (`320×568`–`2560×1440`) was not executed in this static/build/test audit pass.

---

## 21. Recommended Improvements & 22. Quick Wins

**Quick Wins (< 30 min each):**
1. Fix `FE-018` (`maxStorageMb` guard/omit until loaded)
2. Fix `FE-019` (overview/usage inline error indicators)
3. Fix `FE-020` (`meta[name="theme-color"]` selector)
4. Fix `FE-003` (`proxy.conf.json` alignment)
5. Fix `FE-021` (remove 6 inline styles, align `B2 9px`, add `--surface-overlay` for `FE-022`)

---

## 23. Prioritized Remediation Roadmap

- **Immediate (Before Slice 1 Screens):** Fix `FE-018`, `FE-019`, `FE-012` (mobile search), `FE-013` (`401`/`403`/`404` + `returnUrl`), `FE-014` (drawer focus trap/restore + `DR3` + dirty confirm), `FE-003`, `FE-016` (URL sync), `FE-017` (skip link + ARIA keyboard).
- **Short-Term (Shared Component Kit — `FE-015` Tier 1):** Build `<app-data-table>` (`T1` + `PG-A`), `<app-filter-modal>`, `<app-combobox>` (`D2`), `<app-tabs>` (`TB1`), `<app-kpi-band>` (`K2`), `<app-confirm-modal>` (`M1`/`M3`), `<app-toast>` (`TO3`), `<app-empty-state>` (`ES1`), `<app-tooltip>`, `<app-row-menu>` (`⋯`).
- **Long-Term (Tier 2 + Runtime Verification):** Build `<app-date-range-picker>` (`DT-B`), `<app-dropzone>`, `<app-detail-header>`, `PublicShell`, self-host `Inter`+`Anuphan` `.woff2`, and run Phase 2 Browser Runtime Audit across all 10 viewports + Light/Dark + `200%` zoom.
- **Optional Creative Enhancements:** Bulk action bar specification + Column visibility toggle + keyboard shortcuts doc in Help Center.

---

## 24. Untested Areas and Limitations

- Live rendered screenshots across 10 viewports (`320×568`–`2560×1440`), `200%` zoom, Light/Dark visual inspection, touch-laptop physical gesture testing, NVDA/VoiceOver screen-reader verification, and real CWV (`LCP`, `INP`, `CLS`, `TTFB`) are **`Not Evaluated`**.

---

## 25. Production Readiness Verdict

**NOT READY (Healthy Slice 0 Code Foundation — Needs Shared UI Kit, Mobile Search, Error Pages, Drawer A11y & Runtime Pass).**  
Build (`83.94 kB` transfer) and tests (`13/13` pass) are green and rule compliance is strong (`0` badges, `0` accent borders, `0` raw hex outside tokens). Prioritize the **4 × P1** fixes and **Tier 1 Shared Components** before scaling out to the remaining 65 ERP pages.
