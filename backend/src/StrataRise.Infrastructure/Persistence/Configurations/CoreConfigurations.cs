using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using StrataRise.Domain.Entities.Core;
using StrataRise.Domain.Entities.Tenancy;

namespace StrataRise.Infrastructure.Persistence.Configurations;

public sealed class EmployeeProfileConfiguration : IEntityTypeConfiguration<EmployeeProfile>
{
    public void Configure(EntityTypeBuilder<EmployeeProfile> builder)
    {
        builder.ToTable("employee_profiles", t =>
            t.HasCheckConstraint("ck_employee_profiles_status", "employment_status IN ('ACTIVE', 'PROBATION', 'ON_LEAVE', 'RESIGNED')"));
        builder.ConfigureTenantScopedColumns();

        builder.Property(x => x.CompanyId).HasColumnName("company_id").IsRequired();
        builder.Property(x => x.BranchId).HasColumnName("branch_id").IsRequired();
        builder.Property(x => x.UserId).HasColumnName("user_id");
        builder.Property(x => x.ManagerProfileId).HasColumnName("manager_profile_id");
        builder.Property(x => x.EmployeeCode).HasColumnName("employee_code").HasMaxLength(32).IsRequired();
        builder.Property(x => x.FullNameTh).HasColumnName("full_name_th").HasMaxLength(160).IsRequired();
        builder.Property(x => x.FullNameEn).HasColumnName("full_name_en").HasMaxLength(160).IsRequired();
        builder.Property(x => x.Email).HasColumnName("email").HasMaxLength(200).IsRequired();
        builder.Property(x => x.Phone).HasColumnName("phone").HasMaxLength(40).IsRequired();
        builder.Property(x => x.DepartmentName).HasColumnName("department_name").HasMaxLength(100).IsRequired();
        builder.Property(x => x.PositionTitle).HasColumnName("position_title").HasMaxLength(120).IsRequired();
        builder.Property(x => x.WorkLocation).HasColumnName("work_location").HasMaxLength(120).IsRequired();
        builder.Property(x => x.JoinedDate).HasColumnName("joined_date").IsRequired();
        builder.Property(x => x.EmploymentStatus).HasColumnName("employment_status").HasMaxLength(20).IsRequired();
        builder.Property(x => x.LeaveAnnualBalance).HasColumnName("leave_annual_balance").HasColumnType("numeric(6,2)").IsRequired();
        builder.Property(x => x.LeaveSickBalance).HasColumnName("leave_sick_balance").HasColumnType("numeric(6,2)").IsRequired();
        builder.Property(x => x.LeavePersonalBalance).HasColumnName("leave_personal_balance").HasColumnType("numeric(6,2)").IsRequired();
        builder.Property(x => x.WelfareMedicalLimit).HasColumnName("welfare_medical_limit").HasColumnType("numeric(14,2)").IsRequired();
        builder.Property(x => x.WelfareMedicalUsed).HasColumnName("welfare_medical_used").HasColumnType("numeric(14,2)").IsRequired();

        builder.HasIndex(x => new { x.TenantId, x.EmployeeCode }).IsUnique().HasDatabaseName("uq_employee_profiles_code");
        builder.HasIndex(x => new { x.TenantId, x.UserId }).HasDatabaseName("ix_employee_profiles_user");
        builder.HasIndex(x => new { x.TenantId, x.DepartmentName }).HasDatabaseName("ix_employee_profiles_dept");
        builder.HasOne<Tenant>().WithMany().HasForeignKey(x => x.TenantId).OnDelete(DeleteBehavior.Cascade);
    }
}

