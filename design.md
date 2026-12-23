# StrataRise ERP — Master UI/UX Design Specification (`design.md` for Stitch AI)

> **Product:** StrataRise Multi-Tenant Composable ERP (122 Features)  
> **Target Viewport:** Desktop-First 17" (`1440px–1920px` at 100% zoom, zero unintended horizontal scroll), Responsive down to Tablet/Mobile  
> **Aesthetic Direction:** Clean, Sharp, Calm, Zero-Clutter Enterprise SaaS (Apple.com-inspired Light/Dark Monochrome, 60-30-10 Rule, 8pt Spatial Grid)

---

## 1. Visual System & Strict UI Guardrails (For AI Screen Generation)

### 1.1 Color & Surface System (60-30-10 Rule)
- **Light Mode (Default):**
  - `60%` Page Canvas (`--surface-page`): `#f5f5f7` / `#fafafa`
  - `30%` Card & Panel Surface (`--surface-card`): `#ffffff` with uniform `1px solid #e5e5ea` border (no heavy drop shadows)
  - `10%` Primary Action (`--action-primary-bg`): **Monochrome** `#1d1d1f` (hover `#333336`), text `#ffffff`
  - Secondary / Ghost Button: `#ffffff` or `#f2f2f7` with `1px solid #d1d1d6` border, text `#1d1d1f`
  - Text Hierarchy: Primary `#1d1d1f`, Secondary `#6e6e73`, Muted `#86868b`
- **Dark Mode (`[data-theme='dark']`):**
  - Page Canvas: `#0b0b0c`
  - Card & Panel Surface: `#161618` with `1px solid #2c2c2e`
  - Primary Action: **Monochrome** `#f5f5f7` (hover `#e5e5ea`), text `#0b0b0c`
  - Text Hierarchy: Primary `#f5f5f7`, Secondary `#a1a1a6`, Muted `#6e6e73`
- **Semantic Status Colors (Text & 6px Dot ONLY — Never Button/Badge Backgrounds):**
  - Success: `#1a7f37` | Warning: `#9a6700` | Danger: `#cf222e` | Info: `#0969da`

### 1.2 Hard Prohibitions (AI Slop Blacklist)
1. **NO Badge Pills:** Never draw colored pill backgrounds (`<span class="badge">`) around status text. Always use a **`6px × 6px` colored circle dot + plain semantic text** (`status-indicator`).
2. **NO Directional Accent Borders:** Never use thick colored `border-left`, `border-top`, `border-right`, or `border-bottom` stripes on cards or alerts. Every card/container uses a uniform `1px solid var(--border-subtle)` on all 4 sides.
3. **NO Decorative Gradients / Neon / Emojis:** Zero neon glows, zero gradient buttons, zero emojis in navigation/headings/buttons, zero marketing buzzwords (*Elevate, Seamless, Unlock, Next-Gen*).
4. **Numeric Alignment:** Every number, currency, date, time, and percentage MUST use `font-variant-numeric: tabular-nums` and be **right-aligned** in tables.
5. **5 Mandatory UI States:** Every data view must support `Default`, `Hover/Focus`, `Loading Skeleton` (zero layout shift), `Empty State` (thin-line icon + clear action), and `Error State` (inline banner + Retry button, never blank spinner).

---

## 2. Global App Shell, Navbar, Sidebar & Shared Components

### 2.1 Three Trust Zone Shells & 3-Layer Information Architecture

> **Core IA Rule (`60+ modules ≠ 60+ menus`, `122 features ≠ 122 sidebar items`):**
> Never pile all workspaces and 122 features into one global sidebar. Separate navigation into **3 layers** so every user sees only **`4–9` primary items** in the sidebar at a time (hard cap `9` per level; max `12–15` visible links at once).

| Shell | Applies To | Layout Structure |
| :--- | :--- | :--- |
| **`PublicShell`** | Zone A (`/public/*`) | Minimal top header (Tenant Logo + `TH \| EN` switcher) + Centered single-column container (`max-width: 960px`). **No employee sidebar (`0` nav menus).** |
| **`CoreShell`** | Zone B (`/core/*`) | **Single shared shell component**: Top Navbar (`56px`) + Contextual Single Sidebar (`240px ↔ 64px` 8pt grid) + Content Area (`padding: 24px`) with `UnderlineTabs`. |
| **`DeptShell`** | Zone C (`/<module>/*`) | **Exact same shell component as `CoreShell`** — swapping workspace via the Top Navbar **App Switcher** updates the sidebar to show only that workspace's `4–9` menus (filtered by `TenantModuleEntitlement && RBAC`). |

