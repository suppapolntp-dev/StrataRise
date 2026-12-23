using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace StrataRise.Infrastructure.Persistence.Migrations;

/// <inheritdoc />
public partial class _20261223195703_AddCoreWorkTasks : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.CreateTable(
            name: "core_work_tasks",
            columns: table => new
            {
                id = table.Column<Guid>(type: "uuid", nullable: false),
                task_code = table.Column<string>(type: "character varying(32)", maxLength: 32, nullable: false),
                task_type = table.Column<string>(type: "character varying(24)", maxLength: 24, nullable: false),
                priority = table.Column<string>(type: "character varying(16)", maxLength: 16, nullable: false),
                status = table.Column<string>(type: "character varying(24)", maxLength: 24, nullable: false),
                title = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                description = table.Column<string>(type: "character varying(2000)", maxLength: 2000, nullable: false),
                sender_user_id = table.Column<Guid>(type: "uuid", nullable: false),
                sender_profile_id = table.Column<Guid>(type: "uuid", nullable: true),
                sender_name = table.Column<string>(type: "character varying(160)", maxLength: 160, nullable: false),
                sender_department = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                assignee_user_id = table.Column<Guid>(type: "uuid", nullable: false),
                assignee_profile_id = table.Column<Guid>(type: "uuid", nullable: true),
                assignee_name = table.Column<string>(type: "character varying(160)", maxLength: 160, nullable: false),
                assignee_department = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                due_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                started_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                submitted_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                completed_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                submission_note = table.Column<string>(type: "character varying(1000)", maxLength: 1000, nullable: true),
                review_comment = table.Column<string>(type: "character varying(1000)", maxLength: 1000, nullable: true),
                revision_count = table.Column<int>(type: "integer", nullable: false, defaultValue: 0),
                created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                updated_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                is_deleted = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false),
                deleted_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                tenant_id = table.Column<Guid>(type: "uuid", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_core_work_tasks", x => x.id);
                table.CheckConstraint("ck_core_work_tasks_priority", "priority IN ('LOW', 'MEDIUM', 'HIGH', 'URGENT')");
                table.CheckConstraint("ck_core_work_tasks_status", "status IN ('OPEN', 'IN_PROGRESS', 'SUBMITTED', 'REVISION_REQUESTED', 'DONE', 'CANCELLED')");
                table.CheckConstraint("ck_core_work_tasks_type", "task_type IN ('ASSIGNED', 'REVIEW_REQUEST')");
                table.ForeignKey(
                    name: "FK_core_work_tasks_tenants_tenant_id",
                    column: x => x.tenant_id,
                    principalTable: "tenants",
                    principalColumn: "id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateIndex(
            name: "ix_core_work_tasks_assignee_status",
            table: "core_work_tasks",
            columns: new[] { "tenant_id", "assignee_user_id", "status" });

        migrationBuilder.CreateIndex(
            name: "ix_core_work_tasks_sender_status",
            table: "core_work_tasks",
            columns: new[] { "tenant_id", "sender_user_id", "status" });

        migrationBuilder.CreateIndex(
            name: "uq_core_work_tasks_code",
            table: "core_work_tasks",
            columns: new[] { "tenant_id", "task_code" },
            unique: true);

        migrationBuilder.Sql(
            """
            DO $$
            BEGIN
                ALTER TABLE core_work_tasks ENABLE ROW LEVEL SECURITY;
                ALTER TABLE core_work_tasks FORCE ROW LEVEL SECURITY;
                DROP POLICY IF EXISTS tenant_isolation_policy ON core_work_tasks;
                CREATE POLICY tenant_isolation_policy ON core_work_tasks
                    USING (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid)
                    WITH CHECK (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid);
                IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'app_runtime') THEN
                    GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE core_work_tasks TO app_runtime;
                END IF;
            END
            $$;
            """);
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropTable(
            name: "core_work_tasks");
    }
}
