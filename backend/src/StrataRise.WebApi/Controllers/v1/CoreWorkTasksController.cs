using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using StrataRise.Application.Features.Core;
using StrataRise.WebApi.Security;

namespace StrataRise.WebApi.Controllers.v1;

[ApiController]
[Route("api/v1/core/tasks")]
[Authorize]
[AllowPlatformAdminTenantScope]
public sealed class CoreWorkTasksController : ControllerBase
{
    private readonly CoreWorkTaskService _service;

    public CoreWorkTasksController(CoreWorkTaskService service)
    {
        _service = service;
    }

    private Guid? GetCurrentUserId()
    {
        var raw = User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? User.FindFirst("sub")?.Value;
        return Guid.TryParse(raw, out var id) ? id : null;
    }

    private string GetCurrentUserName()
        => User.Identity?.Name ?? User.FindFirst("name")?.Value ?? User.FindFirst(ClaimTypes.Email)?.Value ?? "Employee";

    private bool IsPrivilegedManager()
        => User.IsInRole("PlatformAdmin")
            || User.IsInRole("TenantAdmin")
            || User.IsInRole("Admin")
            || User.HasClaim("permission", "hrm.employees.manage")
            || User.HasClaim("permission", "core.approvals.manage");

    [HttpGet("inbox")]
    public Task<IReadOnlyList<WorkTaskViewModel>> GetInbox([FromQuery] string? status, CancellationToken ct)
        => _service.GetInboxAsync(GetCurrentUserId(), status, ct);

    [HttpGet("sent")]
    public Task<IReadOnlyList<WorkTaskViewModel>> GetSent([FromQuery] string? status, CancellationToken ct)
        => _service.GetSentAsync(GetCurrentUserId(), status, ct);

    [HttpGet("summary")]
    public Task<WorkTaskKpiSummaryViewModel> GetSummary(CancellationToken ct)
        => _service.GetSummaryAsync(GetCurrentUserId(), ct);

    [HttpGet("assignees")]
    public Task<IReadOnlyList<WorkTaskAssigneeOptionViewModel>> GetAssignees(CancellationToken ct)
        => _service.GetAssigneesAsync(GetCurrentUserId(), ct);

    [HttpGet("can-assign")]
    public async Task<object> CanAssign(CancellationToken ct)
        => new { canAssign = await _service.CanAssignTasksAsync(GetCurrentUserId(), IsPrivilegedManager(), ct) };

    [HttpPost]
    public Task<WorkTaskViewModel> Create([FromBody] CreateWorkTaskRequest request, CancellationToken ct)
        => _service.CreateAsync(GetCurrentUserId(), GetCurrentUserName(), IsPrivilegedManager(), request, ct);

    [HttpPut("{taskId:guid}")]
    public Task<WorkTaskViewModel> Update(Guid taskId, [FromBody] UpdateWorkTaskRequest request, CancellationToken ct)
        => _service.UpdateAsync(taskId, GetCurrentUserId(), request, ct);

    [HttpPost("{taskId:guid}/start")]
    public Task<WorkTaskViewModel> Start(Guid taskId, CancellationToken ct)
        => _service.StartAsync(taskId, GetCurrentUserId(), ct);

    [HttpPost("{taskId:guid}/submit")]
    public Task<WorkTaskViewModel> Submit(Guid taskId, [FromBody] SubmitWorkTaskRequest request, CancellationToken ct)
        => _service.SubmitAsync(taskId, GetCurrentUserId(), request, ct);

    [HttpPost("{taskId:guid}/approve")]
    public Task<WorkTaskViewModel> Approve(Guid taskId, [FromBody] ReviewWorkTaskRequest request, CancellationToken ct)
        => _service.ApproveAsync(taskId, GetCurrentUserId(), request, ct);

    [HttpPost("{taskId:guid}/revision")]
    public Task<WorkTaskViewModel> RequestRevision(Guid taskId, [FromBody] ReviewWorkTaskRequest request, CancellationToken ct)
        => _service.RequestRevisionAsync(taskId, GetCurrentUserId(), request, ct);

    [HttpPost("{taskId:guid}/cancel")]
    public Task<WorkTaskViewModel> Cancel(Guid taskId, [FromBody] ReviewWorkTaskRequest request, CancellationToken ct)
        => _service.CancelAsync(taskId, GetCurrentUserId(), request, ct);
}
