using StrataRise.Application.Common.Interfaces;
using StrataRise.Domain.Common;

namespace StrataRise.Application.Features.Core;

public sealed class CoreService
{
    private readonly ICoreRepository _repository;
    private readonly ITenantContext _tenantContext;

    public CoreService(ICoreRepository repository, ITenantContext tenantContext)
    {
        _repository = repository;
        _tenantContext = tenantContext;
    }

    public async Task EnsurePlatformAdminTenantScopeAsync(Guid? requestedTenantId, CancellationToken ct)
    {
        if (_tenantContext.CurrentTenantId.HasValue || !_tenantContext.CurrentUserId.HasValue)
        {
            return;
        }

        var tenantId = await _repository.ResolveDefaultActiveTenantIdAsync(requestedTenantId, ct);
        if (tenantId.HasValue)
        {
            _tenantContext.SetTenant(tenantId.Value, null, null, _tenantContext.CurrentUserId.Value);
        }
    }

    public Task<CoreDashboardViewModel> GetDashboardAsync(CancellationToken ct)
    {
        var (tenantId, userId) = RequireContext();
        return _repository.GetDashboardAsync(tenantId, userId, ct);
    }

    public Task<IReadOnlyList<AttendanceItemViewModel>> GetAttendanceAsync(DateOnly? from, DateOnly? to, CancellationToken ct)
    {
        var (tenantId, userId) = RequireContext();
        return _repository.GetAttendanceAsync(tenantId, userId, from, to, ct);
    }

    public Task<AttendanceItemViewModel> ClockInAsync(ClockActionRequest request, CancellationToken ct)
    {
        var (tenantId, userId) = RequireContext();
        return _repository.ClockInAsync(tenantId, userId, request, ct);
    }

    public Task<AttendanceItemViewModel> ClockOutAsync(ClockActionRequest request, CancellationToken ct)
    {
        var (tenantId, userId) = RequireContext();
        return _repository.ClockOutAsync(tenantId, userId, request, ct);
    }

    public Task<IReadOnlyList<ShiftSwapViewModel>> GetShiftSwapsAsync(CancellationToken ct)
    {
        var (tenantId, userId) = RequireContext();
        return _repository.GetShiftSwapsAsync(tenantId, userId, ct);
    }

    public Task<ShiftSwapViewModel> CreateShiftSwapAsync(CreateShiftSwapRequest request, CancellationToken ct)
    {
        var (tenantId, userId) = RequireContext();
        if (string.IsNullOrWhiteSpace(request.Reason))
        {
            throw new DomainException("Reason is required.");
        }
        return _repository.CreateShiftSwapAsync(tenantId, userId, request, ct);
    }

    public Task CancelShiftSwapAsync(Guid swapId, CancellationToken ct)
    {
        var (tenantId, userId) = RequireContext();
        return _repository.CancelShiftSwapAsync(tenantId, userId, swapId, ct);
    }

    public Task<LeavesOverviewViewModel> GetLeavesAsync(string? status, CancellationToken ct)
    {
        var (tenantId, userId) = RequireContext();
        return _repository.GetLeavesAsync(tenantId, userId, status, ct);
    }

    public Task<LeaveRequestViewModel> CreateLeaveAsync(CreateLeaveRequest request, CancellationToken ct)
    {
        var (tenantId, userId) = RequireContext();
        if (string.IsNullOrWhiteSpace(request.Reason))
        {
            throw new DomainException("Leave reason is required.");
        }
        return _repository.CreateLeaveAsync(tenantId, userId, request, ct);
    }

    public Task CancelLeaveAsync(Guid leaveId, CancellationToken ct)
    {
        var (tenantId, userId) = RequireContext();
        return _repository.CancelLeaveAsync(tenantId, userId, leaveId, ct);
    }

    public Task<MyRequestsOverviewViewModel> GetMyRequestsAsync(string? itemType, string? status, CancellationToken ct)
    {
        var (tenantId, userId) = RequireContext();
        return _repository.GetMyRequestsAsync(tenantId, userId, itemType, status, ct);
    }

    public Task<IReadOnlyList<ApprovalInboxItemViewModel>> GetApprovalsAsync(string? itemType, string? status, CancellationToken ct)
    {
        var (tenantId, userId) = RequireContext();
        return _repository.GetApprovalsAsync(tenantId, userId, itemType, status, ct);
    }

