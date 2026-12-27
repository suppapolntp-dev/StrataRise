using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace StrataRise.Infrastructure.Persistence.Migrations;

/// <inheritdoc />
public partial class _20261227222658_AddCrmExpenseFields : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.AddColumn<string>(
            name: "attendees",
            table: "expense_claims",
            type: "character varying(300)",
            maxLength: 300,
            nullable: true);

        migrationBuilder.AddColumn<Guid>(
            name: "deal_id",
            table: "expense_claims",
            type: "uuid",
            nullable: true);

        migrationBuilder.AddColumn<Guid>(
            name: "partner_id",
            table: "expense_claims",
            type: "uuid",
            nullable: true);

        migrationBuilder.AddColumn<string>(
            name: "venue",
            table: "expense_claims",
            type: "character varying(160)",
            maxLength: 160,
            nullable: true);

        migrationBuilder.CreateIndex(
            name: "ix_expense_claims_deal",
            table: "expense_claims",
            columns: new[] { "tenant_id", "deal_id" });

        migrationBuilder.CreateIndex(
            name: "ix_expense_claims_partner",
            table: "expense_claims",
            columns: new[] { "tenant_id", "partner_id" });
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropIndex(
            name: "ix_expense_claims_deal",
            table: "expense_claims");

        migrationBuilder.DropIndex(
            name: "ix_expense_claims_partner",
            table: "expense_claims");

        migrationBuilder.DropColumn(
            name: "attendees",
            table: "expense_claims");

        migrationBuilder.DropColumn(
            name: "deal_id",
            table: "expense_claims");

        migrationBuilder.DropColumn(
            name: "partner_id",
            table: "expense_claims");

        migrationBuilder.DropColumn(
            name: "venue",
            table: "expense_claims");
    }
}
