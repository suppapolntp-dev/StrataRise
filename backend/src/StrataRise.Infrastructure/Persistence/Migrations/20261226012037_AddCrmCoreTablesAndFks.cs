using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace StrataRise.Infrastructure.Persistence.Migrations;

/// <inheritdoc />
public partial class _20261226012037_AddCrmCoreTablesAndFks : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.AddColumn<decimal>(
            name: "discount_amount",
            table: "erp_sales_documents",
            type: "numeric(16,2)",
            precision: 16,
            scale: 2,
            nullable: false,
            defaultValue: 0m);

        migrationBuilder.AddColumn<Guid>(
            name: "partner_id",
            table: "erp_sales_documents",
            type: "uuid",
            nullable: true);

        migrationBuilder.AddColumn<Guid>(
            name: "source_deal_id",
            table: "erp_sales_documents",
            type: "uuid",
            nullable: true);

        migrationBuilder.AddColumn<Guid>(
            name: "source_doc_id",
            table: "erp_sales_documents",
            type: "uuid",
            nullable: true);

        migrationBuilder.AddColumn<decimal>(
            name: "subtotal_amount",
            table: "erp_sales_documents",
            type: "numeric(16,2)",
            precision: 16,
            scale: 2,
            nullable: false,
            defaultValue: 0m);

        migrationBuilder.AddColumn<decimal>(
            name: "vat_amount",
            table: "erp_sales_documents",
            type: "numeric(16,2)",
            precision: 16,
            scale: 2,
            nullable: false,
            defaultValue: 0m);

        migrationBuilder.AddColumn<string>(
            name: "loss_note",
            table: "erp_deal_leads",
            type: "character varying(500)",
            maxLength: 500,
            nullable: true);

        migrationBuilder.AddColumn<string>(
            name: "loss_reason",
            table: "erp_deal_leads",
            type: "character varying(60)",
            maxLength: 60,
            nullable: true);

        migrationBuilder.AddColumn<Guid>(
            name: "partner_id",
            table: "erp_deal_leads",
            type: "uuid",
            nullable: true);

        migrationBuilder.CreateTable(
            name: "crm_activities",
            columns: table => new
            {
                id = table.Column<Guid>(type: "uuid", nullable: false),
                activity_type = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                subject = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                description = table.Column<string>(type: "character varying(1000)", maxLength: 1000, nullable: false),
                partner_id = table.Column<Guid>(type: "uuid", nullable: true),
                deal_id = table.Column<Guid>(type: "uuid", nullable: true),
                ticket_id = table.Column<Guid>(type: "uuid", nullable: true),
                owner_name = table.Column<string>(type: "character varying(120)", maxLength: 120, nullable: false),
                status = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                due_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                completed_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                outcome = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: false),
                created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                updated_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                is_deleted = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false),
                deleted_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                tenant_id = table.Column<Guid>(type: "uuid", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_crm_activities", x => x.id);
                table.ForeignKey(
                    name: "FK_crm_activities_erp_business_partners_partner_id",
                    column: x => x.partner_id,
                    principalTable: "erp_business_partners",
                    principalColumn: "id",
                    onDelete: ReferentialAction.SetNull);
                table.ForeignKey(
                    name: "FK_crm_activities_erp_deal_leads_deal_id",
                    column: x => x.deal_id,
                    principalTable: "erp_deal_leads",
                    principalColumn: "id",
                    onDelete: ReferentialAction.SetNull);
                table.ForeignKey(
                    name: "FK_crm_activities_tenants_tenant_id",
                    column: x => x.tenant_id,
                    principalTable: "tenants",
                    principalColumn: "id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "crm_partner_contacts",
            columns: table => new
            {
                id = table.Column<Guid>(type: "uuid", nullable: false),
                partner_id = table.Column<Guid>(type: "uuid", nullable: false),
                full_name = table.Column<string>(type: "character varying(160)", maxLength: 160, nullable: false),
                title = table.Column<string>(type: "character varying(120)", maxLength: 120, nullable: false),
                department = table.Column<string>(type: "character varying(120)", maxLength: 120, nullable: false),
                email = table.Column<string>(type: "character varying(180)", maxLength: 180, nullable: false),
                phone = table.Column<string>(type: "character varying(60)", maxLength: 60, nullable: false),
                decision_role = table.Column<string>(type: "character varying(40)", maxLength: 40, nullable: false),
                is_primary = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false),
                notes = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: false),
                created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                updated_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                is_deleted = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false),
                deleted_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                tenant_id = table.Column<Guid>(type: "uuid", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_crm_partner_contacts", x => x.id);
                table.ForeignKey(
                    name: "FK_crm_partner_contacts_erp_business_partners_partner_id",
                    column: x => x.partner_id,
                    principalTable: "erp_business_partners",
                    principalColumn: "id",
                    onDelete: ReferentialAction.Cascade);
                table.ForeignKey(
                    name: "FK_crm_partner_contacts_tenants_tenant_id",
                    column: x => x.tenant_id,
                    principalTable: "tenants",
                    principalColumn: "id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "erp_sales_doc_items",
            columns: table => new
            {
                id = table.Column<Guid>(type: "uuid", nullable: false),
                sales_document_id = table.Column<Guid>(type: "uuid", nullable: false),
                inventory_item_id = table.Column<Guid>(type: "uuid", nullable: true),
                sku_code = table.Column<string>(type: "character varying(40)", maxLength: 40, nullable: false),
                description = table.Column<string>(type: "character varying(240)", maxLength: 240, nullable: false),
                quantity = table.Column<decimal>(type: "numeric(14,2)", precision: 14, scale: 2, nullable: false),
                unit_price = table.Column<decimal>(type: "numeric(16,2)", precision: 16, scale: 2, nullable: false),
                discount_percent = table.Column<decimal>(type: "numeric(6,2)", precision: 6, scale: 2, nullable: false),
                line_total = table.Column<decimal>(type: "numeric(16,2)", precision: 16, scale: 2, nullable: false),
                sort_order = table.Column<int>(type: "integer", nullable: false),
                created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                updated_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                is_deleted = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false),
                deleted_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                tenant_id = table.Column<Guid>(type: "uuid", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_erp_sales_doc_items", x => x.id);
                table.ForeignKey(
                    name: "FK_erp_sales_doc_items_erp_inventory_items_inventory_item_id",
                    column: x => x.inventory_item_id,
                    principalTable: "erp_inventory_items",
                    principalColumn: "id",
                    onDelete: ReferentialAction.SetNull);
                table.ForeignKey(
                    name: "FK_erp_sales_doc_items_erp_sales_documents_sales_document_id",
                    column: x => x.sales_document_id,
                    principalTable: "erp_sales_documents",
                    principalColumn: "id",
                    onDelete: ReferentialAction.Cascade);
                table.ForeignKey(
                    name: "FK_erp_sales_doc_items_tenants_tenant_id",
                    column: x => x.tenant_id,
                    principalTable: "tenants",
                    principalColumn: "id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateIndex(
            name: "ix_erp_sales_docs_partner",
            table: "erp_sales_documents",
            columns: new[] { "tenant_id", "partner_id" });

        migrationBuilder.CreateIndex(
            name: "IX_erp_sales_documents_partner_id",
            table: "erp_sales_documents",
            column: "partner_id");

        migrationBuilder.CreateIndex(
            name: "IX_erp_deal_leads_partner_id",
            table: "erp_deal_leads",
            column: "partner_id");

        migrationBuilder.CreateIndex(
            name: "ix_erp_deals_partner",
            table: "erp_deal_leads",
            columns: new[] { "tenant_id", "partner_id" });

        migrationBuilder.CreateIndex(
            name: "ix_crm_activities_deal",
            table: "crm_activities",
            columns: new[] { "tenant_id", "deal_id", "created_at" });

        migrationBuilder.CreateIndex(
            name: "IX_crm_activities_deal_id",
            table: "crm_activities",
            column: "deal_id");

        migrationBuilder.CreateIndex(
            name: "ix_crm_activities_partner",
            table: "crm_activities",
            columns: new[] { "tenant_id", "partner_id", "created_at" });

        migrationBuilder.CreateIndex(
            name: "IX_crm_activities_partner_id",
            table: "crm_activities",
            column: "partner_id");

        migrationBuilder.CreateIndex(
            name: "ix_crm_activities_status_due",
            table: "crm_activities",
            columns: new[] { "tenant_id", "status", "due_at" });

        migrationBuilder.CreateIndex(
            name: "ix_crm_partner_contacts_partner",
            table: "crm_partner_contacts",
            columns: new[] { "tenant_id", "partner_id" });

        migrationBuilder.CreateIndex(
            name: "IX_crm_partner_contacts_partner_id",
            table: "crm_partner_contacts",
            column: "partner_id");

        migrationBuilder.CreateIndex(
            name: "ix_erp_sales_doc_items_doc",
            table: "erp_sales_doc_items",
            columns: new[] { "tenant_id", "sales_document_id", "sort_order" });

        migrationBuilder.CreateIndex(
            name: "IX_erp_sales_doc_items_inventory_item_id",
            table: "erp_sales_doc_items",
            column: "inventory_item_id");

        migrationBuilder.CreateIndex(
            name: "IX_erp_sales_doc_items_sales_document_id",
            table: "erp_sales_doc_items",
            column: "sales_document_id");

        migrationBuilder.AddForeignKey(
            name: "FK_erp_deal_leads_erp_business_partners_partner_id",
            table: "erp_deal_leads",
            column: "partner_id",
            principalTable: "erp_business_partners",
            principalColumn: "id",
            onDelete: ReferentialAction.SetNull);

        migrationBuilder.AddForeignKey(
            name: "FK_erp_sales_documents_erp_business_partners_partner_id",
            table: "erp_sales_documents",
            column: "partner_id",
            principalTable: "erp_business_partners",
            principalColumn: "id",
            onDelete: ReferentialAction.SetNull);

        migrationBuilder.Sql(@"
            DO $$
            DECLARE
                tbl text;
            BEGIN
                FOREACH tbl IN ARRAY ARRAY['crm_partner_contacts', 'crm_activities', 'erp_sales_doc_items']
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
            $$;");
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropForeignKey(
            name: "FK_erp_deal_leads_erp_business_partners_partner_id",
            table: "erp_deal_leads");

        migrationBuilder.DropForeignKey(
            name: "FK_erp_sales_documents_erp_business_partners_partner_id",
            table: "erp_sales_documents");

        migrationBuilder.DropTable(
            name: "crm_activities");

        migrationBuilder.DropTable(
            name: "crm_partner_contacts");

        migrationBuilder.DropTable(
            name: "erp_sales_doc_items");

        migrationBuilder.DropIndex(
            name: "ix_erp_sales_docs_partner",
            table: "erp_sales_documents");

        migrationBuilder.DropIndex(
            name: "IX_erp_sales_documents_partner_id",
            table: "erp_sales_documents");

        migrationBuilder.DropIndex(
            name: "IX_erp_deal_leads_partner_id",
            table: "erp_deal_leads");

        migrationBuilder.DropIndex(
            name: "ix_erp_deals_partner",
            table: "erp_deal_leads");

        migrationBuilder.DropColumn(
            name: "discount_amount",
            table: "erp_sales_documents");

        migrationBuilder.DropColumn(
            name: "partner_id",
            table: "erp_sales_documents");

        migrationBuilder.DropColumn(
            name: "source_deal_id",
            table: "erp_sales_documents");

        migrationBuilder.DropColumn(
            name: "source_doc_id",
            table: "erp_sales_documents");

        migrationBuilder.DropColumn(
            name: "subtotal_amount",
            table: "erp_sales_documents");

        migrationBuilder.DropColumn(
            name: "vat_amount",
            table: "erp_sales_documents");

        migrationBuilder.DropColumn(
            name: "loss_note",
            table: "erp_deal_leads");

        migrationBuilder.DropColumn(
            name: "loss_reason",
            table: "erp_deal_leads");

        migrationBuilder.DropColumn(
            name: "partner_id",
            table: "erp_deal_leads");
    }
}
