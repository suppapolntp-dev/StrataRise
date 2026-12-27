# Error Analysis & Prevention Log

<!-- ERROR_ENTRIES_START -->

## [2026-12-28 04:22] Stray Closing Brace in `@switch` (`crm-customers-page.component.ts`)

- **จุดที่เกิด (Location):** `frontend/src/app/page/crm/customers/crm-customers-page.component.ts:610` (`npx ng build`)
- **อาการ / ข้อความ Error:**
  > `NG5002: Unexpected closing block. The block may have been closed earlier.`
- **วิเคราะห์สาเหตุ (Root Cause):** เหลือปีกกาปิด `}` เกิน 1 ตัวตอนเปลี่ยนบล็อก `@if (drawerTab() === 'SUMMARY')` เป็น `@switch (drawerTab())`
- **วิธีแก้ (Resolution):** ลบ `}` ที่เกิน 1 ตัวออก แล้ว rebuild ผ่าน `BUILD=0` (0 warnings)
- **แนวทางเลี่ยงในครั้งหน้า (Prevention Rule):** เวลาแปลง `@if/@else` เป็น `@switch/@case` ให้ตรวจสอบคู่ `{`/`}` ทั้งหัวและท้ายบล็อกใน edit เดียวกัน

## [2026-12-28 03:29] Type Mismatch `lifecycleFilterList` (`crm-customers-page.component.ts`)

- **จุดที่เกิด (Location):** `frontend/src/app/page/crm/customers/crm-customers-page.component.ts:441` (`npx ng build`)
- **อาการ / ข้อความ Error:**
  > `TS2322: Property 'value' is missing in type '{ id: AccountTab; label: string; count: number; }'`
- **วิเคราะห์สาเหตุ (Root Cause):** reuse ข้อมูลจาก `this.tabs().slice(0, 4)` ซึ่งใช้ key `id` เข้ากับ computed signal ที่ประกาศชนิดเป็น `value`
- **วิธีแก้ (Resolution):** map key เป็น `.map((t) => ({ value: t.id, label: t.label, count: t.count }))` แล้ว rebuild ผ่าน `BUILD=0` (0 warnings)
- **แนวทางเลี่ยงในครั้งหน้า (Prevention Rule):** ใช้ชื่อ key เดียวกัน (`id` หรือ `value`) หรือ `.map()` แปลงให้ตรง type ชัดเจนเมื่อ reuse computed list ข้าม UI block

## [2026-12-28 03:17] Angular Component Style Budget Exceeded (`crm-dashboard-page.component.ts`)

- **จุดที่เกิด (Location):** `frontend/src/app/page/crm/dashboard/crm-dashboard-page.component.ts` (`npx ng build`)
- **อาการ / ข้อความ Error:**
  > `WARNING: angular:styles/component:css;...;crm-dashboard-page.component.ts exceeded maximum budget. Budget 4.00 kB was not met by 1.53 kB with a total of 5.54 kB.`
- **วิเคราะห์สาเหตุ (Root Cause):** วางสไตล์ layout 3-column Bento ทั้งหมด (~5.54 kB) ไว้ใน inline `styles` ของ component เดียว ทำให้เกิน `anyComponentStyle` budget (`4kB` warning) ใน `angular.json`
- **วิธีแก้ (Resolution):** ย้าย CSS ทั้งหมดของหน้าไปที่ `frontend/src/styles/_crm-dashboard.css` และ `@import` ใน `frontend/src/styles.css` ตาม convention เดียวกับ `_core-dashboard.css` แล้ว rebuild ใหม่ได้ `BUILD=0` (0 warnings)
- **แนวทางเลี่ยงในครั้งหน้า (Prevention Rule):** หน้า dashboard หรือ layout ซับซ้อนที่มีหลาย widget/section ให้แยกไฟล์สไตล์ไปที่ `frontend/src/styles/_<page>.css` ตั้งแต่แรกแทนการใส่ inline `styles` ยาวใน component
