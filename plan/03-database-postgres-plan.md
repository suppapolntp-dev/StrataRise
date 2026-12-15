# 03. Database & PostgreSQL Plan (`StrataRise`)

> **Reference:** [03-database-postgres.md](file:///D:/DevProject/Project/gemini%20skill/fullstack-blueprint-skill/references/03-database-postgres.md)  
> **Target Engine:** PostgreSQL 17 (`infra/docker-compose.yml`)  
> **ORM / Migrations:** EF Core + Npgsql (`StrataRise.Infrastructure/Persistence/`)

---

## 1. Tenancy & Isolation Plan (Conditional)

- **Single-Tenant:** ไม่ต้องใส่ `tenant_id` หรือ RLS Policy เพื่อลดความซับซ้อน
- **Multi-Tenant (หากระบบรองรับหลายองค์กร/ลูกค้า):** ใช้ **Defense-in-Depth 2 ชั้น**:
  1. **Application Layer:** `AppDbContext` ใช้ Global Query Filters กรอง `tenant_id = currentTenantId` อัตโนมัติ
  2. **Database Layer (PostgreSQL RLS):** เปิด `ENABLE ROW LEVEL SECURITY` บนตารางธุรกิจ, สั่ง `SELECT set_config('app.current_tenant_id', @tenantId, true);` ทุก Transaction และใช้ Policy `USING (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid)` ร่วมกับ Non-Superuser DB Role

---

## 2. Global PostgreSQL Data & Naming Plan

| กฎ | มาตรฐานใน `StrataRise` |
| :--- | :--- |
| **Naming Convention** | ใช้ `snake_case` ทั้งหมด: ชื่อตาราง, คอลัมน์, Indexes (`ix_<table>_<cols>`), Foreign Keys (`fk_<table>_<ref>`), Unique (`uq_<table>_<cols>`) |
| **Primary Keys** | `uuid` สร้างแบบ **UUIDv7** จากฝั่ง Application เพื่อเรียงลำดับ B-Tree Index ต่อเนื่อง |
| **Timestamps** | `timestamptz` เก็บเป็น **UTC เสมอ** แปลงเป็น Local Timezone เฉพาะตอนแสดงผล |
| **Numeric Precision** | ห้ามใช้ `float`/`double`: เงิน/ยอดคงเหลือใช้ `numeric(18, 4)`, ปริมาณ/โควตาใช้ `numeric(10, 2)`, เปอร์เซ็นต์ใช้ `numeric(7, 4)` |
| **Status & Lookups** | ห้าม Magic Integers (`1, 2, 3`) ใช้ `varchar(50)` เก็บ Semantic String Code + `CHECK (status IN (...))` หรือ FK ไปยัง Lookup Table |
| **Audit Columns** | `created_at timestamptz NOT NULL`, `created_by uuid`, `updated_at timestamptz`, `updated_by uuid`, `is_deleted boolean NOT NULL DEFAULT false`, `deleted_at timestamptz` |

---

## 3. Baseline Table Patterns (ปรับตาม Domain จริงของ `StrataRise`)

- **Identity (`users`):** `id uuid PK`, `email varchar(255) UQ`, `password_hash text`, `status varchar(30)`, `last_login_at timestamptz`
- **Session (`user_sessions`):** `id uuid PK`, `user_id uuid FK`, `session_token_hash varchar(128) UQ`, `ip_address inet`, `expires_at timestamptz`, `is_revoked boolean` *(ใช้เมื่อเลือก Cookie Session)*
- **RBAC (`roles`, `permissions`, `role_permissions`):** Dynamic Permission Keys (`<domain>.<action>`)
- **Config (`system_policies` / `<domain>_configs`):** เก็บกฎธุรกิจ/เรต/โควตาใน DB เพื่อรองรับ Zero-Hardcode
- **Audit (`audit_logs`):** บันทึกการเปลี่ยนแปลงสำคัญแบบ Immutable พร้อม `correlation_id`

---

## 4. Indexing & Concurrency Plan

1. **Composite Indexes:** เรียงตาม High-Selectivity Filter ที่ใช้บ่อย (เช่น `(user_id, created_at DESC)` หรือ `(tenant_id, status, created_at DESC)`)
2. **Session Lookup Index:** `uq_user_sessions_token_hash` ร่วมกับ Partial Index `WHERE is_revoked = false`
3. **Optimistic Concurrency:** ตารางที่มีโอกาสแข่งกันแก้ (โควตา, ยอดเงิน, คำขอ) ต้องมี `version int` / `xmin` เพื่อคืน `409 Conflict` เมื่อชนกัน

---

## 5. Migration & Seeder Safety Plan

1. **Never Edit Applied Migrations:** ห้ามแก้ไฟล์ Migration ที่รันไปแล้ว ให้สร้าง Migration ใหม่เดินหน้าเสมอ
2. **Idempotent Seeders:** ใช้ `ON CONFLICT DO NOTHING` / `UPSERT` หรือเช็กก่อน Insert พร้อมข้อมูลจำลองที่สะท้อนเคสใช้งานจริงครบทุกสถานะและ Role
3. **No Destructive Commands:** ห้ามสั่ง `DROP TABLE`, `TRUNCATE`, หรือ `RESET` บน DB ที่มีข้อมูลโดยไม่ขออนุญาตก่อน

---

## 6. Open Decisions (รอเคาะก่อนเริ่มเขียน Schema)

| หัวข้อ | ตัวเลือก | สถานะ |
| :--- | :--- | :--- |
| **Tenancy Model** | Single-Tenant vs Multi-Tenant (RLS) | รอยืนยัน |
| **Core Entities** | รายชื่อ Entities หลักและความสัมพันธ์ Ownership | รอยืนยัน |
| **Dynamic Configs** | กฎธุรกิจ/เรต/โควตาที่ต้องแยกเป็นตาราง Config | รอยืนยัน |
