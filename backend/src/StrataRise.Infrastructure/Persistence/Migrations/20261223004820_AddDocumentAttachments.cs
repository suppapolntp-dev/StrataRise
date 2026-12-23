using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace StrataRise.Infrastructure.Persistence.Migrations;

/// <inheritdoc />
public partial class _20261223004820_AddDocumentAttachments : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.CreateTable(
            name: "document_attachments",
            columns: table => new
            {
                id = table.Column<Guid>(type: "uuid", nullable: false),
                entity_type = table.Column<string>(type: "character varying(60)", maxLength: 60, nullable: false),
                entity_id = table.Column<Guid>(type: "uuid", nullable: false),
                doc_kind = table.Column<string>(type: "character varying(32)", maxLength: 32, nullable: false),
                purpose_note = table.Column<string>(type: "character varying(1000)", maxLength: 1000, nullable: false),
                file_name = table.Column<string>(type: "character varying(260)", maxLength: 260, nullable: false),
                mime_type = table.Column<string>(type: "character varying(120)", maxLength: 120, nullable: false),
                size_bytes = table.Column<long>(type: "bigint", nullable: false),
                storage_key = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: false),
                sha256_hash = table.Column<string>(type: "character varying(64)", maxLength: 64, nullable: false),
                uploaded_by_user_id = table.Column<Guid>(type: "uuid", nullable: false),
                uploaded_by_name = table.Column<string>(type: "character varying(140)", maxLength: 140, nullable: false),
                created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                updated_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                is_deleted = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false),
                deleted_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                tenant_id = table.Column<Guid>(type: "uuid", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_document_attachments", x => x.id);
                table.ForeignKey(
                    name: "FK_document_attachments_tenants_tenant_id",
                    column: x => x.tenant_id,
                    principalTable: "tenants",
                    principalColumn: "id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateIndex(
            name: "ix_document_attachments_entity",
            table: "document_attachments",
            columns: new[] { "tenant_id", "entity_type", "entity_id" });

        migrationBuilder.Sql("""
            DO $$
            BEGIN
                EXECUTE 'ALTER TABLE document_attachments ENABLE ROW LEVEL SECURITY';
                EXECUTE 'ALTER TABLE document_attachments FORCE ROW LEVEL SECURITY';
                EXECUTE 'DROP POLICY IF EXISTS tenant_isolation_policy ON document_attachments';
                EXECUTE 'CREATE POLICY tenant_isolation_policy ON document_attachments USING (tenant_id = NULLIF(current_setting(''app.current_tenant_id'', true), '''')::uuid) WITH CHECK (tenant_id = NULLIF(current_setting(''app.current_tenant_id'', true), '''')::uuid)';
                IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'app_runtime') THEN
                    EXECUTE 'GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE document_attachments TO app_runtime';
                END IF;
            END
            $$;
            """);
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropTable(
            name: "document_attachments");
    }
}