### 2.2 Top Utility Navbar (`56px` Height, Sticky Top — 3-Zone Balanced Layout)
```text
[ ⊞ HRM & Payroll ▾ ]        [ ⌕ ค้นหาเมนูหรือพนักงาน... ]        [ ● API: ON ] [ กพ กานต์พิชชา ]
```
- **Left — App / Workspace Switcher (`⊞ <Active Workspace> ▾`):**
  - Opens a grouped grid popover separating `Core Portal` (Zone B) and entitled Department Workspaces (Zone C), filtered strictly by `TenantModuleEntitlement && RBAC`.
  - **Auto-hide rule:** If a user only has access to `Core Portal` (`1` workspace), hide the switcher button cleanly (show only the workspace label or clean space).
  - No redundant topbar breadcrumb (the Sidebar active item + Page Title directly below already state the current screen).
- **Center — Global Plain Search Bar (`flex: 1; max-width: 440px`):**
  - Standard input (`ค้นหาเมนูหรือพนักงาน...`) opening a live dropdown grouped by **ฟีเจอร์และเมนู** (across entitled workspaces) and **พนักงาน**.
  - **No `Ctrl+K` Command Palette modal / keyboard-shortcut badge** (removed for simplicity across all user demographics).
- **Right — Minimal Utility Cluster (`8px` gap):**
  1. **`API: ON / OFF` Toggle (RBAC + Env Gated):** Status dot (`6px`) + `API: ON` label (never a badge pill). **Visible & executable ONLY when `APP_CONFIG.enableApiToggle === true` AND user holds RBAC permission `system.api_toggle`** (`PlatformAdmin` / `SuperAdmin` / `IT Admin`). Hidden for regular employees and non-admin roles.
  2. **User Profile Trigger (`Avatar + Short Name`):** Opens the **Profile Popover** housing:
     - User identity & role
     - **Company / Branch Switcher** (e.g., `ACME Corp · HQ Bangkok`, `Chiang Mai Branch`)
     - **Theme Toggle** (`Light` / `Dark`)
     - **`TH | EN` Language Switcher**
     - Link to `/core/settings` (Account & Security), `/core/help`, and **Sign Out**

### 2.3 Contextual Left Sidebar (`240px` Width, Collapsible to `64px` — 8pt Grid)
- **Header (`56px`):** StrataRise Logo + Collapse Toggle (`240px ↔ 64px`).
- **Workspace Indicator:** Compact subtle header card showing active Workspace Name + menu count (e.g., `HRM & Payroll` / `7 เมนูหลัก`). Hidden when collapsed to `64px`.
- **Single-Level Contextual Menu List (`4–9` items, NO nested accordion clutter, NO duplicate user profile footer):**
  - **Fixed positions preserve muscle memory** — items never jump up/down on click.
  - Pending counts use plain `.tabular-nums` right-aligned text (never colored pill badges).
  - Active item uses `--surface-selected` background + `--font-weight-medium` + brand/primary text (**no `border-left` accent stripe**).
  - **Visibility Rule:** Only show items the user is entitled & permitted to access. Hide empty workspaces/groups entirely.
  - **URL as Source of Truth:** Active workspace, menu route, and `UnderlineTabs` state MUST be reflected in the URL (route/query param) so `F5` refresh always restores the exact screen and tab.
- **Core Portal Example (`/core/*` — 13 features condensed to 6 menus):**
  - `หน้าหลัก` (`/core/dashboard`) · `กล่องอนุมัติ` (`/core/approvals`) · `เวลาและวันลา` (`/core/attendance`, `/core/leaves`) · `เบิกจ่าย & เอกสาร` (`/core/expenses`, `/core/vault`) · `คำร้อง & คู่มือ` (`/core/requests`, `/core/knowledge`) · `เพื่อนร่วมงาน & OKR` (`/core/directory`, `/core/goals`)
  - *(User Profile, `Settings`, `Help`, `TH | EN`, `Theme`, and `Company / Branch Switcher` live in the Top Navbar Profile Popover.)*
- **Department Workspace Example (`/hrm/*` — 17 features condensed to 7 menus):**
  - `ภาพรวมฝ่ายบุคคล` · `พนักงาน & ผังองค์กร` · `เวลา & ตารางกะ` · `เงินเดือน & สวัสดิการ` · `สรรหา & รับคนเข้า` · `ประเมิน & อบรม` · `ตั้งค่าฝ่ายบุคคล`
  - *(All remaining sub-features, exports, config, and rule engines live inside **Layer 3 `UnderlineTabs`** or **`SlideOverDrawer`**.)*

