# Error Analysis & Prevention Log

<!-- ERROR_ENTRIES_START -->

## [2026-12-25 06:45] CS1739: `AuditLog.Create` ไม่มีพารามิเตอร์ `actorEmail`

- **จุดที่เกิด (Location):** `backend/src/StrataRise.WebApi/Controllers/v1/PublicOffersController.cs:120`
- **อาการ / ข้อความ Error:**
  > `error CS1739: The best overload for 'Create' does not have a parameter named 'actorEmail'`
- **วิเคราะห์สาเหตุ (Root Cause):** เรียก `AuditLog.Create(...)` โดยเดาชื่อพารามิเตอร์ (`actorEmail`, `summary`) โดยไม่ได้อ่าน signature จริงใน `AuditLog.cs` ซึ่งใช้ `correlationId`, `moduleKey`, `entityName`, `entityId (Guid?)`, `action`, `oldValuesJson`, `newValuesJson`, `ipAddress`
- **วิธีแก้ (Resolution):** อ่าน `AuditLog.cs` แล้วแก้การเรียกให้ตรงกับ signature จริง
- **แนวทางเลี่ยงในครั้งหน้า (Prevention Rule):** อ่าน signature ของ static factory `Create(...)` ทุกครั้งก่อนเรียกใช้งานจาก controller/service ใหม่

## [2026-12-25 05:45] CS1061: `HrmPayrollRun` ไม่มี method `UpdateDetails`

- **จุดที่เกิด (Location):** `backend/src/StrataRise.Infrastructure/Persistence/Repositories/HrmPayslipRepository.cs`
- **อาการ / ข้อความ Error:**
  > `error CS1061: 'HrmPayrollRun' does not contain a definition for 'UpdateDetails'`
- **วิเคราะห์สาเหตุ (Root Cause):** เรียกชื่อ method `UpdateDetails` โดยไม่ได้อ่าน `HrmPayrollRun` ใน `HrmEntities.cs` ก่อน ซึ่งชื่อจริงคือ `UpdateDraft(...)` และไม่อนุญาตให้แก้ run ที่สถานะเป็น `PAID`
- **วิธีแก้ (Resolution):** เปลี่ยนเป็น `UpdateDraft(...)` และเพิ่ม guard `run.Status == HrmPayrollStatuses.Paid` จากนั้น rebuild Docker `stratarise-api` ผ่าน
- **แนวทางเลี่ยงในครั้งหน้า (Prevention Rule):** เปิดอ่านชื่อ method จริงใน entity class ก่อนเรียกจาก repository/service เสมอ
