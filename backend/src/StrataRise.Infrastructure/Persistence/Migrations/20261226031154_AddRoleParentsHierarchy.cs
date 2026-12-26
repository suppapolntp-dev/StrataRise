using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace StrataRise.Infrastructure.Persistence.Migrations;

/// <inheritdoc />
public partial class _20261226031154_AddRoleParentsHierarchy : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.CreateTable(
            name: "role_parents",
            columns: table => new
            {
                role_id = table.Column<Guid>(type: "uuid", nullable: false),
                parent_role_id = table.Column<Guid>(type: "uuid", nullable: false),
                tenant_id = table.Column<Guid>(type: "uuid", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_role_parents", x => new { x.role_id, x.parent_role_id });
                table.ForeignKey(
                    name: "FK_role_parents_roles_parent_role_id",
                    column: x => x.parent_role_id,
                    principalTable: "roles",
                    principalColumn: "id",
                    onDelete: ReferentialAction.Cascade);
                table.ForeignKey(
                    name: "FK_role_parents_roles_role_id",
                    column: x => x.role_id,
                    principalTable: "roles",
                    principalColumn: "id",
                    onDelete: ReferentialAction.Cascade);
                table.ForeignKey(
                    name: "FK_role_parents_tenants_tenant_id",
                    column: x => x.tenant_id,
                    principalTable: "tenants",
                    principalColumn: "id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateIndex(
            name: "ix_role_parents_parent",
            table: "role_parents",
            columns: new[] { "tenant_id", "parent_role_id" });

        migrationBuilder.CreateIndex(
            name: "IX_role_parents_parent_role_id",
            table: "role_parents",
            column: "parent_role_id");

        migrationBuilder.Sql(@"
            DO $$
            BEGIN
                ALTER TABLE role_parents ENABLE ROW LEVEL SECURITY;
                ALTER TABLE role_parents FORCE ROW LEVEL SECURITY;
                DROP POLICY IF EXISTS tenant_isolation_policy ON role_parents;
                CREATE POLICY tenant_isolation_policy ON role_parents
                    USING (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid)
                    WITH CHECK (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid);
                IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'app_runtime') THEN
                    GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE role_parents TO app_runtime;
                END IF;
            END
            $$;");
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropTable(
            name: "role_parents");
    }
}
