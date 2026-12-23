using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using StrataRise.Domain.Entities.Hrm;
using StrataRise.Domain.Entities.Tenancy;

namespace StrataRise.Infrastructure.Persistence.Configurations;

internal sealed class HrmPositionConfiguration : IEntityTypeConfiguration<HrmPosition>
{
    public void Configure(EntityTypeBuilder<HrmPosition> builder)
    {
        builder.ToTable("hrm_positions");
        builder.ConfigureTenantScopedColumns();
        builder.Property(x => x.DepartmentName).HasColumnName("department_name").HasMaxLength(120).IsRequired();
        builder.Property(x => x.PositionCode).HasColumnName("position_code").HasMaxLength(40).IsRequired();
        builder.Property(x => x.TitleTh).HasColumnName("title_th").HasMaxLength(160).IsRequired();
        builder.Property(x => x.TitleEn).HasColumnName("title_en").HasMaxLength(160).IsRequired();
        builder.Property(x => x.GradeLevel).HasColumnName("grade_level").HasMaxLength(20).IsRequired();
        builder.Property(x => x.BudgetedHeadcount).HasColumnName("budgeted_headcount").IsRequired();
        builder.Property(x => x.FilledHeadcount).HasColumnName("filled_headcount").IsRequired();
        builder.Property(x => x.SalaryMin).HasColumnName("salary_min").HasPrecision(14, 2).IsRequired();
        builder.Property(x => x.SalaryMax).HasColumnName("salary_max").HasPrecision(14, 2).IsRequired();
        builder.Property(x => x.IsActive).HasColumnName("is_active").HasDefaultValue(true).IsRequired();
        builder.HasOne<Tenant>().WithMany().HasForeignKey(x => x.TenantId).OnDelete(DeleteBehavior.Cascade);
        builder.HasIndex(x => new { x.TenantId, x.PositionCode }).HasDatabaseName("uq_hrm_positions_code").IsUnique();
    }
}

internal sealed class HrmContingentWorkerConfiguration : IEntityTypeConfiguration<HrmContingentWorker>
{
    public void Configure(EntityTypeBuilder<HrmContingentWorker> builder)
    {
        builder.ToTable("hrm_contingent_workers");
        builder.ConfigureTenantScopedColumns();
        builder.Property(x => x.WorkerCode).HasColumnName("worker_code").HasMaxLength(40).IsRequired();
        builder.Property(x => x.FullName).HasColumnName("full_name").HasMaxLength(160).IsRequired();
        builder.Property(x => x.AgencyName).HasColumnName("agency_name").HasMaxLength(160).IsRequired();
        builder.Property(x => x.ContractType).HasColumnName("contract_type").HasMaxLength(40).IsRequired();
        builder.Property(x => x.DepartmentName).HasColumnName("department_name").HasMaxLength(120).IsRequired();
        builder.Property(x => x.DailyRate).HasColumnName("daily_rate").HasPrecision(14, 2).IsRequired();
        builder.Property(x => x.StartDate).HasColumnName("start_date").IsRequired();
        builder.Property(x => x.EndDate).HasColumnName("end_date");
        builder.Property(x => x.Status).HasColumnName("status").HasMaxLength(30).IsRequired();
        builder.HasOne<Tenant>().WithMany().HasForeignKey(x => x.TenantId).OnDelete(DeleteBehavior.Cascade);
        builder.HasIndex(x => new { x.TenantId, x.WorkerCode }).HasDatabaseName("uq_hrm_contingent_code").IsUnique();
    }
}

