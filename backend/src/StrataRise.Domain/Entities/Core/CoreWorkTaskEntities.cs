using StrataRise.Domain.Common;

namespace StrataRise.Domain.Entities.Core;

public static class WorkTaskTypes
{
    public const string Assigned = "ASSIGNED";
    public const string ReviewRequest = "REVIEW_REQUEST";
}

public static class WorkTaskStatuses
{
    public const string Open = "OPEN";
    public const string InProgress = "IN_PROGRESS";
    public const string Submitted = "SUBMITTED";
    public const string RevisionRequested = "REVISION_REQUESTED";
    public const string Done = "DONE";
    public const string Cancelled = "CANCELLED";
}

public static class WorkTaskPriorities
{
    public const string Low = "LOW";
    public const string Medium = "MEDIUM";
    public const string High = "HIGH";
    public const string Urgent = "URGENT";
}

public sealed class CoreWorkTask : TenantScopedEntity
{
    private CoreWorkTask() { }

    public string TaskCode { get; private set; } = string.Empty;
    public string TaskType { get; private set; } = WorkTaskTypes.Assigned;
    public string Priority { get; private set; } = WorkTaskPriorities.Medium;
    public string Status { get; private set; } = WorkTaskStatuses.Open;

    public string Title { get; private set; } = string.Empty;
    public string Description { get; private set; } = string.Empty;

    public Guid SenderUserId { get; private set; }
    public Guid? SenderProfileId { get; private set; }
    public string SenderName { get; private set; } = string.Empty;
    public string SenderDepartment { get; private set; } = string.Empty;

    public Guid AssigneeUserId { get; private set; }
    public Guid? AssigneeProfileId { get; private set; }
    public string AssigneeName { get; private set; } = string.Empty;
    public string AssigneeDepartment { get; private set; } = string.Empty;

    public DateTimeOffset? DueAt { get; private set; }
    public DateTimeOffset? StartedAt { get; private set; }
    public DateTimeOffset? SubmittedAt { get; private set; }
    public DateTimeOffset? CompletedAt { get; private set; }

    public string? SubmissionNote { get; private set; }
    public string? ReviewComment { get; private set; }
    public int RevisionCount { get; private set; }

    public static CoreWorkTask Create(
        Guid tenantId,
        string taskCode,
        string taskType,
        string priority,
        string title,
        string description,
        Guid senderUserId,
        Guid? senderProfileId,
        string senderName,
        string senderDepartment,
        Guid assigneeUserId,
        Guid? assigneeProfileId,
        string assigneeName,
        string assigneeDepartment,
        DateTimeOffset? dueAt)
    {
        var normalizedType = taskType.Trim().ToUpperInvariant();
        if (normalizedType is not (WorkTaskTypes.Assigned or WorkTaskTypes.ReviewRequest))
        {
            throw new DomainException("Invalid task type. Must be ASSIGNED or REVIEW_REQUEST.");
        }

        var normalizedPriority = priority.Trim().ToUpperInvariant();
        if (normalizedPriority is not (WorkTaskPriorities.Low or WorkTaskPriorities.Medium or WorkTaskPriorities.High or WorkTaskPriorities.Urgent))
        {
            throw new DomainException("Invalid priority.");
        }

        if (string.IsNullOrWhiteSpace(title))
        {
            throw new DomainException("Task title is required.");
        }

        return new CoreWorkTask
        {
            Id = Guid.NewGuid(),
            TenantId = tenantId,
            TaskCode = taskCode.Trim().ToUpperInvariant(),
            TaskType = normalizedType,
            Priority = normalizedPriority,
            Status = WorkTaskStatuses.Open,
            Title = title.Trim(),
            Description = description.Trim(),
            SenderUserId = senderUserId,
            SenderProfileId = senderProfileId,
            SenderName = senderName.Trim(),
            SenderDepartment = senderDepartment.Trim(),
            AssigneeUserId = assigneeUserId,
            AssigneeProfileId = assigneeProfileId,
            AssigneeName = assigneeName.Trim(),
            AssigneeDepartment = assigneeDepartment.Trim(),
            DueAt = dueAt,
            CreatedAt = DateTimeOffset.UtcNow,
        };
    }

    public void UpdateDetails(string title, string description, string priority, DateTimeOffset? dueAt)
    {
        if (Status is WorkTaskStatuses.Done or WorkTaskStatuses.Cancelled)
        {
            throw new DomainException("Cannot edit a completed or cancelled task.");
        }

        var normalizedPriority = priority.Trim().ToUpperInvariant();
        if (normalizedPriority is not (WorkTaskPriorities.Low or WorkTaskPriorities.Medium or WorkTaskPriorities.High or WorkTaskPriorities.Urgent))
        {
            throw new DomainException("Invalid priority.");
        }

        if (string.IsNullOrWhiteSpace(title))
        {
            throw new DomainException("Task title is required.");
        }

        Title = title.Trim();
        Description = description.Trim();
        Priority = normalizedPriority;
        DueAt = dueAt;
        UpdatedAt = DateTimeOffset.UtcNow;
    }

    public void Start()
    {
        if (Status is not (WorkTaskStatuses.Open or WorkTaskStatuses.RevisionRequested))
        {
            throw new DomainException($"Cannot start task in status {Status}.");
        }

        Status = WorkTaskStatuses.InProgress;
        StartedAt ??= DateTimeOffset.UtcNow;
        UpdatedAt = DateTimeOffset.UtcNow;
    }

    public void Submit(string? submissionNote)
    {
        if (Status is not (WorkTaskStatuses.Open or WorkTaskStatuses.InProgress or WorkTaskStatuses.RevisionRequested))
        {
            throw new DomainException($"Cannot submit task in status {Status}.");
        }

        var now = DateTimeOffset.UtcNow;
        StartedAt ??= now;
        SubmittedAt = now;
        SubmissionNote = string.IsNullOrWhiteSpace(submissionNote) ? null : submissionNote.Trim();
        Status = WorkTaskStatuses.Submitted;
        UpdatedAt = now;
    }

    public void Approve(string? reviewComment)
    {
        if (Status is not WorkTaskStatuses.Submitted)
        {
            throw new DomainException("Only submitted tasks can be approved.");
        }

        var now = DateTimeOffset.UtcNow;
        ReviewComment = string.IsNullOrWhiteSpace(reviewComment) ? null : reviewComment.Trim();
        CompletedAt = now;
        Status = WorkTaskStatuses.Done;
        UpdatedAt = now;
    }

    public void RequestRevision(string reviewComment)
    {
        if (Status is not WorkTaskStatuses.Submitted)
        {
            throw new DomainException("Only submitted tasks can be sent back for revision.");
        }

        if (string.IsNullOrWhiteSpace(reviewComment))
        {
            throw new DomainException("Please provide a revision reason.");
        }

        ReviewComment = reviewComment.Trim();
        RevisionCount += 1;
        Status = WorkTaskStatuses.RevisionRequested;
        UpdatedAt = DateTimeOffset.UtcNow;
    }

    public void Cancel(string? reason)
    {
        if (Status is WorkTaskStatuses.Done or WorkTaskStatuses.Cancelled)
        {
            throw new DomainException($"Cannot cancel task in status {Status}.");
        }

        ReviewComment = string.IsNullOrWhiteSpace(reason) ? ReviewComment : reason.Trim();
        Status = WorkTaskStatuses.Cancelled;
        UpdatedAt = DateTimeOffset.UtcNow;
    }
}
