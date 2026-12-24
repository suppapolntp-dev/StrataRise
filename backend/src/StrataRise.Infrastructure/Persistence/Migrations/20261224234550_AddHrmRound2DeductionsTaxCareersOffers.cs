using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace StrataRise.Infrastructure.Persistence.Migrations;

/// <inheritdoc />
public partial class _20261224234550_AddHrmRound2DeductionsTaxCareersOffers : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.AddColumn<string>(
            name: "Phone",
            table: "hrm_candidates",
            type: "text",
            nullable: false,
            defaultValue: "");

        migrationBuilder.AddColumn<Guid>(
            name: "ResumeAttachmentId",
            table: "hrm_candidates",
            type: "uuid",
            nullable: true);

        migrationBuilder.AddColumn<string>(
            name: "ResumeFileName",
            table: "hrm_candidates",
            type: "text",
            nullable: false,
            defaultValue: "");

        migrationBuilder.AddColumn<decimal>(
            name: "AbsentDays",
            table: "employee_payslips",
            type: "numeric",
            nullable: false,
            defaultValue: 0m);

        migrationBuilder.AddColumn<decimal>(
            name: "AttendanceDeduction",
            table: "employee_payslips",
            type: "numeric",
            nullable: false,
            defaultValue: 0m);

        migrationBuilder.AddColumn<int>(
            name: "LateMinutes",
            table: "employee_payslips",
            type: "integer",
            nullable: false,
            defaultValue: 0);

        migrationBuilder.AddColumn<decimal>(
            name: "LwpDays",
            table: "employee_payslips",
            type: "numeric",
            nullable: false,
            defaultValue: 0m);

        migrationBuilder.CreateTable(
            name: "HrmEmployeeTaxProfiles",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uuid", nullable: false),
                EmployeeProfileId = table.Column<Guid>(type: "uuid", nullable: false),
                TaxYear = table.Column<int>(type: "integer", nullable: false),
                HasSpouseAllowance = table.Column<bool>(type: "boolean", nullable: false),
                ChildCount = table.Column<int>(type: "integer", nullable: false),
                LifeInsurance = table.Column<decimal>(type: "numeric", nullable: false),
                RmfSsfAmount = table.Column<decimal>(type: "numeric", nullable: false),
                HomeLoanInterest = table.Column<decimal>(type: "numeric", nullable: false),
                CreatedAt = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                UpdatedAt = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                IsDeleted = table.Column<bool>(type: "boolean", nullable: false),
                DeletedAt = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                TenantId = table.Column<Guid>(type: "uuid", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_HrmEmployeeTaxProfiles", x => x.Id);
            });

        migrationBuilder.CreateTable(
            name: "HrmJobOffers",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uuid", nullable: false),
                CandidateId = table.Column<Guid>(type: "uuid", nullable: false),
                JobOpeningId = table.Column<Guid>(type: "uuid", nullable: false),
                TokenHash = table.Column<string>(type: "text", nullable: false),
                OfferedSalary = table.Column<decimal>(type: "numeric", nullable: false),
                StartDate = table.Column<DateOnly>(type: "date", nullable: false),
                ExpiresAt = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                TermsNote = table.Column<string>(type: "text", nullable: false),
                Status = table.Column<string>(type: "text", nullable: false),
                SignedByName = table.Column<string>(type: "text", nullable: true),
                SignatureDataUrl = table.Column<string>(type: "text", nullable: true),
                SignedAt = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                SignedIp = table.Column<string>(type: "text", nullable: true),
                DecisionNote = table.Column<string>(type: "text", nullable: true),
                CreatedAt = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                UpdatedAt = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                IsDeleted = table.Column<bool>(type: "boolean", nullable: false),
                DeletedAt = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                TenantId = table.Column<Guid>(type: "uuid", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_HrmJobOffers", x => x.Id);
            });

        migrationBuilder.CreateIndex(
            name: "IX_HrmEmployeeTaxProfiles_TenantId_EmployeeProfileId_TaxYear",
            table: "HrmEmployeeTaxProfiles",
            columns: new[] { "TenantId", "EmployeeProfileId", "TaxYear" },
            unique: true);

        migrationBuilder.CreateIndex(
            name: "IX_HrmJobOffers_TokenHash",
            table: "HrmJobOffers",
            column: "TokenHash",
            unique: true);
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropTable(
            name: "HrmEmployeeTaxProfiles");

        migrationBuilder.DropTable(
            name: "HrmJobOffers");

        migrationBuilder.DropColumn(
            name: "Phone",
            table: "hrm_candidates");

        migrationBuilder.DropColumn(
            name: "ResumeAttachmentId",
            table: "hrm_candidates");

        migrationBuilder.DropColumn(
            name: "ResumeFileName",
            table: "hrm_candidates");

        migrationBuilder.DropColumn(
            name: "AbsentDays",
            table: "employee_payslips");

        migrationBuilder.DropColumn(
            name: "AttendanceDeduction",
            table: "employee_payslips");

        migrationBuilder.DropColumn(
            name: "LateMinutes",
            table: "employee_payslips");

        migrationBuilder.DropColumn(
            name: "LwpDays",
            table: "employee_payslips");
    }
}