### 2.4 Reusable Shared Components (`frontend/src/app/component/`)
| Component | Spec & Usage |
| :--- | :--- |
| **`DataTable`** | Row height `44px–48px`, sticky header, server-side pagination/sort, text left-aligned, numbers/dates right-aligned (`.tabular-nums`). |
| **`SlideOverDrawer`** | Width `480px–640px` from right edge for viewing/editing details without losing table context. |
| **`KpiBand`** | Single horizontal row of `3–4` equal-width metric cards (`1px` border, label + large `.tabular-nums` value + subtle delta). |
| **`UnderlineTabs`** | Minimal bottom-border active tab bar for switching sub-views inside one Page. |
| **`StatusIndicator`** | `6px × 6px` circle dot + semantic text. Never a pill. |
| **`StateContainer`** | Wraps table/cards to render Skeleton rows, Empty state, or RFC 7807 Error banner with Retry. |
| **`FilterBar`** | Search input + select dropdowns + Date range + Primary CTA button on the far right. |

### 2.5 Canonical 8 Page Layout Archetypes (All 69 Pages Reuse Only These 8)
| # | Archetype | Structure | Use For | Example StrataRise Routes |
| :--- | :--- | :--- | :--- | :--- |
| **1** | **Overview / Dashboard** | `KpiBand (3–4 cards)` + `2–3 Active Cards` | Morning scan, metrics, exception alerts | `/core/dashboard`, `/executive/bi-dashboard`, `/sales/targets` |
| **2** | **List + Slide-over Drawer** | `Header` + `UnderlineTabs` + `FilterBar` + `DataTable (44–48px)` + `Drawer (480–640px)` | Bulk lookup, filtering, quick edit/approve (~60% of ERP) | `/hrm/employees`, `/core/approvals`, `/audit/logs`, `/inventory/sku`, `/platform/tenants` |
| **3** | **Split-Pane Master–Detail** | Left Queue (`320–360px`) + Right Detail/Action Pane | Rapid sequential review (tickets, documents, inbox) | `/service/tickets`, `/core/vault`, `/legal/contracts` |
| **4** | **Object / Record Detail** | `Summary Header` + `UnderlineTabs (2-col)` + `Activity Timeline` | Complex entities with child tables, attachments & history | Full SO/PO detail, Employee profile, Project/WBS, Payroll run |
| **5** | **Document / Transaction Builder** | `Doc Header` + `Editable Line Items Grid` + `Sticky Totals Bar` | Financial/operational documents needing live totals | `/sales/quotations`, `/procurement/orders`, `/accounting/gl`, `/procurement/rfq` |
| **6** | **Board / Calendar / Timeline** | `FilterBar + Table View Toggle` + `Kanban / Roster / Gantt` | Workflows, shift rosters, bookings & capacity planning | `/sales/pipeline`, `/creative/board`, `/hrm/attendance`, `/production/mrp-schedule`, `/facility/bookings` |
| **7** | **Settings / Tree + Form** | Left Tree (`200–220px`) + Right Grouped Form + `Sticky Save Bar` | Configuration, policies, RBAC, long-form SOP docs | `/core/knowledge`, `/core/settings`, `/it/security`, `/hrm/welfare-compliance` |
| **8** | **Focused Task / Standalone** | **No Sidebar** — `Minimal Header` + centered form (or full split POS) | Auth, Public External, and single-purpose terminals | `/auth/login`, `/public/*` (8 pages), `/pos/terminal` |