public sealed class AttendanceRecordConfiguration : IEntityTypeConfiguration<AttendanceRecord>
{
    public void Configure(EntityTypeBuilder<AttendanceRecord> builder)
    {
        builder.ToTable("attendance_records", t =>
            t.HasCheckConstraint("ck_attendance_status", "status IN ('ON_TIME', 'LATE', 'ABSENT', 'LEAVE', 'HOLIDAY')"));
        builder.ConfigureTenantScopedColumns();

        builder.Property(x => x.UserId).HasColumnName("user_id").IsRequired();
        builder.Property(x => x.WorkDate).HasColumnName("work_date").IsRequired();
        builder.Property(x => x.ClockInAt).HasColumnName("clock_in_at");
        builder.Property(x => x.ClockOutAt).HasColumnName("clock_out_at");
        builder.Property(x => x.ShiftCode).HasColumnName("shift_code").HasMaxLength(32).IsRequired();
        builder.Property(x => x.WorkMode).HasColumnName("work_mode").HasMaxLength(20).IsRequired();
        builder.Property(x => x.Status).HasColumnName("status").HasMaxLength(20).IsRequired();
        builder.Property(x => x.LateMinutes).HasColumnName("late_minutes").IsRequired();
        builder.Property(x => x.OvertimeMinutes).HasColumnName("overtime_minutes").IsRequired();
        builder.Property(x => x.Note).HasColumnName("note").HasMaxLength(300);

        builder.HasIndex(x => new { x.TenantId, x.UserId, x.WorkDate }).IsUnique().HasDatabaseName("uq_attendance_user_date");
        builder.HasOne<Tenant>().WithMany().HasForeignKey(x => x.TenantId).OnDelete(DeleteBehavior.Cascade);
    }
}

public sealed class ShiftSwapRequestConfiguration : IEntityTypeConfiguration<ShiftSwapRequest>
{
    public void Configure(EntityTypeBuilder<ShiftSwapRequest> builder)
    {
        builder.ToTable("shift_swap_requests", t =>
            t.HasCheckConstraint("ck_shift_swap_status", "status IN ('PENDING', 'APPROVED', 'REJECTED', 'CANCELLED')"));
        builder.ConfigureTenantScopedColumns();

        builder.Property(x => x.RequesterUserId).HasColumnName("requester_user_id").IsRequired();
        builder.Property(x => x.TargetUserId).HasColumnName("target_user_id");
        builder.Property(x => x.WorkDate).HasColumnName("work_date").IsRequired();
        builder.Property(x => x.CurrentShiftCode).HasColumnName("current_shift_code").HasMaxLength(32).IsRequired();
        builder.Property(x => x.RequestedShiftCode).HasColumnName("requested_shift_code").HasMaxLength(32).IsRequired();
        builder.Property(x => x.Reason).HasColumnName("reason").HasMaxLength(400).IsRequired();
        builder.Property(x => x.Status).HasColumnName("status").HasMaxLength(20).IsRequired();

        builder.HasIndex(x => new { x.TenantId, x.RequesterUserId, x.WorkDate }).HasDatabaseName("ix_shift_swaps_user_date");
        builder.HasOne<Tenant>().WithMany().HasForeignKey(x => x.TenantId).OnDelete(DeleteBehavior.Cascade);
    }
}

public sealed class LeaveRequestConfiguration : IEntityTypeConfiguration<LeaveRequest>
{
    public void Configure(EntityTypeBuilder<LeaveRequest> builder)
    {
        builder.ToTable("leave_requests", t =>
            t.HasCheckConstraint("ck_leave_status", "status IN ('PENDING', 'APPROVED', 'REJECTED', 'CANCELLED')"));
        builder.ConfigureTenantScopedColumns();

        builder.Property(x => x.UserId).HasColumnName("user_id").IsRequired();
        builder.Property(x => x.LeaveType).HasColumnName("leave_type").HasMaxLength(24).IsRequired();
        builder.Property(x => x.StartDate).HasColumnName("start_date").IsRequired();
        builder.Property(x => x.EndDate).HasColumnName("end_date").IsRequired();
        builder.Property(x => x.DaysCount).HasColumnName("days_count").HasColumnType("numeric(5,2)").IsRequired();
        builder.Property(x => x.Reason).HasColumnName("reason").HasMaxLength(500).IsRequired();
        builder.Property(x => x.Status).HasColumnName("status").HasMaxLength(20).IsRequired();
        builder.Property(x => x.ApproverUserId).HasColumnName("approver_user_id");
        builder.Property(x => x.ReviewedAt).HasColumnName("reviewed_at");
        builder.Property(x => x.ReviewComment).HasColumnName("review_comment").HasMaxLength(400);

        builder.HasIndex(x => new { x.TenantId, x.Status, x.StartDate }).HasDatabaseName("ix_leave_requests_status_date");
        builder.HasOne<Tenant>().WithMany().HasForeignKey(x => x.TenantId).OnDelete(DeleteBehavior.Cascade);
    }
}

