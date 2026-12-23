# Error Analysis & Prevention Log

<!-- ERROR_ENTRIES_START -->

## [2026-12-24 05:15] TS2322: `valueChange` ของ `<app-select-dropdown>` คืน `string` แต่ `reportSource` เป็น union type `ReportSource`

- **จุดที่เกิด (Location):** `frontend/src/app/page/it/workflows-reports/it-workflows-reports-page.component.ts:145`
- **อาการ / ข้อความ Error:**
  > `X [ERROR] TS2322: Type 'string' is not assignable to type 'ReportSource'.`
- **วิเคราะห์สาเหตุ (Root Cause):** `SelectDropdownComponent` emit `valueChange` เป็น `string` เพื่อรองรับทั่วไป แต่ `reportSource` ในไฟล์นี้ถูกประกาศเป็น string literal union type (`ReportSource`)
- **วิธีแก้ (Resolution):** เปลี่ยนเป็น `(valueChange)="reportSource = $any($event); runReport()"` แล้วรัน `npx ng build` ผ่านเรียบร้อย (`430.38 kB` / `98.41 kB` transfer)
- **แนวทางเลี่ยงในครั้งหน้า (Prevention Rule):** เมื่อผูก `(valueChange)` ของ `<app-select-dropdown>` เข้ากับตัวแปรที่เป็น union type ให้ใช้ `$any($event)` หรือเขียน setter method ที่ระบุ type ชัดเจน

## [2026-12-24 03:06] NG0203: เรียก `inject(LanguageService)` ภายใน `computed()` ทำให้หน้า `/core/goals` ว่างเปล่า

- **จุดที่เกิด (Location):** `frontend/src/app/page/core/goals/core-goals-page.component.ts` และ `frontend/src/app/component/attachment-panel/attachment-panel.component.ts`
- **อาการ / ข้อความ Error:**
  > `NG0203: The _LanguageService token injection failed. inject() function must be called from an injection context`
  หน้า `/core/goals` แสดงเฉพาะ header เปล่าๆ ไม่มีข้อความหรือการ์ด แม้ API `/api/v1/core/tasks/*` จะคืน `200 OK` ครบ
- **วิเคราะห์สาเหตุ (Root Cause):** `computed(() => inject(LanguageService).language() === 'th')` ทำให้ `inject()` ถูกรันตอน Angular evaluate signal ระหว่าง Change Detection ซึ่งอยู่นอก Injection Context ของ Component
- **วิธีแก้ (Resolution):** ย้าย `private readonly languageService = inject(LanguageService);` ออกมาเป็น field initializer ระดับคลาส แล้วเรียก `this.languageService.language() === 'th'` ภายใน `computed()` ทั้ง 2 ไฟล์ (สแกนทั้งโปรเจกต์ไม่พบจุดอื่นซ้ำ)
- **แนวทางเลี่ยงในครั้งหน้า (Prevention Rule):** ห้ามเรียก `inject()` ภายใน callback ของ `computed()`, `effect()`, หรือ method — ต้องประกาศเป็น `private readonly` field initializer เสมอ

## [2026-12-24 02:54] CS1061: `ITenantContext` ไม่มี property `TenantId`

- **จุดที่เกิด (Location):** `backend/src/StrataRise.Application/Features/Core/CoreWorkTaskService.cs`
- **อาการ / ข้อความ Error:**
  > `error CS1061: 'ITenantContext' does not contain a definition for 'TenantId'`
- **วิเคราะห์สาเหตุ (Root Cause):** ใช้ชื่อ `TenantId` โดยไม่ได้เปิดอ่าน `ITenantContext.cs` ก่อน ซึ่งชื่อจริงในโปรเจกต์คือ `CurrentTenantId`
- **วิธีแก้ (Resolution):** เปลี่ยนเป็น `_tenantContext.CurrentTenantId` แล้ว build / generate migration / run tests ผ่านทั้งหมด
- **แนวทางเลี่ยงในครั้งหน้า (Prevention Rule):** ก่อนเรียกใช้ property ของ interface กลาง (`ITenantContext`, `IAppDbContext`) ให้เปิดอ่านไฟล์ interface นั้นก่อนเสมอ ไม่เดาชื่อ property

## [2026-12-24 02:15] TS2339: `totalHours` ไม่มีใน `AttendanceItemDto`