internal sealed class HrmShiftAssignmentConfiguration : IEntityTypeConfiguration<HrmShiftAssignment>
{
    public void Configure(EntityTypeBuilder<HrmShiftAssignment> builder)
    {
        builder.ToTable("hrm_shift_assignments");
        builder.ConfigureTenantScopedColumns();
        builder.Property(x => x.EmployeeProfileId).HasColumnName("employee_profile_id");
        builder.Property(x => x.EmployeeName).HasColumnName("employee_name").HasMaxLength(160).IsRequired();
        builder.Property(x => x.DepartmentName).HasColumnName("department_name").HasMaxLength(120).IsRequired();
        builder.Property(x => x.WorkDate).HasColumnName("work_date").IsRequired();
        builder.Property(x => x.ShiftCode).HasColumnName("shift_code").HasMaxLength(30).IsRequired();
        builder.Property(x => x.ShiftName).HasColumnName("shift_name").HasMaxLength(100).IsRequired();
        builder.Property(x => x.StartTime).HasColumnName("start_time").HasMaxLength(10).IsRequired();
        builder.Property(x => x.EndTime).HasColumnName("end_time").HasMaxLength(10).IsRequired();
        builder.Property(x => x.Status).HasColumnName("status").HasMaxLength(30).IsRequired();
        builder.HasOne<Tenant>().WithMany().HasForeignKey(x => x.TenantId).OnDelete(DeleteBehavior.Cascade);
        builder.HasIndex(x => new { x.TenantId, x.WorkDate }).HasDatabaseName("ix_hrm_shift_work_date");
    }
}

internal sealed class HrmPayrollRunConfiguration : IEntityTypeConfiguration<HrmPayrollRun>
{
    public void Configure(EntityTypeBuilder<HrmPayrollRun> builder)
    {
        builder.ToTable("hrm_payroll_runs");
        builder.ConfigureTenantScopedColumns();
        builder.Property(x => x.PeriodCode).HasColumnName("period_code").HasMaxLength(20).IsRequired();
        builder.Property(x => x.PayDate).HasColumnName("pay_date").IsRequired();
        builder.Property(x => x.EmployeeCount).HasColumnName("employee_count").IsRequired();
        builder.Property(x => x.GrossTotal).HasColumnName("gross_total").HasPrecision(16, 2).IsRequired();
        builder.Property(x => x.SocialSecurityTotal).HasColumnName("social_security_total").HasPrecision(16, 2).IsRequired();
        builder.Property(x => x.TaxPnd1Total).HasColumnName("tax_pnd1_total").HasPrecision(16, 2).IsRequired();
        builder.Property(x => x.PvdTotal).HasColumnName("pvd_total").HasPrecision(16, 2).IsRequired();
        builder.Property(x => x.LoanDeductionTotal).HasColumnName("loan_deduction_total").HasPrecision(16, 2).IsRequired();
        builder.Property(x => x.NetTotal).HasColumnName("net_total").HasPrecision(16, 2).IsRequired();
        builder.Property(x => x.Status).HasColumnName("status").HasMaxLength(30).IsRequired();
        builder.HasOne<Tenant>().WithMany().HasForeignKey(x => x.TenantId).OnDelete(DeleteBehavior.Cascade);
        builder.HasIndex(x => new { x.TenantId, x.PeriodCode }).HasDatabaseName("uq_hrm_payroll_period").IsUnique();
    }
}

internal sealed class HrmEmployeeLoanConfiguration : IEntityTypeConfiguration<HrmEmployeeLoan>
{
    public void Configure(EntityTypeBuilder<HrmEmployeeLoan> builder)
    {
        builder.ToTable("hrm_employee_loans");
        builder.ConfigureTenantScopedColumns();
        builder.Property(x => x.EmployeeProfileId).HasColumnName("employee_profile_id");
        builder.Property(x => x.EmployeeName).HasColumnName("employee_name").HasMaxLength(160).IsRequired();
        builder.Property(x => x.LoanCode).HasColumnName("loan_code").HasMaxLength(40).IsRequired();
        builder.Property(x => x.LoanType).HasColumnName("loan_type").HasMaxLength(40).IsRequired();
        builder.Property(x => x.PrincipalAmount).HasColumnName("principal_amount").HasPrecision(14, 2).IsRequired();
        builder.Property(x => x.RemainingBalance).HasColumnName("remaining_balance").HasPrecision(14, 2).IsRequired();
        builder.Property(x => x.MonthlyInstallment).HasColumnName("monthly_installment").HasPrecision(14, 2).IsRequired();
        builder.Property(x => x.Status).HasColumnName("status").HasMaxLength(30).IsRequired();
        builder.HasOne<Tenant>().WithMany().HasForeignKey(x => x.TenantId).OnDelete(DeleteBehavior.Cascade);
        builder.HasIndex(x => new { x.TenantId, x.LoanCode }).HasDatabaseName("uq_hrm_loan_code").IsUnique();
    }
}