public sealed class ApprovalDelegationConfiguration : IEntityTypeConfiguration<ApprovalDelegation>
{
    public void Configure(EntityTypeBuilder<ApprovalDelegation> builder)
    {
        builder.ToTable("approval_delegations");
        builder.ConfigureTenantScopedColumns();

        builder.Property(x => x.DelegatorUserId).HasColumnName("delegator_user_id").IsRequired();
        builder.Property(x => x.DelegateUserId).HasColumnName("delegate_user_id").IsRequired();
        builder.Property(x => x.StartDate).HasColumnName("start_date").IsRequired();
        builder.Property(x => x.EndDate).HasColumnName("end_date").IsRequired();
        builder.Property(x => x.ModuleScope).HasColumnName("module_scope").HasMaxLength(32).IsRequired();
        builder.Property(x => x.Reason).HasColumnName("reason").HasMaxLength(300).IsRequired();
        builder.Property(x => x.IsActive).HasColumnName("is_active").HasDefaultValue(true).IsRequired();

        builder.HasIndex(x => new { x.TenantId, x.DelegatorUserId, x.IsActive }).HasDatabaseName("ix_delegations_owner_active");
        builder.HasOne<Tenant>().WithMany().HasForeignKey(x => x.TenantId).OnDelete(DeleteBehavior.Cascade);
    }
}

public sealed class ServiceRequestConfiguration : IEntityTypeConfiguration<ServiceRequest>
{
    public void Configure(EntityTypeBuilder<ServiceRequest> builder)
    {
        builder.ToTable("service_requests", t =>
            t.HasCheckConstraint("ck_service_requests_status", "status IN ('OPEN', 'IN_PROGRESS', 'WAITING_APPROVAL', 'RESOLVED', 'CLOSED', 'REJECTED')"));
        builder.ConfigureTenantScopedColumns();

        builder.Property(x => x.RequestNumber).HasColumnName("request_number").HasMaxLength(40).IsRequired();
        builder.Property(x => x.RequesterUserId).HasColumnName("requester_user_id").IsRequired();
        builder.Property(x => x.Category).HasColumnName("category").HasMaxLength(24).IsRequired();
        builder.Property(x => x.Title).HasColumnName("title").HasMaxLength(160).IsRequired();
        builder.Property(x => x.Description).HasColumnName("description").HasMaxLength(1000).IsRequired();
        builder.Property(x => x.Priority).HasColumnName("priority").HasMaxLength(16).IsRequired();
        builder.Property(x => x.Status).HasColumnName("status").HasMaxLength(24).IsRequired();
        builder.Property(x => x.NeededDate).HasColumnName("needed_date");
        builder.Property(x => x.ApproverUserId).HasColumnName("approver_user_id");
        builder.Property(x => x.ReviewedAt).HasColumnName("reviewed_at");
        builder.Property(x => x.ReviewComment).HasColumnName("review_comment").HasMaxLength(400);

        builder.HasIndex(x => new { x.TenantId, x.RequestNumber }).IsUnique().HasDatabaseName("uq_service_requests_number");
        builder.HasIndex(x => new { x.TenantId, x.Status, x.Category }).HasDatabaseName("ix_service_requests_status_cat");
        builder.HasOne<Tenant>().WithMany().HasForeignKey(x => x.TenantId).OnDelete(DeleteBehavior.Cascade);
    }
}

