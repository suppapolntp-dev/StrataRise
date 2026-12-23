using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace StrataRise.Infrastructure.Persistence.Migrations;

/// <inheritdoc />
public partial class _20261222203934_AddZoneBOvertimeAndPayslips : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.CreateTable(
            name: "employee_payslips",
            columns: table => new
            {
                id = table.Column<Guid>(type: "uuid", nullable: false),
                user_id = table.Column<Guid>(type: "uuid", nullable: false),
                period_code = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                pay_date = table.Column<DateOnly>(type: "date", nullable: false),
                base_salary = table.Column<decimal>(type: "numeric(14,2)", nullable: false),
                overtime_pay = table.Column<decimal>(type: "numeric(14,2)", nullable: false),
                allowance_pay = table.Column<decimal>(type: "numeric(14,2)", nullable: false),
                gross_income = table.Column<decimal>(type: "numeric(14,2)", nullable: false),
                tax_deduction = table.Column<decimal>(type: "numeric(14,2)", nullable: false),
                social_security_deduction = table.Column<decimal>(type: "numeric(14,2)", nullable: false),
                provident_fund_deduction = table.Column<decimal>(type: "numeric(14,2)", nullable: false),
                total_deductions = table.Column<decimal>(type: "numeric(14,2)", nullable: false),
                net_pay = table.Column<decimal>(type: "numeric(14,2)", nullable: false),
                is_locked = table.Column<bool>(type: "boolean", nullable: false, defaultValue: true),
                created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                updated_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                is_deleted = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false),
                deleted_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                tenant_id = table.Column<Guid>(type: "uuid", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_employee_payslips", x => x.id);
                table.ForeignKey(
                    name: "FK_employee_payslips_tenants_tenant_id",
                    column: x => x.tenant_id,
                    principalTable: "tenants",
                    principalColumn: "id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "overtime_requests",
            columns: table => new
            {
                id = table.Column<Guid>(type: "uuid", nullable: false),
                request_number = table.Column<string>(type: "character varying(40)", maxLength: 40, nullable: false),
                user_id = table.Column<Guid>(type: "uuid", nullable: false),
                work_date = table.Column<DateOnly>(type: "date", nullable: false),
                start_time = table.Column<string>(type: "character varying(10)", maxLength: 10, nullable: false),
                end_time = table.Column<string>(type: "character varying(10)", maxLength: 10, nullable: false),
                hours = table.Column<decimal>(type: "numeric(5,2)", nullable: false),
                reason = table.Column<string>(type: "character varying(400)", maxLength: 400, nullable: false),
                status = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                approver_user_id = table.Column<Guid>(type: "uuid", nullable: true),
                reviewed_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                review_comment = table.Column<string>(type: "character varying(400)", maxLength: 400, nullable: true),
                created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                updated_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                is_deleted = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false),
                deleted_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                tenant_id = table.Column<Guid>(type: "uuid", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_overtime_requests", x => x.id);
                table.CheckConstraint("ck_overtime_requests_status", "status IN ('PENDING', 'APPROVED', 'REJECTED', 'CANCELLED')");
                table.ForeignKey(
                    name: "FK_overtime_requests_tenants_tenant_id",
                    column: x => x.tenant_id,
                    principalTable: "tenants",
                    principalColumn: "id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateIndex(
            name: "uq_employee_payslips_user_period",
            table: "employee_payslips",
            columns: new[] { "tenant_id", "user_id", "period_code" },
            unique: true);

        migrationBuilder.CreateIndex(
            name: "ix_overtime_requests_user_date",
            table: "overtime_requests",
            columns: new[] { "tenant_id", "user_id", "work_date" });

        migrationBuilder.CreateIndex(
            name: "uq_overtime_requests_number",
            table: "overtime_requests",
            columns: new[] { "tenant_id", "request_number" },
            unique: true);

        string[] tables = ["overtime_requests", "employee_payslips"];
        foreach (var table in tables)
        {
            migrationBuilder.Sql($"""
                ALTER TABLE "{table}" ENABLE ROW LEVEL SECURITY;
                ALTER TABLE "{table}" FORCE ROW LEVEL SECURITY;
                CREATE POLICY tenant_isolation_policy ON "{table}"
                    USING (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid)
                    WITH CHECK (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid);
                """);
        }

        migrationBuilder.Sql("""
            DO $$
            BEGIN
                IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'app_runtime') THEN
                    GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE overtime_requests, employee_payslips TO app_runtime;
                END IF;
            END
            $$;
            """);
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropTable(
            name: "employee_payslips");

        migrationBuilder.DropTable(
            name: "overtime_requests");
    }
}
