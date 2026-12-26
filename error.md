# Error Analysis & Prevention Log

<!-- ERROR_ENTRIES_START -->

## [2026-12-26 09:13] CS8917: `var enc = System.Net.WebUtility.HtmlEncode;`

- **จุดที่เกิด (Location):** `backend/src/StrataRise.WebApi/Controllers/v1/ErpController.cs:70`
- **อาการ / ข้อความ Error:**
  > `error CS8917: The delegate type could not be inferred.`
- **วิเคราะห์สาเหตุ (Root Cause):** `WebUtility.HtmlEncode` มีหลาย overload ทำให้ C# compiler infer delegate type จาก `var` ไม่ได้
- **วิธีแก้ (Resolution):** ระบุ type ชัดเจนเป็น `Func<string?, string> enc = s => System.Net.WebUtility.HtmlEncode(s ?? string.Empty);` และรัน `dotnet build` + `docker compose up -d --build backend` ผ่าน
- **แนวทางเลี่ยงในครั้งหน้า (Prevention Rule):** ใช้ typed lambda หรือ helper static method เสมอเมื่ออ้างอิง method ที่มีหลาย overload

## [2026-12-26 08:06] TS2339: `eventDate` ไม่มีใน `HrmCalendarEventDto`

- **จุดที่เกิด (Location):** `frontend/src/app/page/hrm/calendar/hrm-calendar-page.component.ts:199`
- **อาการ / ข้อความ Error:**
  > `Property 'eventDate' does not exist on type 'HrmCalendarEventDto'.`
- **วิเคราะห์สาเหตุ (Root Cause):** เดาชื่อฟิลด์วันที่เป็น `eventDate` โดยไม่ได้เปิดตรวจ interface `HrmCalendarEventDto` ที่ใช้ชื่อจริงว่า `startDate`
- **วิธีแก้ (Resolution):** เปลี่ยนเป็น `e.startDate >= today` และรัน `npx ng build` ยืนยันซ้ำ
- **แนวทางเลี่ยงในครั้งหน้า (Prevention Rule):** เปิดเช็ก DTO/interface ใน `src/app/types/` ทุกครั้งก่อนอ้างอิงฟิลด์ใน computed signal

## [2026-12-26 05:14] CoreInternsController คืน HTTP 400 (`Tenant context is required.`) และ Drawer `(closeDrawer)` ไม่ปิด

- **จุดที่เกิด (Location):** `backend/src/StrataRise.WebApi/Controllers/v1/InternshipsController.cs` (`CoreInternsController`) และ `frontend/src/app/page/core/kpi-vote/core-kpi-vote-page.component.ts` (+ 2 ไฟล์ที่ใช้ `<app-slide-over-drawer>`)
- **อาการ / ข้อความ Error:**
  > `Unhandled exception 400 Method=GET Path=/api/v1/core/interns/config` / `Path=/api/v1/core/interns` — `StrataRise.Domain.Common.DomainException: Tenant context is required.`
- **วิเคราะห์สาเหตุ (Root Cause):** 1) `HrmInternshipsController` มี `[AllowPlatformAdminTenantScope]` แต่ `CoreInternsController` ที่อยู่ในไฟล์เดียวกันลืมใส่ ทำให้เมื่อผู้ใช้ Platform Admin เรียก `/api/v1/core/interns*` middleware ไม่ผูก Tenant scope จึงตก `RequireTenantId()` 2) `SlideOverDrawerComponent` ประกาศ output ชื่อ `close` แต่มี 3 หน้าที่ผูก `(closeDrawer)` จึงกดปิด drawer ไม่ได้
- **วิธีแก้ (Resolution):** เพิ่ม `[AllowPlatformAdminTenantScope]` บน `CoreInternsController`, rebuild/restart container `stratarise-api`, และแก้ `(closeDrawer)` เป็น `(close)` ทั้ง 3 หน้า พร้อมเปลี่ยนปุ่มปิด `×` เป็น SVG icon ใน shared drawer และ modal
- **แนวทางเลี่ยงในครั้งหน้า (Prevention Rule):** ทุก controller ใต้ `/api/v1/core/*` และ `/api/v1/hrm/*` ที่เรียก service ที่บังคับ `RequireTenantId()` ต้องติด `[AllowPlatformAdminTenantScope]` เสมอ และตรวจชื่อ output event ของ shared component ให้ตรงทุกครั้งก่อนวางใช้งาน