### 2.6 Confirmed Shared UI Component Styles (Locked)
| Component | Locked Style | Spec & Exceptions |
| :--- | :--- | :--- |
| **Table** | **`T1` Clean Horizontal Rules** *(+ **`T4`** exception)* | Standard rows `44–48px` horizontal rules only. **`T4` Compact High-Density Grid (`38px` + subtle vertical rules)** is used **exclusively** for **XLSX / CSV Bulk Import** preview & mapping tables. |
| **Dropdown / Select** | **`D2` Searchable ComboBox (2 Modes, Boxless)** | Built-in search input (`> 8` items mandatory), **NO native radio circles or checkbox squares** — uses row highlight + right-side `✓` + explicit helper label (**`เลือกได้ 1 รายการ`** / **`เลือกได้หลายรายการ`**). Multi-select includes **`เลือกทั้งหมด` / `ล้างทั้งหมด` / `เลือกทั้งหมดที่ค้นพบ`** + live count. |
| **Button** | **`B2` Soft Rounded (`9px`)** | Monochrome Primary Lock (`#0f172a` / `#f5f5f7`), `1` Primary CTA per zone, `disabled` + loading state against double-submit. |
| **Slide-over Drawer** | **`DR3` Floating Inset Sheet** | `500px` standard (`640px` for 2-column forms, `100%` mobile), `12px` inset margin, `12px` border-radius, sticky header/footer, dirty-form confirm, `Esc` + focus trap/restore. |
| **KPI / Metric Card** | **`K2` Metric + Mini Bar** | Primary `.tabular-nums` value + delta caption left, clean monochrome 7-bar sparkline right. |
| **Input / Form Field** | **`I2` Soft Filled** | Subtle filled surface (`--bg-surface`), borderless at rest, switches to elevated canvas + `--border-focus` on focus (`16px` min on touch). |
| **In-Page Tabs** | **`TB1` Hairline Underline *(weighted like `TB3`)*** | Clean crisp hairline active underline with `font-weight: 600` + calm spacing matching `TB3` visual balance. |
| **Confirm Modal** | **`M1` Centered Minimal** *(+ **`M3`** for Delete)* | Default confirmation uses `M1`; **Delete / irreversible high-risk actions** MUST use **`M3` Type-to-Confirm**. |
| **Toast Notification** | **`TO3` Bottom-Center Bar** | Centered bottom floating bar with optional **`เลิกทำ (Undo)`** action button. |
| **Empty & Error State** | **`ES1` Centered Clean** *(+ inline Error)* | Empty lists use `ES1` (thin icon + message + CTA); API failures/`API: OFF` keep uniform `1px` inline error banner (`ES3`) with Retry. |
| **Filter** | **`Filter Modal`** | Replaces crowded inline multi-dropdown bars: plain search + `ตัวกรอง (N)` button opening a clean Modal (with Reset / Cancel / Apply) + `ล้างตัวกรอง` when active. |
| **Pagination** | **`PG-A` Prev/Next + Jump Input** | Compact server-side bar: `แสดง X–Y จาก Z · ‹ หน้า [input] / total ›` (syncs `page` to URL, press `Enter` to jump). |
| **Date / Date Range Picker** | **`DT-B` Squircle Day-Tile Grid + Date Inputs** | Individual gapped rounded-square (`10px`) day tiles (no merged band), solid monochrome endpoints, soft tinted range tiles, micro-dot event/today markers, circular `<` `>` nav arrows, **editable Start–End date inputs** (`DD/MM/YYYY` synced bidirectionally with tiles), and `ปิด | ยืนยัน` footer (hosted inside Modal when used from Filter). |
| **Page Header** | **List + 4-Tier Detail Stack** | *List:* Title + count + 1-line subtitle + right action group. *Detail:* Breadcrumb -> Monogram/ID + status dot -> `24px` title + `·`-separated metadata + tiered actions (`B2 9px` + `⋯`) -> Underline tabs w/ counts. |
| **File Upload / Dropzone** | **Diagonal Hatch + Progress/Retry Rows** | `1px dashed` `12px`-radius zone with subtle 45° diagonal hatch, `44px` icon well, split format/max-size footer bar, queued `1px` file cards showing `done`, `uploading` (`5px` monochrome bar + `%`), and `error` with inline `↻ ลองใหม่` retry. |
| **Row Action Menu (`⋯`)** | **Context Menu w/ Record Header** | Floating `236px` menu (`1px` border + layered shadow), micro-header (`Name / ID`), section headings, `15px` stroke icons, right-aligned key hints (`↵`, `E`, `↗`), divider separating muted-crimson destructive item. |
| **Tooltip** | **Inverted High-Contrast w/ Pointer Arrow** | Dark/inverted surface (`1px` inner highlight + `6px` rotated pointer arrow), `150ms` delay, 3 tiers: **Compact** / **With Key Hint** / **Rich Description (`max 256px`)**. |
| **Global System States (`403` / `404` / `401`)** | **Radial Grid + Watermark + Layered Motif** | Centered canvas with radial-masked `32px` hairline grid, oversized `4%–5%` opacity watermark code, 3-card tilted icon motif, calm non-blaming Thai copy, dual `B2 9px` recovery buttons, and inline help links. |

---

## 3. Complete Page-to-Feature Architecture (All 122 Features -> 69 Pages)

> **Mapping Rule:** Features sharing the same actor, resource, and continuous workflow are grouped into **Tabs or Drawers within 1 Page**. Background engines/rules (e.g., Auto-Posting, FIFO, Rebate Engine) live inside Config/Transaction states rather than standalone pages.

### Auth & Entry (2 Pages)
| Route | Page Name | Layout Pattern | Features Covered |
| :--- | :--- | :--- | :--- |
| `/auth/login` | Sign In | Centered minimal card (`400px`) + `TH \| EN` toggle | Session Auth, SSO |
| `/auth/select-company` | Company & Branch Selector | Centered card list (`560px`) | Multi-tenant / Multi-branch context switch |