public sealed class ExpenseClaimConfiguration : IEntityTypeConfiguration<ExpenseClaim>
{
    public void Configure(EntityTypeBuilder<ExpenseClaim> builder)
    {
        builder.ToTable("expense_claims", t =>
            t.HasCheckConstraint("ck_expense_claims_status", "status IN ('PENDING', 'APPROVED', 'REJECTED', 'REIMBURSED')"));
        builder.ConfigureTenantScopedColumns();

        builder.Property(x => x.ClaimNumber).HasColumnName("claim_number").HasMaxLength(40).IsRequired();
        builder.Property(x => x.UserId).HasColumnName("user_id").IsRequired();
        builder.Property(x => x.Category).HasColumnName("category").HasMaxLength(24).IsRequired();
        builder.Property(x => x.Title).HasColumnName("title").HasMaxLength(160).IsRequired();
        builder.Property(x => x.ExpenseDate).HasColumnName("expense_date").IsRequired();
        builder.Property(x => x.Amount).HasColumnName("amount").HasColumnType("numeric(14,2)").IsRequired();
        builder.Property(x => x.CurrencyCode).HasColumnName("currency_code").HasMaxLength(3).IsRequired();
        builder.Property(x => x.ReceiptFileName).HasColumnName("receipt_file_name").HasMaxLength(200);
        builder.Property(x => x.ReceiptSizeBytes).HasColumnName("receipt_size_bytes");
        builder.Property(x => x.Note).HasColumnName("note").HasMaxLength(500);
        builder.Property(x => x.Status).HasColumnName("status").HasMaxLength(20).IsRequired();
        builder.Property(x => x.ApproverUserId).HasColumnName("approver_user_id");
        builder.Property(x => x.ReviewedAt).HasColumnName("reviewed_at");
        builder.Property(x => x.ReviewComment).HasColumnName("review_comment").HasMaxLength(400);
        builder.Property(x => x.PartnerId).HasColumnName("partner_id");
        builder.Property(x => x.DealId).HasColumnName("deal_id");
        builder.Property(x => x.Venue).HasColumnName("venue").HasMaxLength(160);
        builder.Property(x => x.Attendees).HasColumnName("attendees").HasMaxLength(300);

        builder.HasIndex(x => new { x.TenantId, x.ClaimNumber }).IsUnique().HasDatabaseName("uq_expense_claims_number");
        builder.HasIndex(x => new { x.TenantId, x.UserId, x.Status }).HasDatabaseName("ix_expense_claims_user_status");
        builder.HasIndex(x => new { x.TenantId, x.PartnerId }).HasDatabaseName("ix_expense_claims_partner");
        builder.HasIndex(x => new { x.TenantId, x.DealId }).HasDatabaseName("ix_expense_claims_deal");
        builder.HasOne<Tenant>().WithMany().HasForeignKey(x => x.TenantId).OnDelete(DeleteBehavior.Cascade);
    }
}

public sealed class VaultDocumentConfiguration : IEntityTypeConfiguration<VaultDocument>
{
    public void Configure(EntityTypeBuilder<VaultDocument> builder)
    {
        builder.ToTable("vault_documents");
        builder.ConfigureTenantScopedColumns();

        builder.Property(x => x.DocCode).HasColumnName("doc_code").HasMaxLength(40).IsRequired();
        builder.Property(x => x.Title).HasColumnName("title").HasMaxLength(200).IsRequired();
        builder.Property(x => x.Category).HasColumnName("category").HasMaxLength(24).IsRequired();
        builder.Property(x => x.Version).HasColumnName("version").HasMaxLength(20).IsRequired();
        builder.Property(x => x.ContentSummary).HasColumnName("content_summary").HasMaxLength(4000).IsRequired();
        builder.Property(x => x.FileName).HasColumnName("file_name").HasMaxLength(200).IsRequired();
        builder.Property(x => x.RequiresAck).HasColumnName("requires_ack").HasDefaultValue(true).IsRequired();
        builder.Property(x => x.PublishedAt).HasColumnName("published_at").IsRequired();
        builder.Property(x => x.PublishedByName).HasColumnName("published_by_name").HasMaxLength(120).IsRequired();
        builder.Property(x => x.IsActive).HasColumnName("is_active").HasDefaultValue(true).IsRequired();

        builder.HasIndex(x => new { x.TenantId, x.DocCode }).IsUnique().HasDatabaseName("uq_vault_documents_code");
        builder.HasOne<Tenant>().WithMany().HasForeignKey(x => x.TenantId).OnDelete(DeleteBehavior.Cascade);
    }
}

