using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using StrataRise.Domain.Entities.Hrm;
using StrataRise.Domain.Entities.Tenancy;

namespace StrataRise.Infrastructure.Persistence.Configurations;

internal sealed class HrmMentorAssignmentConfiguration : IEntityTypeConfiguration<HrmMentorAssignment>
{
    public void Configure(EntityTypeBuilder<HrmMentorAssignment> builder)
    {
        builder.ToTable("hrm_mentor_assignments");
        builder.ConfigureTenantScopedColumns();
        builder.Property(x => x.MenteeEmployeeId).HasColumnName("mentee_employee_id");
        builder.Property(x => x.InternshipId).HasColumnName("internship_id");
        builder.Property(x => x.MentorEmployeeId).HasColumnName("mentor_employee_id").IsRequired();
        builder.Property(x => x.Role).HasColumnName("role").HasMaxLength(40).IsRequired();
        builder.Property(x => x.StartDate).HasColumnName("start_date").IsRequired();
        builder.Property(x => x.EndDate).HasColumnName("end_date");
        builder.Property(x => x.Status).HasColumnName("status").HasMaxLength(20).IsRequired();
        builder.Property(x => x.Note).HasColumnName("note").HasMaxLength(500).IsRequired();

        builder.HasOne<Tenant>().WithMany().HasForeignKey(x => x.TenantId).OnDelete(DeleteBehavior.Cascade);
        builder.HasIndex(x => new { x.TenantId, x.MentorEmployeeId, x.Status }).HasDatabaseName("ix_hrm_mentor_assignments_mentor");
        builder.HasIndex(x => new { x.TenantId, x.MenteeEmployeeId }).HasDatabaseName("ix_hrm_mentor_assignments_mentee");
        builder.HasIndex(x => new { x.TenantId, x.InternshipId }).HasDatabaseName("ix_hrm_mentor_assignments_internship");
    }
}

internal sealed class HrmProbationEvaluationConfiguration : IEntityTypeConfiguration<HrmProbationEvaluation>
{
    public void Configure(EntityTypeBuilder<HrmProbationEvaluation> builder)
    {
        builder.ToTable("hrm_probation_evaluations");
        builder.ConfigureTenantScopedColumns();
        builder.Property(x => x.EmployeeProfileId).HasColumnName("employee_profile_id").IsRequired();
        builder.Property(x => x.MilestoneDay).HasColumnName("milestone_day").IsRequired();
        builder.Property(x => x.Score1).HasColumnName("score_1");
        builder.Property(x => x.Score2).HasColumnName("score_2");
        builder.Property(x => x.Score3).HasColumnName("score_3");
        builder.Property(x => x.WeightedTotal).HasColumnName("weighted_total").HasPrecision(5, 2);
        builder.Property(x => x.Comment).HasColumnName("comment").HasMaxLength(1000).IsRequired();
        builder.Property(x => x.SubmittedByUserId).HasColumnName("submitted_by_user_id");
        builder.Property(x => x.SubmittedByName).HasColumnName("submitted_by_name").HasMaxLength(160).IsRequired();
        builder.Property(x => x.SubmittedAt).HasColumnName("submitted_at");
        builder.Property(x => x.HrDecision).HasColumnName("hr_decision").HasMaxLength(30).IsRequired();
        builder.Property(x => x.HrNote).HasColumnName("hr_note").HasMaxLength(1000).IsRequired();
        builder.Property(x => x.HrReviewedBy).HasColumnName("hr_reviewed_by").HasMaxLength(160).IsRequired();
        builder.Property(x => x.HrReviewedAt).HasColumnName("hr_reviewed_at");

        builder.HasOne<Tenant>().WithMany().HasForeignKey(x => x.TenantId).OnDelete(DeleteBehavior.Cascade);
        builder.HasIndex(x => new { x.TenantId, x.EmployeeProfileId, x.MilestoneDay })
            .IsUnique()
            .HasDatabaseName("uq_hrm_probation_eval_emp_milestone");
    }
}
