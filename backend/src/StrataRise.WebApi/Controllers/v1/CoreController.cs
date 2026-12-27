using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;
using StrataRise.Application.Features.Core;
using StrataRise.Domain.Entities.Identity;
using StrataRise.WebApi.Security;

namespace StrataRise.WebApi.Controllers.v1;

[ApiController]
[Route("api/v1/core")]
[Authorize]
public sealed class CoreController : Controller, IAsyncActionFilter
{
    private readonly CoreService _coreService;

    public CoreController(CoreService coreService)
    {
        _coreService = coreService;
    }

    public override async Task OnActionExecutionAsync(ActionExecutingContext context, ActionExecutionDelegate next)
    {
        // Allow Platform SuperAdmin (tenant_id = null) to inspect & operate Core Portal inside
        // an active tenant scope while keeping PostgreSQL FORCE RLS 100% enforced.
        if (User.FindFirst("user_type")?.Value == UserType.PlatformAdmin)
        {
            Guid? requestedTenantId = null;
            if (Request.Headers.TryGetValue("X-Tenant-Id", out var rawHeader)
                && Guid.TryParse(rawHeader.FirstOrDefault(), out var parsed))
            {
                requestedTenantId = parsed;
            }

            await _coreService.EnsurePlatformAdminTenantScopeAsync(requestedTenantId, context.HttpContext.RequestAborted);
        }

        await base.OnActionExecutionAsync(context, next);
    }

    [HttpGet("dashboard")]
    public Task<CoreDashboardViewModel> GetDashboard(CancellationToken ct)
        => _coreService.GetDashboardAsync(ct);

    [HttpGet("attendance")]
    public Task<IReadOnlyList<AttendanceItemViewModel>> GetAttendance(
        [FromQuery] DateOnly? from, [FromQuery] DateOnly? to, CancellationToken ct)
        => _coreService.GetAttendanceAsync(from, to, ct);

    [HttpPost("attendance/clock-in")]
    public Task<AttendanceItemViewModel> ClockIn([FromBody] ClockActionRequest request, CancellationToken ct)
        => _coreService.ClockInAsync(request, ct);

    [HttpPost("attendance/clock-out")]
    public Task<AttendanceItemViewModel> ClockOut([FromBody] ClockActionRequest request, CancellationToken ct)
        => _coreService.ClockOutAsync(request, ct);

    [HttpGet("shift-swaps")]
    public Task<IReadOnlyList<ShiftSwapViewModel>> GetShiftSwaps(CancellationToken ct)
        => _coreService.GetShiftSwapsAsync(ct);

    [HttpPost("shift-swaps")]
    public Task<ShiftSwapViewModel> CreateShiftSwap([FromBody] CreateShiftSwapRequest request, CancellationToken ct)
        => _coreService.CreateShiftSwapAsync(request, ct);

    [HttpPost("shift-swaps/{swapId:guid}/cancel")]
    public async Task<IActionResult> CancelShiftSwap(Guid swapId, CancellationToken ct)
    {
        await _coreService.CancelShiftSwapAsync(swapId, ct);
        return NoContent();
    }

    [HttpGet("leaves")]
    public Task<LeavesOverviewViewModel> GetLeaves([FromQuery] string? status, CancellationToken ct)
        => _coreService.GetLeavesAsync(status, ct);

    [HttpPost("leaves")]
    public Task<LeaveRequestViewModel> CreateLeave([FromBody] CreateLeaveRequest request, CancellationToken ct)
        => _coreService.CreateLeaveAsync(request, ct);

    [HttpPost("leaves/{leaveId:guid}/cancel")]
    public async Task<IActionResult> CancelLeave(Guid leaveId, CancellationToken ct)
    {
        await _coreService.CancelLeaveAsync(leaveId, ct);
        return NoContent();
    }

    [HttpGet("my-requests")]
    public Task<MyRequestsOverviewViewModel> GetMyRequests(
        [FromQuery] string? itemType, [FromQuery] string? status, CancellationToken ct)
        => _coreService.GetMyRequestsAsync(itemType, status, ct);

    [HttpGet("approvals")]
    [RequirePermission("core.approvals.manage")]
    public Task<IReadOnlyList<ApprovalInboxItemViewModel>> GetApprovals(
        [FromQuery] string? itemType, [FromQuery] string? status, CancellationToken ct)
        => _coreService.GetApprovalsAsync(itemType, status, ct);