internal sealed class HrmJobOpeningConfiguration : IEntityTypeConfiguration<HrmJobOpening>
{
    public void Configure(EntityTypeBuilder<HrmJobOpening> builder)
    {
        builder.ToTable("hrm_job_openings");
        builder.ConfigureTenantScopedColumns();
        builder.Property(x => x.OpeningCode).HasColumnName("opening_code").HasMaxLength(40).IsRequired();
        builder.Property(x => x.Title).HasColumnName("title").HasMaxLength(160).IsRequired();
        builder.Property(x => x.DepartmentName).HasColumnName("department_name").HasMaxLength(120).IsRequired();
        builder.Property(x => x.Headcount).HasColumnName("headcount").IsRequired();
        builder.Property(x => x.Status).HasColumnName("status").HasMaxLength(30).IsRequired();
        builder.HasOne<Tenant>().WithMany().HasForeignKey(x => x.TenantId).OnDelete(DeleteBehavior.Cascade);
        builder.HasIndex(x => new { x.TenantId, x.OpeningCode }).HasDatabaseName("uq_hrm_job_opening_code").IsUnique();
    }
}

internal sealed class HrmCandidateConfiguration : IEntityTypeConfiguration<HrmCandidate>
{
    public void Configure(EntityTypeBuilder<HrmCandidate> builder)
    {
        builder.ToTable("hrm_candidates");
        builder.ConfigureTenantScopedColumns();
        builder.Property(x => x.JobOpeningId).HasColumnName("job_opening_id").IsRequired();
        builder.Property(x => x.FullName).HasColumnName("full_name").HasMaxLength(160).IsRequired();
        builder.Property(x => x.Email).HasColumnName("email").HasMaxLength(180).IsRequired();
        builder.Property(x => x.Stage).HasColumnName("stage").HasMaxLength(30).IsRequired();
        builder.Property(x => x.Score).HasColumnName("score").IsRequired();
        builder.Property(x => x.Notes).HasColumnName("notes").HasMaxLength(600).IsRequired();
        builder.HasOne<Tenant>().WithMany().HasForeignKey(x => x.TenantId).OnDelete(DeleteBehavior.Cascade);
        builder.HasOne<HrmJobOpening>().WithMany().HasForeignKey(x => x.JobOpeningId).OnDelete(DeleteBehavior.Cascade);
        builder.HasIndex(x => new { x.TenantId, x.Stage }).HasDatabaseName("ix_hrm_candidates_stage");
    }
}

internal sealed class HrmOnboardingTaskConfiguration : IEntityTypeConfiguration<HrmOnboardingTask>
{
    public void Configure(EntityTypeBuilder<HrmOnboardingTask> builder)
    {
        builder.ToTable("hrm_onboarding_tasks");
        builder.ConfigureTenantScopedColumns();
        builder.Property(x => x.EmployeeName).HasColumnName("employee_name").HasMaxLength(160).IsRequired();
        builder.Property(x => x.FlowType).HasColumnName("flow_type").HasMaxLength(30).IsRequired();
        builder.Property(x => x.TaskTitle).HasColumnName("task_title").HasMaxLength(200).IsRequired();
        builder.Property(x => x.OwnerRole).HasColumnName("owner_role").HasMaxLength(40).IsRequired();
        builder.Property(x => x.DueDate).HasColumnName("due_date").IsRequired();
        builder.Property(x => x.IsCompleted).HasColumnName("is_completed").HasDefaultValue(false).IsRequired();
        builder.HasOne<Tenant>().WithMany().HasForeignKey(x => x.TenantId).OnDelete(DeleteBehavior.Cascade);
        builder.HasIndex(x => new { x.TenantId, x.FlowType }).HasDatabaseName("ix_hrm_onboarding_flow");
    }
}