public sealed class VaultDocumentAckConfiguration : IEntityTypeConfiguration<VaultDocumentAck>
{
    public void Configure(EntityTypeBuilder<VaultDocumentAck> builder)
    {
        builder.ToTable("vault_document_acks");
        builder.ConfigureTenantScopedColumns();

        builder.Property(x => x.DocumentId).HasColumnName("document_id").IsRequired();
        builder.Property(x => x.UserId).HasColumnName("user_id").IsRequired();
        builder.Property(x => x.AcknowledgedAt).HasColumnName("acknowledged_at").IsRequired();
        builder.Property(x => x.IpAddress).HasColumnName("ip_address").HasMaxLength(45).IsRequired();

        builder.HasIndex(x => new { x.TenantId, x.DocumentId, x.UserId }).IsUnique().HasDatabaseName("uq_vault_acks_doc_user");
        builder.HasOne<VaultDocument>().WithMany().HasForeignKey(x => x.DocumentId).OnDelete(DeleteBehavior.Cascade);
    }
}

public sealed class GoalItemConfiguration : IEntityTypeConfiguration<GoalItem>
{
    public void Configure(EntityTypeBuilder<GoalItem> builder)
    {
        builder.ToTable("goal_items", t =>
            t.HasCheckConstraint("ck_goal_items_status", "status IN ('ON_TRACK', 'AT_RISK', 'BEHIND', 'COMPLETED')"));
        builder.ConfigureTenantScopedColumns();

        builder.Property(x => x.OwnerUserId).HasColumnName("owner_user_id").IsRequired();
        builder.Property(x => x.CycleCode).HasColumnName("cycle_code").HasMaxLength(20).IsRequired();
        builder.Property(x => x.Level).HasColumnName("level").HasMaxLength(20).IsRequired();
        builder.Property(x => x.Title).HasColumnName("title").HasMaxLength(200).IsRequired();
        builder.Property(x => x.MetricUnit).HasColumnName("metric_unit").HasMaxLength(24).IsRequired();
        builder.Property(x => x.TargetValue).HasColumnName("target_value").HasColumnType("numeric(14,2)").IsRequired();
        builder.Property(x => x.CurrentValue).HasColumnName("current_value").HasColumnType("numeric(14,2)").IsRequired();
        builder.Property(x => x.ProgressPercent).HasColumnName("progress_percent").IsRequired();
        builder.Property(x => x.Status).HasColumnName("status").HasMaxLength(20).IsRequired();
        builder.Property(x => x.LastCheckInNote).HasColumnName("last_check_in_note").HasMaxLength(500);
        builder.Property(x => x.LastCheckInAt).HasColumnName("last_check_in_at");

        builder.HasIndex(x => new { x.TenantId, x.CycleCode, x.Level }).HasDatabaseName("ix_goal_items_cycle_level");
        builder.HasOne<Tenant>().WithMany().HasForeignKey(x => x.TenantId).OnDelete(DeleteBehavior.Cascade);
    }
}