### Zone A: Public External (`/public/*` — 8 Pages)
| Route | Page Name | Layout Pattern | Features Covered |
| :--- | :--- | :--- | :--- |
| `/public/careers/:tenantSlug` | Careers Portal | Job list + Filter + Apply Drawer (Resume upload) | **#1** Careers Portal |
| `/public/offers/:token` | Offer Acceptance | Document preview + E-Sign / Accept-Decline bar | **#2** Offer Acceptance |
| `/public/rfq/:token` | Supplier RFQ Portal | RFQ item table + Unit price / Lead time inputs + Submit | **#3** Supplier RFQ Portal |
| `/public/quotes/:token` | Customer Quotation Portal | Quote preview + Slip upload + Confirm button | **#4** Customer Quotation Portal |
| `/public/csat/:token` | CSAT Survey | Clean rating scale + comment form + Thank you state | **#5** CSAT Survey |
| `/public/portal/:token` | Customer Self-Service Portal | Order status timeline + Tracking + Invoice PDF download | **#6** Customer Self-Service Portal |
| `/public/vendor-onboarding/:token` | Vendor Onboarding & KYC | Multi-section form + ภ.พ.20 & Bank book upload | **#7** Vendor Onboarding & KYC Form |
| `/public/events/:tenantSlug/:eventSlug` | Event / Webinar Lead Capture | Event summary + Registration form -> CRM | **#8** Event / Webinar Lead Capture |

### Zone B: Core Employee Portal (`/core/*` — 12 Pages)
| Route | Page Name | Layout Pattern | Features Covered |
| :--- | :--- | :--- | :--- |
| `/core/dashboard` | Employee Home Dashboard | `KpiBand` (4 cards) + Clock-in card + Pending Approvals + OKR quick card | **#9** ESS Overview, **#19** Quick OKR |
| `/core/attendance` | Attendance & Shift Swap | `UnderlineTabs`: `Time Log` / `Shift Bidding & Swap` + `DataTable` + Clock-in CTA | **#9** ESS Time Attendance, **#17** Shift Bidding & Swap |
| `/core/leaves` | Leave Management | Leave balance cards + Team calendar / History `DataTable` + Request Drawer | **#9** ESS Leave Request & Company Calendar |
| `/core/approvals` | Unified Approval Inbox | `UnderlineTabs` (`All`, `Leave/OT`, `Expenses`, `PR`) + `DataTable` + Detail/Delegate Drawer | **#10** Unified Approval Inbox, **#16** Delegation of Authority |
| `/core/requests` | Internal Service Portal | Service category cards + My Tickets `DataTable` + New Request Drawer (IT, Room, Car, Welfare) | **#11** Internal Service Portal |
| `/core/expenses` | Welfare & Expense Claim | Welfare quota summary + Claims `DataTable` + Receipt upload Drawer | **#13** Welfare & Expense Claim |
| `/core/vault` | Document Routing & Vault | Document list `DataTable` + PDF/Doc Viewer Drawer with **Acknowledge** button (Timestamp/IP) | **#14** Document Routing & Vault |
| `/core/directory` | Employee Directory & Org | `UnderlineTabs`: `Directory` / `Org Chart` + Profile Drawer (PII/Salary masked) | **#12** Employee Directory & Org Chart |
| `/core/goals` | Goals & OKR Check-in | OKR hierarchy list + Weekly progress check-in Drawer | **#19** Goal & OKR Check-in |
| `/core/knowledge` | Knowledge Base & SOP Wiki | Left category tree + Clean Markdown reader/editor | **#18** Internal Knowledge Base & SOP Wiki |
| `/core/settings` | User Settings & Preferences | `UnderlineTabs`: `Profile & Data Change` / `Security & 2FA` / `Theme & Language` / `Notifications` | **#20** User Profile, Security & Preferences, **#15** Personal Data Change Request |
| `/core/help` | StrataRise User Guide | Module-filtered guide cards + Interactive FAQ + Changelog | **#21** StrataRise User Guide & Help Center |

### Zone C: Department Workspaces (`/<module>/*` — 47 Pages)

#### 1. Sales & CRM (`/sales/*` — 4 Pages, Features #22–#28)
| Route | Page Name | Layout Pattern | Features Covered |
| :--- | :--- | :--- | :--- |
| `/sales/pipeline` | CRM & Deal Pipeline | `UnderlineTabs`: `Deal Board (Kanban)` / `Leads & Customers` + Detail Drawer (Health Score indicator) | **#22** CRM & Lead Pipeline, **#28** Churn & Health Score |
| `/sales/quotations` | Quotations & Pricing | `DataTable` + Quote Builder Drawer (Price List, Credit Check warning, Public Link) | **#23** Quotation & Deposit, **#24** Credit Control |
| `/sales/orders` | Orders, Billing & Returns | `UnderlineTabs`: `Sales Orders` / `Subscriptions` / `CN-DN & Returns` / `Commissions` + `DataTable` | **#23** Sales Order, **#24** Return & Commission, **#25** Subscription Billing, **#27** Rebate Engine |
| `/sales/targets` | Sales Quota & Health | `KpiBand` + Team/Rep Quota progress `DataTable` + Churn Risk list | **#26** Sales Quota & Target, **#28** Churn Radar |

