using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace StrataRise.Infrastructure.Persistence.Migrations;

/// <inheritdoc />
public partial class _20261227211141_AddCrmRichFields : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.AddColumn<string>(
            name: "contact_channel",
            table: "erp_deal_leads",
            type: "character varying(40)",
            maxLength: 40,
            nullable: true);

        migrationBuilder.AddColumn<string>(
            name: "contact_email",
            table: "erp_deal_leads",
            type: "character varying(180)",
            maxLength: 180,
            nullable: true);

        migrationBuilder.AddColumn<string>(
            name: "contact_phone",
            table: "erp_deal_leads",
            type: "character varying(60)",
            maxLength: 60,
            nullable: true);

        migrationBuilder.AddColumn<string>(
            name: "entity_type",
            table: "erp_deal_leads",
            type: "character varying(20)",
            maxLength: 20,
            nullable: false,
            defaultValue: "COMPANY");

        migrationBuilder.AddColumn<string>(
            name: "interested_product",
            table: "erp_deal_leads",
            type: "character varying(200)",
            maxLength: 200,
            nullable: true);

        migrationBuilder.AddColumn<string>(
            name: "notes",
            table: "erp_deal_leads",
            type: "character varying(1000)",
            maxLength: 1000,
            nullable: true);

        migrationBuilder.AddColumn<string>(
            name: "source",
            table: "erp_deal_leads",
            type: "character varying(60)",
            maxLength: 60,
            nullable: true);

        migrationBuilder.AddColumn<string>(
            name: "address",
            table: "erp_business_partners",
            type: "character varying(400)",
            maxLength: 400,
            nullable: true);

        migrationBuilder.AddColumn<string>(
            name: "email",
            table: "erp_business_partners",
            type: "character varying(180)",
            maxLength: 180,
            nullable: true);

        migrationBuilder.AddColumn<string>(
            name: "entity_type",
            table: "erp_business_partners",
            type: "character varying(20)",
            maxLength: 20,
            nullable: false,
            defaultValue: "COMPANY");

        migrationBuilder.AddColumn<string>(
            name: "industry",
            table: "erp_business_partners",
            type: "character varying(120)",
            maxLength: 120,
            nullable: true);

        migrationBuilder.AddColumn<string>(
            name: "notes",
            table: "erp_business_partners",
            type: "character varying(1000)",
            maxLength: 1000,
            nullable: true);

        migrationBuilder.AddColumn<string>(
            name: "owner_name",
            table: "erp_business_partners",
            type: "character varying(120)",
            maxLength: 120,
            nullable: true);

        migrationBuilder.AddColumn<string>(
            name: "phone",
            table: "erp_business_partners",
            type: "character varying(60)",
            maxLength: 60,
            nullable: true);

        migrationBuilder.AddColumn<string>(
            name: "province",
            table: "erp_business_partners",
            type: "character varying(100)",
            maxLength: 100,
            nullable: true);

        migrationBuilder.AddColumn<string>(
            name: "source",
            table: "erp_business_partners",
            type: "character varying(60)",
            maxLength: 60,
            nullable: true);

        migrationBuilder.AddColumn<string>(
            name: "tags",
            table: "erp_business_partners",
            type: "character varying(300)",
            maxLength: 300,
            nullable: true);

        migrationBuilder.AddColumn<string>(
            name: "website",
            table: "erp_business_partners",
            type: "character varying(200)",
            maxLength: 200,
            nullable: true);
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropColumn(
            name: "contact_channel",
            table: "erp_deal_leads");

        migrationBuilder.DropColumn(
            name: "contact_email",
            table: "erp_deal_leads");

        migrationBuilder.DropColumn(
            name: "contact_phone",
            table: "erp_deal_leads");

        migrationBuilder.DropColumn(
            name: "entity_type",
            table: "erp_deal_leads");

        migrationBuilder.DropColumn(
            name: "interested_product",
            table: "erp_deal_leads");

        migrationBuilder.DropColumn(
            name: "notes",
            table: "erp_deal_leads");

        migrationBuilder.DropColumn(
            name: "source",
            table: "erp_deal_leads");

        migrationBuilder.DropColumn(
            name: "address",
            table: "erp_business_partners");

        migrationBuilder.DropColumn(
            name: "email",
            table: "erp_business_partners");

        migrationBuilder.DropColumn(
            name: "entity_type",
            table: "erp_business_partners");

        migrationBuilder.DropColumn(
            name: "industry",
            table: "erp_business_partners");

        migrationBuilder.DropColumn(
            name: "notes",
            table: "erp_business_partners");

        migrationBuilder.DropColumn(
            name: "owner_name",
            table: "erp_business_partners");

        migrationBuilder.DropColumn(
            name: "phone",
            table: "erp_business_partners");

        migrationBuilder.DropColumn(
            name: "province",
            table: "erp_business_partners");

        migrationBuilder.DropColumn(
            name: "source",
            table: "erp_business_partners");

        migrationBuilder.DropColumn(
            name: "tags",
            table: "erp_business_partners");

        migrationBuilder.DropColumn(
            name: "website",
            table: "erp_business_partners");
    }
}