public sealed class KnowledgeArticleConfiguration : IEntityTypeConfiguration<KnowledgeArticle>
{
    public void Configure(EntityTypeBuilder<KnowledgeArticle> builder)
    {
        builder.ToTable("knowledge_articles");
        builder.ConfigureTenantScopedColumns();

        builder.Property(x => x.Slug).HasColumnName("slug").HasMaxLength(120).IsRequired();
        builder.Property(x => x.Category).HasColumnName("category").HasMaxLength(80).IsRequired();
        builder.Property(x => x.Title).HasColumnName("title").HasMaxLength(200).IsRequired();
        builder.Property(x => x.Summary).HasColumnName("summary").HasMaxLength(400).IsRequired();
        builder.Property(x => x.BodyMarkdown).HasColumnName("body_markdown").HasColumnType("text").IsRequired();
        builder.Property(x => x.UpdatedByName).HasColumnName("updated_by_name").HasMaxLength(120).IsRequired();
        builder.Property(x => x.Version).HasColumnName("version").HasDefaultValue(1).IsRequired();
        builder.Property(x => x.IsPublished).HasColumnName("is_published").HasDefaultValue(true).IsRequired();

        builder.HasIndex(x => new { x.TenantId, x.Slug }).IsUnique().HasDatabaseName("uq_knowledge_articles_slug");
        builder.HasOne<Tenant>().WithMany().HasForeignKey(x => x.TenantId).OnDelete(DeleteBehavior.Cascade);
    }
}

public sealed class UserPreferenceConfiguration : IEntityTypeConfiguration<UserPreference>
{
    public void Configure(EntityTypeBuilder<UserPreference> builder)
    {
        builder.ToTable("user_preferences");
        builder.ConfigureTenantScopedColumns();

        builder.Property(x => x.UserId).HasColumnName("user_id").IsRequired();
        builder.Property(x => x.Theme).HasColumnName("theme").HasMaxLength(10).IsRequired();
        builder.Property(x => x.Language).HasColumnName("language").HasMaxLength(5).IsRequired();
        builder.Property(x => x.EmailNotifications).HasColumnName("email_notifications").IsRequired();
        builder.Property(x => x.PushNotifications).HasColumnName("push_notifications").IsRequired();
        builder.Property(x => x.ApprovalAlerts).HasColumnName("approval_alerts").IsRequired();
        builder.Property(x => x.WeeklyDigest).HasColumnName("weekly_digest").IsRequired();
        builder.Property(x => x.Phone).HasColumnName("phone").HasMaxLength(40);
        builder.Property(x => x.EmergencyContactName).HasColumnName("emergency_contact_name").HasMaxLength(120);
        builder.Property(x => x.EmergencyContactPhone).HasColumnName("emergency_contact_phone").HasMaxLength(40);
        builder.Property(x => x.AddressText).HasColumnName("address_text").HasMaxLength(400);

        builder.HasIndex(x => new { x.TenantId, x.UserId }).IsUnique().HasDatabaseName("uq_user_preferences_user");
        builder.HasOne<Tenant>().WithMany().HasForeignKey(x => x.TenantId).OnDelete(DeleteBehavior.Cascade);
    }
}

public sealed class PersonalChangeRequestConfiguration : IEntityTypeConfiguration<PersonalChangeRequest>
{
    public void Configure(EntityTypeBuilder<PersonalChangeRequest> builder)
    {
        builder.ToTable("personal_change_requests", t =>
            t.HasCheckConstraint("ck_personal_change_status", "status IN ('PENDING', 'APPROVED', 'REJECTED')"));
        builder.ConfigureTenantScopedColumns();

        builder.Property(x => x.UserId).HasColumnName("user_id").IsRequired();
        builder.Property(x => x.FieldName).HasColumnName("field_name").HasMaxLength(60).IsRequired();
        builder.Property(x => x.OldValue).HasColumnName("old_value").HasMaxLength(300).IsRequired();
        builder.Property(x => x.NewValue).HasColumnName("new_value").HasMaxLength(300).IsRequired();
        builder.Property(x => x.Reason).HasColumnName("reason").HasMaxLength(400).IsRequired();
        builder.Property(x => x.Status).HasColumnName("status").HasMaxLength(20).IsRequired();
        builder.Property(x => x.ApproverUserId).HasColumnName("approver_user_id");
        builder.Property(x => x.ReviewedAt).HasColumnName("reviewed_at");
        builder.Property(x => x.ReviewComment).HasColumnName("review_comment").HasMaxLength(400);

        builder.HasIndex(x => new { x.TenantId, x.UserId, x.Status }).HasDatabaseName("ix_personal_changes_user_status");
        builder.HasOne<Tenant>().WithMany().HasForeignKey(x => x.TenantId).OnDelete(DeleteBehavior.Cascade);
    }
}