#### 2. Procurement (`/procurement/*` — 3 Pages, Features #29–#34)
| Route | Page Name | Layout Pattern | Features Covered |
| :--- | :--- | :--- | :--- |
| `/procurement/vendors` | Vendor Master & Scorecard | `DataTable` + Detail Drawer (KYC docs, On-time & Quality Scorecard) | **#29** Vendor Master, **#33** Vendor Performance Scorecard |
| `/procurement/rfq` | PR & RFQ Bid Matrix | `UnderlineTabs`: `Purchase Requests` / `RFQ & Bid Matrix` + Comparison Table + Public Link | **#29** PR & RFQ, **#34** Automated RFQ Bid Comparison Matrix |
| `/procurement/orders` | PO, 3-Way Match & Contracts | `UnderlineTabs`: `Purchase Orders` / `3-Way Matching` / `Blanket PO` / `Landed Cost` | **#30** PO & 3-Way Matching & Return, **#31** Blanket PO, **#32** Landed Cost |

#### 3. Inventory & WMS (`/inventory/*` — 3 Pages, Features #35–#41)
| Route | Page Name | Layout Pattern | Features Covered |
| :--- | :--- | :--- | :--- |
| `/inventory/sku` | SKU & Warehouse Master | `DataTable` (Min-Max indicator) + SKU/Bin/Lot/Serial Drawer | **#35** SKU, Warehouse, Bin & Reorder Point |
| `/inventory/movements` | Stock Movements & Picking | `UnderlineTabs`: `GR / GI / Transfer` / `Wave & FEFO Picking` / `Deliveries` + `DataTable` | **#36** Stock Movement & Transfer, **#37** FIFO & Delivery, **#39** FEFO Picking, **#40** Wave Picking |
| `/inventory/counts` | Cycle Count & Replenishment | `UnderlineTabs`: `Blind Cycle Count` / `Replenishment Rules` + `DataTable` | **#38** Blind Cycle Count, **#41** Multi-Warehouse Replenishment |

#### 4. Accounting & Finance (`/accounting/*` — 4 Pages, Features #42–#50, #121, #122)
| Route | Page Name | Layout Pattern | Features Covered |
| :--- | :--- | :--- | :--- |
| `/accounting/gl` | General Ledger & Close | `UnderlineTabs`: `Journal Entries` / `Chart of Accounts` / `Period Close` / `Consolidation & FX` | **#42** GL & Period Close, **#45** Auto-Posting, **#47** Consolidation, **#49** Cost Center, **#50** Multi-Currency |
| `/accounting/ar-ap` | AR, AP & Treasury Cash | `UnderlineTabs`: `AR & Aging` / `AP & Advances` / `AR-AP Offset` / `Bank Recon & PDC & Petty Cash` | **#43** AR, AP & Employee Advances, **#121** Unified Master & Treasury Cash |
| `/accounting/tax-assets` | Thai Tax, e-Tax & Assets | `UnderlineTabs`: `VAT (ภ.พ.30)` / `WHT (ภ.ง.ด.3/53)` / `e-Tax XML` / `Fixed Assets` | **#44** Thai Tax & Depreciation, **#48** WHT Auto-Match, **#122** Thai e-Tax Invoice |
| `/accounting/budgets` | Budget Control Gate | Department/Project Budget vs Actual `DataTable` + Threshold rule Drawer | **#46** Department & Project Budget Control Gate |

#### 5. HR & Payroll (`/hrm/*` — 6 Pages, Features #51–#67)
| Route | Page Name | Layout Pattern | Features Covered |
| :--- | :--- | :--- | :--- |
| `/hrm/employees` | Core HR & Workforce | `UnderlineTabs`: `Employees` / `Org & Positions` / `Headcount Plan` / `Contingent` + Detail Drawer | **#51** Core HR, **#61** Headcount Planning, **#62** Contingent & Outsource |
| `/hrm/attendance` | Time & Roster Matrix | Shift Roster Grid + Attendance Exceptions `DataTable` + OT Approval | **#52** Time Attendance & Roster Matrix |
| `/hrm/payroll` | Payroll, PVD & Tax Engine | `UnderlineTabs`: `Payroll Run` / `Comp & Bonus` / `PVD & Loans` / `Bank & e-Filing Export` | **#53** Payroll/SSO/PND.1, **#54** Compensation, **#65** PVD, **#66** Loans, **#67** Bank/Tax Export |
| `/hrm/recruitment` | Recruitment ATS & Onboarding | `UnderlineTabs`: `ATS Pipeline` / `Onboarding & Offboarding` + Candidate Scorecard Drawer | **#56** Recruitment ATS, **#57** Onboarding & Offboarding Checklist |
| `/hrm/talent` | Performance, LMS & 9-Box | `UnderlineTabs`: `KPI/OKR Cycles` / `9-Box Grid` / `LMS Training` / `Engagement Survey` | **#58** Performance, **#59** LMS, **#60** Engagement Survey, **#67** 9-Box Grid |
| `/hrm/welfare-compliance` | Welfare & Labor Compliance | `UnderlineTabs`: `Welfare & Asset Loans` / `Disciplinary` / `Labor Law Tracker` | **#55** Welfare & Asset Loan, **#63** Labor Relations, **#64** Labor Law Tracker |

