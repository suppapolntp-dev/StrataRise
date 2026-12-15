# 09. Database Schema, Tenancy & Non-Superuser RLS Plan (`StrataRise`)

> **Reference:** [03-database-postgres-plan.md](file:///D:/DevProject/Project/StrataRise/plan/03-database-postgres-plan.md)  
> **Target Engine:** PostgreSQL 17 (`infra/docker-compose.yml`) + EF Core / Npgsql (`net11.0`)  
> **Purpose:** กำหนดตารางแกนกลาง (Slice 0) และกลไก **Non-Superuser FORCE RLS** ก่อนรัน Migration แรก

---

## 1. แก้จุดเสี่ยงใหญ่: PostgreSQL Roles & FORCE RLS

> **ปัญหาที่ต้องแก้ก่อนรัน Migration แรก:** ปัจจุบัน `infra/docker-compose.yml` มีเพียง user `postgres` ซึ่งเป็น **Superuser** ใน PostgreSQL โดย Superuser จะ **ข้าม (Bypass) `FORCE ROW LEVEL SECURITY` เสมอ** ทำให้เทสต์ Multi-Tenant Isolation ไม่ได้ผลจริง

ต้องแยก Database Role ออกเป็น 2 ตัวผ่าน Init SQL Script (`infra/postgres/init/01-roles.sql`):

| DB Role | สิทธิ์ (`Attributes`) | หน้าที่ | ใช้ที่ไหน |
| :--- | :--- | :--- | :--- |
| **`app_migrator`** | `LOGIN`, Owner ของ Schema `public` | รัน EF Core Migrations (`dotnet ef database update`) และ DDL | Migration / Deploy Pipeline เท่านั้น |
| **`app_runtime`** | `LOGIN`, **`NOSUPERUSER`**, **`NOBYPASSRLS`**, `NOCREATEDB`, `NOCREATEROLE` | รัน Query ปกติของ `StrataRise.WebApi` (`SELECT`, `INSERT`, `UPDATE`, `DELETE`) | `DATABASE_URL` ใน `backend/.env.local` |

### กลไกการผูก `tenant_id` ต่อ Transaction
1. ทุก Request ที่ผ่าน `AuthSession` หรือ Public `:tenantSlug` Resolver จะตั้งค่า `ITenantContext` ใน Scoped DI
2. `AppDbContext` เปิด Transaction หรือใช้ `DbCommandInterceptor` สั่ง:
   ```sql
   SELECT set_config('app.current_tenant_id', @tenantId::text, true);
   ```
   (`is_local = true` เพื่อล้างค่าอัตโนมัติเมื่อจบ Transaction ป้องกัน Connection Pool รั่วข้าม Tenant)
3. ทุกตารางธุรกิจ (`TenantScopedEntity`) ต้องเปิด RLS 2 บรรทัดเสมอ:
   ```sql
   ALTER TABLE <table> ENABLE ROW LEVEL SECURITY;
   ALTER TABLE <table> FORCE ROW LEVEL SECURITY;
   CREATE POLICY tenant_isolation_policy ON <table>
     USING (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid)
     WITH CHECK (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid);
   ```

---

## 2. Core Foundation Tables (Slice 0 Schema)

> ทุกตารางใช้ `id uuid PRIMARY KEY` (UUIDv7 จาก `BaseEntity`), `created_at timestamptz NOT NULL`, `updated_at timestamptz`, `is_deleted boolean NOT NULL DEFAULT false`, `deleted_at timestamptz`

### 2.1 Platform & Tenancy (Global Tables - ไม่มี RLS แบบ Tenant เดี่ยว, คุมสิทธิ์ด้วย Platform SuperAdmin / Membership)
| ตาราง | คอลัมน์หลัก (Key Columns) | Constraints / Notes |
| :--- | :--- | :--- |
| **`tenants`** | `id`, `slug varchar(80) UQ`, `name varchar(200)`, `status varchar(30)`, `plan_code varchar(50)`, `max_employees int`, `max_storage_mb int` | `CHECK (status IN ('ACTIVE', 'GRACE_PERIOD', 'READ_ONLY', 'SUSPENDED'))` |
| **`tenant_module_entitlements`** | `id`, `tenant_id uuid FK`, `module_key varchar(60)`, `is_enabled boolean`, `effective_from timestamptz`, `effective_to timestamptz` | `UQ (tenant_id, module_key)` ใช้คุมเปิด/ปิดโมดูลรายบริษัท |
| **`companies`** | `id`, `tenant_id uuid FK`, `code varchar(40)`, `name_th varchar(200)`, `name_en varchar(200)`, `tax_id varchar(20)`, `is_default boolean` | `UQ (tenant_id, code)` รองรับ Multi-Company ใน 1 Tenant |
| **`branches`** | `id`, `tenant_id uuid FK`, `company_id uuid FK`, `code varchar(40)`, `name_th varchar(200)`, `name_en varchar(200)`, `is_hq boolean` | `UQ (company_id, code)` |

### 2.2 Identity, Session & Dynamic RBAC
| ตาราง | คอลัมน์หลัก (Key Columns) | Constraints / Notes |
| :--- | :--- | :--- |
| **`users`** | `id`, `tenant_id uuid FK NULL`, `email varchar(255)`, `password_hash text`, `display_name varchar(150)`, `user_type varchar(30)`, `status varchar(30)`, `preferred_lang varchar(5)`, `preferred_theme varchar(10)`, `last_login_at timestamptz` | `user_type IN ('PLATFORM_ADMIN', 'TENANT_USER')`, `UQ (email)` |
| **`user_sessions`** | `id`, `user_id uuid FK`, `tenant_id uuid FK NULL`, `active_company_id uuid FK NULL`, `active_branch_id uuid FK NULL`, `session_token_hash varchar(128) UQ`, `csrf_token_hash varchar(128)`, `ip_address inet`, `user_agent text`, `expires_at timestamptz`, `is_revoked boolean` | Partial Index `WHERE is_revoked = false` |
| **`roles`** | `id`, `tenant_id uuid FK`, `code varchar(60)`, `name varchar(120)`, `is_system boolean` | `UQ (tenant_id, code)` (Tenant-scoped) |
| **`permissions`** | `id`, `module_key varchar(60)`, `permission_key varchar(120) UQ`, `description varchar(255)` | Global Catalog เช่น `core.approvals.approve`, `hrm.payroll.run` |
| **`role_permissions`** | `role_id uuid FK`, `permission_id uuid FK` | Composite PK `(role_id, permission_id)` |
| **`user_roles`** | `user_id uuid FK`, `role_id uuid FK`, `company_id uuid FK NULL`, `branch_id uuid FK NULL` | ผูกสิทธิ์ระดับบริษัท/สาขาได้ |

### 2.3 Dynamic Config, Numbering & Immutable Audit (Zero-Hardcode)
| ตาราง | คอลัมน์หลัก (Key Columns) | Constraints / Notes |
| :--- | :--- | :--- |
| **`system_configs`** | `id`, `tenant_id uuid FK`, `company_id uuid FK NULL`, `config_key varchar(100)`, `config_value jsonb`, `effective_from timestamptz`, `version int` | เก็บกฎธุรกิจ/เรต/โควตาแทนการ Hardcode ใน C# |
| **`document_sequences`** | `id`, `tenant_id uuid FK`, `company_id uuid FK`, `doc_type varchar(40)`, `prefix varchar(20)`, `date_format varchar(20)`, `last_number bigint`, `version int` | ใช้ `version` (Optimistic Concurrency) หรือ Atomic `UPDATE ... RETURNING` กันเลขเอกสารซ้ำ |
| **`audit_logs`** | `id`, `tenant_id uuid FK NULL`, `actor_user_id uuid NULL`, `correlation_id varchar(64)`, `module_key varchar(60)`, `entity_name varchar(100)`, `entity_id uuid NULL`, `action varchar(40)`, `old_values jsonb`, `new_values jsonb`, `ip_address inet`, `occurred_at timestamptz` | Append-only ห้าม `UPDATE` / `DELETE` (Immutable ตามฟีเจอร์ #73) |

---

## 3. การแมปกับ C# Domain & EF Core (`StrataRise`)

1. **แยก Base Class ใน `StrataRise.Domain.Common`:**
   - `BaseEntity`: สำหรับตาราง Global (`permissions`, `tenants`)
   - `TenantScopedEntity : BaseEntity`: เพิ่ม `public Guid TenantId { get; protected set; }` สำหรับทุกตารางที่มี RLS
2. **Global Query Filter ใน `AppDbContext`:**
   - กรอง `TenantId == _tenantContext.CurrentTenantId` และ `!IsDeleted` เป็นชั้นที่ 1 (Defense-in-Depth คู่กับ PostgreSQL FORCE RLS ชั้นที่ 2)
3. **Snake Case Naming:**
   - ใช้ `EFCore.NamingConventions` (`UseSnakeCaseNamingConvention()`) หรือกำหนดชื่อตาราง/คอลัมน์ใน `IEntityTypeConfiguration<T>` ให้ตรง `snake_case` 100%
4. **Migration Safety:**
   - เพิ่มคำสั่งสร้าง RLS Policy ใน Migration (`migrationBuilder.Sql(...)`) ทันทีที่สร้างตาราง `TenantScopedEntity` ใหม่ เพื่อไม่ให้มีจังหวะที่ตารางเปิดโล่งโดยไม่มี RLS
