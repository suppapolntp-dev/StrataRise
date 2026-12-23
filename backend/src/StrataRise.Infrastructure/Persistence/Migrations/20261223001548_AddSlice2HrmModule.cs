using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace StrataRise.Infrastructure.Persistence.Migrations;

/// <inheritdoc />
public partial class _20261223001548_AddSlice2HrmModule : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.CreateTable(
            name: "hrm_compliance_records",
            columns: table => new
            {
                id = table.Column<Guid>(type: "uuid", nullable: false),
                record_type = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                reference_code = table.Column<string>(type: "character varying(40)", maxLength: 40, nullable: false),
                title = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                subject_name = table.Column<string>(type: "character varying(160)", maxLength: 160, nullable: false),
                severity = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                status = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                effective_date = table.Column<DateOnly>(type: "date", nullable: false),
                notes = table.Column<string>(type: "character varying(600)", maxLength: 600, nullable: false),
                created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                updated_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                is_deleted = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false),
                deleted_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                tenant_id = table.Column<Guid>(type: "uuid", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_hrm_compliance_records", x => x.id);
                table.ForeignKey(
                    name: "FK_hrm_compliance_records_tenants_tenant_id",
                    column: x => x.tenant_id,
                    principalTable: "tenants",
                    principalColumn: "id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "hrm_contingent_workers",
            columns: table => new
            {
                id = table.Column<Guid>(type: "uuid", nullable: false),
                worker_code = table.Column<string>(type: "character varying(40)", maxLength: 40, nullable: false),
                full_name = table.Column<string>(type: "character varying(160)", maxLength: 160, nullable: false),
                agency_name = table.Column<string>(type: "character varying(160)", maxLength: 160, nullable: false),
                contract_type = table.Column<string>(type: "character varying(40)", maxLength: 40, nullable: false),
                department_name = table.Column<string>(type: "character varying(120)", maxLength: 120, nullable: false),
                daily_rate = table.Column<decimal>(type: "numeric(14,2)", precision: 14, scale: 2, nullable: false),
                start_date = table.Column<DateOnly>(type: "date", nullable: false),
                end_date = table.Column<DateOnly>(type: "date", nullable: true),
                status = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                updated_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                is_deleted = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false),
                deleted_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                tenant_id = table.Column<Guid>(type: "uuid", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_hrm_contingent_workers", x => x.id);
                table.ForeignKey(
                    name: "FK_hrm_contingent_workers_tenants_tenant_id",
                    column: x => x.tenant_id,
                    principalTable: "tenants",
                    principalColumn: "id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "hrm_employee_loans",
            columns: table => new
            {
                id = table.Column<Guid>(type: "uuid", nullable: false),
                employee_profile_id = table.Column<Guid>(type: "uuid", nullable: true),
                employee_name = table.Column<string>(type: "character varying(160)", maxLength: 160, nullable: false),
                loan_code = table.Column<string>(type: "character varying(40)", maxLength: 40, nullable: false),
                loan_type = table.Column<string>(type: "character varying(40)", maxLength: 40, nullable: false),
                principal_amount = table.Column<decimal>(type: "numeric(14,2)", precision: 14, scale: 2, nullable: false),
                remaining_balance = table.Column<decimal>(type: "numeric(14,2)", precision: 14, scale: 2, nullable: false),
                monthly_installment = table.Column<decimal>(type: "numeric(14,2)", precision: 14, scale: 2, nullable: false),
                status = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                updated_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                is_deleted = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false),
                deleted_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                tenant_id = table.Column<Guid>(type: "uuid", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_hrm_employee_loans", x => x.id);
                table.ForeignKey(
                    name: "FK_hrm_employee_loans_tenants_tenant_id",
                    column: x => x.tenant_id,
                    principalTable: "tenants",
                    principalColumn: "id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "hrm_engagement_surveys",
            columns: table => new
            {
                id = table.Column<Guid>(type: "uuid", nullable: false),
                survey_code = table.Column<string>(type: "character varying(40)", maxLength: 40, nullable: false),
                title = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                period_code = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                response_count = table.Column<int>(type: "integer", nullable: false),
                average_score = table.Column<decimal>(type: "numeric(4,2)", precision: 4, scale: 2, nullable: false),
                status = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                updated_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                is_deleted = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false),
                deleted_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                tenant_id = table.Column<Guid>(type: "uuid", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_hrm_engagement_surveys", x => x.id);
                table.ForeignKey(
                    name: "FK_hrm_engagement_surveys_tenants_tenant_id",
                    column: x => x.tenant_id,
                    principalTable: "tenants",
                    principalColumn: "id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "hrm_job_openings",
            columns: table => new
            {
                id = table.Column<Guid>(type: "uuid", nullable: false),
                opening_code = table.Column<string>(type: "character varying(40)", maxLength: 40, nullable: false),
                title = table.Column<string>(type: "character varying(160)", maxLength: 160, nullable: false),
                department_name = table.Column<string>(type: "character varying(120)", maxLength: 120, nullable: false),
                headcount = table.Column<int>(type: "integer", nullable: false),
                status = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                updated_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                is_deleted = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false),
                deleted_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                tenant_id = table.Column<Guid>(type: "uuid", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_hrm_job_openings", x => x.id);
                table.ForeignKey(
                    name: "FK_hrm_job_openings_tenants_tenant_id",
                    column: x => x.tenant_id,
                    principalTable: "tenants",
                    principalColumn: "id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "hrm_onboarding_tasks",
            columns: table => new
            {
                id = table.Column<Guid>(type: "uuid", nullable: false),
                employee_name = table.Column<string>(type: "character varying(160)", maxLength: 160, nullable: false),
                flow_type = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                task_title = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                owner_role = table.Column<string>(type: "character varying(40)", maxLength: 40, nullable: false),
                due_date = table.Column<DateOnly>(type: "date", nullable: false),
                is_completed = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false),
                created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                updated_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                is_deleted = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false),
                deleted_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                tenant_id = table.Column<Guid>(type: "uuid", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_hrm_onboarding_tasks", x => x.id);
                table.ForeignKey(
                    name: "FK_hrm_onboarding_tasks_tenants_tenant_id",
                    column: x => x.tenant_id,
                    principalTable: "tenants",
                    principalColumn: "id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "hrm_payroll_runs",
            columns: table => new
            {
                id = table.Column<Guid>(type: "uuid", nullable: false),
                period_code = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                pay_date = table.Column<DateOnly>(type: "date", nullable: false),
                employee_count = table.Column<int>(type: "integer", nullable: false),
                gross_total = table.Column<decimal>(type: "numeric(16,2)", precision: 16, scale: 2, nullable: false),
                social_security_total = table.Column<decimal>(type: "numeric(16,2)", precision: 16, scale: 2, nullable: false),
                tax_pnd1_total = table.Column<decimal>(type: "numeric(16,2)", precision: 16, scale: 2, nullable: false),
                pvd_total = table.Column<decimal>(type: "numeric(16,2)", precision: 16, scale: 2, nullable: false),
                loan_deduction_total = table.Column<decimal>(type: "numeric(16,2)", precision: 16, scale: 2, nullable: false),
                net_total = table.Column<decimal>(type: "numeric(16,2)", precision: 16, scale: 2, nullable: false),
                status = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                updated_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                is_deleted = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false),
                deleted_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                tenant_id = table.Column<Guid>(type: "uuid", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_hrm_payroll_runs", x => x.id);
                table.ForeignKey(
                    name: "FK_hrm_payroll_runs_tenants_tenant_id",
                    column: x => x.tenant_id,
                    principalTable: "tenants",
                    principalColumn: "id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "hrm_positions",
            columns: table => new
            {
                id = table.Column<Guid>(type: "uuid", nullable: false),
                department_name = table.Column<string>(type: "character varying(120)", maxLength: 120, nullable: false),
                position_code = table.Column<string>(type: "character varying(40)", maxLength: 40, nullable: false),
                title_th = table.Column<string>(type: "character varying(160)", maxLength: 160, nullable: false),
                title_en = table.Column<string>(type: "character varying(160)", maxLength: 160, nullable: false),
                grade_level = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                budgeted_headcount = table.Column<int>(type: "integer", nullable: false),
                filled_headcount = table.Column<int>(type: "integer", nullable: false),
                salary_min = table.Column<decimal>(type: "numeric(14,2)", precision: 14, scale: 2, nullable: false),
                salary_max = table.Column<decimal>(type: "numeric(14,2)", precision: 14, scale: 2, nullable: false),
                is_active = table.Column<bool>(type: "boolean", nullable: false, defaultValue: true),
                created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                updated_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                is_deleted = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false),
                deleted_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                tenant_id = table.Column<Guid>(type: "uuid", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_hrm_positions", x => x.id);
                table.ForeignKey(
                    name: "FK_hrm_positions_tenants_tenant_id",
                    column: x => x.tenant_id,
                    principalTable: "tenants",
                    principalColumn: "id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "hrm_shift_assignments",
            columns: table => new
            {
                id = table.Column<Guid>(type: "uuid", nullable: false),
                employee_profile_id = table.Column<Guid>(type: "uuid", nullable: true),
                employee_name = table.Column<string>(type: "character varying(160)", maxLength: 160, nullable: false),
                department_name = table.Column<string>(type: "character varying(120)", maxLength: 120, nullable: false),
                work_date = table.Column<DateOnly>(type: "date", nullable: false),
                shift_code = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                shift_name = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                start_time = table.Column<string>(type: "character varying(10)", maxLength: 10, nullable: false),
                end_time = table.Column<string>(type: "character varying(10)", maxLength: 10, nullable: false),
                status = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                updated_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                is_deleted = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false),
                deleted_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                tenant_id = table.Column<Guid>(type: "uuid", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_hrm_shift_assignments", x => x.id);
                table.ForeignKey(
                    name: "FK_hrm_shift_assignments_tenants_tenant_id",
                    column: x => x.tenant_id,
                    principalTable: "tenants",
                    principalColumn: "id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "hrm_training_courses",
            columns: table => new
            {
                id = table.Column<Guid>(type: "uuid", nullable: false),
                course_code = table.Column<string>(type: "character varying(40)", maxLength: 40, nullable: false),
                title = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                category = table.Column<string>(type: "character varying(60)", maxLength: 60, nullable: false),
                hours = table.Column<decimal>(type: "numeric(6,2)", precision: 6, scale: 2, nullable: false),
                enrolled_count = table.Column<int>(type: "integer", nullable: false),
                completion_rate = table.Column<decimal>(type: "numeric(5,2)", precision: 5, scale: 2, nullable: false),
                status = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                updated_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                is_deleted = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false),
                deleted_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                tenant_id = table.Column<Guid>(type: "uuid", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_hrm_training_courses", x => x.id);
                table.ForeignKey(
                    name: "FK_hrm_training_courses_tenants_tenant_id",
                    column: x => x.tenant_id,
                    principalTable: "tenants",
                    principalColumn: "id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "hrm_candidates",
            columns: table => new
            {
                id = table.Column<Guid>(type: "uuid", nullable: false),
                job_opening_id = table.Column<Guid>(type: "uuid", nullable: false),
                full_name = table.Column<string>(type: "character varying(160)", maxLength: 160, nullable: false),
                email = table.Column<string>(type: "character varying(180)", maxLength: 180, nullable: false),
                stage = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                score = table.Column<int>(type: "integer", nullable: false),
                notes = table.Column<string>(type: "character varying(600)", maxLength: 600, nullable: false),
                created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                updated_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                is_deleted = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false),
                deleted_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                tenant_id = table.Column<Guid>(type: "uuid", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_hrm_candidates", x => x.id);
                table.ForeignKey(
                    name: "FK_hrm_candidates_hrm_job_openings_job_opening_id",
                    column: x => x.job_opening_id,
                    principalTable: "hrm_job_openings",
                    principalColumn: "id",
                    onDelete: ReferentialAction.Cascade);
                table.ForeignKey(
                    name: "FK_hrm_candidates_tenants_tenant_id",
                    column: x => x.tenant_id,
                    principalTable: "tenants",
                    principalColumn: "id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateIndex(
            name: "IX_hrm_candidates_job_opening_id",
            table: "hrm_candidates",
            column: "job_opening_id");

        migrationBuilder.CreateIndex(
            name: "ix_hrm_candidates_stage",
            table: "hrm_candidates",
            columns: new[] { "tenant_id", "stage" });

        migrationBuilder.CreateIndex(
            name: "uq_hrm_compliance_ref",
            table: "hrm_compliance_records",
            columns: new[] { "tenant_id", "reference_code" },
            unique: true);

        migrationBuilder.CreateIndex(
            name: "uq_hrm_contingent_code",
            table: "hrm_contingent_workers",
            columns: new[] { "tenant_id", "worker_code" },
            unique: true);

        migrationBuilder.CreateIndex(
            name: "uq_hrm_loan_code",
            table: "hrm_employee_loans",
            columns: new[] { "tenant_id", "loan_code" },
            unique: true);

        migrationBuilder.CreateIndex(
            name: "uq_hrm_survey_code",
            table: "hrm_engagement_surveys",
            columns: new[] { "tenant_id", "survey_code" },
            unique: true);

        migrationBuilder.CreateIndex(
            name: "uq_hrm_job_opening_code",
            table: "hrm_job_openings",
            columns: new[] { "tenant_id", "opening_code" },
            unique: true);

        migrationBuilder.CreateIndex(
            name: "ix_hrm_onboarding_flow",
            table: "hrm_onboarding_tasks",
            columns: new[] { "tenant_id", "flow_type" });

        migrationBuilder.CreateIndex(
            name: "uq_hrm_payroll_period",
            table: "hrm_payroll_runs",
            columns: new[] { "tenant_id", "period_code" },
            unique: true);

        migrationBuilder.CreateIndex(
            name: "uq_hrm_positions_code",
            table: "hrm_positions",
            columns: new[] { "tenant_id", "position_code" },
            unique: true);

        migrationBuilder.CreateIndex(
            name: "ix_hrm_shift_work_date",
            table: "hrm_shift_assignments",
            columns: new[] { "tenant_id", "work_date" });

        migrationBuilder.CreateIndex(
            name: "uq_hrm_course_code",
            table: "hrm_training_courses",
            columns: new[] { "tenant_id", "course_code" },
            unique: true);

        migrationBuilder.Sql("""
            DO $$
            DECLARE
                tbl text;
                tables text[] := ARRAY[
                    'hrm_positions',
                    'hrm_contingent_workers',
                    'hrm_shift_assignments',
                    'hrm_payroll_runs',
                    'hrm_employee_loans',
                    'hrm_job_openings',
                    'hrm_candidates',
                    'hrm_onboarding_tasks',
                    'hrm_training_courses',
                    'hrm_engagement_surveys',
                    'hrm_compliance_records'
                ];
            BEGIN
                FOREACH tbl IN ARRAY tables
                LOOP
                    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', tbl);
                    EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY', tbl);
                    EXECUTE format('DROP POLICY IF EXISTS tenant_isolation_policy ON %I', tbl);
                    EXECUTE format(
                        'CREATE POLICY tenant_isolation_policy ON %I USING (tenant_id = NULLIF(current_setting(''app.current_tenant_id'', true), '''')::uuid) WITH CHECK (tenant_id = NULLIF(current_setting(''app.current_tenant_id'', true), '''')::uuid)',
                        tbl
                    );
                    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'app_runtime') THEN
                        EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE %I TO app_runtime', tbl);
                    END IF;
                END LOOP;
            END
            $$;
            """);
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropTable(
            name: "hrm_candidates");

        migrationBuilder.DropTable(
            name: "hrm_compliance_records");

        migrationBuilder.DropTable(
            name: "hrm_contingent_workers");

        migrationBuilder.DropTable(
            name: "hrm_employee_loans");

        migrationBuilder.DropTable(
            name: "hrm_engagement_surveys");

        migrationBuilder.DropTable(
            name: "hrm_onboarding_tasks");

        migrationBuilder.DropTable(
            name: "hrm_payroll_runs");

        migrationBuilder.DropTable(
            name: "hrm_positions");

        migrationBuilder.DropTable(
            name: "hrm_shift_assignments");

        migrationBuilder.DropTable(
            name: "hrm_training_courses");

        migrationBuilder.DropTable(
            name: "hrm_job_openings");
    }
}
