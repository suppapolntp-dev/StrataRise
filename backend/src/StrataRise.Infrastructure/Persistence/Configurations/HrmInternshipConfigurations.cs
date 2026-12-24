using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using StrataRise.Domain.Entities.Hrm;
using StrataRise.Domain.Entities.Tenancy;

namespace StrataRise.Infrastructure.Persistence.Configurations;

internal sealed class HrmInternshipConfigConfiguration : IEntityTypeConfiguration<HrmInternshipConfig>
{
    public void Configure(EntityTypeBuilder<HrmInternshipConfig> builder)
    {
        builder.ToTable("hrm_internship_configs");
        builder.ConfigureTenantScopedColumns();
        builder.Property(x => x.Criterion1Label).HasColumnName("criterion1_label").HasMaxLength(160).IsRequired();
        builder.Property(x => x.Criterion1Weight).HasColumnName("criterion1_weight").IsRequired();
        builder.Property(x => x.Criterion2Label).HasColumnName("criterion2_label").HasMaxLength(160).IsRequired();
        builder.Property(x => x.Criterion2Weight).HasColumnName("criterion2_weight").IsRequired();
        builder.Property(x => x.Criterion3Label).HasColumnName("criterion3_label").HasMaxLength(160).IsRequired();
        builder.Property(x => x.Criterion3Weight).HasColumnName("criterion3_weight").IsRequired();
        builder.Property(x => x.PassScoreThreshold).HasColumnName("pass_score_threshold").HasPrecision(5, 2).IsRequired();
        builder.Property(x => x.CertificatePrefix).HasColumnName("certificate_prefix").HasMaxLength(30).IsRequired();
        builder.Property(x => x.DefaultSignerName).HasColumnName("default_signer_name").HasMaxLength(160).IsRequired();
        builder.Property(x => x.DefaultSignerTitle).HasColumnName("default_signer_title").HasMaxLength(160).IsRequired();
        builder.Property(x => x.CompanyDisplayName).HasColumnName("company_display_name").HasMaxLength(200).IsRequired();
        builder.HasOne<Tenant>().WithMany().HasForeignKey(x => x.TenantId).OnDelete(DeleteBehavior.Cascade);
        builder.HasIndex(x => x.TenantId).IsUnique().HasDatabaseName("uq_hrm_internship_configs_tenant");
    }
}

internal sealed class HrmInternshipConfiguration : IEntityTypeConfiguration<HrmInternship>
{
    public void Configure(EntityTypeBuilder<HrmInternship> builder)
    {
        builder.ToTable("hrm_internships");
        builder.ConfigureTenantScopedColumns();
        builder.Property(x => x.CompanyId).HasColumnName("company_id").IsRequired();
        builder.Property(x => x.InternCode).HasColumnName("intern_code").HasMaxLength(40).IsRequired();
        builder.Property(x => x.FullNameTh).HasColumnName("full_name_th").HasMaxLength(160).IsRequired();
        builder.Property(x => x.FullNameEn).HasColumnName("full_name_en").HasMaxLength(160).IsRequired();
        builder.Property(x => x.Email).HasColumnName("email").HasMaxLength(255).IsRequired();
        builder.Property(x => x.Phone).HasColumnName("phone").HasMaxLength(40).IsRequired();
        builder.Property(x => x.University).HasColumnName("university").HasMaxLength(200).IsRequired();
        builder.Property(x => x.Faculty).HasColumnName("faculty").HasMaxLength(200).IsRequired();
        builder.Property(x => x.StudentCode).HasColumnName("student_code").HasMaxLength(60).IsRequired();
        builder.Property(x => x.InternshipType).HasColumnName("internship_type").HasMaxLength(30).IsRequired();
        builder.Property(x => x.DepartmentName).HasColumnName("department_name").HasMaxLength(120).IsRequired();
        builder.Property(x => x.PositionTitle).HasColumnName("position_title").HasMaxLength(160).IsRequired();
        builder.Property(x => x.ProjectTitle).HasColumnName("project_title").HasMaxLength(240).IsRequired();
        builder.Property(x => x.StartDate).HasColumnName("start_date").IsRequired();
        builder.Property(x => x.EndDate).HasColumnName("end_date").IsRequired();
        builder.Property(x => x.DailyAllowance).HasColumnName("daily_allowance").HasPrecision(14, 2).IsRequired();
        builder.Property(x => x.UserId).HasColumnName("user_id");
        builder.Property(x => x.MentorEmployeeId).HasColumnName("mentor_employee_id");
        builder.Property(x => x.MentorName).HasColumnName("mentor_name").HasMaxLength(160).IsRequired();
        builder.Property(x => x.TeamLeadEmployeeId).HasColumnName("team_lead_employee_id");
        builder.Property(x => x.TeamLeadName).HasColumnName("team_lead_name").HasMaxLength(160).IsRequired();
        builder.Property(x => x.HrOwnerEmployeeId).HasColumnName("hr_owner_employee_id");
        builder.Property(x => x.HrOwnerName).HasColumnName("hr_owner_name").HasMaxLength(160).IsRequired();
        builder.Property(x => x.Status).HasColumnName("status").HasMaxLength(30).IsRequired();
        builder.Property(x => x.EvalScore1).HasColumnName("eval_score_1");
        builder.Property(x => x.EvalScore2).HasColumnName("eval_score_2");
        builder.Property(x => x.EvalScore3).HasColumnName("eval_score_3");
        builder.Property(x => x.EvalWeightedTotal).HasColumnName("eval_weighted_total").HasPrecision(5, 2);
        builder.Property(x => x.EvalComment).HasColumnName("eval_comment").HasMaxLength(1000).IsRequired();
        builder.Property(x => x.EvalSubmittedBy).HasColumnName("eval_submitted_by").HasMaxLength(160).IsRequired();
        builder.Property(x => x.EvalSubmittedAt).HasColumnName("eval_submitted_at");
        builder.Property(x => x.HrReviewedBy).HasColumnName("hr_reviewed_by").HasMaxLength(160).IsRequired();
        builder.Property(x => x.HrReviewedAt).HasColumnName("hr_reviewed_at");
        builder.Property(x => x.HrReviewNote).HasColumnName("hr_review_note").HasMaxLength(1000).IsRequired();
        builder.Property(x => x.OverrideReason).HasColumnName("override_reason").HasMaxLength(500).IsRequired();

        builder.HasOne<Tenant>().WithMany().HasForeignKey(x => x.TenantId).OnDelete(DeleteBehavior.Cascade);
        builder.HasIndex(x => new { x.TenantId, x.InternCode }).IsUnique().HasDatabaseName("uq_hrm_internships_code");
        builder.HasIndex(x => new { x.TenantId, x.Status }).HasDatabaseName("ix_hrm_internships_status");
    }
}

