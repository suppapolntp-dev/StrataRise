using StrataRise.Application.Features.Core;
using StrataRise.Domain.Common;
using StrataRise.Domain.Entities.Core;

namespace StrataRise.UnitTests;

public sealed class CoreWorkTaskTests
{
    private static CoreWorkTask CreateTask(DateTimeOffset? dueAt = null)
    {
        return CoreWorkTask.Create(
            Guid.NewGuid(),
            "TSK-0001",
            WorkTaskTypes.Assigned,
            WorkTaskPriorities.High,
            "Review Q4 report",
            "Check numbers and attach signed PDF",
            Guid.NewGuid(),
            Guid.NewGuid(),
            "Manager A",
            "Engineering",
            Guid.NewGuid(),
            Guid.NewGuid(),
            "Employee B",
            "Finance",
            dueAt);
    }

    [Fact]
    public void Lifecycle_Start_Submit_Revision_Resubmit_Approve_TracksRevisions()
    {
        var task = CreateTask(DateTimeOffset.UtcNow.AddDays(2));

        Assert.Equal(WorkTaskStatuses.Open, task.Status);

        task.Start();
        Assert.Equal(WorkTaskStatuses.InProgress, task.Status);
        Assert.NotNull(task.StartedAt);

        task.Submit("First draft attached");
        Assert.Equal(WorkTaskStatuses.Submitted, task.Status);
        Assert.NotNull(task.SubmittedAt);

        task.RequestRevision("Missing page 3 signature");
        Assert.Equal(WorkTaskStatuses.RevisionRequested, task.Status);
        Assert.Equal(1, task.RevisionCount);

        task.Submit("Updated signed PDF attached");
        Assert.Equal(WorkTaskStatuses.Submitted, task.Status);

        task.Approve("Looks good");
        Assert.Equal(WorkTaskStatuses.Done, task.Status);
        Assert.NotNull(task.CompletedAt);
    }

    [Fact]
    public void Approve_WhenNotSubmitted_ThrowsDomainException()
    {
        var task = CreateTask();
        Assert.Throws<DomainException>(() => task.Approve("ok"));
    }

    [Fact]
    public void RequestRevision_WithoutComment_ThrowsDomainException()
    {
        var task = CreateTask();
        task.Submit("done");
        Assert.Throws<DomainException>(() => task.RequestRevision("   "));
    }

    [Fact]
    public void BuildSummary_ComputesOnTimeRateAndRevisions()
    {
        var onTimeTask = CreateTask(DateTimeOffset.UtcNow.AddDays(1));
        onTimeTask.Submit("done");
        onTimeTask.Approve("ok");

        var lateTask = CreateTask(DateTimeOffset.UtcNow.AddDays(-1));
        lateTask.Submit("late submit");
        lateTask.RequestRevision("fix typo");
        lateTask.Submit("fixed");
        lateTask.Approve("ok");

        var openTask = CreateTask(DateTimeOffset.UtcNow.AddDays(3));

        var sentPending = CreateTask();
        sentPending.Submit("waiting for my review");

        var summary = CoreWorkTaskService.BuildSummary(
            new[] { onTimeTask, lateTask, openTask },
            new[] { sentPending });

        Assert.Equal(1, summary.OpenInboxCount);
        Assert.Equal(1, summary.PendingReviewCount);
        Assert.Equal(2, summary.CompletedCount);
        Assert.Equal(1, summary.OnTimeCompletedCount);
        Assert.Equal(1, summary.LateCompletedCount);
        Assert.Equal(1, summary.TotalRevisions);
        Assert.Equal(50.0m, summary.OnTimeRatePercent);
        Assert.Equal(0.5m, summary.AverageRevisions);
    }
}