    [HttpPost("approvals/{itemId:guid}/action")]
    [RequirePermission("core.approvals.manage")]
    public async Task<IActionResult> ProcessApproval(
        Guid itemId, [FromBody] ApprovalActionRequest request, CancellationToken ct)
    {
        await _coreService.ProcessApprovalAsync(itemId, request, ct);
        return NoContent();
    }

    [HttpGet("delegations")]
    public Task<IReadOnlyList<DelegationViewModel>> GetDelegations(CancellationToken ct)
        => _coreService.GetDelegationsAsync(ct);

    [HttpPost("delegations")]
    public Task<DelegationViewModel> CreateDelegation([FromBody] CreateDelegationRequest request, CancellationToken ct)
        => _coreService.CreateDelegationAsync(request, ct);

    [HttpPost("delegations/{delegationId:guid}/deactivate")]
    public async Task<IActionResult> DeactivateDelegation(Guid delegationId, CancellationToken ct)
    {
        await _coreService.DeactivateDelegationAsync(delegationId, ct);
        return NoContent();
    }

    [HttpGet("requests")]
    public Task<IReadOnlyList<ServiceRequestViewModel>> GetServiceRequests(
        [FromQuery] string? category, [FromQuery] string? status, CancellationToken ct)
        => _coreService.GetServiceRequestsAsync(category, status, ct);

    [HttpPost("requests")]
    public Task<ServiceRequestViewModel> CreateServiceRequest([FromBody] CreateServiceRequest request, CancellationToken ct)
        => _coreService.CreateServiceRequestAsync(request, ct);

    [HttpGet("resources")]
    public Task<IReadOnlyList<ServiceResourceItemViewModel>> GetServiceResources(
        [FromQuery] string? category, [FromQuery] bool includeInactive, CancellationToken ct)
        => _coreService.GetServiceResourcesAsync(category, includeInactive, ct);

    [HttpPost("resources")]
    [RequirePermission("core.requests.catalog.manage")]
    public Task<ServiceResourceItemViewModel> CreateServiceResource(
        [FromBody] CreateServiceResourceRequest request, CancellationToken ct)
        => _coreService.CreateServiceResourceAsync(request, ct);

    [HttpPost("resources/{resourceId:guid}/toggle")]
    [RequirePermission("core.requests.catalog.manage")]
    public Task<ServiceResourceItemViewModel> ToggleServiceResource(Guid resourceId, CancellationToken ct)
        => _coreService.ToggleServiceResourceAsync(resourceId, ct);

    [HttpGet("expenses")]
    public Task<ExpensesOverviewViewModel> GetExpenses(
        [FromQuery] string? status,
        [FromQuery] bool crmOnly = false,
        [FromQuery] Guid? partnerId = null,
        [FromQuery] Guid? dealId = null,
        CancellationToken ct = default)
        => _coreService.GetExpensesAsync(status, crmOnly, partnerId, dealId, ct);

    [HttpPost("expenses")]
    public Task<ExpenseClaimViewModel> CreateExpenseClaim([FromBody] CreateExpenseClaimRequest request, CancellationToken ct)
        => _coreService.CreateExpenseClaimAsync(request, ct);

    [HttpGet("vault")]
    public Task<IReadOnlyList<VaultDocumentViewModel>> GetVaultDocuments(
        [FromQuery] string? category, [FromQuery] string? search, CancellationToken ct)
        => _coreService.GetVaultDocumentsAsync(category, search, ct);

    [HttpPost("vault/{documentId:guid}/acknowledge")]
    public Task<VaultDocumentViewModel> AcknowledgeVaultDocument(Guid documentId, CancellationToken ct)
        => _coreService.AcknowledgeVaultDocumentAsync(documentId, ct);

    [HttpGet("directory")]
    public Task<IReadOnlyList<DirectoryEmployeeViewModel>> GetDirectory(
        [FromQuery] string? search, [FromQuery] string? department, CancellationToken ct)
        => _coreService.GetDirectoryAsync(search, department, ct);

    [HttpGet("directory/my-team")]
    public Task<MyTeamViewModel> GetMyTeam(CancellationToken ct)
        => _coreService.GetMyTeamAsync(ct);