internal sealed class HrmTrainingCourseConfiguration : IEntityTypeConfiguration<HrmTrainingCourse>
{
    public void Configure(EntityTypeBuilder<HrmTrainingCourse> builder)
    {
        builder.ToTable("hrm_training_courses");
        builder.ConfigureTenantScopedColumns();
        builder.Property(x => x.CourseCode).HasColumnName("course_code").HasMaxLength(40).IsRequired();
        builder.Property(x => x.Title).HasColumnName("title").HasMaxLength(200).IsRequired();
        builder.Property(x => x.Category).HasColumnName("category").HasMaxLength(60).IsRequired();
        builder.Property(x => x.Hours).HasColumnName("hours").HasPrecision(6, 2).IsRequired();
        builder.Property(x => x.EnrolledCount).HasColumnName("enrolled_count").IsRequired();
        builder.Property(x => x.CompletionRate).HasColumnName("completion_rate").HasPrecision(5, 2).IsRequired();
        builder.Property(x => x.Status).HasColumnName("status").HasMaxLength(30).IsRequired();
        builder.HasOne<Tenant>().WithMany().HasForeignKey(x => x.TenantId).OnDelete(DeleteBehavior.Cascade);
        builder.HasIndex(x => new { x.TenantId, x.CourseCode }).HasDatabaseName("uq_hrm_course_code").IsUnique();
    }
}

internal sealed class HrmEngagementSurveyConfiguration : IEntityTypeConfiguration<HrmEngagementSurvey>
{
    public void Configure(EntityTypeBuilder<HrmEngagementSurvey> builder)
    {
        builder.ToTable("hrm_engagement_surveys");
        builder.ConfigureTenantScopedColumns();
        builder.Property(x => x.SurveyCode).HasColumnName("survey_code").HasMaxLength(40).IsRequired();
        builder.Property(x => x.Title).HasColumnName("title").HasMaxLength(200).IsRequired();
        builder.Property(x => x.PeriodCode).HasColumnName("period_code").HasMaxLength(30).IsRequired();
        builder.Property(x => x.ResponseCount).HasColumnName("response_count").IsRequired();
        builder.Property(x => x.AverageScore).HasColumnName("average_score").HasPrecision(4, 2).IsRequired();
        builder.Property(x => x.Status).HasColumnName("status").HasMaxLength(30).IsRequired();
        builder.HasOne<Tenant>().WithMany().HasForeignKey(x => x.TenantId).OnDelete(DeleteBehavior.Cascade);
        builder.HasIndex(x => new { x.TenantId, x.SurveyCode }).HasDatabaseName("uq_hrm_survey_code").IsUnique();
    }
}

internal sealed class HrmComplianceRecordConfiguration : IEntityTypeConfiguration<HrmComplianceRecord>
{
    public void Configure(EntityTypeBuilder<HrmComplianceRecord> builder)
    {
        builder.ToTable("hrm_compliance_records");
        builder.ConfigureTenantScopedColumns();
        builder.Property(x => x.RecordType).HasColumnName("record_type").HasMaxLength(30).IsRequired();
        builder.Property(x => x.ReferenceCode).HasColumnName("reference_code").HasMaxLength(40).IsRequired();
        builder.Property(x => x.Title).HasColumnName("title").HasMaxLength(200).IsRequired();
        builder.Property(x => x.SubjectName).HasColumnName("subject_name").HasMaxLength(160).IsRequired();
        builder.Property(x => x.Severity).HasColumnName("severity").HasMaxLength(20).IsRequired();
        builder.Property(x => x.Status).HasColumnName("status").HasMaxLength(30).IsRequired();
        builder.Property(x => x.EffectiveDate).HasColumnName("effective_date").IsRequired();
        builder.Property(x => x.Notes).HasColumnName("notes").HasMaxLength(600).IsRequired();
        builder.HasOne<Tenant>().WithMany().HasForeignKey(x => x.TenantId).OnDelete(DeleteBehavior.Cascade);
        builder.HasIndex(x => new { x.TenantId, x.ReferenceCode }).HasDatabaseName("uq_hrm_compliance_ref").IsUnique();
    }
}