#### 6. IT Admin (`/it/*` — 3 Pages, Features #68–#72)
| Route | Page Name | Layout Pattern | Features Covered |
| :--- | :--- | :--- | :--- |
| `/it/security` | RBAC & Tenant Config | `UnderlineTabs`: `Permission Matrix` / `Document Numbering & Policies` | **#68** RBAC Matrix, **#69** Document Numbering & Tenant Config |
| `/it/assets-helpdesk` | IT Assets & Helpdesk | `UnderlineTabs`: `Helpdesk Tickets` / `Unified IT Assets` / `Software Licenses` | **#70** IT Asset, License & Helpdesk |
| `/it/workflows-reports` | Workflows & Data Tools | `UnderlineTabs`: `Workflow & Escalation Builder` / `Report Builder` / `Bulk Importer` | **#71** Workflow Builder, **#72** Report Builder & Bulk Importer |

#### 7. Internal Audit (`/audit/*` — 2 Pages, Features #73–#76)
| Route | Page Name | Layout Pattern | Features Covered |
| :--- | :--- | :--- | :--- |
| `/audit/logs` | Immutable Audit Log | High-density filterable `DataTable` + Old/New JSON Diff Drawer | **#73** Immutable Audit Log |
| `/audit/monitoring` | Risk, SoD & Reconciliation | `UnderlineTabs`: `Anomaly Alerts` / `SoD Conflicts` / `Control & Stock Recon` | **#74** Anomaly Detection, **#75** SoD Conflict Detector, **#76** Control Monitoring |

#### 8. Production & MRP (`/production/*` — 3 Pages, Features #77–#84)
| Route | Page Name | Layout Pattern | Features Covered |
| :--- | :--- | :--- | :--- |
| `/production/bom` | BOM, Routing & PLM | `DataTable` + BOM Tree / Routing Steps / ECO Versioning Drawer | **#77** BOM, **#78** Work Center & Routing, **#84** PLM & BOM Versioning |
| `/production/mrp-schedule` | MRP & Machine Gantt | `UnderlineTabs`: `MRP Net Requirements` / `Machine Capacity Gantt` | **#79** MRP, **#83** Machine Capacity & Gantt Scheduling |
| `/production/work-orders` | Shop Floor & Subcontract | `UnderlineTabs`: `Work Orders` / `Scrap & Yield` / `Subcontracting` + `DataTable` | **#80** Work Order & Shop Floor, **#81** Scrap & Yield, **#82** Subcontracting MRP |