    [HttpGet("colleagues")]
    public Task<IReadOnlyList<CoreLookupOptionViewModel>> GetColleagueOptions(CancellationToken ct)
        => _coreService.GetColleagueOptionsAsync(ct);

    [HttpGet("goals")]
    public Task<IReadOnlyList<GoalItemViewModel>> GetGoals(
        [FromQuery] string? cycleCode, [FromQuery] string? level, CancellationToken ct)
        => _coreService.GetGoalsAsync(cycleCode, level, ct);

    [HttpPost("goals")]
    public Task<GoalItemViewModel> CreateGoal([FromBody] CreateGoalRequest request, CancellationToken ct)
        => _coreService.CreateGoalAsync(request, ct);

    [HttpPost("goals/{goalId:guid}/check-in")]
    public Task<GoalItemViewModel> CheckInGoal(Guid goalId, [FromBody] GoalCheckInRequest request, CancellationToken ct)
        => _coreService.CheckInGoalAsync(goalId, request, ct);

    [HttpGet("knowledge")]
    public Task<IReadOnlyList<KnowledgeArticleViewModel>> GetKnowledgeArticles(
        [FromQuery] string? category, [FromQuery] string? search, CancellationToken ct)
        => _coreService.GetKnowledgeArticlesAsync(category, search, ct);

    [HttpPost("knowledge")]
    public Task<KnowledgeArticleViewModel> CreateKnowledgeArticle([FromBody] SaveKnowledgeArticleRequest request, CancellationToken ct)
        => _coreService.CreateKnowledgeArticleAsync(request, ct);

    [HttpPut("knowledge/{articleId:guid}")]
    public Task<KnowledgeArticleViewModel> UpdateKnowledgeArticle(
        Guid articleId, [FromBody] SaveKnowledgeArticleRequest request, CancellationToken ct)
        => _coreService.UpdateKnowledgeArticleAsync(articleId, request, ct);

    [HttpDelete("knowledge/{articleId:guid}")]
    public async Task<IActionResult> DeleteKnowledgeArticle(Guid articleId, CancellationToken ct)
    {
        await _coreService.DeleteKnowledgeArticleAsync(articleId, ct);
        return NoContent();
    }

    [HttpGet("settings")]
    public Task<UserSettingsViewModel> GetUserSettings(CancellationToken ct)
        => _coreService.GetUserSettingsAsync(ct);

    [HttpPut("settings/preferences")]
    public Task<UserSettingsViewModel> UpdatePreferences([FromBody] UpdateUserPreferencesRequest request, CancellationToken ct)
        => _coreService.UpdateUserPreferencesAsync(request, ct);

    [HttpPost("settings/change-requests")]
    public Task<PersonalChangeRequestViewModel> CreateChangeRequest(
        [FromBody] CreatePersonalChangeRequest request, CancellationToken ct)
        => _coreService.CreatePersonalChangeRequestAsync(request, ct);

    [HttpGet("help")]
    public Task<IReadOnlyList<HelpGuideItemViewModel>> GetHelpGuides(
        [FromQuery] string? itemType, [FromQuery] string? search, CancellationToken ct)
    {
        var enabledModules = User.FindAll("module").Select(c => c.Value).ToList();
        return _coreService.GetHelpGuidesAsync(enabledModules, itemType, search, ct);
    }

    [HttpGet("overtime")]
    public Task<IReadOnlyList<OvertimeRequestViewModel>> GetOvertimeRequests(CancellationToken ct)
        => _coreService.GetOvertimeRequestsAsync(ct);

    [HttpPost("overtime")]
    public Task<OvertimeRequestViewModel> CreateOvertimeRequest([FromBody] CreateOvertimeRequest request, CancellationToken ct)
        => _coreService.CreateOvertimeRequestAsync(request, ct);

    [HttpPost("overtime/{overtimeId:guid}/cancel")]
    public async Task<IActionResult> CancelOvertimeRequest(Guid overtimeId, CancellationToken ct)
    {
        await _coreService.CancelOvertimeRequestAsync(overtimeId, ct);
        return NoContent();
    }

    [HttpGet("payslips")]
    public Task<IReadOnlyList<EmployeePayslipViewModel>> GetPayslips(CancellationToken ct)
        => _coreService.GetPayslipsAsync(ct);
}