internal sealed class HrmKpiCycleConfiguration : IEntityTypeConfiguration<HrmKpiCycle>
{
    public void Configure(EntityTypeBuilder<HrmKpiCycle> builder)
    {
        builder.ToTable("hrm_kpi_cycles");
        builder.ConfigureTenantScopedColumns();
        builder.Property(x => x.CycleCode).HasColumnName("cycle_code").HasMaxLength(40).IsRequired();
        builder.Property(x => x.Title).HasColumnName("title").HasMaxLength(200).IsRequired();
        builder.Property(x => x.Description).HasColumnName("description").HasMaxLength(600).IsRequired();
        builder.Property(x => x.StartDate).HasColumnName("start_date").IsRequired();
        builder.Property(x => x.EndDate).HasColumnName("end_date").IsRequired();
        builder.Property(x => x.Status).HasColumnName("status").HasMaxLength(30).IsRequired();
        builder.Property(x => x.EvaluationMode).HasColumnName("evaluation_mode").HasMaxLength(30).IsRequired();
        builder.Property(x => x.TargetDepartment).HasColumnName("target_department").HasMaxLength(120).IsRequired();
        builder.HasOne<Tenant>().WithMany().HasForeignKey(x => x.TenantId).OnDelete(DeleteBehavior.Cascade);
        builder.HasIndex(x => new { x.TenantId, x.CycleCode }).HasDatabaseName("uq_hrm_kpi_cycle_code").IsUnique();
        builder.HasIndex(x => new { x.TenantId, x.Status, x.StartDate, x.EndDate }).HasDatabaseName("ix_hrm_kpi_cycles_window");
    }
}

internal sealed class HrmKpiCriterionConfiguration : IEntityTypeConfiguration<HrmKpiCriterion>
{
    public void Configure(EntityTypeBuilder<HrmKpiCriterion> builder)
    {
        builder.ToTable("hrm_kpi_criteria");
        builder.ConfigureTenantScopedColumns();
        builder.Property(x => x.CycleId).HasColumnName("cycle_id").IsRequired();
        builder.Property(x => x.Title).HasColumnName("title").HasMaxLength(200).IsRequired();
        builder.Property(x => x.Description).HasColumnName("description").HasMaxLength(600).IsRequired();
        builder.Property(x => x.WeightPercent).HasColumnName("weight_percent").HasPrecision(5, 2).IsRequired();
        builder.Property(x => x.MaxScore).HasColumnName("max_score").HasPrecision(5, 2).IsRequired();
        builder.Property(x => x.SortOrder).HasColumnName("sort_order").IsRequired();
        builder.HasOne<Tenant>().WithMany().HasForeignKey(x => x.TenantId).OnDelete(DeleteBehavior.Cascade);
        builder.HasOne<HrmKpiCycle>().WithMany().HasForeignKey(x => x.CycleId).OnDelete(DeleteBehavior.Cascade);
        builder.HasIndex(x => new { x.TenantId, x.CycleId, x.SortOrder }).HasDatabaseName("ix_hrm_kpi_criteria_cycle");
    }
}

internal sealed class HrmKpiSubmissionConfiguration : IEntityTypeConfiguration<HrmKpiSubmission>
{
    public void Configure(EntityTypeBuilder<HrmKpiSubmission> builder)
    {
        builder.ToTable("hrm_kpi_submissions");
        builder.ConfigureTenantScopedColumns();
        builder.Property(x => x.CycleId).HasColumnName("cycle_id").IsRequired();
        builder.Property(x => x.CriterionId).HasColumnName("criterion_id").IsRequired();
        builder.Property(x => x.EvaluatorUserId).HasColumnName("evaluator_user_id");
        builder.Property(x => x.EvaluatorName).HasColumnName("evaluator_name").HasMaxLength(160).IsRequired();
        builder.Property(x => x.EvaluateeEmployeeId).HasColumnName("evaluatee_employee_id");
        builder.Property(x => x.EvaluateeName).HasColumnName("evaluatee_name").HasMaxLength(160).IsRequired();
        builder.Property(x => x.RelationType).HasColumnName("relation_type").HasMaxLength(20).IsRequired();
        builder.Property(x => x.Score).HasColumnName("score").HasPrecision(5, 2).IsRequired();
        builder.Property(x => x.Comment).HasColumnName("comment").HasMaxLength(600).IsRequired();
        builder.Property(x => x.SubmittedAt).HasColumnName("submitted_at").IsRequired();
        builder.HasOne<Tenant>().WithMany().HasForeignKey(x => x.TenantId).OnDelete(DeleteBehavior.Cascade);
        builder.HasOne<HrmKpiCycle>().WithMany().HasForeignKey(x => x.CycleId).OnDelete(DeleteBehavior.Cascade);
        builder.HasOne<HrmKpiCriterion>().WithMany().HasForeignKey(x => x.CriterionId).OnDelete(DeleteBehavior.Cascade);
        builder.HasIndex(x => new { x.TenantId, x.CycleId, x.CriterionId }).HasDatabaseName("ix_hrm_kpi_submissions_cycle");
    }
}

