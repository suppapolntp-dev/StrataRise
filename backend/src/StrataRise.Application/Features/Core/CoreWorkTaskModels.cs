namespace StrataRise.Application.Features.Core;

public sealed record WorkTaskViewModel(
    Guid Id,
    string TaskCode,
    string TaskType,
    string Priority,
    string Status,
    string Title,
    string Description,
    Guid SenderUserId,
    string SenderName,
    string SenderDepartment,
    Guid AssigneeUserId,
    string AssigneeName,
    string AssigneeDepartment,
    DateTimeOffset? DueAt,
    DateTimeOffset? StartedAt,
    DateTimeOffset? SubmittedAt,
    DateTimeOffset? CompletedAt,
    string? SubmissionNote,
    string? ReviewComment,
    int RevisionCount,
    bool IsOverdue,
    DateTimeOffset CreatedAt,
    DateTimeOffset? UpdatedAt);

public sealed record WorkTaskAssigneeOptionViewModel(
    Guid UserId,
    Guid ProfileId,
    string EmployeeCode,
    string FullNameTh,
    string FullNameEn,
    string DepartmentName,
    string PositionTitle,
    bool IsDirectReport);

public sealed record WorkTaskKpiSummaryViewModel(
    int OpenInboxCount,
    int PendingReviewCount,
    int CompletedCount,
    int OnTimeCompletedCount,
    int LateCompletedCount,
    int TotalRevisions,
    decimal OnTimeRatePercent,
    decimal AverageRevisions);

public sealed record CreateWorkTaskRequest(
    string TaskType,
    string Priority,
    string Title,
    string Description,
    Guid AssigneeUserId,
    DateTimeOffset? DueAt);

public sealed record UpdateWorkTaskRequest(
    string Title,
    string Description,
    string Priority,
    DateTimeOffset? DueAt);

public sealed record SubmitWorkTaskRequest(string? SubmissionNote);

public sealed record ReviewWorkTaskRequest(string? ReviewComment);
