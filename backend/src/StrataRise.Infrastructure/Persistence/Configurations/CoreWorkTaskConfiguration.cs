using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using StrataRise.Domain.Entities.Core;
using StrataRise.Domain.Entities.Tenancy;

namespace StrataRise.Infrastructure.Persistence.Configurations;

public sealed class CoreWorkTaskConfiguration : IEntityTypeConfiguration<CoreWorkTask>
{
    public void Configure(EntityTypeBuilder<CoreWorkTask> builder)
    {
        builder.ToTable("core_work_tasks", t =>
        {
            t.HasCheckConstraint("ck_core_work_tasks_type", "task_type IN ('ASSIGNED', 'REVIEW_REQUEST')");
            t.HasCheckConstraint("ck_core_work_tasks_priority", "priority IN ('LOW', 'MEDIUM', 'HIGH', 'URGENT')");
            t.HasCheckConstraint("ck_core_work_tasks_status", "status IN ('OPEN', 'IN_PROGRESS', 'SUBMITTED', 'REVISION_REQUESTED', 'DONE', 'CANCELLED')");
        });
        builder.ConfigureTenantScopedColumns();

        builder.Property(x => x.TaskCode).HasColumnName("task_code").HasMaxLength(32).IsRequired();
        builder.Property(x => x.TaskType).HasColumnName("task_type").HasMaxLength(24).IsRequired();
        builder.Property(x => x.Priority).HasColumnName("priority").HasMaxLength(16).IsRequired();
        builder.Property(x => x.Status).HasColumnName("status").HasMaxLength(24).IsRequired();

        builder.Property(x => x.Title).HasColumnName("title").HasMaxLength(200).IsRequired();
        builder.Property(x => x.Description).HasColumnName("description").HasMaxLength(2000).IsRequired();

        builder.Property(x => x.SenderUserId).HasColumnName("sender_user_id").IsRequired();
        builder.Property(x => x.SenderProfileId).HasColumnName("sender_profile_id");
        builder.Property(x => x.SenderName).HasColumnName("sender_name").HasMaxLength(160).IsRequired();
        builder.Property(x => x.SenderDepartment).HasColumnName("sender_department").HasMaxLength(100).IsRequired();

        builder.Property(x => x.AssigneeUserId).HasColumnName("assignee_user_id").IsRequired();
        builder.Property(x => x.AssigneeProfileId).HasColumnName("assignee_profile_id");
        builder.Property(x => x.AssigneeName).HasColumnName("assignee_name").HasMaxLength(160).IsRequired();
        builder.Property(x => x.AssigneeDepartment).HasColumnName("assignee_department").HasMaxLength(100).IsRequired();

        builder.Property(x => x.DueAt).HasColumnName("due_at");
        builder.Property(x => x.StartedAt).HasColumnName("started_at");
        builder.Property(x => x.SubmittedAt).HasColumnName("submitted_at");
        builder.Property(x => x.CompletedAt).HasColumnName("completed_at");

        builder.Property(x => x.SubmissionNote).HasColumnName("submission_note").HasMaxLength(1000);
        builder.Property(x => x.ReviewComment).HasColumnName("review_comment").HasMaxLength(1000);
        builder.Property(x => x.RevisionCount).HasColumnName("revision_count").HasDefaultValue(0).IsRequired();

        builder.HasIndex(x => new { x.TenantId, x.TaskCode }).IsUnique().HasDatabaseName("uq_core_work_tasks_code");
        builder.HasIndex(x => new { x.TenantId, x.AssigneeUserId, x.Status }).HasDatabaseName("ix_core_work_tasks_assignee_status");
        builder.HasIndex(x => new { x.TenantId, x.SenderUserId, x.Status }).HasDatabaseName("ix_core_work_tasks_sender_status");
        builder.HasOne<Tenant>().WithMany().HasForeignKey(x => x.TenantId).OnDelete(DeleteBehavior.Cascade);
    }
}