internal sealed class HrmCalendarEventConfiguration : IEntityTypeConfiguration<HrmCalendarEvent>
{
    public void Configure(EntityTypeBuilder<HrmCalendarEvent> builder)
    {
        builder.ToTable("hrm_calendar_events");
        builder.ConfigureTenantScopedColumns();
        builder.Property(x => x.EventCode).HasColumnName("event_code").HasMaxLength(40);
        builder.Property(x => x.Title).HasColumnName("title").HasMaxLength(200).IsRequired();
        builder.Property(x => x.EventType).HasColumnName("event_type").HasMaxLength(30).IsRequired();
        builder.Property(x => x.Scope).HasColumnName("scope").HasMaxLength(20).IsRequired();
        builder.Property(x => x.Visibility).HasColumnName("visibility").HasMaxLength(20).IsRequired();
        builder.Property(x => x.OwnerUserId).HasColumnName("owner_user_id");
        builder.Property(x => x.OwnerName).HasColumnName("owner_name").HasMaxLength(160).IsRequired();
        builder.Property(x => x.DepartmentName).HasColumnName("department_name").HasMaxLength(120).IsRequired();
        builder.Property(x => x.StartDate).HasColumnName("start_date").IsRequired();
        builder.Property(x => x.EndDate).HasColumnName("end_date").IsRequired();
        builder.Property(x => x.IsAllDay).HasColumnName("is_all_day").HasDefaultValue(true).IsRequired();
        builder.Property(x => x.Notes).HasColumnName("notes").HasMaxLength(600).IsRequired();
        builder.HasOne<Tenant>().WithMany().HasForeignKey(x => x.TenantId).OnDelete(DeleteBehavior.Cascade);
        builder.HasIndex(x => new { x.TenantId, x.Scope, x.StartDate, x.EndDate }).HasDatabaseName("ix_hrm_calendar_events_range");
    }
}

internal sealed class HrmBenefitItemConfiguration : IEntityTypeConfiguration<HrmBenefitItem>
{
    public void Configure(EntityTypeBuilder<HrmBenefitItem> builder)
    {
        builder.ToTable("hrm_benefit_items");
        builder.ConfigureTenantScopedColumns();
        builder.Property(x => x.BenefitCode).HasColumnName("benefit_code").HasMaxLength(40).IsRequired();
        builder.Property(x => x.Title).HasColumnName("title").HasMaxLength(160).IsRequired();
        builder.Property(x => x.Category).HasColumnName("category").HasMaxLength(40).IsRequired();
        builder.Property(x => x.AmountText).HasColumnName("amount_text").HasMaxLength(120).IsRequired();
        builder.Property(x => x.EligibilityText).HasColumnName("eligibility_text").HasMaxLength(160).IsRequired();
        builder.Property(x => x.Description).HasColumnName("description").HasMaxLength(600).IsRequired();
        builder.Property(x => x.IsActive).HasColumnName("is_active").HasDefaultValue(true).IsRequired();
        builder.HasOne<Tenant>().WithMany().HasForeignKey(x => x.TenantId).OnDelete(DeleteBehavior.Cascade);
        builder.HasIndex(x => new { x.TenantId, x.BenefitCode }).HasDatabaseName("uq_hrm_benefit_code").IsUnique();
    }
}