public sealed class HelpGuideItemConfiguration : IEntityTypeConfiguration<HelpGuideItem>
{
    public void Configure(EntityTypeBuilder<HelpGuideItem> builder)
    {
        builder.ToTable("help_guide_items");
        builder.ConfigureTenantScopedColumns();

        builder.Property(x => x.ModuleKey).HasColumnName("module_key").HasMaxLength(40).IsRequired();
        builder.Property(x => x.ItemType).HasColumnName("item_type").HasMaxLength(20).IsRequired();
        builder.Property(x => x.TitleTh).HasColumnName("title_th").HasMaxLength(200).IsRequired();
        builder.Property(x => x.TitleEn).HasColumnName("title_en").HasMaxLength(200).IsRequired();
        builder.Property(x => x.BodyTh).HasColumnName("body_th").HasColumnType("text").IsRequired();
        builder.Property(x => x.BodyEn).HasColumnName("body_en").HasColumnType("text").IsRequired();
        builder.Property(x => x.VersionTag).HasColumnName("version_tag").HasMaxLength(24);
        builder.Property(x => x.DisplayOrder).HasColumnName("display_order").IsRequired();
        builder.Property(x => x.IsPublished).HasColumnName("is_published").HasDefaultValue(true).IsRequired();

        builder.HasIndex(x => new { x.TenantId, x.ModuleKey, x.ItemType, x.DisplayOrder }).HasDatabaseName("ix_help_guide_module_type");
        builder.HasOne<Tenant>().WithMany().HasForeignKey(x => x.TenantId).OnDelete(DeleteBehavior.Cascade);
    }
}

public sealed class OvertimeRequestConfiguration : IEntityTypeConfiguration<OvertimeRequest>
{
    public void Configure(EntityTypeBuilder<OvertimeRequest> builder)
    {
        builder.ToTable("overtime_requests", t =>
            t.HasCheckConstraint("ck_overtime_requests_status", "status IN ('PENDING', 'APPROVED', 'REJECTED', 'CANCELLED')"));
        builder.ConfigureTenantScopedColumns();

        builder.Property(x => x.RequestNumber).HasColumnName("request_number").HasMaxLength(40).IsRequired();
        builder.Property(x => x.UserId).HasColumnName("user_id").IsRequired();
        builder.Property(x => x.WorkDate).HasColumnName("work_date").IsRequired();
        builder.Property(x => x.StartTime).HasColumnName("start_time").HasMaxLength(10).IsRequired();
        builder.Property(x => x.EndTime).HasColumnName("end_time").HasMaxLength(10).IsRequired();
        builder.Property(x => x.Hours).HasColumnName("hours").HasColumnType("numeric(5,2)").IsRequired();
        builder.Property(x => x.Reason).HasColumnName("reason").HasMaxLength(400).IsRequired();
        builder.Property(x => x.Status).HasColumnName("status").HasMaxLength(20).IsRequired();
        builder.Property(x => x.ApproverUserId).HasColumnName("approver_user_id");
        builder.Property(x => x.ReviewedAt).HasColumnName("reviewed_at");
        builder.Property(x => x.ReviewComment).HasColumnName("review_comment").HasMaxLength(400);

        builder.HasIndex(x => new { x.TenantId, x.RequestNumber }).IsUnique().HasDatabaseName("uq_overtime_requests_number");
        builder.HasIndex(x => new { x.TenantId, x.UserId, x.WorkDate }).HasDatabaseName("ix_overtime_requests_user_date");
        builder.HasOne<Tenant>().WithMany().HasForeignKey(x => x.TenantId).OnDelete(DeleteBehavior.Cascade);
    }
}