    public Task ProcessApprovalAsync(Guid itemId, ApprovalActionRequest request, CancellationToken ct)
    {
        var (tenantId, userId) = RequireContext();
        return _repository.ProcessApprovalAsync(tenantId, userId, itemId, request, ct);
    }

    public Task<IReadOnlyList<DelegationViewModel>> GetDelegationsAsync(CancellationToken ct)
    {
        var (tenantId, userId) = RequireContext();
        return _repository.GetDelegationsAsync(tenantId, userId, ct);
    }

    public Task<DelegationViewModel> CreateDelegationAsync(CreateDelegationRequest request, CancellationToken ct)
    {
        var (tenantId, userId) = RequireContext();
        return _repository.CreateDelegationAsync(tenantId, userId, request, ct);
    }

    public Task DeactivateDelegationAsync(Guid delegationId, CancellationToken ct)
    {
        var (tenantId, userId) = RequireContext();
        return _repository.DeactivateDelegationAsync(tenantId, userId, delegationId, ct);
    }

    public Task<IReadOnlyList<ServiceRequestViewModel>> GetServiceRequestsAsync(string? category, string? status, CancellationToken ct)
    {
        var (tenantId, userId) = RequireContext();
        return _repository.GetServiceRequestsAsync(tenantId, userId, category, status, ct);
    }

    public Task<ServiceRequestViewModel> CreateServiceRequestAsync(CreateServiceRequest request, CancellationToken ct)
    {
        var (tenantId, userId) = RequireContext();
        if (string.IsNullOrWhiteSpace(request.Title))
        {
            throw new DomainException("Title is required.");
        }
        return _repository.CreateServiceRequestAsync(tenantId, userId, request, ct);
    }

    public Task<IReadOnlyList<ServiceResourceItemViewModel>> GetServiceResourcesAsync(string? category, bool includeInactive, CancellationToken ct)
    {
        var (tenantId, _) = RequireContext();
        return _repository.GetServiceResourcesAsync(tenantId, category, includeInactive, ct);
    }

    public Task<ServiceResourceItemViewModel> CreateServiceResourceAsync(CreateServiceResourceRequest request, CancellationToken ct)
    {
        var (tenantId, _) = RequireContext();
        if (string.IsNullOrWhiteSpace(request.Code) || string.IsNullOrWhiteSpace(request.Name))
        {
            throw new DomainException("Resource code and name are required.");
        }
        return _repository.CreateServiceResourceAsync(tenantId, request, ct);
    }

    public Task<ServiceResourceItemViewModel> ToggleServiceResourceAsync(Guid resourceId, CancellationToken ct)
    {
        var (tenantId, _) = RequireContext();
        return _repository.ToggleServiceResourceAsync(tenantId, resourceId, ct);
    }

    public Task<ExpensesOverviewViewModel> GetExpensesAsync(string? status, bool crmOnly, Guid? partnerId, Guid? dealId, CancellationToken ct)
    {
        var (tenantId, userId) = RequireContext();
        return _repository.GetExpensesAsync(tenantId, userId, status, crmOnly, partnerId, dealId, ct);
    }

    public Task<ExpenseClaimViewModel> CreateExpenseClaimAsync(CreateExpenseClaimRequest request, CancellationToken ct)
    {
        var (tenantId, userId) = RequireContext();
        if (string.IsNullOrWhiteSpace(request.Title))
        {
            throw new DomainException("Claim title is required.");
        }
        return _repository.CreateExpenseClaimAsync(tenantId, userId, request, ct);
    }

    public Task<IReadOnlyList<VaultDocumentViewModel>> GetVaultDocumentsAsync(string? category, string? search, CancellationToken ct)
    {
        var (tenantId, userId) = RequireContext();
        return _repository.GetVaultDocumentsAsync(tenantId, userId, category, search, ct);
    }

    public Task<VaultDocumentViewModel> AcknowledgeVaultDocumentAsync(Guid documentId, CancellationToken ct)
    {
        var (tenantId, userId) = RequireContext();
        return _repository.AcknowledgeVaultDocumentAsync(tenantId, userId, documentId, _tenantContext.IpAddress, ct);
    }

    public Task<IReadOnlyList<DirectoryEmployeeViewModel>> GetDirectoryAsync(string? search, string? department, CancellationToken ct)
    {
        var (tenantId, _) = RequireContext();
        return _repository.GetDirectoryAsync(tenantId, search, department, ct);
    }

