using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace StrataRise.Infrastructure.Persistence.Migrations;

/// <inheritdoc />
public partial class _20261221042055_CompleteSlice0Backend : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.CreateTable(
            name: "saas_invoices",
            columns: table => new
            {
                id = table.Column<Guid>(type: "uuid", nullable: false),
                invoice_number = table.Column<string>(type: "character varying(60)", maxLength: 60, nullable: false),
                plan_code = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: false),
                billing_period_start = table.Column<DateOnly>(type: "date", nullable: false),
                billing_period_end = table.Column<DateOnly>(type: "date", nullable: false),
                amount = table.Column<decimal>(type: "numeric(18,4)", nullable: false),
                currency_code = table.Column<string>(type: "character varying(3)", maxLength: 3, nullable: false),
                status = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                due_date = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                paid_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                updated_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                is_deleted = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false),
                deleted_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                tenant_id = table.Column<Guid>(type: "uuid", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_saas_invoices", x => x.id);
                table.CheckConstraint("ck_saas_invoices_status", "status IN ('ISSUED', 'PAID', 'OVERDUE', 'VOID')");
                table.ForeignKey(
                    name: "FK_saas_invoices_tenants_tenant_id",
                    column: x => x.tenant_id,
                    principalTable: "tenants",
                    principalColumn: "id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "tenant_api_keys",
            columns: table => new
            {
                id = table.Column<Guid>(type: "uuid", nullable: false),
                name = table.Column<string>(type: "character varying(120)", maxLength: 120, nullable: false),
                key_prefix = table.Column<string>(type: "character varying(24)", maxLength: 24, nullable: false),
                key_hash = table.Column<string>(type: "character varying(128)", maxLength: 128, nullable: false),
                scopes = table.Column<string>(type: "jsonb", nullable: false),
                expires_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                revoked_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                last_used_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                updated_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                is_deleted = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false),
                deleted_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                tenant_id = table.Column<Guid>(type: "uuid", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_tenant_api_keys", x => x.id);
                table.ForeignKey(
                    name: "FK_tenant_api_keys_tenants_tenant_id",
                    column: x => x.tenant_id,
                    principalTable: "tenants",
                    principalColumn: "id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "tenant_webhooks",
            columns: table => new
            {
                id = table.Column<Guid>(type: "uuid", nullable: false),
                name = table.Column<string>(type: "character varying(120)", maxLength: 120, nullable: false),
                endpoint_url = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: false),
                events = table.Column<string>(type: "jsonb", nullable: false),
                secret_hash = table.Column<string>(type: "character varying(128)", maxLength: 128, nullable: false),
                is_active = table.Column<bool>(type: "boolean", nullable: false, defaultValue: true),
                created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                updated_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                is_deleted = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false),
                deleted_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                tenant_id = table.Column<Guid>(type: "uuid", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_tenant_webhooks", x => x.id);
                table.ForeignKey(
                    name: "FK_tenant_webhooks_tenants_tenant_id",
                    column: x => x.tenant_id,
                    principalTable: "tenants",
                    principalColumn: "id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.AddCheckConstraint(
            name: "ck_users_status",
            table: "users",
            sql: "status IN ('ACTIVE', 'SUSPENDED', 'LOCKED')");

        migrationBuilder.CreateIndex(
            name: "ix_saas_invoices_tenant_status_due",
            table: "saas_invoices",
            columns: new[] { "tenant_id", "status", "due_date" });

        migrationBuilder.CreateIndex(
            name: "uq_saas_invoices_number",
            table: "saas_invoices",
            column: "invoice_number",
            unique: true);

        migrationBuilder.CreateIndex(
            name: "ix_tenant_api_keys_tenant_prefix",
            table: "tenant_api_keys",
            columns: new[] { "tenant_id", "key_prefix" });

        migrationBuilder.CreateIndex(
            name: "uq_tenant_api_keys_hash",
            table: "tenant_api_keys",
            column: "key_hash",
            unique: true);

        migrationBuilder.CreateIndex(
            name: "ix_tenant_webhooks_tenant_active",
            table: "tenant_webhooks",
            columns: new[] { "tenant_id", "is_active" });

        // Enforce NULLS NOT DISTINCT unique indexes so nullable company_id/branch_id cannot duplicate.
        migrationBuilder.Sql("""
            DROP INDEX IF EXISTS uq_system_configs_key_version;
            CREATE UNIQUE INDEX uq_system_configs_key_version
                ON system_configs (tenant_id, company_id, config_key, version) NULLS NOT DISTINCT;

            DROP INDEX IF EXISTS uq_user_roles_scope;
            CREATE UNIQUE INDEX uq_user_roles_scope
                ON user_roles (tenant_id, user_id, role_id, company_id, branch_id) NULLS NOT DISTINCT;
            """);

        // Enable FORCE RLS on newly added tenant-scoped tables.
        string[] newRlsTables =
        [
            "tenant_api_keys",
            "tenant_webhooks",
            "saas_invoices"
        ];

        foreach (var table in newRlsTables)
        {
            migrationBuilder.Sql($"""
                ALTER TABLE "{table}" ENABLE ROW LEVEL SECURITY;
                ALTER TABLE "{table}" FORCE ROW LEVEL SECURITY;
                CREATE POLICY tenant_isolation_policy ON "{table}"
                    USING (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid)
                    WITH CHECK (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid);
                """);
        }

        // Enable FORCE RLS on audit_logs (platform events allow tenant_id IS NULL only when no tenant context is set).
        migrationBuilder.Sql("""
            ALTER TABLE "audit_logs" ENABLE ROW LEVEL SECURITY;
            ALTER TABLE "audit_logs" FORCE ROW LEVEL SECURITY;
            CREATE POLICY audit_logs_isolation_policy ON "audit_logs"
                USING (
                    (tenant_id IS NOT NULL AND tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid)
                    OR (tenant_id IS NULL AND NULLIF(current_setting('app.current_tenant_id', true), '') IS NULL)
                )
                WITH CHECK (
                    (tenant_id IS NOT NULL AND tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid)
                    OR (tenant_id IS NULL AND NULLIF(current_setting('app.current_tenant_id', true), '') IS NULL)
                );
            """);

        // Grant runtime permissions on new tables and make audit_logs append-only (immutable) for app_runtime.
        migrationBuilder.Sql("""
            DO $$
            BEGIN
                IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'app_runtime') THEN
                    GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE tenant_api_keys, tenant_webhooks, saas_invoices TO app_runtime;
                    GRANT SELECT, INSERT ON TABLE audit_logs TO app_runtime;
                    REVOKE UPDATE, DELETE ON TABLE audit_logs FROM app_runtime;
                END IF;
            END
            $$;
            """);
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.Sql("""
            DROP POLICY IF EXISTS audit_logs_isolation_policy ON "audit_logs";
            ALTER TABLE "audit_logs" DISABLE ROW LEVEL SECURITY;
            DO $$
            BEGIN
                IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'app_runtime') THEN
                    GRANT UPDATE, DELETE ON TABLE audit_logs TO app_runtime;
                END IF;
            END
            $$;
            """);

        migrationBuilder.DropTable(
            name: "saas_invoices");

        migrationBuilder.DropTable(
            name: "tenant_api_keys");

        migrationBuilder.DropTable(
            name: "tenant_webhooks");

        migrationBuilder.DropCheckConstraint(
            name: "ck_users_status",
            table: "users");

        migrationBuilder.Sql("""
            DROP INDEX IF EXISTS uq_system_configs_key_version;
            CREATE UNIQUE INDEX uq_system_configs_key_version
                ON system_configs (tenant_id, company_id, config_key, version);

            DROP INDEX IF EXISTS uq_user_roles_scope;
            CREATE UNIQUE INDEX uq_user_roles_scope
                ON user_roles (tenant_id, user_id, role_id, company_id, branch_id);
            """);
    }
}
