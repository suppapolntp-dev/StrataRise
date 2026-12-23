using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace StrataRise.Infrastructure.Persistence.Migrations;

/// <inheritdoc />
public partial class _20261222223754_AddServiceResourceCatalog : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.CreateTable(
            name: "service_resource_items",
            columns: table => new
            {
                id = table.Column<Guid>(type: "uuid", nullable: false),
                category = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                code = table.Column<string>(type: "character varying(40)", maxLength: 40, nullable: false),
                name = table.Column<string>(type: "character varying(160)", maxLength: 160, nullable: false),
                description = table.Column<string>(type: "character varying(400)", maxLength: 400, nullable: false),
                quantity_total = table.Column<int>(type: "integer", nullable: false, defaultValue: 1),
                is_active = table.Column<bool>(type: "boolean", nullable: false, defaultValue: true),
                created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                updated_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                is_deleted = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false),
                deleted_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                tenant_id = table.Column<Guid>(type: "uuid", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_service_resource_items", x => x.id);
                table.ForeignKey(
                    name: "FK_service_resource_items_tenants_tenant_id",
                    column: x => x.tenant_id,
                    principalTable: "tenants",
                    principalColumn: "id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateIndex(
            name: "ix_service_resource_items_category",
            table: "service_resource_items",
            columns: new[] { "tenant_id", "category", "is_active" });

        migrationBuilder.CreateIndex(
            name: "uq_service_resource_items_code",
            table: "service_resource_items",
            columns: new[] { "tenant_id", "code" },
            unique: true);

        migrationBuilder.Sql("""
            ALTER TABLE "service_resource_items" ENABLE ROW LEVEL SECURITY;
            ALTER TABLE "service_resource_items" FORCE ROW LEVEL SECURITY;
            CREATE POLICY tenant_isolation_policy ON "service_resource_items"
                USING (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid)
                WITH CHECK (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid);
            DO $$
            BEGIN
                IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'app_runtime') THEN
                    GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE service_resource_items TO app_runtime;
                END IF;
            END
            $$;
            """);
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropTable(
            name: "service_resource_items");
    }
}
