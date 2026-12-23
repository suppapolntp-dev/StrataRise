using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace StrataRise.Infrastructure.Persistence.Migrations;

/// <inheritdoc />
public partial class _20261223002616_AddSlice4To6OpsModules : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.CreateTable(
            name: "ops_bom_routings",
            columns: table => new
            {
                id = table.Column<Guid>(type: "uuid", nullable: false),
                bom_code = table.Column<string>(type: "character varying(40)", maxLength: 40, nullable: false),
                product_name = table.Column<string>(type: "character varying(180)", maxLength: 180, nullable: false),
                version_code = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                work_center = table.Column<string>(type: "character varying(120)", maxLength: 120, nullable: false),
                components_summary = table.Column<string>(type: "character varying(400)", maxLength: 400, nullable: false),
                standard_cost = table.Column<decimal>(type: "numeric(16,2)", precision: 16, scale: 2, nullable: false),
                status = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                updated_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                is_deleted = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false),
                deleted_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                tenant_id = table.Column<Guid>(type: "uuid", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_ops_bom_routings", x => x.id);
                table.ForeignKey(
                    name: "FK_ops_bom_routings_tenants_tenant_id",
                    column: x => x.tenant_id,
                    principalTable: "tenants",
                    principalColumn: "id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "ops_creative_items",
            columns: table => new
            {
                id = table.Column<Guid>(type: "uuid", nullable: false),
                item_type = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                code = table.Column<string>(type: "character varying(40)", maxLength: 40, nullable: false),
                title = table.Column<string>(type: "character varying(180)", maxLength: 180, nullable: false),
                assignee_or_creator = table.Column<string>(type: "character varying(140)", maxLength: 140, nullable: false),
                stage_or_category = table.Column<string>(type: "character varying(40)", maxLength: 40, nullable: false),
                amount = table.Column<decimal>(type: "numeric(14,2)", precision: 14, scale: 2, nullable: false),
                status = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                updated_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                is_deleted = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false),
                deleted_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                tenant_id = table.Column<Guid>(type: "uuid", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_ops_creative_items", x => x.id);
                table.ForeignKey(
                    name: "FK_ops_creative_items_tenants_tenant_id",
                    column: x => x.tenant_id,
                    principalTable: "tenants",
                    principalColumn: "id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "ops_facility_records",
            columns: table => new
            {
                id = table.Column<Guid>(type: "uuid", nullable: false),
                record_type = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                reference_code = table.Column<string>(type: "character varying(40)", maxLength: 40, nullable: false),
                asset_or_room = table.Column<string>(type: "character varying(140)", maxLength: 140, nullable: false),
                title = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                requested_by = table.Column<string>(type: "character varying(140)", maxLength: 140, nullable: false),
                scheduled_date = table.Column<DateOnly>(type: "date", nullable: false),
                cost_amount = table.Column<decimal>(type: "numeric(14,2)", precision: 14, scale: 2, nullable: false),
                status = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                updated_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                is_deleted = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false),
                deleted_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                tenant_id = table.Column<Guid>(type: "uuid", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_ops_facility_records", x => x.id);
                table.ForeignKey(
                    name: "FK_ops_facility_records_tenants_tenant_id",
                    column: x => x.tenant_id,
                    principalTable: "tenants",
                    principalColumn: "id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "ops_legal_records",
            columns: table => new
            {
                id = table.Column<Guid>(type: "uuid", nullable: false),
                record_type = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                reference_code = table.Column<string>(type: "character varying(40)", maxLength: 40, nullable: false),
                title = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                counterparty = table.Column<string>(type: "character varying(160)", maxLength: 160, nullable: false),
                expiry_date = table.Column<DateOnly>(type: "date", nullable: false),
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
                table.PrimaryKey("PK_ops_legal_records", x => x.id);
                table.ForeignKey(
                    name: "FK_ops_legal_records_tenants_tenant_id",
                    column: x => x.tenant_id,
                    principalTable: "tenants",
                    principalColumn: "id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "ops_marketing_items",
            columns: table => new
            {
                id = table.Column<Guid>(type: "uuid", nullable: false),
                item_type = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                code = table.Column<string>(type: "character varying(40)", maxLength: 40, nullable: false),
                title = table.Column<string>(type: "character varying(180)", maxLength: 180, nullable: false),
                channel_or_rule = table.Column<string>(type: "character varying(120)", maxLength: 120, nullable: false),
                budget_or_discount = table.Column<decimal>(type: "numeric(16,2)", precision: 16, scale: 2, nullable: false),
                revenue_generated = table.Column<decimal>(type: "numeric(16,2)", precision: 16, scale: 2, nullable: false),
                status = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                updated_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                is_deleted = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false),
                deleted_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                tenant_id = table.Column<Guid>(type: "uuid", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_ops_marketing_items", x => x.id);
                table.ForeignKey(
                    name: "FK_ops_marketing_items_tenants_tenant_id",
                    column: x => x.tenant_id,
                    principalTable: "tenants",
                    principalColumn: "id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "ops_pos_transactions",
            columns: table => new
            {
                id = table.Column<Guid>(type: "uuid", nullable: false),
                receipt_number = table.Column<string>(type: "character varying(40)", maxLength: 40, nullable: false),
                channel = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                customer_name = table.Column<string>(type: "character varying(160)", maxLength: 160, nullable: false),
                item_summary = table.Column<string>(type: "character varying(300)", maxLength: 300, nullable: false),
                item_count = table.Column<int>(type: "integer", nullable: false),
                total_amount = table.Column<decimal>(type: "numeric(16,2)", precision: 16, scale: 2, nullable: false),
                payment_method = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                status = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                occurred_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                updated_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                is_deleted = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false),
                deleted_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                tenant_id = table.Column<Guid>(type: "uuid", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_ops_pos_transactions", x => x.id);
                table.ForeignKey(
                    name: "FK_ops_pos_transactions_tenants_tenant_id",
                    column: x => x.tenant_id,
                    principalTable: "tenants",
                    principalColumn: "id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "ops_project_items",
            columns: table => new
            {
                id = table.Column<Guid>(type: "uuid", nullable: false),
                item_type = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                code = table.Column<string>(type: "character varying(40)", maxLength: 40, nullable: false),
                project_name = table.Column<string>(type: "character varying(180)", maxLength: 180, nullable: false),
                owner_name = table.Column<string>(type: "character varying(140)", maxLength: 140, nullable: false),
                budget_or_hours = table.Column<decimal>(type: "numeric(16,2)", precision: 16, scale: 2, nullable: false),
                actual_cost_or_billable = table.Column<decimal>(type: "numeric(16,2)", precision: 16, scale: 2, nullable: false),
                progress_percent = table.Column<decimal>(type: "numeric(5,2)", precision: 5, scale: 2, nullable: false),
                status = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                updated_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                is_deleted = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false),
                deleted_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                tenant_id = table.Column<Guid>(type: "uuid", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_ops_project_items", x => x.id);
                table.ForeignKey(
                    name: "FK_ops_project_items_tenants_tenant_id",
                    column: x => x.tenant_id,
                    principalTable: "tenants",
                    principalColumn: "id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "ops_quality_records",
            columns: table => new
            {
                id = table.Column<Guid>(type: "uuid", nullable: false),
                record_type = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                reference_code = table.Column<string>(type: "character varying(40)", maxLength: 40, nullable: false),
                gate_or_category = table.Column<string>(type: "character varying(40)", maxLength: 40, nullable: false),
                title = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                inspector_or_owner = table.Column<string>(type: "character varying(140)", maxLength: 140, nullable: false),
                severity = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                status = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                occurred_date = table.Column<DateOnly>(type: "date", nullable: false),
                notes = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: false),
                created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                updated_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                is_deleted = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false),
                deleted_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                tenant_id = table.Column<Guid>(type: "uuid", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_ops_quality_records", x => x.id);
                table.ForeignKey(
                    name: "FK_ops_quality_records_tenants_tenant_id",
                    column: x => x.tenant_id,
                    principalTable: "tenants",
                    principalColumn: "id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "ops_support_tickets",
            columns: table => new
            {
                id = table.Column<Guid>(type: "uuid", nullable: false),
                ticket_number = table.Column<string>(type: "character varying(40)", maxLength: 40, nullable: false),
                record_kind = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                customer_name = table.Column<string>(type: "character varying(160)", maxLength: 160, nullable: false),
                subject = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                priority = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                sla_hours = table.Column<int>(type: "integer", nullable: false),
                assignee_name = table.Column<string>(type: "character varying(120)", maxLength: 120, nullable: false),
                serial_number = table.Column<string>(type: "character varying(60)", maxLength: 60, nullable: false),
                status = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                updated_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                is_deleted = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false),
                deleted_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                tenant_id = table.Column<Guid>(type: "uuid", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_ops_support_tickets", x => x.id);
                table.ForeignKey(
                    name: "FK_ops_support_tickets_tenants_tenant_id",
                    column: x => x.tenant_id,
                    principalTable: "tenants",
                    principalColumn: "id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "ops_work_orders",
            columns: table => new
            {
                id = table.Column<Guid>(type: "uuid", nullable: false),
                order_number = table.Column<string>(type: "character varying(40)", maxLength: 40, nullable: false),
                order_type = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                product_name = table.Column<string>(type: "character varying(180)", maxLength: 180, nullable: false),
                planned_qty = table.Column<decimal>(type: "numeric(14,2)", precision: 14, scale: 2, nullable: false),
                completed_qty = table.Column<decimal>(type: "numeric(14,2)", precision: 14, scale: 2, nullable: false),
                scrap_qty = table.Column<decimal>(type: "numeric(14,2)", precision: 14, scale: 2, nullable: false),
                scheduled_date = table.Column<DateOnly>(type: "date", nullable: false),
                status = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                updated_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                is_deleted = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false),
                deleted_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                tenant_id = table.Column<Guid>(type: "uuid", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_ops_work_orders", x => x.id);
                table.ForeignKey(
                    name: "FK_ops_work_orders_tenants_tenant_id",
                    column: x => x.tenant_id,
                    principalTable: "tenants",
                    principalColumn: "id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateIndex(
            name: "uq_ops_bom_code",
            table: "ops_bom_routings",
            columns: new[] { "tenant_id", "bom_code" },
            unique: true);

        migrationBuilder.CreateIndex(
            name: "uq_ops_creative_code",
            table: "ops_creative_items",
            columns: new[] { "tenant_id", "code" },
            unique: true);

        migrationBuilder.CreateIndex(
            name: "uq_ops_facility_ref",
            table: "ops_facility_records",
            columns: new[] { "tenant_id", "reference_code" },
            unique: true);

        migrationBuilder.CreateIndex(
            name: "uq_ops_legal_ref",
            table: "ops_legal_records",
            columns: new[] { "tenant_id", "reference_code" },
            unique: true);

        migrationBuilder.CreateIndex(
            name: "uq_ops_marketing_code",
            table: "ops_marketing_items",
            columns: new[] { "tenant_id", "code" },
            unique: true);

        migrationBuilder.CreateIndex(
            name: "uq_ops_pos_receipt",
            table: "ops_pos_transactions",
            columns: new[] { "tenant_id", "receipt_number" },
            unique: true);

        migrationBuilder.CreateIndex(
            name: "uq_ops_project_code",
            table: "ops_project_items",
            columns: new[] { "tenant_id", "code" },
            unique: true);

        migrationBuilder.CreateIndex(
            name: "uq_ops_quality_ref",
            table: "ops_quality_records",
            columns: new[] { "tenant_id", "reference_code" },
            unique: true);

        migrationBuilder.CreateIndex(
            name: "uq_ops_ticket_no",
            table: "ops_support_tickets",
            columns: new[] { "tenant_id", "ticket_number" },
            unique: true);

        migrationBuilder.CreateIndex(
            name: "uq_ops_work_order_no",
            table: "ops_work_orders",
            columns: new[] { "tenant_id", "order_number" },
            unique: true);

        migrationBuilder.Sql("""
            DO $$
            DECLARE
                tbl text;
                tables text[] := ARRAY[
                    'ops_support_tickets',
                    'ops_bom_routings',
                    'ops_work_orders',
                    'ops_quality_records',
                    'ops_legal_records',
                    'ops_facility_records',
                    'ops_marketing_items',
                    'ops_creative_items',
                    'ops_project_items',
                    'ops_pos_transactions'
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
            name: "ops_bom_routings");

        migrationBuilder.DropTable(
            name: "ops_creative_items");

        migrationBuilder.DropTable(
            name: "ops_facility_records");

        migrationBuilder.DropTable(
            name: "ops_legal_records");

        migrationBuilder.DropTable(
            name: "ops_marketing_items");

        migrationBuilder.DropTable(
            name: "ops_pos_transactions");

        migrationBuilder.DropTable(
            name: "ops_project_items");

        migrationBuilder.DropTable(
            name: "ops_quality_records");

        migrationBuilder.DropTable(
            name: "ops_support_tickets");

        migrationBuilder.DropTable(
            name: "ops_work_orders");
    }
}