#### 9. Marketing, Creative, PMO, Service, Facility, Legal, Quality, POS (16 Pages)
| Route | Page Name | Layout Pattern | Features Covered |
| :--- | :--- | :--- | :--- |
| `/marketing/campaigns` | Campaigns & Drip Rules | `KpiBand` + Campaigns `DataTable` + Drip Automation Trigger Drawer | **#85** Campaign & ROI Tracker, **#87** Drip Trigger |
| `/marketing/pricing` | Pricing & Promotions | Price List / Coupon / B1G1 Rules `DataTable` + Rule Builder Drawer | **#86** Pricing & Promotion Engine |
| `/creative/board` | Creative Kanban & Review | Kanban Board + Artwork Review & Watermark Preview Drawer | **#88** Creative Kanban, **#91** Brand Approval & Watermark |
| `/creative/dam` | DAM & Creator Payouts | `UnderlineTabs`: `Media Library Grid` / `Freelance Payouts` | **#89** Digital Asset Management, **#90** Freelance & Creator Payout |
| `/pmo/projects` | Projects, WBS & P&L | `DataTable` + WBS Tree / Budget vs Actual / Real-Time Project P&L Drawer | **#92** WBS & Milestones, **#93** Project Budget, **#95** Project P&L |
| `/pmo/resources` | Timesheets & Capacity | `UnderlineTabs`: `Team Timesheets` / `Resource Capacity Heatmap` | **#94** Team Timesheet & Billable Hours, **#96** Resource Capacity Heatmap |
| `/service/tickets` | Support Tickets & SLA | Split-pane Ticket Queue (with SLA countdown text) + Conversation Detail | **#97** Omnichannel Ticketing, **#100** SLA Escalation Timer |
| `/service/rma-warranty` | RMA & Serial Warranty | `UnderlineTabs`: `RMA Claims` / `Serial & Warranty Lookup` | **#98** RMA & Warranty Claim, **#101** Warranty & Serial Tracking |
| `/service/dispatch` | Field Service Dispatch | Technician Schedule Board + Spare Parts Issue Drawer | **#99** Field Service & Technician Dispatch |
| `/facility/bookings` | Room & Fleet Bookings | Calendar Grid + Booking Approval `DataTable` | **#102** Meeting Room & Company Vehicle Booking |
| `/facility/maintenance` | CMMS & Fleet Logs | `UnderlineTabs`: `Preventive Maintenance` / `Fleet & Fuel Logs` | **#103** Preventive Maintenance (CMMS), **#104** Fleet & Fuel |
| `/legal/contracts` | Contracts & Redline | `DataTable` (Expiry countdown) + Version Redline Diff & Anonymize Drawer | **#105** Contract Repository, **#108** Contract Redline & Anonymization |
| `/legal/compliance` | Permits & PDPA | `UnderlineTabs`: `Licenses & Permits` / `PDPA Consent & DSR` | **#106** Corporate Licenses Tracker, **#107** PDPA Consent & DSR |
| `/quality/qc-gates` | 4-Gate QC & CAPA | `UnderlineTabs`: `Incoming` / `In-Process` / `Final` / `RMA` / `CAPA` + Checklist Drawer | **#118** 4-Gate Quality Control, **#120** CAPA Tracking |
| `/quality/ehs` | EHS Safety & Incidents | Incident `DataTable` + Root Cause Investigation & HR Case Handoff Drawer | **#119** EHS Incident & Safety Investigation |
| `/pos/terminal` | POS & Omnichannel Sync | Split POS Screen (Product Grid / Barcode + Cart & Payment) + Marketplace Sync Tab | **#122** POS Omnichannel & Offline Sync |

#### 10. Executive BI & Platform SaaS (3 Pages, Features #109–#117)
| Route | Page Name | Layout Pattern | Features Covered |
| :--- | :--- | :--- | :--- |
| `/executive/bi-dashboard` | Executive Command Center | `KpiBand` (P&L, Cash Runway) + Early Warning Radar + What-If Simulator Drawer | **#114** Real-Time P&L & Cash Runway, **#115** Early Warning Radar, **#116** What-If Simulator, **#117** Anomaly Digest |
| `/platform/tenants` | Tenant & Module Control | `DataTable` + Tenant Onboarding / `TenantModuleEntitlement` Switcher / Sandbox Clone Drawer | **#109** Multi-Tenant Onboarding, **#110** Module Entitlement, **#113** Tenant Sandbox |
| `/platform/billing-api` | SaaS Quota, Billing & API | `UnderlineTabs`: `Usage & Billing` / `API Keys & Webhooks` | **#111** Usage Quota & SaaS Billing, **#112** Webhook & Public API Keys |

---

## 4. Stitch AI Ready Prompt Template

Copy and paste this prompt into Stitch AI alongside sections of this `design.md`:

```text
Design a desktop-first (1440px) enterprise SaaS web screen for StrataRise ERP.
Aesthetic: Clean Apple-inspired monochrome light mode (#f5f5f7 canvas, #ffffff cards with 1px solid #e5e5ea borders, #1d1d1f solid monochrome primary buttons).
Strict rules:
- NO colored pill badges. Use a 6px colored dot + plain semantic text for statuses.
- NO thick colored left/top accent borders on cards.
- NO gradients, neon glows, or emojis.
- Right-align all numbers, currency, and dates with tabular-nums.
Shell:
- 3-Layer IA: Top Bar App Switcher + Single Contextual Left Sidebar + In-Page UnderlineTabs.
- Contextual 240px left sidebar (collapsible to 64px, StrataRise logo + active workspace card + 4–9 flat menu items ONLY, NO duplicate user footer, NO thick border-left active stripe).
- 56px top utility navbar (Left: Workspace App Switcher grid popover; Center: plain search bar "ค้นหาเมนูหรือพนักงาน..." with NO Ctrl+K badge; Right: API:ON dot indicator + User Profile avatar popover containing Company/Branch Switcher, Light/Dark theme, TH|EN language, Settings, Help, Sign Out).
- Sync active tab and workspace in URL so browser F5 refresh restores the exact screen.
Target Page: [INSERT ROUTE & PAGE NAME FROM SECTION 3, e.g. /core/approvals - Unified Approval Inbox]
Include: [INSERT LAYOUT PATTERN & FEATURES, e.g. UnderlineTabs (All, Leave/OT, Expenses, PR), 44px high-density DataTable, and a 560px right Slide-over Detail Drawer with Approve/Reject/Delegate actions].
```