- **จุดที่เกิด (Location):** `frontend/src/app/page/core/attendance/core-attendance-page.component.ts:410`
- **อาการ / ข้อความ Error:**
  > `X [ERROR] TS2339: Property 'totalHours' does not exist on type 'AttendanceItemDto'.`
- **วิเคราะห์สาเหตุ (Root Cause):** ใช้ชื่อ field `totalHours` จากความจำโดยไม่ได้เช็ก `AttendanceItemDto` จริงใน `core.types.ts` (ซึ่งมี `clockInAt` และ `clockOutAt` แทน)
- **วิธีแก้ (Resolution):** คำนวณ `totalWorkedMinutes` จากผลต่าง `new Date(r.clockOutAt).getTime() - new Date(r.clockInAt).getTime()` ยืนยันด้วย `npx ng build` ผ่านเรียบร้อย (`409.90 kB` / `96.47 kB` transfer)
- **แนวทางเลี่ยงในครั้งหน้า (Prevention Rule):** เปิดเช็ก interface DTO จริงใน `src/app/types/` ทุกครั้งก่อนเขียน `computed()` หรือ mapping ใหม่

## [2026-12-24 02:04] CS0234: `StrataRise.UnitTests` อ้างอิง `StrataRise.Infrastructure` ไม่ได้

- **จุดที่เกิด (Location):** `backend/tests/StrataRise.UnitTests/CoreMyTeamTests.cs:2`
- **อาการ / ข้อความ Error:**
  > `error CS0234: The type or namespace name 'Infrastructure' does not exist in the namespace 'StrataRise'`
- **วิเคราะห์สาเหตุ (Root Cause):** `CoreRepository.BuildMyTeam` ถูกวางไว้ในชั้น `Infrastructure` แต่โปรเจกต์ `StrataRise.UnitTests` รักษาขอบเขต Clean Architecture โดยอ้างอิงเฉพาะ `Domain` และ `Application`
- **วิธีแก้ (Resolution):** ย้าย `BuildMyTeam` และ `MapDirectoryEmployee` ไปเป็น `public static` helper ใน `StrataRise.Application.Features.Core.CoreService` แล้วให้ `CoreRepository` กับ Unit Test เรียกใช้จาก Application layer
- **แนวทางเลี่ยงในครั้งหน้า (Prevention Rule):** Business rule ที่เป็น pure logic และต้องเขียน Unit Test ให้วางไว้ใน `StrataRise.Application` หรือ `StrataRise.Domain` เสมอ ไม่วางไว้ใน `Infrastructure`

## [2026-12-24 01:48] NG5002: `@else` block ซ้ำใน `core-attendance-page.component.ts`

- **จุดที่เกิด (Location):** `frontend/src/app/page/core/attendance/core-attendance-page.component.ts:202`
- **อาการ / ข้อความ Error:**
  > `X [ERROR] NG5002: @else block must be last inside the conditional [plugin angular-compiler]`
- **วิเคราะห์สาเหตุ (Root Cause):** `edit_file` ใช้ Target string ท้ายบล็อกตาราง (`</tbody></table></div>}</div>}`) ซึ่งซ้ำกันทั้งในแท็บ `swap` และแท็บ `ot` ทำให้ระบบแทรก `@else if (activeTab() === 'leaves')` ไว้ก่อน `@else` ของแท็บ `ot`
- **วิธีแก้ (Resolution):** เปลี่ยนเงื่อนไขของแท็บ `ot` เป็น `@else if (activeTab() === 'ot')` และลบ `@else if (activeTab() === 'leaves')` ที่ซ้ำด้านบนออก ยืนยันด้วย `npx ng build` และ `npx ng test --watch=false` ผ่านครบ (`5/5` files, `13/13` tests)
- **แนวทางเลี่ยงในครั้งหน้า (Prevention Rule):** เวลาใช้ `edit_file` แทรกเงื่อนไขท้ายบล็อก `@if/@else` ใน Angular template ให้รวมบรรทัด context เฉพาะจุดที่ไม่ซ้ำ (เช่นชื่อตัวแปร `otRequests()` หรือ tag ปิดบล็อกใกล้เคียง) และเช็กจำนวน replacement ที่ tool รายงานกลับมาทุกครั้ง
