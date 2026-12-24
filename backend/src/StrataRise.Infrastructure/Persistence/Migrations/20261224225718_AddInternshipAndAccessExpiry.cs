using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace StrataRise.Infrastructure.Persistence.Migrations;

/// <inheritdoc />
public partial class _20261224225718_AddInternshipAndAccessExpiry : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.AddColumn<DateTimeOffset>(
            name: "access_expires_at",
            table: "users",
            type: "timestamp with time zone",
            nullable: true);

        migrationBuilder.AddColumn<DateTimeOffset>(
            name: "expires_at",
            table: "user_roles",
            type: "timestamp with time zone",
            nullable: true);

        migrationBuilder.CreateTable(
            name: "hrm_internship_configs",
            columns: table => new
            {
                id = table.Column<Guid>(type: "uuid", nullable: false),
                criterion1_label = table.Column<string>(type: "character varying(160)", maxLength: 160, nullable: false),
                criterion1_weight = table.Column<int>(type: "integer", nullable: false),
                criterion2_label = table.Column<string>(type: "character varying(160)", maxLength: 160, nullable: false),
                criterion2_weight = table.Column<int>(type: "integer", nullable: false),
                criterion3_label = table.Column<string>(type: "character varying(160)", maxLength: 160, nullable: false),
                criterion3_weight = table.Column<int>(type: "integer", nullable: false),
                pass_score_threshold = table.Column<decimal>(type: "numeric(5,2)", precision: 5, scale: 2, nullable: false),
                certificate_prefix = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                default_signer_name = table.Column<string>(type: "character varying(160)", maxLength: 160, nullable: false),
                default_signer_title = table.Column<string>(type: "character varying(160)", maxLength: 160, nullable: false),
                company_display_name = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                updated_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                is_deleted = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false),
                deleted_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                tenant_id = table.Column<Guid>(type: "uuid", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_hrm_internship_configs", x => x.id);
                table.ForeignKey(
                    name: "FK_hrm_internship_configs_tenants_tenant_id",
                    column: x => x.tenant_id,
                    principalTable: "tenants",
                    principalColumn: "id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "hrm_internships",
            columns: table => new
            {
                id = table.Column<Guid>(type: "uuid", nullable: false),
                company_id = table.Column<Guid>(type: "uuid", nullable: false),
                intern_code = table.Column<string>(type: "character varying(40)", maxLength: 40, nullable: false),
                full_name_th = table.Column<string>(type: "character varying(160)", maxLength: 160, nullable: false),
                full_name_en = table.Column<string>(type: "character varying(160)", maxLength: 160, nullable: false),
                email = table.Column<string>(type: "character varying(255)", maxLength: 255, nullable: false),
                phone = table.Column<string>(type: "character varying(40)", maxLength: 40, nullable: false),
                university = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                faculty = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                student_code = table.Column<string>(type: "character varying(60)", maxLength: 60, nullable: false),
                internship_type = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                department_name = table.Column<string>(type: "character varying(120)", maxLength: 120, nullable: false),
                position_title = table.Column<string>(type: "character varying(160)", maxLength: 160, nullable: false),
                project_title = table.Column<string>(type: "character varying(240)", maxLength: 240, nullable: false),
                start_date = table.Column<DateOnly>(type: "date", nullable: false),
                end_date = table.Column<DateOnly>(type: "date", nullable: false),
                daily_allowance = table.Column<decimal>(type: "numeric(14,2)", precision: 14, scale: 2, nullable: false),
                user_id = table.Column<Guid>(type: "uuid", nullable: true),
                mentor_employee_id = table.Column<Guid>(type: "uuid", nullable: true),
                mentor_name = table.Column<string>(type: "character varying(160)", maxLength: 160, nullable: false),
                team_lead_employee_id = table.Column<Guid>(type: "uuid", nullable: true),
                team_lead_name = table.Column<string>(type: "character varying(160)", maxLength: 160, nullable: false),
                hr_owner_employee_id = table.Column<Guid>(type: "uuid", nullable: true),
                hr_owner_name = table.Column<string>(type: "character varying(160)", maxLength: 160, nullable: false),
                status = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                eval_score_1 = table.Column<int>(type: "integer", nullable: true),
                eval_score_2 = table.Column<int>(type: "integer", nullable: true),
                eval_score_3 = table.Column<int>(type: "integer", nullable: true),
                eval_weighted_total = table.Column<decimal>(type: "numeric(5,2)", precision: 5, scale: 2, nullable: true),
                eval_comment = table.Column<string>(type: "character varying(1000)", maxLength: 1000, nullable: false),
                eval_submitted_by = table.Column<string>(type: "character varying(160)", maxLength: 160, nullable: false),
                eval_submitted_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                hr_reviewed_by = table.Column<string>(type: "character varying(160)", maxLength: 160, nullable: false),
                hr_reviewed_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                hr_review_note = table.Column<string>(type: "character varying(1000)", maxLength: 1000, nullable: false),
                override_reason = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: false),
                created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                updated_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                is_deleted = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false),
                deleted_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                tenant_id = table.Column<Guid>(type: "uuid", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_hrm_internships", x => x.id);
                table.ForeignKey(
                    name: "FK_hrm_internships_tenants_tenant_id",
                    column: x => x.tenant_id,
                    principalTable: "tenants",
                    principalColumn: "id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "hrm_internship_certificates",
            columns: table => new
            {
                id = table.Column<Guid>(type: "uuid", nullable: false),
                internship_id = table.Column<Guid>(type: "uuid", nullable: false),
                certificate_number = table.Column<string>(type: "character varying(60)", maxLength: 60, nullable: false),
                verification_code = table.Column<string>(type: "character varying(40)", maxLength: 40, nullable: false),
                company_display_name = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                intern_full_name_th = table.Column<string>(type: "character varying(160)", maxLength: 160, nullable: false),
                intern_full_name_en = table.Column<string>(type: "character varying(160)", maxLength: 160, nullable: false),
                university = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                faculty = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                student_code = table.Column<string>(type: "character varying(60)", maxLength: 60, nullable: false),
                internship_type = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                department_name = table.Column<string>(type: "character varying(120)", maxLength: 120, nullable: false),
                position_title = table.Column<string>(type: "character varying(160)", maxLength: 160, nullable: false),
                project_title = table.Column<string>(type: "character varying(240)", maxLength: 240, nullable: false),
                start_date = table.Column<DateOnly>(type: "date", nullable: false),
                end_date = table.Column<DateOnly>(type: "date", nullable: false),
                total_days = table.Column<int>(type: "integer", nullable: false),
                final_score = table.Column<decimal>(type: "numeric(5,2)", precision: 5, scale: 2, nullable: true),
                signer_name = table.Column<string>(type: "character varying(160)", maxLength: 160, nullable: false),
                signer_title = table.Column<string>(type: "character varying(160)", maxLength: 160, nullable: false),
                issued_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                issued_by_user_id = table.Column<Guid>(type: "uuid", nullable: false),
                print_count = table.Column<int>(type: "integer", nullable: false, defaultValue: 0),
                created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                updated_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                is_deleted = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false),
                deleted_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                tenant_id = table.Column<Guid>(type: "uuid", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_hrm_internship_certificates", x => x.id);
                table.ForeignKey(
                    name: "FK_hrm_internship_certificates_hrm_internships_internship_id",
                    column: x => x.internship_id,
                    principalTable: "hrm_internships",
                    principalColumn: "id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateIndex(
            name: "IX_hrm_internship_certificates_internship_id",
            table: "hrm_internship_certificates",
            column: "internship_id");

        migrationBuilder.CreateIndex(
            name: "uq_hrm_internship_cert_intern",
            table: "hrm_internship_certificates",
            columns: new[] { "tenant_id", "internship_id" },
            unique: true);

        migrationBuilder.CreateIndex(
            name: "uq_hrm_internship_cert_number",
            table: "hrm_internship_certificates",
            column: "certificate_number",
            unique: true);

        migrationBuilder.CreateIndex(
            name: "uq_hrm_internship_configs_tenant",
            table: "hrm_internship_configs",
            column: "tenant_id",
            unique: true);

        migrationBuilder.CreateIndex(
            name: "ix_hrm_internships_status",
            table: "hrm_internships",
            columns: new[] { "tenant_id", "status" });

        migrationBuilder.CreateIndex(
            name: "uq_hrm_internships_code",
            table: "hrm_internships",
            columns: new[] { "tenant_id", "intern_code" },
            unique: true);
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropTable(
            name: "hrm_internship_certificates");

        migrationBuilder.DropTable(
            name: "hrm_internship_configs");

        migrationBuilder.DropTable(
            name: "hrm_internships");

        migrationBuilder.DropColumn(
            name: "access_expires_at",
            table: "users");

        migrationBuilder.DropColumn(
            name: "expires_at",
            table: "user_roles");
    }
}
