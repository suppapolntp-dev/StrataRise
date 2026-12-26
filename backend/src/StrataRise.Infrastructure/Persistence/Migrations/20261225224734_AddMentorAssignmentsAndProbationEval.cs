using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace StrataRise.Infrastructure.Persistence.Migrations;

/// <inheritdoc />
public partial class _20261225224734_AddMentorAssignmentsAndProbationEval : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.CreateTable(
            name: "hrm_mentor_assignments",
            columns: table => new
            {
                id = table.Column<Guid>(type: "uuid", nullable: false),
                mentee_employee_id = table.Column<Guid>(type: "uuid", nullable: true),
                internship_id = table.Column<Guid>(type: "uuid", nullable: true),
                mentor_employee_id = table.Column<Guid>(type: "uuid", nullable: false),
                role = table.Column<string>(type: "character varying(40)", maxLength: 40, nullable: false),
                start_date = table.Column<DateOnly>(type: "date", nullable: false),
                end_date = table.Column<DateOnly>(type: "date", nullable: true),
                status = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                note = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: false),
                created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                updated_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                is_deleted = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false),
                deleted_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                tenant_id = table.Column<Guid>(type: "uuid", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_hrm_mentor_assignments", x => x.id);
                table.ForeignKey(
                    name: "FK_hrm_mentor_assignments_tenants_tenant_id",
                    column: x => x.tenant_id,
                    principalTable: "tenants",
                    principalColumn: "id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "hrm_probation_evaluations",
            columns: table => new
            {
                id = table.Column<Guid>(type: "uuid", nullable: false),
                employee_profile_id = table.Column<Guid>(type: "uuid", nullable: false),
                milestone_day = table.Column<int>(type: "integer", nullable: false),
                score_1 = table.Column<int>(type: "integer", nullable: true),
                score_2 = table.Column<int>(type: "integer", nullable: true),
                score_3 = table.Column<int>(type: "integer", nullable: true),
                weighted_total = table.Column<decimal>(type: "numeric(5,2)", precision: 5, scale: 2, nullable: true),
                comment = table.Column<string>(type: "character varying(1000)", maxLength: 1000, nullable: false),
                submitted_by_user_id = table.Column<Guid>(type: "uuid", nullable: true),
                submitted_by_name = table.Column<string>(type: "character varying(160)", maxLength: 160, nullable: false),
                submitted_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                hr_decision = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                hr_note = table.Column<string>(type: "character varying(1000)", maxLength: 1000, nullable: false),
                hr_reviewed_by = table.Column<string>(type: "character varying(160)", maxLength: 160, nullable: false),
                hr_reviewed_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                updated_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                is_deleted = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false),
                deleted_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                tenant_id = table.Column<Guid>(type: "uuid", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_hrm_probation_evaluations", x => x.id);
                table.ForeignKey(
                    name: "FK_hrm_probation_evaluations_tenants_tenant_id",
                    column: x => x.tenant_id,
                    principalTable: "tenants",
                    principalColumn: "id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateIndex(
            name: "ix_hrm_mentor_assignments_internship",
            table: "hrm_mentor_assignments",
            columns: new[] { "tenant_id", "internship_id" });

        migrationBuilder.CreateIndex(
            name: "ix_hrm_mentor_assignments_mentee",
            table: "hrm_mentor_assignments",
            columns: new[] { "tenant_id", "mentee_employee_id" });

        migrationBuilder.CreateIndex(
            name: "ix_hrm_mentor_assignments_mentor",
            table: "hrm_mentor_assignments",
            columns: new[] { "tenant_id", "mentor_employee_id", "status" });

        migrationBuilder.CreateIndex(
            name: "uq_hrm_probation_eval_emp_milestone",
            table: "hrm_probation_evaluations",
            columns: new[] { "tenant_id", "employee_profile_id", "milestone_day" },
            unique: true);

        migrationBuilder.Sql(@"
            DO $$
            BEGIN
                ALTER TABLE hrm_mentor_assignments ENABLE ROW LEVEL SECURITY;
                ALTER TABLE hrm_mentor_assignments FORCE ROW LEVEL SECURITY;
                DROP POLICY IF EXISTS tenant_isolation_policy ON hrm_mentor_assignments;
                CREATE POLICY tenant_isolation_policy ON hrm_mentor_assignments
                    USING (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid)
                    WITH CHECK (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid);
                IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'app_runtime') THEN
                    GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE hrm_mentor_assignments TO app_runtime;
                END IF;

                ALTER TABLE hrm_probation_evaluations ENABLE ROW LEVEL SECURITY;
                ALTER TABLE hrm_probation_evaluations FORCE ROW LEVEL SECURITY;
                DROP POLICY IF EXISTS tenant_isolation_policy ON hrm_probation_evaluations;
                CREATE POLICY tenant_isolation_policy ON hrm_probation_evaluations
                    USING (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid)
                    WITH CHECK (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid);
                IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'app_runtime') THEN
                    GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE hrm_probation_evaluations TO app_runtime;
                END IF;
            END
            $$;");
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropTable(
            name: "hrm_mentor_assignments");

        migrationBuilder.DropTable(
            name: "hrm_probation_evaluations");
    }
}
