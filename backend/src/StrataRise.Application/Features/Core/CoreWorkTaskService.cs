using StrataRise.Application.Common.Interfaces;
using StrataRise.Domain.Common;
using StrataRise.Domain.Entities.Core;

namespace StrataRise.Application.Features.Core;

public sealed class CoreWorkTaskService
{
    private readonly ICoreWorkTaskRepository _repo;
    private readonly ITenantContext _tenantContext;

    public CoreWorkTaskService(ICoreWorkTaskRepository repo, ITenantContext tenantContext)
    {
        _repo = repo;
        _tenantContext = tenantContext;
    }

    public async Task<IReadOnlyList<WorkTaskViewModel>> GetInboxAsync(Guid? userId, string? status, CancellationToken ct = default)
    {
        var currentUserId = RequireUserId(userId);
        var tasks = await _repo.GetInboxAsync(currentUserId, status, ct);
        return tasks.Select(Map).ToList();
    }

    public async Task<IReadOnlyList<WorkTaskViewModel>> GetSentAsync(Guid? userId, string? status, CancellationToken ct = default)
    {
        var currentUserId = RequireUserId(userId);
        var tasks = await _repo.GetSentAsync(currentUserId, status, ct);
        return tasks.Select(Map).ToList();
    }

    public async Task<WorkTaskKpiSummaryViewModel> GetSummaryAsync(Guid? userId, CancellationToken ct = default)
    {
        var currentUserId = RequireUserId(userId);
        var inbox = await _repo.GetInboxAsync(currentUserId, null, ct);
        var sent = await _repo.GetSentAsync(currentUserId, null, ct);
        return BuildSummary(inbox, sent);
    }

    public async Task<IReadOnlyList<WorkTaskAssigneeOptionViewModel>> GetAssigneesAsync(Guid? userId, CancellationToken ct = default)
    {
        var currentUserId = RequireUserId(userId);
        var profiles = await _repo.GetActiveProfilesAsync(ct);
        var self = profiles.FirstOrDefault(p => p.UserId == currentUserId);

        return profiles
            .Where(p => p.UserId.HasValue && p.UserId.Value != currentUserId)
            .OrderByDescending(p => self is not null && p.ManagerProfileId == self.Id)
            .ThenBy(p => p.DepartmentName)
            .ThenBy(p => p.FullNameTh)
            .Select(p => new WorkTaskAssigneeOptionViewModel(
                p.UserId!.Value,
                p.Id,
                p.EmployeeCode,
                p.FullNameTh,
                p.FullNameEn,
                p.DepartmentName,
                p.PositionTitle,
                self is not null && p.ManagerProfileId == self.Id))
            .ToList();
    }

    public async Task<bool> CanAssignTasksAsync(Guid? userId, bool isPrivilegedManager, CancellationToken ct = default)
    {
        if (isPrivilegedManager)
        {
            return true;
        }

        var currentUserId = RequireUserId(userId);
        var profiles = await _repo.GetActiveProfilesAsync(ct);
        var self = profiles.FirstOrDefault(p => p.UserId == currentUserId);
        return self is not null && profiles.Any(p => p.ManagerProfileId == self.Id);
    }

    public async Task<WorkTaskViewModel> CreateAsync(
        Guid? userId,
        string fallbackUserName,
        bool isPrivilegedManager,
        CreateWorkTaskRequest request,
        CancellationToken ct = default)
    {
        var tenantId = _tenantContext.CurrentTenantId ?? throw new DomainException("Tenant context is required.");
        var currentUserId = RequireUserId(userId);

        if (request.AssigneeUserId == currentUserId)
        {
            throw new DomainException("Cannot assign a task to yourself.");
        }

        var normalizedType = request.TaskType.Trim().ToUpperInvariant();
        var profiles = await _repo.GetActiveProfilesAsync(ct);
        var senderProfile = profiles.FirstOrDefault(p => p.UserId == currentUserId);
        var assigneeProfile = profiles.FirstOrDefault(p => p.UserId == request.AssigneeUserId)
            ?? throw new DomainException("Selected assignee was not found or is inactive.");

        if (normalizedType == WorkTaskTypes.Assigned)
        {
            var hasDirectReports = senderProfile is not null && profiles.Any(p => p.ManagerProfileId == senderProfile.Id);
            if (!isPrivilegedManager && !hasDirectReports)
            {
                throw new DomainException("Only managers can create ASSIGNED tasks. Use REVIEW_REQUEST for cross-department reviews.");
            }
        }

        var seq = await _repo.GetNextSequenceAsync(tenantId, ct);
        var code = $"TSK-{seq:D4}";

        var task = CoreWorkTask.Create(
            tenantId,
            code,
            normalizedType,
            request.Priority,
            request.Title,
            request.Description,
            currentUserId,
            senderProfile?.Id,
            senderProfile?.FullNameTh ?? fallbackUserName,
            senderProfile?.DepartmentName ?? "-",
            assigneeProfile.UserId!.Value,
            assigneeProfile.Id,
            assigneeProfile.FullNameTh,
            assigneeProfile.DepartmentName,
            request.DueAt);

        await _repo.AddAsync(task, ct);
        await _repo.SaveChangesAsync(ct);
        return Map(task);
    }

    public async Task<WorkTaskViewModel> UpdateAsync(Guid taskId, Guid? userId, UpdateWorkTaskRequest request, CancellationToken ct = default)
    {
        var currentUserId = RequireUserId(userId);
        var task = await _repo.GetByIdAsync(taskId, ct) ?? throw new KeyNotFoundException("Task not found.");
        if (task.SenderUserId != currentUserId)
        {
            throw new UnauthorizedAccessException("Only the sender can edit this task.");
        }

        task.UpdateDetails(request.Title, request.Description, request.Priority, request.DueAt);
        await _repo.SaveChangesAsync(ct);
        return Map(task);
    }

