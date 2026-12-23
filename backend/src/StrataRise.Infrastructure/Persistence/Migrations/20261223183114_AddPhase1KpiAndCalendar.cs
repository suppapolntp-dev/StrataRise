using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace StrataRise.Infrastructure.Persistence.Migrations;

/// <inheritdoc />
public partial class _20261223183114_AddPhase1KpiAndCalendar : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.CreateTable(
            name: "hrm_calendar_events",
            columns: table => new
            {
                id = table.Column<Guid>(type: "uuid", nullable: false),
                event_code = table.Column<string>(type: "character varying(40)", maxLength: 40, nullable: true),
                title = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                event_type = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                scope = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                visibility = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                owner_user_id = table.Column<Guid>(type: "uuid", nullable: true),
                owner_name = table.Column<string>(type: "character varying(160)", maxLength: 160, nullable: false),
                department_name = table.Column<string>(type: "character varying(120)", maxLength: 120, nullable: false),
                start_date = table.Column<DateOnly>(type: "date", nullable: false),
                end_date = table.Column<DateOnly>(type: "date", nullable: false),
                is_all_day = table.Column<bool>(type: "boolean", nullable: false, defaultValue: true),
                notes = table.Column<string>(type: "character varying(600)", maxLength: 600, nullable: false),
                created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                updated_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                is_deleted = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false),
                deleted_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                tenant_id = table.Column<Guid>(type: "uuid", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_hrm_calendar_events", x => x.id);
                table.ForeignKey(
                    name: "FK_hrm_calendar_events_tenants_tenant_id",
                    column: x => x.tenant_id,
                    principalTable: "tenants",
                    principalColumn: "id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "hrm_kpi_cycles",
            columns: table => new
            {
                id = table.Column<Guid>(type: "uuid", nullable: false),
                cycle_code = table.Column<string>(type: "character varying(40)", maxLength: 40, nullable: false),
                title = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                description = table.Column<string>(type: "character varying(600)", maxLength: 600, nullable: false),
                start_date = table.Column<DateOnly>(type: "date", nullable: false),
                end_date = table.Column<DateOnly>(type: "date", nullable: false),
                status = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                evaluation_mode = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                target_department = table.Column<string>(type: "character varying(120)", maxLength: 120, nullable: false),
                created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                updated_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                is_deleted = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false),
                deleted_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                tenant_id = table.Column<Guid>(type: "uuid", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_hrm_kpi_cycles", x => x.id);
                table.ForeignKey(
                    name: "FK_hrm_kpi_cycles_tenants_tenant_id",
                    column: x => x.tenant_id,
                    principalTable: "tenants",
                    principalColumn: "id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "hrm_kpi_criteria",
            columns: table => new
            {
                id = table.Column<Guid>(type: "uuid", nullable: false),
                cycle_id = table.Column<Guid>(type: "uuid", nullable: false),
                title = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                description = table.Column<string>(type: "character varying(600)", maxLength: 600, nullable: false),
                weight_percent = table.Column<decimal>(type: "numeric(5,2)", precision: 5, scale: 2, nullable: false),
                max_score = table.Column<decimal>(type: "numeric(5,2)", precision: 5, scale: 2, nullable: false),
                sort_order = table.Column<int>(type: "integer", nullable: false),
                created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                updated_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                is_deleted = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false),
                deleted_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                tenant_id = table.Column<Guid>(type: "uuid", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_hrm_kpi_criteria", x => x.id);
                table.ForeignKey(
                    name: "FK_hrm_kpi_criteria_hrm_kpi_cycles_cycle_id",
                    column: x => x.cycle_id,
                    principalTable: "hrm_kpi_cycles",
                    principalColumn: "id",
                    onDelete: ReferentialAction.Cascade);
                table.ForeignKey(
                    name: "FK_hrm_kpi_criteria_tenants_tenant_id",
                    column: x => x.tenant_id,
                    principalTable: "tenants",
                    principalColumn: "id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "hrm_kpi_submissions",
            columns: table => new
            {
                id = table.Column<Guid>(type: "uuid", nullable: false),
                cycle_id = table.Column<Guid>(type: "uuid", nullable: false),
                criterion_id = table.Column<Guid>(type: "uuid", nullable: false),
                evaluator_user_id = table.Column<Guid>(type: "uuid", nullable: true),
                evaluator_name = table.Column<string>(type: "character varying(160)", maxLength: 160, nullable: false),
                evaluatee_employee_id = table.Column<Guid>(type: "uuid", nullable: true),
                evaluatee_name = table.Column<string>(type: "character varying(160)", maxLength: 160, nullable: false),
                relation_type = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                score = table.Column<decimal>(type: "numeric(5,2)", precision: 5, scale: 2, nullable: false),
                comment = table.Column<string>(type: "character varying(600)", maxLength: 600, nullable: false),
                submitted_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                updated_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                is_deleted = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false),
                deleted_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                tenant_id = table.Column<Guid>(type: "uuid", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_hrm_kpi_submissions", x => x.id);
                table.ForeignKey(
                    name: "FK_hrm_kpi_submissions_hrm_kpi_criteria_criterion_id",
                    column: x => x.criterion_id,
                    principalTable: "hrm_kpi_criteria",
                    principalColumn: "id",
                    onDelete: ReferentialAction.Cascade);
                table.ForeignKey(
                    name: "FK_hrm_kpi_submissions_hrm_kpi_cycles_cycle_id",
                    column: x => x.cycle_id,
                    principalTable: "hrm_kpi_cycles",
                    principalColumn: "id",
                    onDelete: ReferentialAction.Cascade);
                table.ForeignKey(
                    name: "FK_hrm_kpi_submissions_tenants_tenant_id",
                    column: x => x.tenant_id,
                    principalTable: "tenants",
                    principalColumn: "id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateIndex(
            name: "ix_hrm_calendar_events_range",
            table: "hrm_calendar_events",
            columns: new[] { "tenant_id", "scope", "start_date", "end_date" });

        migrationBuilder.CreateIndex(
            name: "ix_hrm_kpi_criteria_cycle",
            table: "hrm_kpi_criteria",
            columns: new[] { "tenant_id", "cycle_id", "sort_order" });

        migrationBuilder.CreateIndex(
            name: "IX_hrm_kpi_criteria_cycle_id",
            table: "hrm_kpi_criteria",
            column: "cycle_id");

        migrationBuilder.CreateIndex(
            name: "ix_hrm_kpi_cycles_window",
            table: "hrm_kpi_cycles",
            columns: new[] { "tenant_id", "status", "start_date", "end_date" });

        migrationBuilder.CreateIndex(
            name: "uq_hrm_kpi_cycle_code",
            table: "hrm_kpi_cycles",
            columns: new[] { "tenant_id", "cycle_code" },
            unique: true);

        migrationBuilder.CreateIndex(
            name: "IX_hrm_kpi_submissions_criterion_id",
            table: "hrm_kpi_submissions",
            column: "criterion_id");

        migrationBuilder.CreateIndex(
            name: "ix_hrm_kpi_submissions_cycle",
            table: "hrm_kpi_submissions",
            columns: new[] { "tenant_id", "cycle_id", "criterion_id" });

        migrationBuilder.CreateIndex(
            name: "IX_hrm_kpi_submissions_cycle_id",
            table: "hrm_kpi_submissions",
            column: "cycle_id");

        migrationBuilder.Sql(
            """
            DO $$
            DECLARE
                tbl text;
                tables text[] := ARRAY[
                    'hrm_kpi_cycles',
                    'hrm_kpi_criteria',
                    'hrm_kpi_submissions',
                    'hrm_calendar_events'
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
            name: "hrm_calendar_events");

        migrationBuilder.DropTable(
            name: "hrm_kpi_submissions");

        migrationBuilder.DropTable(
            name: "hrm_kpi_criteria");

        migrationBuilder.DropTable(
            name: "hrm_kpi_cycles");
    }
}