public sealed class EmployeePayslipConfiguration : IEntityTypeConfiguration<EmployeePayslip>
{
    public void Configure(EntityTypeBuilder<EmployeePayslip> builder)
    {
        builder.ToTable("employee_payslips");
        builder.ConfigureTenantScopedColumns();

        builder.Property(x => x.UserId).HasColumnName("user_id").IsRequired();
        builder.Property(x => x.PeriodCode).HasColumnName("period_code").HasMaxLength(20).IsRequired();
        builder.Property(x => x.PayDate).HasColumnName("pay_date").IsRequired();
        builder.Property(x => x.BaseSalary).HasColumnName("base_salary").HasColumnType("numeric(14,2)").IsRequired();
        builder.Property(x => x.OvertimePay).HasColumnName("overtime_pay").HasColumnType("numeric(14,2)").IsRequired();
        builder.Property(x => x.AllowancePay).HasColumnName("allowance_pay").HasColumnType("numeric(14,2)").IsRequired();
        builder.Property(x => x.GrossIncome).HasColumnName("gross_income").HasColumnType("numeric(14,2)").IsRequired();
        builder.Property(x => x.TaxDeduction).HasColumnName("tax_deduction").HasColumnType("numeric(14,2)").IsRequired();
        builder.Property(x => x.SocialSecurityDeduction).HasColumnName("social_security_deduction").HasColumnType("numeric(14,2)").IsRequired();
        builder.Property(x => x.ProvidentFundDeduction).HasColumnName("provident_fund_deduction").HasColumnType("numeric(14,2)").IsRequired();
        builder.Property(x => x.TotalDeductions).HasColumnName("total_deductions").HasColumnType("numeric(14,2)").IsRequired();
        builder.Property(x => x.NetPay).HasColumnName("net_pay").HasColumnType("numeric(14,2)").IsRequired();
        builder.Property(x => x.IsLocked).HasColumnName("is_locked").HasDefaultValue(true).IsRequired();

        builder.HasIndex(x => new { x.TenantId, x.UserId, x.PeriodCode }).IsUnique().HasDatabaseName("uq_employee_payslips_user_period");
        builder.HasOne<Tenant>().WithMany().HasForeignKey(x => x.TenantId).OnDelete(DeleteBehavior.Cascade);
    }
}

public sealed class ServiceResourceItemConfiguration : IEntityTypeConfiguration<ServiceResourceItem>
{
    public void Configure(EntityTypeBuilder<ServiceResourceItem> builder)
    {
        builder.ToTable("service_resource_items");
        builder.ConfigureTenantScopedColumns();

        builder.Property(x => x.Category).HasColumnName("category").HasMaxLength(30).IsRequired();
        builder.Property(x => x.Code).HasColumnName("code").HasMaxLength(40).IsRequired();
        builder.Property(x => x.Name).HasColumnName("name").HasMaxLength(160).IsRequired();
        builder.Property(x => x.Description).HasColumnName("description").HasMaxLength(400).IsRequired();
        builder.Property(x => x.QuantityTotal).HasColumnName("quantity_total").HasDefaultValue(1).IsRequired();
        builder.Property(x => x.IsActive).HasColumnName("is_active").HasDefaultValue(true).IsRequired();

        builder.HasIndex(x => new { x.TenantId, x.Code }).IsUnique().HasDatabaseName("uq_service_resource_items_code");
        builder.HasIndex(x => new { x.TenantId, x.Category, x.IsActive }).HasDatabaseName("ix_service_resource_items_category");
        builder.HasOne<Tenant>().WithMany().HasForeignKey(x => x.TenantId).OnDelete(DeleteBehavior.Cascade);
    }
}