    public async Task<WorkTaskViewModel> StartAsync(Guid taskId, Guid? userId, CancellationToken ct = default)
    {
        var currentUserId = RequireUserId(userId);
        var task = await _repo.GetByIdAsync(taskId, ct) ?? throw new KeyNotFoundException("Task not found.");
        if (task.AssigneeUserId != currentUserId)
        {
            throw new UnauthorizedAccessException("Only the assignee can start this task.");
        }

        task.Start();
        await _repo.SaveChangesAsync(ct);
        return Map(task);
    }

    public async Task<WorkTaskViewModel> SubmitAsync(Guid taskId, Guid? userId, SubmitWorkTaskRequest request, CancellationToken ct = default)
    {
        var currentUserId = RequireUserId(userId);
        var task = await _repo.GetByIdAsync(taskId, ct) ?? throw new KeyNotFoundException("Task not found.");
        if (task.AssigneeUserId != currentUserId)
        {
            throw new UnauthorizedAccessException("Only the assignee can submit this task.");
        }

        task.Submit(request.SubmissionNote);
        await _repo.SaveChangesAsync(ct);
        return Map(task);
    }

    public async Task<WorkTaskViewModel> ApproveAsync(Guid taskId, Guid? userId, ReviewWorkTaskRequest request, CancellationToken ct = default)
    {
        var currentUserId = RequireUserId(userId);
        var task = await _repo.GetByIdAsync(taskId, ct) ?? throw new KeyNotFoundException("Task not found.");
        if (task.SenderUserId != currentUserId)
        {
            throw new UnauthorizedAccessException("Only the sender can approve this task.");
        }

        task.Approve(request.ReviewComment);
        await _repo.SaveChangesAsync(ct);
        return Map(task);
    }

    public async Task<WorkTaskViewModel> RequestRevisionAsync(Guid taskId, Guid? userId, ReviewWorkTaskRequest request, CancellationToken ct = default)
    {
        var currentUserId = RequireUserId(userId);
        var task = await _repo.GetByIdAsync(taskId, ct) ?? throw new KeyNotFoundException("Task not found.");
        if (task.SenderUserId != currentUserId)
        {
            throw new UnauthorizedAccessException("Only the sender can request a revision.");
        }

        task.RequestRevision(request.ReviewComment ?? string.Empty);
        await _repo.SaveChangesAsync(ct);
        return Map(task);
    }

    public async Task<WorkTaskViewModel> CancelAsync(Guid taskId, Guid? userId, ReviewWorkTaskRequest request, CancellationToken ct = default)
    {
        var currentUserId = RequireUserId(userId);
        var task = await _repo.GetByIdAsync(taskId, ct) ?? throw new KeyNotFoundException("Task not found.");
        if (task.SenderUserId != currentUserId)
        {
            throw new UnauthorizedAccessException("Only the sender can cancel this task.");
        }

        task.Cancel(request.ReviewComment);
        await _repo.SaveChangesAsync(ct);
        return Map(task);
    }

    public static WorkTaskKpiSummaryViewModel BuildSummary(
        IReadOnlyList<CoreWorkTask> inbox,
        IReadOnlyList<CoreWorkTask> sent)
    {
        var openInbox = inbox.Count(t => t.Status is WorkTaskStatuses.Open or WorkTaskStatuses.InProgress or WorkTaskStatuses.RevisionRequested);
        var pendingReview = sent.Count(t => t.Status == WorkTaskStatuses.Submitted);
        var completed = inbox.Where(t => t.Status == WorkTaskStatuses.Done).ToList();
        var completedCount = completed.Count;

        var onTimeCount = completed.Count(t => !t.DueAt.HasValue || (t.SubmittedAt ?? t.CompletedAt) <= t.DueAt.Value);
        var lateCount = completedCount - onTimeCount;
        var totalRevisions = completed.Sum(t => t.RevisionCount);
        var onTimeRate = completedCount == 0 ? 100m : Math.Round((decimal)onTimeCount / completedCount * 100m, 1);
        var avgRevisions = completedCount == 0 ? 0m : Math.Round((decimal)totalRevisions / completedCount, 2);

        return new WorkTaskKpiSummaryViewModel(
            openInbox,
            pendingReview,
            completedCount,
            onTimeCount,
            lateCount,
            totalRevisions,
            onTimeRate,
            avgRevisions);
    }

    private static WorkTaskViewModel Map(CoreWorkTask t)
    {
        var now = DateTimeOffset.UtcNow;
        var isOverdue = t.DueAt.HasValue
            && t.Status is not (WorkTaskStatuses.Done or WorkTaskStatuses.Cancelled)
            && t.DueAt.Value < now;

        return new WorkTaskViewModel(
            t.Id,
            t.TaskCode,
            t.TaskType,
            t.Priority,
            t.Status,
            t.Title,
            t.Description,
            t.SenderUserId,
            t.SenderName,
            t.SenderDepartment,
            t.AssigneeUserId,
            t.AssigneeName,
            t.AssigneeDepartment,
            t.DueAt,
            t.StartedAt,
            t.SubmittedAt,
            t.CompletedAt,
            t.SubmissionNote,
            t.ReviewComment,
            t.RevisionCount,
            isOverdue,
            t.CreatedAt,
            t.UpdatedAt);
    }

    private static Guid RequireUserId(Guid? userId)
        => userId ?? throw new UnauthorizedAccessException("User identity is required.");
}