internal sealed class HrmInternshipCertificateConfiguration : IEntityTypeConfiguration<HrmInternshipCertificate>
{
    public void Configure(EntityTypeBuilder<HrmInternshipCertificate> builder)
    {
        builder.ToTable("hrm_internship_certificates");
        builder.ConfigureTenantScopedColumns();
        builder.Property(x => x.InternshipId).HasColumnName("internship_id").IsRequired();
        builder.Property(x => x.CertificateNumber).HasColumnName("certificate_number").HasMaxLength(60).IsRequired();
        builder.Property(x => x.VerificationCode).HasColumnName("verification_code").HasMaxLength(40).IsRequired();
        builder.Property(x => x.CompanyDisplayName).HasColumnName("company_display_name").HasMaxLength(200).IsRequired();
        builder.Property(x => x.InternFullNameTh).HasColumnName("intern_full_name_th").HasMaxLength(160).IsRequired();
        builder.Property(x => x.InternFullNameEn).HasColumnName("intern_full_name_en").HasMaxLength(160).IsRequired();
        builder.Property(x => x.University).HasColumnName("university").HasMaxLength(200).IsRequired();
        builder.Property(x => x.Faculty).HasColumnName("faculty").HasMaxLength(200).IsRequired();
        builder.Property(x => x.StudentCode).HasColumnName("student_code").HasMaxLength(60).IsRequired();
        builder.Property(x => x.InternshipType).HasColumnName("internship_type").HasMaxLength(30).IsRequired();
        builder.Property(x => x.DepartmentName).HasColumnName("department_name").HasMaxLength(120).IsRequired();
        builder.Property(x => x.PositionTitle).HasColumnName("position_title").HasMaxLength(160).IsRequired();
        builder.Property(x => x.ProjectTitle).HasColumnName("project_title").HasMaxLength(240).IsRequired();
        builder.Property(x => x.StartDate).HasColumnName("start_date").IsRequired();
        builder.Property(x => x.EndDate).HasColumnName("end_date").IsRequired();
        builder.Property(x => x.TotalDays).HasColumnName("total_days").IsRequired();
        builder.Property(x => x.FinalScore).HasColumnName("final_score").HasPrecision(5, 2);
        builder.Property(x => x.SignerName).HasColumnName("signer_name").HasMaxLength(160).IsRequired();
        builder.Property(x => x.SignerTitle).HasColumnName("signer_title").HasMaxLength(160).IsRequired();
        builder.Property(x => x.IssuedAt).HasColumnName("issued_at").IsRequired();
        builder.Property(x => x.IssuedByUserId).HasColumnName("issued_by_user_id").IsRequired();
        builder.Property(x => x.PrintCount).HasColumnName("print_count").HasDefaultValue(0).IsRequired();

        builder.HasOne<HrmInternship>().WithMany().HasForeignKey(x => x.InternshipId).OnDelete(DeleteBehavior.Cascade);
        builder.HasIndex(x => x.CertificateNumber).IsUnique().HasDatabaseName("uq_hrm_internship_cert_number");
        builder.HasIndex(x => new { x.TenantId, x.InternshipId }).IsUnique().HasDatabaseName("uq_hrm_internship_cert_intern");
    }
}