    public Task<MyTeamViewModel> GetMyTeamAsync(CancellationToken ct)
    {
        var (tenantId, userId) = RequireContext();
        return _repository.GetMyTeamAsync(tenantId, userId, ct);
    }

    public static MyTeamViewModel BuildMyTeam(IReadOnlyList<Domain.Entities.Core.EmployeeProfile> profiles, Guid userId)
    {
        var byId = profiles.ToDictionary(p => p.Id);
        var me = profiles.FirstOrDefault(p => p.UserId == userId);
        if (me is null)
        {
            return new MyTeamViewModel(null, null, null, [], []);
        }

        var directManager = me.ManagerProfileId.HasValue && byId.TryGetValue(me.ManagerProfileId.Value, out var mgr)
            ? mgr
            : null;

        // Walk up the reporting chain while staying within the same department to locate the department head.
        var deptHead = me;
        var visited = new HashSet<Guid> { me.Id };
        while (deptHead.ManagerProfileId.HasValue
               && byId.TryGetValue(deptHead.ManagerProfileId.Value, out var parent)
               && visited.Add(parent.Id))
        {
            if (string.Equals(parent.DepartmentName, me.DepartmentName, StringComparison.OrdinalIgnoreCase))
            {
                deptHead = parent;
            }
            else
            {
                break;
            }
        }

        var directReports = profiles
            .Where(p => p.ManagerProfileId == me.Id)
            .OrderBy(p => p.EmployeeCode)
            .Select(MapDirectoryEmployee)
            .ToList();

        // Only return peers who share the exact same direct manager AND same department.
        // Team leads / department heads do not see other sibling teams' members or leads.
        var managerIdsWithReports = profiles
            .Where(p => p.ManagerProfileId.HasValue)
            .Select(p => p.ManagerProfileId!.Value)
            .ToHashSet();

        var teammates = me.ManagerProfileId.HasValue && directReports.Count == 0
            ? profiles
                .Where(p => p.Id != me.Id
                            && p.ManagerProfileId == me.ManagerProfileId
                            && string.Equals(p.DepartmentName, me.DepartmentName, StringComparison.OrdinalIgnoreCase)
                            && !managerIdsWithReports.Contains(p.Id))
                .OrderBy(p => p.EmployeeCode)
                .Select(MapDirectoryEmployee)
                .ToList()
            : [];

        return new MyTeamViewModel(
            Self: MapDirectoryEmployee(me),
            DirectManager: directManager is null ? null : MapDirectoryEmployee(directManager),
            DepartmentHead: MapDirectoryEmployee(deptHead),
            Teammates: teammates,
            DirectReports: directReports);
    }

    public static DirectoryEmployeeViewModel MapDirectoryEmployee(Domain.Entities.Core.EmployeeProfile p) =>
        new(
            p.Id, p.UserId, p.ManagerProfileId, p.EmployeeCode,
            p.FullNameTh, p.FullNameEn, p.Email, p.Phone,
            p.DepartmentName, p.PositionTitle, p.WorkLocation,
            p.JoinedDate, p.EmploymentStatus);

    public Task<IReadOnlyList<CoreLookupOptionViewModel>> GetColleagueOptionsAsync(CancellationToken ct)
    {
        var (tenantId, _) = RequireContext();
        return _repository.GetColleagueOptionsAsync(tenantId, ct);
    }

    public Task<IReadOnlyList<GoalItemViewModel>> GetGoalsAsync(string? cycleCode, string? level, CancellationToken ct)
    {
        var (tenantId, userId) = RequireContext();
        return _repository.GetGoalsAsync(tenantId, userId, cycleCode, level, ct);
    }

    public Task<GoalItemViewModel> CreateGoalAsync(CreateGoalRequest request, CancellationToken ct)
    {
        var (tenantId, userId) = RequireContext();
        if (string.IsNullOrWhiteSpace(request.Title))
        {
            throw new DomainException("Goal title is required.");
        }
        return _repository.CreateGoalAsync(tenantId, userId, request, ct);
    }

    public Task<GoalItemViewModel> CheckInGoalAsync(Guid goalId, GoalCheckInRequest request, CancellationToken ct)
    {
        var (tenantId, userId) = RequireContext();
        return _repository.CheckInGoalAsync(tenantId, userId, goalId, request, ct);
    }

    public Task<IReadOnlyList<KnowledgeArticleViewModel>> GetKnowledgeArticlesAsync(string? category, string? search, CancellationToken ct)
    {
        var (tenantId, _) = RequireContext();
        return _repository.GetKnowledgeArticlesAsync(tenantId, category, search, ct);
    }

