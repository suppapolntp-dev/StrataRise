using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace StrataRise.Infrastructure.Persistence.Migrations;

/// <inheritdoc />
public partial class _20261223002002_AddSlice3ErpCore : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.CreateTable(
            name: "erp_budget_controls",
            columns: table => new
            {
                id = table.Column<Guid>(type: "uuid", nullable: false),
                budget_code = table.Column<string>(type: "character varying(40)", maxLength: 40, nullable: false),
                fiscal_year = table.Column<string>(type: "character varying(10)", maxLength: 10, nullable: false),
                department_name = table.Column<string>(type: "character varying(120)", maxLength: 120, nullable: false),
                project_name = table.Column<string>(type: "character varying(160)", maxLength: 160, nullable: false),
                allocated_amount = table.Column<decimal>(type: "numeric(16,2)", precision: 16, scale: 2, nullable: false),
                spent_amount = table.Column<decimal>(type: "numeric(16,2)", precision: 16, scale: 2, nullable: false),
                threshold_percent = table.Column<int>(type: "integer", nullable: false),
                status = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                updated_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                is_deleted = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false),
                deleted_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                tenant_id = table.Column<Guid>(type: "uuid", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_erp_budget_controls", x => x.id);
                table.ForeignKey(
                    name: "FK_erp_budget_controls_tenants_tenant_id",
                    column: x => x.tenant_id,
                    principalTable: "tenants",
                    principalColumn: "id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "erp_business_partners",
            columns: table => new
            {
                id = table.Column<Guid>(type: "uuid", nullable: false),
                partner_code = table.Column<string>(type: "character varying(40)", maxLength: 40, nullable: false),
                name = table.Column<string>(type: "character varying(180)", maxLength: 180, nullable: false),
                tax_id = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                is_customer = table.Column<bool>(type: "boolean", nullable: false),
                is_vendor = table.Column<bool>(type: "boolean", nullable: false),
                credit_limit = table.Column<decimal>(type: "numeric(16,2)", precision: 16, scale: 2, nullable: false),
                scorecard_rating = table.Column<decimal>(type: "numeric(4,2)", precision: 4, scale: 2, nullable: false),
                payment_terms_days = table.Column<int>(type: "integer", nullable: false),
                status = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                updated_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                is_deleted = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false),
                deleted_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                tenant_id = table.Column<Guid>(type: "uuid", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_erp_business_partners", x => x.id);
                table.ForeignKey(
                    name: "FK_erp_business_partners_tenants_tenant_id",
                    column: x => x.tenant_id,
                    principalTable: "tenants",
                    principalColumn: "id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "erp_cycle_counts",
            columns: table => new
            {
                id = table.Column<Guid>(type: "uuid", nullable: false),
                count_number = table.Column<string>(type: "character varying(40)", maxLength: 40, nullable: false),
                warehouse_code = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                sku_code = table.Column<string>(type: "character varying(40)", maxLength: 40, nullable: false),
                system_quantity = table.Column<decimal>(type: "numeric(14,2)", precision: 14, scale: 2, nullable: false),
                counted_quantity = table.Column<decimal>(type: "numeric(14,2)", precision: 14, scale: 2, nullable: false),
                status = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                count_date = table.Column<DateOnly>(type: "date", nullable: false),
                created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                updated_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                is_deleted = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false),
                deleted_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                tenant_id = table.Column<Guid>(type: "uuid", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_erp_cycle_counts", x => x.id);
                table.ForeignKey(
                    name: "FK_erp_cycle_counts_tenants_tenant_id",
                    column: x => x.tenant_id,
                    principalTable: "tenants",
                    principalColumn: "id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "erp_deal_leads",
            columns: table => new
            {
                id = table.Column<Guid>(type: "uuid", nullable: false),
                deal_code = table.Column<string>(type: "character varying(40)", maxLength: 40, nullable: false),
                title = table.Column<string>(type: "character varying(180)", maxLength: 180, nullable: false),
                customer_name = table.Column<string>(type: "character varying(160)", maxLength: 160, nullable: false),
                owner_name = table.Column<string>(type: "character varying(120)", maxLength: 120, nullable: false),
                stage = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                expected_value = table.Column<decimal>(type: "numeric(16,2)", precision: 16, scale: 2, nullable: false),
                health_score = table.Column<int>(type: "integer", nullable: false),
                expected_close_date = table.Column<DateOnly>(type: "date", nullable: false),
                created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                updated_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                is_deleted = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false),
                deleted_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                tenant_id = table.Column<Guid>(type: "uuid", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_erp_deal_leads", x => x.id);
                table.ForeignKey(
                    name: "FK_erp_deal_leads_tenants_tenant_id",
                    column: x => x.tenant_id,
                    principalTable: "tenants",
                    principalColumn: "id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "erp_inventory_items",
            columns: table => new
            {
                id = table.Column<Guid>(type: "uuid", nullable: false),
                sku_code = table.Column<string>(type: "character varying(40)", maxLength: 40, nullable: false),
                name = table.Column<string>(type: "character varying(180)", maxLength: 180, nullable: false),
                warehouse_code = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                bin_location = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                unit_of_measure = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                quantity_on_hand = table.Column<decimal>(type: "numeric(14,2)", precision: 14, scale: 2, nullable: false),
                reorder_point = table.Column<decimal>(type: "numeric(14,2)", precision: 14, scale: 2, nullable: false),
                unit_cost_fifo = table.Column<decimal>(type: "numeric(14,2)", precision: 14, scale: 2, nullable: false),
                expiry_date = table.Column<DateOnly>(type: "date", nullable: true),
                is_active = table.Column<bool>(type: "boolean", nullable: false, defaultValue: true),
                created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                updated_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                is_deleted = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false),
                deleted_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                tenant_id = table.Column<Guid>(type: "uuid", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_erp_inventory_items", x => x.id);
                table.ForeignKey(
                    name: "FK_erp_inventory_items_tenants_tenant_id",
                    column: x => x.tenant_id,
                    principalTable: "tenants",
                    principalColumn: "id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "erp_journal_entries",
            columns: table => new
            {
                id = table.Column<Guid>(type: "uuid", nullable: false),
                entry_number = table.Column<string>(type: "character varying(40)", maxLength: 40, nullable: false),
                entry_date = table.Column<DateOnly>(type: "date", nullable: false),
                period_code = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                account_code = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                account_name = table.Column<string>(type: "character varying(160)", maxLength: 160, nullable: false),
                description = table.Column<string>(type: "character varying(300)", maxLength: 300, nullable: false),
                debit_amount = table.Column<decimal>(type: "numeric(16,2)", precision: 16, scale: 2, nullable: false),
                credit_amount = table.Column<decimal>(type: "numeric(16,2)", precision: 16, scale: 2, nullable: false),
                cost_center = table.Column<string>(type: "character varying(40)", maxLength: 40, nullable: false),
                status = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                updated_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                is_deleted = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false),
                deleted_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                tenant_id = table.Column<Guid>(type: "uuid", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_erp_journal_entries", x => x.id);
                table.ForeignKey(
                    name: "FK_erp_journal_entries_tenants_tenant_id",
                    column: x => x.tenant_id,
                    principalTable: "tenants",
                    principalColumn: "id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "erp_ledger_invoices",
            columns: table => new
            {
                id = table.Column<Guid>(type: "uuid", nullable: false),
                ledger_type = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                invoice_number = table.Column<string>(type: "character varying(40)", maxLength: 40, nullable: false),
                partner_name = table.Column<string>(type: "character varying(160)", maxLength: 160, nullable: false),
                issue_date = table.Column<DateOnly>(type: "date", nullable: false),
                due_date = table.Column<DateOnly>(type: "date", nullable: false),
                amount = table.Column<decimal>(type: "numeric(16,2)", precision: 16, scale: 2, nullable: false),
                paid_amount = table.Column<decimal>(type: "numeric(16,2)", precision: 16, scale: 2, nullable: false),
                currency_code = table.Column<string>(type: "character varying(10)", maxLength: 10, nullable: false),
                status = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                updated_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                is_deleted = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false),
                deleted_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                tenant_id = table.Column<Guid>(type: "uuid", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_erp_ledger_invoices", x => x.id);
                table.ForeignKey(
                    name: "FK_erp_ledger_invoices_tenants_tenant_id",
                    column: x => x.tenant_id,
                    principalTable: "tenants",
                    principalColumn: "id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "erp_purchase_documents",
            columns: table => new
            {
                id = table.Column<Guid>(type: "uuid", nullable: false),
                doc_type = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                doc_number = table.Column<string>(type: "character varying(40)", maxLength: 40, nullable: false),
                vendor_name = table.Column<string>(type: "character varying(160)", maxLength: 160, nullable: false),
                issue_date = table.Column<DateOnly>(type: "date", nullable: false),
                total_amount = table.Column<decimal>(type: "numeric(16,2)", precision: 16, scale: 2, nullable: false),
                three_way_match_status = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                status = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                updated_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                is_deleted = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false),
                deleted_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                tenant_id = table.Column<Guid>(type: "uuid", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_erp_purchase_documents", x => x.id);
                table.ForeignKey(
                    name: "FK_erp_purchase_documents_tenants_tenant_id",
                    column: x => x.tenant_id,
                    principalTable: "tenants",
                    principalColumn: "id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "erp_sales_documents",
            columns: table => new
            {
                id = table.Column<Guid>(type: "uuid", nullable: false),
                doc_type = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                doc_number = table.Column<string>(type: "character varying(40)", maxLength: 40, nullable: false),
                customer_name = table.Column<string>(type: "character varying(160)", maxLength: 160, nullable: false),
                issue_date = table.Column<DateOnly>(type: "date", nullable: false),
                total_amount = table.Column<decimal>(type: "numeric(16,2)", precision: 16, scale: 2, nullable: false),
                deposit_amount = table.Column<decimal>(type: "numeric(16,2)", precision: 16, scale: 2, nullable: false),
                status = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                notes = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: false),
                created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                updated_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                is_deleted = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false),
                deleted_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                tenant_id = table.Column<Guid>(type: "uuid", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_erp_sales_documents", x => x.id);
                table.ForeignKey(
                    name: "FK_erp_sales_documents_tenants_tenant_id",
                    column: x => x.tenant_id,
                    principalTable: "tenants",
                    principalColumn: "id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "erp_sales_targets",
            columns: table => new
            {
                id = table.Column<Guid>(type: "uuid", nullable: false),
                period_code = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                rep_name = table.Column<string>(type: "character varying(140)", maxLength: 140, nullable: false),
                team_name = table.Column<string>(type: "character varying(120)", maxLength: 120, nullable: false),
                quota_amount = table.Column<decimal>(type: "numeric(16,2)", precision: 16, scale: 2, nullable: false),
                actual_amount = table.Column<decimal>(type: "numeric(16,2)", precision: 16, scale: 2, nullable: false),
                created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                updated_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                is_deleted = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false),
                deleted_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                tenant_id = table.Column<Guid>(type: "uuid", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_erp_sales_targets", x => x.id);
                table.ForeignKey(
                    name: "FK_erp_sales_targets_tenants_tenant_id",
                    column: x => x.tenant_id,
                    principalTable: "tenants",
                    principalColumn: "id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "erp_stock_movements",
            columns: table => new
            {
                id = table.Column<Guid>(type: "uuid", nullable: false),
                movement_number = table.Column<string>(type: "character varying(40)", maxLength: 40, nullable: false),
                movement_type = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                sku_code = table.Column<string>(type: "character varying(40)", maxLength: 40, nullable: false),
                item_name = table.Column<string>(type: "character varying(180)", maxLength: 180, nullable: false),
                warehouse_code = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                quantity = table.Column<decimal>(type: "numeric(14,2)", precision: 14, scale: 2, nullable: false),
                unit_cost = table.Column<decimal>(type: "numeric(14,2)", precision: 14, scale: 2, nullable: false),
                reference_doc = table.Column<string>(type: "character varying(60)", maxLength: 60, nullable: false),
                occurred_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                updated_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                is_deleted = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false),
                deleted_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                tenant_id = table.Column<Guid>(type: "uuid", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_erp_stock_movements", x => x.id);
                table.ForeignKey(
                    name: "FK_erp_stock_movements_tenants_tenant_id",
                    column: x => x.tenant_id,
                    principalTable: "tenants",
                    principalColumn: "id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "erp_tax_asset_records",
            columns: table => new
            {
                id = table.Column<Guid>(type: "uuid", nullable: false),
                record_type = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                reference_code = table.Column<string>(type: "character varying(40)", maxLength: 40, nullable: false),
                title = table.Column<string>(type: "character varying(180)", maxLength: 180, nullable: false),
                period_code = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                base_amount = table.Column<decimal>(type: "numeric(16,2)", precision: 16, scale: 2, nullable: false),
                tax_or_depreciation_amount = table.Column<decimal>(type: "numeric(16,2)", precision: 16, scale: 2, nullable: false),
                status = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                updated_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                is_deleted = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false),
                deleted_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                tenant_id = table.Column<Guid>(type: "uuid", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_erp_tax_asset_records", x => x.id);
                table.ForeignKey(
                    name: "FK_erp_tax_asset_records_tenants_tenant_id",
                    column: x => x.tenant_id,
                    principalTable: "tenants",
                    principalColumn: "id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateIndex(
            name: "uq_erp_budget_code",
            table: "erp_budget_controls",
            columns: new[] { "tenant_id", "budget_code" },
            unique: true);

        migrationBuilder.CreateIndex(
            name: "uq_erp_partners_code",
            table: "erp_business_partners",
            columns: new[] { "tenant_id", "partner_code" },
            unique: true);

        migrationBuilder.CreateIndex(
            name: "uq_erp_cycle_count_no",
            table: "erp_cycle_counts",
            columns: new[] { "tenant_id", "count_number" },
            unique: true);

        migrationBuilder.CreateIndex(
            name: "uq_erp_deals_code",
            table: "erp_deal_leads",
            columns: new[] { "tenant_id", "deal_code" },
            unique: true);

        migrationBuilder.CreateIndex(
            name: "uq_erp_sku_code",
            table: "erp_inventory_items",
            columns: new[] { "tenant_id", "sku_code" },
            unique: true);

        migrationBuilder.CreateIndex(
            name: "uq_erp_journal_no",
            table: "erp_journal_entries",
            columns: new[] { "tenant_id", "entry_number" },
            unique: true);

        migrationBuilder.CreateIndex(
            name: "uq_erp_ledger_inv_no",
            table: "erp_ledger_invoices",
            columns: new[] { "tenant_id", "invoice_number" },
            unique: true);

        migrationBuilder.CreateIndex(
            name: "uq_erp_purchase_doc_no",
            table: "erp_purchase_documents",
            columns: new[] { "tenant_id", "doc_number" },
            unique: true);

        migrationBuilder.CreateIndex(
            name: "uq_erp_sales_doc_no",
            table: "erp_sales_documents",
            columns: new[] { "tenant_id", "doc_number" },
            unique: true);

        migrationBuilder.CreateIndex(
            name: "ix_erp_sales_targets_period",
            table: "erp_sales_targets",
            columns: new[] { "tenant_id", "period_code" });

        migrationBuilder.CreateIndex(
            name: "uq_erp_movement_no",
            table: "erp_stock_movements",
            columns: new[] { "tenant_id", "movement_number" },
            unique: true);

        migrationBuilder.CreateIndex(
            name: "uq_erp_tax_asset_ref",
            table: "erp_tax_asset_records",
            columns: new[] { "tenant_id", "reference_code" },
            unique: true);

        migrationBuilder.Sql("""
            DO $$
            DECLARE
                tbl text;
                tables text[] := ARRAY[
                    'erp_business_partners',
                    'erp_deal_leads',
                    'erp_sales_documents',
                    'erp_sales_targets',
                    'erp_purchase_documents',
                    'erp_inventory_items',
                    'erp_stock_movements',
                    'erp_cycle_counts',
                    'erp_journal_entries',
                    'erp_ledger_invoices',
                    'erp_tax_asset_records',
                    'erp_budget_controls'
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
            name: "erp_budget_controls");

        migrationBuilder.DropTable(
            name: "erp_business_partners");

        migrationBuilder.DropTable(
            name: "erp_cycle_counts");

        migrationBuilder.DropTable(
            name: "erp_deal_leads");

        migrationBuilder.DropTable(
            name: "erp_inventory_items");

        migrationBuilder.DropTable(
            name: "erp_journal_entries");

        migrationBuilder.DropTable(
            name: "erp_ledger_invoices");

        migrationBuilder.DropTable(
            name: "erp_purchase_documents");

        migrationBuilder.DropTable(
            name: "erp_sales_documents");

        migrationBuilder.DropTable(
            name: "erp_sales_targets");

        migrationBuilder.DropTable(
            name: "erp_stock_movements");

        migrationBuilder.DropTable(
            name: "erp_tax_asset_records");
    }
}
