using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace StrataRise.Infrastructure.Persistence.Migrations;

/// <inheritdoc />
public partial class _20261222201043_CompleteSlice1CorePortal : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.CreateTable(
            name: "approval_delegations",
            columns: table => new
            {
                id = table.Column<Guid>(type: "uuid", nullable: false),
                delegator_user_id = table.Column<Guid>(type: "uuid", nullable: false),
                delegate_user_id = table.Column<Guid>(type: "uuid", nullable: false),
                start_date = table.Column<DateOnly>(type: "date", nullable: false),
                end_date = table.Column<DateOnly>(type: "date", nullable: false),
                module_scope = table.Column<string>(type: "character varying(32)", maxLength: 32, nullable: false),
                reason = table.Column<string>(type: "character varying(300)", maxLength: 300, nullable: false),
                is_active = table.Column<bool>(type: "boolean", nullable: false, defaultValue: true),
                created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                updated_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                is_deleted = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false),
                deleted_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                tenant_id = table.Column<Guid>(type: "uuid", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_approval_delegations", x => x.id);
                table.ForeignKey(
                    name: "FK_approval_delegations_tenants_tenant_id",
                    column: x => x.tenant_id,
                    principalTable: "tenants",
                    principalColumn: "id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "attendance_records",
            columns: table => new
            {
                id = table.Column<Guid>(type: "uuid", nullable: false),
                user_id = table.Column<Guid>(type: "uuid", nullable: false),
                work_date = table.Column<DateOnly>(type: "date", nullable: false),
                clock_in_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                clock_out_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                shift_code = table.Column<string>(type: "character varying(32)", maxLength: 32, nullable: false),
                work_mode = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                status = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                late_minutes = table.Column<int>(type: "integer", nullable: false),
                overtime_minutes = table.Column<int>(type: "integer", nullable: false),
                note = table.Column<string>(type: "character varying(300)", maxLength: 300, nullable: true),
                created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                updated_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                is_deleted = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false),
                deleted_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                tenant_id = table.Column<Guid>(type: "uuid", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_attendance_records", x => x.id);
                table.CheckConstraint("ck_attendance_status", "status IN ('ON_TIME', 'LATE', 'ABSENT', 'LEAVE', 'HOLIDAY')");
                table.ForeignKey(
                    name: "FK_attendance_records_tenants_tenant_id",
                    column: x => x.tenant_id,
                    principalTable: "tenants",
                    principalColumn: "id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "employee_profiles",
            columns: table => new
            {
                id = table.Column<Guid>(type: "uuid", nullable: false),
                company_id = table.Column<Guid>(type: "uuid", nullable: false),
                branch_id = table.Column<Guid>(type: "uuid", nullable: false),
                user_id = table.Column<Guid>(type: "uuid", nullable: true),
                manager_profile_id = table.Column<Guid>(type: "uuid", nullable: true),
                employee_code = table.Column<string>(type: "character varying(32)", maxLength: 32, nullable: false),
                full_name_th = table.Column<string>(type: "character varying(160)", maxLength: 160, nullable: false),
                full_name_en = table.Column<string>(type: "character varying(160)", maxLength: 160, nullable: false),
                email = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                phone = table.Column<string>(type: "character varying(40)", maxLength: 40, nullable: false),
                department_name = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                position_title = table.Column<string>(type: "character varying(120)", maxLength: 120, nullable: false),
                work_location = table.Column<string>(type: "character varying(120)", maxLength: 120, nullable: false),
                joined_date = table.Column<DateOnly>(type: "date", nullable: false),
                employment_status = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                leave_annual_balance = table.Column<decimal>(type: "numeric(6,2)", nullable: false),
                leave_sick_balance = table.Column<decimal>(type: "numeric(6,2)", nullable: false),
                leave_personal_balance = table.Column<decimal>(type: "numeric(6,2)", nullable: false),
                welfare_medical_limit = table.Column<decimal>(type: "numeric(14,2)", nullable: false),
                welfare_medical_used = table.Column<decimal>(type: "numeric(14,2)", nullable: false),
                created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                updated_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                is_deleted = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false),
                deleted_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                tenant_id = table.Column<Guid>(type: "uuid", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_employee_profiles", x => x.id);
                table.CheckConstraint("ck_employee_profiles_status", "employment_status IN ('ACTIVE', 'PROBATION', 'ON_LEAVE', 'RESIGNED')");
                table.ForeignKey(
                    name: "FK_employee_profiles_tenants_tenant_id",
                    column: x => x.tenant_id,
                    principalTable: "tenants",
                    principalColumn: "id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "expense_claims",
            columns: table => new
            {
                id = table.Column<Guid>(type: "uuid", nullable: false),
                claim_number = table.Column<string>(type: "character varying(40)", maxLength: 40, nullable: false),
                user_id = table.Column<Guid>(type: "uuid", nullable: false),
                category = table.Column<string>(type: "character varying(24)", maxLength: 24, nullable: false),
                title = table.Column<string>(type: "character varying(160)", maxLength: 160, nullable: false),
                expense_date = table.Column<DateOnly>(type: "date", nullable: false),
                amount = table.Column<decimal>(type: "numeric(14,2)", nullable: false),
                currency_code = table.Column<string>(type: "character varying(3)", maxLength: 3, nullable: false),
                receipt_file_name = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: true),
                receipt_size_bytes = table.Column<long>(type: "bigint", nullable: true),
                note = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: true),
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
                table.PrimaryKey("PK_expense_claims", x => x.id);
                table.CheckConstraint("ck_expense_claims_status", "status IN ('PENDING', 'APPROVED', 'REJECTED', 'REIMBURSED')");
                table.ForeignKey(
                    name: "FK_expense_claims_tenants_tenant_id",
                    column: x => x.tenant_id,
                    principalTable: "tenants",
                    principalColumn: "id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "goal_items",
            columns: table => new
            {
                id = table.Column<Guid>(type: "uuid", nullable: false),
                owner_user_id = table.Column<Guid>(type: "uuid", nullable: false),
                cycle_code = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                level = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                title = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                metric_unit = table.Column<string>(type: "character varying(24)", maxLength: 24, nullable: false),
                target_value = table.Column<decimal>(type: "numeric(14,2)", nullable: false),
                current_value = table.Column<decimal>(type: "numeric(14,2)", nullable: false),
                progress_percent = table.Column<int>(type: "integer", nullable: false),
                status = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                last_check_in_note = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: true),
                last_check_in_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                updated_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                is_deleted = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false),
                deleted_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                tenant_id = table.Column<Guid>(type: "uuid", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_goal_items", x => x.id);
                table.CheckConstraint("ck_goal_items_status", "status IN ('ON_TRACK', 'AT_RISK', 'BEHIND', 'COMPLETED')");
                table.ForeignKey(
                    name: "FK_goal_items_tenants_tenant_id",
                    column: x => x.tenant_id,
                    principalTable: "tenants",
                    principalColumn: "id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "help_guide_items",
            columns: table => new
            {
                id = table.Column<Guid>(type: "uuid", nullable: false),
                module_key = table.Column<string>(type: "character varying(40)", maxLength: 40, nullable: false),
                item_type = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                title_th = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                title_en = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                body_th = table.Column<string>(type: "text", nullable: false),
                body_en = table.Column<string>(type: "text", nullable: false),
                version_tag = table.Column<string>(type: "character varying(24)", maxLength: 24, nullable: true),
                display_order = table.Column<int>(type: "integer", nullable: false),
                is_published = table.Column<bool>(type: "boolean", nullable: false, defaultValue: true),
                created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                updated_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                is_deleted = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false),
                deleted_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                tenant_id = table.Column<Guid>(type: "uuid", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_help_guide_items", x => x.id);
                table.ForeignKey(
                    name: "FK_help_guide_items_tenants_tenant_id",
                    column: x => x.tenant_id,
                    principalTable: "tenants",
                    principalColumn: "id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "knowledge_articles",
            columns: table => new
            {
                id = table.Column<Guid>(type: "uuid", nullable: false),
                slug = table.Column<string>(type: "character varying(120)", maxLength: 120, nullable: false),
                category = table.Column<string>(type: "character varying(80)", maxLength: 80, nullable: false),
                title = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                summary = table.Column<string>(type: "character varying(400)", maxLength: 400, nullable: false),
                body_markdown = table.Column<string>(type: "text", nullable: false),
                updated_by_name = table.Column<string>(type: "character varying(120)", maxLength: 120, nullable: false),
                version = table.Column<int>(type: "integer", nullable: false, defaultValue: 1),
                is_published = table.Column<bool>(type: "boolean", nullable: false, defaultValue: true),
                created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                updated_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                is_deleted = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false),
                deleted_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                tenant_id = table.Column<Guid>(type: "uuid", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_knowledge_articles", x => x.id);
                table.ForeignKey(
                    name: "FK_knowledge_articles_tenants_tenant_id",
                    column: x => x.tenant_id,
                    principalTable: "tenants",
                    principalColumn: "id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "leave_requests",
            columns: table => new
            {
                id = table.Column<Guid>(type: "uuid", nullable: false),
                user_id = table.Column<Guid>(type: "uuid", nullable: false),
                leave_type = table.Column<string>(type: "character varying(24)", maxLength: 24, nullable: false),
                start_date = table.Column<DateOnly>(type: "date", nullable: false),
                end_date = table.Column<DateOnly>(type: "date", nullable: false),
                days_count = table.Column<decimal>(type: "numeric(5,2)", nullable: false),
                reason = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: false),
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
                table.PrimaryKey("PK_leave_requests", x => x.id);
                table.CheckConstraint("ck_leave_status", "status IN ('PENDING', 'APPROVED', 'REJECTED', 'CANCELLED')");
                table.ForeignKey(
                    name: "FK_leave_requests_tenants_tenant_id",
                    column: x => x.tenant_id,
                    principalTable: "tenants",
                    principalColumn: "id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "personal_change_requests",
            columns: table => new
            {
                id = table.Column<Guid>(type: "uuid", nullable: false),
                user_id = table.Column<Guid>(type: "uuid", nullable: false),
                field_name = table.Column<string>(type: "character varying(60)", maxLength: 60, nullable: false),
                old_value = table.Column<string>(type: "character varying(300)", maxLength: 300, nullable: false),
                new_value = table.Column<string>(type: "character varying(300)", maxLength: 300, nullable: false),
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
                table.PrimaryKey("PK_personal_change_requests", x => x.id);
                table.CheckConstraint("ck_personal_change_status", "status IN ('PENDING', 'APPROVED', 'REJECTED')");
                table.ForeignKey(
                    name: "FK_personal_change_requests_tenants_tenant_id",
                    column: x => x.tenant_id,
                    principalTable: "tenants",
                    principalColumn: "id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "service_requests",
            columns: table => new
            {
                id = table.Column<Guid>(type: "uuid", nullable: false),
                request_number = table.Column<string>(type: "character varying(40)", maxLength: 40, nullable: false),
                requester_user_id = table.Column<Guid>(type: "uuid", nullable: false),
                category = table.Column<string>(type: "character varying(24)", maxLength: 24, nullable: false),
                title = table.Column<string>(type: "character varying(160)", maxLength: 160, nullable: false),
                description = table.Column<string>(type: "character varying(1000)", maxLength: 1000, nullable: false),
                priority = table.Column<string>(type: "character varying(16)", maxLength: 16, nullable: false),
                status = table.Column<string>(type: "character varying(24)", maxLength: 24, nullable: false),
                needed_date = table.Column<DateOnly>(type: "date", nullable: true),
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
                table.PrimaryKey("PK_service_requests", x => x.id);
                table.CheckConstraint("ck_service_requests_status", "status IN ('OPEN', 'IN_PROGRESS', 'WAITING_APPROVAL', 'RESOLVED', 'CLOSED', 'REJECTED')");
                table.ForeignKey(
                    name: "FK_service_requests_tenants_tenant_id",
                    column: x => x.tenant_id,
                    principalTable: "tenants",
                    principalColumn: "id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "shift_swap_requests",
            columns: table => new
            {
                id = table.Column<Guid>(type: "uuid", nullable: false),
                requester_user_id = table.Column<Guid>(type: "uuid", nullable: false),
                target_user_id = table.Column<Guid>(type: "uuid", nullable: true),
                work_date = table.Column<DateOnly>(type: "date", nullable: false),
                current_shift_code = table.Column<string>(type: "character varying(32)", maxLength: 32, nullable: false),
                requested_shift_code = table.Column<string>(type: "character varying(32)", maxLength: 32, nullable: false),
                reason = table.Column<string>(type: "character varying(400)", maxLength: 400, nullable: false),
                status = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                updated_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                is_deleted = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false),
                deleted_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                tenant_id = table.Column<Guid>(type: "uuid", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_shift_swap_requests", x => x.id);
                table.CheckConstraint("ck_shift_swap_status", "status IN ('PENDING', 'APPROVED', 'REJECTED', 'CANCELLED')");
                table.ForeignKey(
                    name: "FK_shift_swap_requests_tenants_tenant_id",
                    column: x => x.tenant_id,
                    principalTable: "tenants",
                    principalColumn: "id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "user_preferences",
            columns: table => new
            {
                id = table.Column<Guid>(type: "uuid", nullable: false),
                user_id = table.Column<Guid>(type: "uuid", nullable: false),
                theme = table.Column<string>(type: "character varying(10)", maxLength: 10, nullable: false),
                language = table.Column<string>(type: "character varying(5)", maxLength: 5, nullable: false),
                email_notifications = table.Column<bool>(type: "boolean", nullable: false),
                push_notifications = table.Column<bool>(type: "boolean", nullable: false),
                approval_alerts = table.Column<bool>(type: "boolean", nullable: false),
                weekly_digest = table.Column<bool>(type: "boolean", nullable: false),
                phone = table.Column<string>(type: "character varying(40)", maxLength: 40, nullable: true),
                emergency_contact_name = table.Column<string>(type: "character varying(120)", maxLength: 120, nullable: true),
                emergency_contact_phone = table.Column<string>(type: "character varying(40)", maxLength: 40, nullable: true),
                address_text = table.Column<string>(type: "character varying(400)", maxLength: 400, nullable: true),
                created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                updated_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                is_deleted = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false),
                deleted_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                tenant_id = table.Column<Guid>(type: "uuid", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_user_preferences", x => x.id);
                table.ForeignKey(
                    name: "FK_user_preferences_tenants_tenant_id",
                    column: x => x.tenant_id,
                    principalTable: "tenants",
                    principalColumn: "id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "vault_documents",
            columns: table => new
            {
                id = table.Column<Guid>(type: "uuid", nullable: false),
                doc_code = table.Column<string>(type: "character varying(40)", maxLength: 40, nullable: false),
                title = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                category = table.Column<string>(type: "character varying(24)", maxLength: 24, nullable: false),
                version = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                content_summary = table.Column<string>(type: "character varying(4000)", maxLength: 4000, nullable: false),
                file_name = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                requires_ack = table.Column<bool>(type: "boolean", nullable: false, defaultValue: true),
                published_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                published_by_name = table.Column<string>(type: "character varying(120)", maxLength: 120, nullable: false),
                is_active = table.Column<bool>(type: "boolean", nullable: false, defaultValue: true),
                created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                updated_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                is_deleted = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false),
                deleted_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                tenant_id = table.Column<Guid>(type: "uuid", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_vault_documents", x => x.id);
                table.ForeignKey(
                    name: "FK_vault_documents_tenants_tenant_id",
                    column: x => x.tenant_id,
                    principalTable: "tenants",
                    principalColumn: "id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "vault_document_acks",
            columns: table => new
            {
                id = table.Column<Guid>(type: "uuid", nullable: false),
                document_id = table.Column<Guid>(type: "uuid", nullable: false),
                user_id = table.Column<Guid>(type: "uuid", nullable: false),
                acknowledged_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                ip_address = table.Column<string>(type: "character varying(45)", maxLength: 45, nullable: false),
                created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                updated_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                is_deleted = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false),
                deleted_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                tenant_id = table.Column<Guid>(type: "uuid", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_vault_document_acks", x => x.id);
                table.ForeignKey(
                    name: "FK_vault_document_acks_vault_documents_document_id",
                    column: x => x.document_id,
                    principalTable: "vault_documents",
                    principalColumn: "id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateIndex(
            name: "ix_delegations_owner_active",
            table: "approval_delegations",
            columns: new[] { "tenant_id", "delegator_user_id", "is_active" });

        migrationBuilder.CreateIndex(
            name: "uq_attendance_user_date",
            table: "attendance_records",
            columns: new[] { "tenant_id", "user_id", "work_date" },
            unique: true);

        migrationBuilder.CreateIndex(
            name: "ix_employee_profiles_dept",
            table: "employee_profiles",
            columns: new[] { "tenant_id", "department_name" });

        migrationBuilder.CreateIndex(
            name: "ix_employee_profiles_user",
            table: "employee_profiles",
            columns: new[] { "tenant_id", "user_id" });

        migrationBuilder.CreateIndex(
            name: "uq_employee_profiles_code",
            table: "employee_profiles",
            columns: new[] { "tenant_id", "employee_code" },
            unique: true);

        migrationBuilder.CreateIndex(
            name: "ix_expense_claims_user_status",
            table: "expense_claims",
            columns: new[] { "tenant_id", "user_id", "status" });

        migrationBuilder.CreateIndex(
            name: "uq_expense_claims_number",
            table: "expense_claims",
            columns: new[] { "tenant_id", "claim_number" },
            unique: true);

        migrationBuilder.CreateIndex(
            name: "ix_goal_items_cycle_level",
            table: "goal_items",
            columns: new[] { "tenant_id", "cycle_code", "level" });

        migrationBuilder.CreateIndex(
            name: "ix_help_guide_module_type",
            table: "help_guide_items",
            columns: new[] { "tenant_id", "module_key", "item_type", "display_order" });

        migrationBuilder.CreateIndex(
            name: "uq_knowledge_articles_slug",
            table: "knowledge_articles",
            columns: new[] { "tenant_id", "slug" },
            unique: true);

        migrationBuilder.CreateIndex(
            name: "ix_leave_requests_status_date",
            table: "leave_requests",
            columns: new[] { "tenant_id", "status", "start_date" });

        migrationBuilder.CreateIndex(
            name: "ix_personal_changes_user_status",
            table: "personal_change_requests",
            columns: new[] { "tenant_id", "user_id", "status" });

        migrationBuilder.CreateIndex(
            name: "ix_service_requests_status_cat",
            table: "service_requests",
            columns: new[] { "tenant_id", "status", "category" });

        migrationBuilder.CreateIndex(
            name: "uq_service_requests_number",
            table: "service_requests",
            columns: new[] { "tenant_id", "request_number" },
            unique: true);

        migrationBuilder.CreateIndex(
            name: "ix_shift_swaps_user_date",
            table: "shift_swap_requests",
            columns: new[] { "tenant_id", "requester_user_id", "work_date" });

        migrationBuilder.CreateIndex(
            name: "uq_user_preferences_user",
            table: "user_preferences",
            columns: new[] { "tenant_id", "user_id" },
            unique: true);

        migrationBuilder.CreateIndex(
            name: "IX_vault_document_acks_document_id",
            table: "vault_document_acks",
            column: "document_id");

        migrationBuilder.CreateIndex(
            name: "uq_vault_acks_doc_user",
            table: "vault_document_acks",
            columns: new[] { "tenant_id", "document_id", "user_id" },
            unique: true);

        migrationBuilder.CreateIndex(
            name: "uq_vault_documents_code",
            table: "vault_documents",
            columns: new[] { "tenant_id", "doc_code" },
            unique: true);

        // Enable FORCE RLS + tenant isolation policy on all 14 Zone B Core Employee Portal tables.
        string[] coreRlsTables =
        [
            "employee_profiles",
            "attendance_records",
            "shift_swap_requests",
            "leave_requests",
            "approval_delegations",
            "service_requests",
            "expense_claims",
            "vault_documents",
            "vault_document_acks",
            "goal_items",
            "knowledge_articles",
            "user_preferences",
            "personal_change_requests",
            "help_guide_items"
        ];

        foreach (var table in coreRlsTables)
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
                    GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE
                        employee_profiles,
                        attendance_records,
                        shift_swap_requests,
                        leave_requests,
                        approval_delegations,
                        service_requests,
                        expense_claims,
                        vault_documents,
                        vault_document_acks,
                        goal_items,
                        knowledge_articles,
                        user_preferences,
                        personal_change_requests,
                        help_guide_items
                    TO app_runtime;
                END IF;
            END
            $$;
            """);
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropTable(
            name: "approval_delegations");

        migrationBuilder.DropTable(
            name: "attendance_records");

        migrationBuilder.DropTable(
            name: "employee_profiles");

        migrationBuilder.DropTable(
            name: "expense_claims");

        migrationBuilder.DropTable(
            name: "goal_items");

        migrationBuilder.DropTable(
            name: "help_guide_items");

        migrationBuilder.DropTable(
            name: "knowledge_articles");

        migrationBuilder.DropTable(
            name: "leave_requests");

        migrationBuilder.DropTable(
            name: "personal_change_requests");

        migrationBuilder.DropTable(
            name: "service_requests");

        migrationBuilder.DropTable(
            name: "shift_swap_requests");

        migrationBuilder.DropTable(
            name: "user_preferences");

        migrationBuilder.DropTable(
            name: "vault_document_acks");

        migrationBuilder.DropTable(
            name: "vault_documents");
    }
}