    public Task<KnowledgeArticleViewModel> CreateKnowledgeArticleAsync(SaveKnowledgeArticleRequest request, CancellationToken ct)
    {
        var (tenantId, userId) = RequireContext();
        if (string.IsNullOrWhiteSpace(request.Title) || string.IsNullOrWhiteSpace(request.Category))
        {
            throw new DomainException("Category and title are required.");
        }
        return _repository.CreateKnowledgeArticleAsync(tenantId, userId, request, ct);
    }

    public Task<KnowledgeArticleViewModel> UpdateKnowledgeArticleAsync(Guid articleId, SaveKnowledgeArticleRequest request, CancellationToken ct)
    {
        var (tenantId, userId) = RequireContext();
        if (string.IsNullOrWhiteSpace(request.Title) || string.IsNullOrWhiteSpace(request.Category))
        {
            throw new DomainException("Category and title are required.");
        }
        return _repository.UpdateKnowledgeArticleAsync(tenantId, userId, articleId, request, ct);
    }

    public Task DeleteKnowledgeArticleAsync(Guid articleId, CancellationToken ct)
    {
        var (tenantId, _) = RequireContext();
        return _repository.DeleteKnowledgeArticleAsync(tenantId, articleId, ct);
    }

    public Task<UserSettingsViewModel> GetUserSettingsAsync(CancellationToken ct)
    {
        var (tenantId, userId) = RequireContext();
        return _repository.GetUserSettingsAsync(tenantId, userId, ct);
    }

    public Task<UserSettingsViewModel> UpdateUserPreferencesAsync(UpdateUserPreferencesRequest request, CancellationToken ct)
    {
        var (tenantId, userId) = RequireContext();
        return _repository.UpdateUserPreferencesAsync(tenantId, userId, request, ct);
    }

    public Task<PersonalChangeRequestViewModel> CreatePersonalChangeRequestAsync(CreatePersonalChangeRequest request, CancellationToken ct)
    {
        var (tenantId, userId) = RequireContext();
        if (string.IsNullOrWhiteSpace(request.FieldName) || string.IsNullOrWhiteSpace(request.NewValue))
        {
            throw new DomainException("Field name and new value are required.");
        }
        return _repository.CreatePersonalChangeRequestAsync(tenantId, userId, request, ct);
    }

    public Task<IReadOnlyList<HelpGuideItemViewModel>> GetHelpGuidesAsync(
        IReadOnlyList<string> enabledModules,
        string? itemType,
        string? search,
        CancellationToken ct)
    {
        var (tenantId, _) = RequireContext();
        return _repository.GetHelpGuidesAsync(tenantId, enabledModules, itemType, search, ct);
    }

    public Task<IReadOnlyList<OvertimeRequestViewModel>> GetOvertimeRequestsAsync(CancellationToken ct)
    {
        var (tenantId, userId) = RequireContext();
        return _repository.GetOvertimeRequestsAsync(tenantId, userId, ct);
    }

    public Task<OvertimeRequestViewModel> CreateOvertimeRequestAsync(CreateOvertimeRequest request, CancellationToken ct)
    {
        var (tenantId, userId) = RequireContext();
        if (string.IsNullOrWhiteSpace(request.Reason))
        {
            throw new DomainException("Overtime reason is required.");
        }
        return _repository.CreateOvertimeRequestAsync(tenantId, userId, request, ct);
    }

    public Task CancelOvertimeRequestAsync(Guid overtimeId, CancellationToken ct)
    {
        var (tenantId, userId) = RequireContext();
        return _repository.CancelOvertimeRequestAsync(tenantId, userId, overtimeId, ct);
    }

    public Task<IReadOnlyList<EmployeePayslipViewModel>> GetPayslipsAsync(CancellationToken ct)
    {
        var (tenantId, userId) = RequireContext();
        return _repository.GetPayslipsAsync(tenantId, userId, ct);
    }

    private (Guid TenantId, Guid UserId) RequireContext()
    {
        if (!_tenantContext.CurrentTenantId.HasValue || !_tenantContext.CurrentUserId.HasValue)
        {
            throw new DomainException("Active tenant and user context are required for Core Employee Portal.");
        }

        return (_tenantContext.CurrentTenantId.Value, _tenantContext.CurrentUserId.Value);
    }
}
