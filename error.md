# Error Analysis & Prevention Log

<!-- ERROR_ENTRIES_START -->

## [2026-12-21 11:21] CS1503: เรียก `SystemConfigService.UpsertConfigAsync` ผิด signature ใน Unit Test

- **จุดที่เกิด (Location):** `backend/tests/StrataRise.UnitTests/Slice0CompleteTests.cs:128`
- **อาการ / ข้อความ Error:**
  > error CS1503: Argument 2: cannot convert from 'string' to 'UpsertSystemConfigRequestViewModel'
- **วิเคราะห์สาเหตุ (Root Cause):** ส่ง `string` และ `null` ตรงๆ แทนที่จะห่อด้วย `UpsertSystemConfigRequestViewModel`
- **วิธีแก้ (Resolution):** ส่ง `new UpsertSystemConfigRequestViewModel("{not-valid-json")` ตาม signature จริงของ Service
- **แนวทางเลี่ยงในครั้งหน้า (Prevention Rule):** ตรวจ signature ของ Service method ก่อนเขียน Unit Test ทุกครั้ง

## [2026-12-21 11:20] CS0509: `AuditLogQuery` สืบทอดจาก `sealed class PagedQuery` ไม่ได้

- **จุดที่เกิด (Location):** `backend/src/StrataRise.Application/Features/AuditLogs/AuditLogViewModels.cs:19`
- **อาการ / ข้อความ Error:**
  > error CS0509: 'AuditLogQuery': cannot derive from sealed type 'PagedQuery'
- **วิเคราะห์สาเหตุ (Root Cause):** `PagedQuery` ถูกประกาศเป็น `public sealed class PagedQuery` ไว้ตั้งแต่ Slice 0 แรก แต่ตอนสร้าง `AuditLogQuery` เผลอเขียน inherit โดยไม่ได้เปิดอ่านนิยาม `PagedQuery.cs` ก่อน
- **วิธีแก้ (Resolution):** เปลี่ยน `AuditLogQuery` ให้เป็น standalone query class ที่มี `Page`, `PageSize`, `NormalizedPage`, `NormalizedPageSize` ตรงๆ โดยไม่ต้องแก้ `PagedQuery` เดิม
- **แนวทางเลี่ยงในครั้งหน้า (Prevention Rule):** เปิดอ่าน base model / DTO class ก่อนจะ inherit เสมอ หรือใช้ standalone query model ตามสไตล์ Junior-Friendly (ไม่ต้อง inheritance ลึก)
