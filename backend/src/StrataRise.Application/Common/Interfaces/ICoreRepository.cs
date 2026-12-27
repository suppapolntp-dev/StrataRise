using StrataRise.Application.Features.Core;

namespace StrataRise.Application.Common.Interfaces;

public interface ICoreRepository
{
    Task<Guid?> ResolveDefaultActiveTenantIdAsync(Guid? preferredTenantId, CancellationToken cancellationToken);
    Task<CoreDashboardViewModel> GetDashboardAsync(Guid tenantId, Guid userId, CancellationToken cancellationToken);
    Task<IReadOnlyList<AttendanceItemViewModel>> GetAttendanceAsync(Guid tenantId, Guid userId, DateOnly? from, DateOnly? to, CancellationToken cancellationToken);
    Task<AttendanceItemViewModel> ClockInAsync(Guid tenantId, Guid userId, ClockActionRequest request, CancellationToken cancellationToken);
    Task<AttendanceItemViewModel> ClockOutAsync(Guid tenantId, Guid userId, ClockActionRequest request, CancellationToken cancellationToken);
    Task<IReadOnlyList<ShiftSwapViewModel>> GetShiftSwapsAsync(Guid tenantId, Guid userId, CancellationToken cancellationToken);
    Task<ShiftSwapViewModel> CreateShiftSwapAsync(Guid tenantId, Guid userId, CreateShiftSwapRequest request, CancellationToken cancellationToken);
    Task CancelShiftSwapAsync(Guid tenantId, Guid userId, Guid swapId, CancellationToken cancellationToken);

    Task<LeavesOverviewViewModel> GetLeavesAsync(Guid tenantId, Guid userId, string? status, CancellationToken cancellationToken);
    Task<LeaveRequestViewModel> CreateLeaveAsync(Guid tenantId, Guid userId, CreateLeaveRequest request, CancellationToken cancellationToken);
    Task CancelLeaveAsync(Guid tenantId, Guid userId, Guid leaveId, CancellationToken cancellationToken);

    Task<MyRequestsOverviewViewModel> GetMyRequestsAsync(Guid tenantId, Guid userId, string? itemType, string? status, CancellationToken cancellationToken);
    Task<IReadOnlyList<ApprovalInboxItemViewModel>> GetApprovalsAsync(Guid tenantId, Guid userId, string? itemType, string? status, CancellationToken cancellationToken);
    Task ProcessApprovalAsync(Guid tenantId, Guid approverUserId, Guid itemId, ApprovalActionRequest request, CancellationToken cancellationToken);
    Task<IReadOnlyList<DelegationViewModel>> GetDelegationsAsync(Guid tenantId, Guid userId, CancellationToken cancellationToken);
    Task<DelegationViewModel> CreateDelegationAsync(Guid tenantId, Guid userId, CreateDelegationRequest request, CancellationToken cancellationToken);
    Task DeactivateDelegationAsync(Guid tenantId, Guid userId, Guid delegationId, CancellationToken cancellationToken);

    Task<IReadOnlyList<ServiceRequestViewModel>> GetServiceRequestsAsync(Guid tenantId, Guid userId, string? category, string? status, CancellationToken cancellationToken);
    Task<ServiceRequestViewModel> CreateServiceRequestAsync(Guid tenantId, Guid userId, CreateServiceRequest request, CancellationToken cancellationToken);
    Task<IReadOnlyList<ServiceResourceItemViewModel>> GetServiceResourcesAsync(Guid tenantId, string? category, bool includeInactive, CancellationToken cancellationToken);
    Task<ServiceResourceItemViewModel> CreateServiceResourceAsync(Guid tenantId, CreateServiceResourceRequest request, CancellationToken cancellationToken);
    Task<ServiceResourceItemViewModel> ToggleServiceResourceAsync(Guid tenantId, Guid resourceId, CancellationToken cancellationToken);

    Task<ExpensesOverviewViewModel> GetExpensesAsync(Guid tenantId, Guid userId, string? status, bool crmOnly, Guid? partnerId, Guid? dealId, CancellationToken cancellationToken);
    Task<ExpenseClaimViewModel> CreateExpenseClaimAsync(Guid tenantId, Guid userId, CreateExpenseClaimRequest request, CancellationToken cancellationToken);

    Task<IReadOnlyList<VaultDocumentViewModel>> GetVaultDocumentsAsync(Guid tenantId, Guid userId, string? category, string? search, CancellationToken cancellationToken);
    Task<VaultDocumentViewModel> AcknowledgeVaultDocumentAsync(Guid tenantId, Guid userId, Guid documentId, string? ipAddress, CancellationToken cancellationToken);

    Task<IReadOnlyList<DirectoryEmployeeViewModel>> GetDirectoryAsync(Guid tenantId, string? search, string? department, CancellationToken cancellationToken);
    Task<MyTeamViewModel> GetMyTeamAsync(Guid tenantId, Guid userId, CancellationToken cancellationToken);
    Task<IReadOnlyList<CoreLookupOptionViewModel>> GetColleagueOptionsAsync(Guid tenantId, CancellationToken cancellationToken);

    Task<IReadOnlyList<GoalItemViewModel>> GetGoalsAsync(Guid tenantId, Guid userId, string? cycleCode, string? level, CancellationToken cancellationToken);
    Task<GoalItemViewModel> CreateGoalAsync(Guid tenantId, Guid userId, CreateGoalRequest request, CancellationToken cancellationToken);
    Task<GoalItemViewModel> CheckInGoalAsync(Guid tenantId, Guid userId, Guid goalId, GoalCheckInRequest request, CancellationToken cancellationToken);

    Task<IReadOnlyList<KnowledgeArticleViewModel>> GetKnowledgeArticlesAsync(Guid tenantId, string? category, string? search, CancellationToken cancellationToken);
    Task<KnowledgeArticleViewModel> CreateKnowledgeArticleAsync(Guid tenantId, Guid userId, SaveKnowledgeArticleRequest request, CancellationToken cancellationToken);
    Task<KnowledgeArticleViewModel> UpdateKnowledgeArticleAsync(Guid tenantId, Guid userId, Guid articleId, SaveKnowledgeArticleRequest request, CancellationToken cancellationToken);
    Task DeleteKnowledgeArticleAsync(Guid tenantId, Guid articleId, CancellationToken cancellationToken);

    Task<UserSettingsViewModel> GetUserSettingsAsync(Guid tenantId, Guid userId, CancellationToken cancellationToken);
    Task<UserSettingsViewModel> UpdateUserPreferencesAsync(Guid tenantId, Guid userId, UpdateUserPreferencesRequest request, CancellationToken cancellationToken);
    Task<PersonalChangeRequestViewModel> CreatePersonalChangeRequestAsync(Guid tenantId, Guid userId, CreatePersonalChangeRequest request, CancellationToken cancellationToken);

    Task<IReadOnlyList<HelpGuideItemViewModel>> GetHelpGuidesAsync(Guid tenantId, IReadOnlyList<string> enabledModules, string? itemType, string? search, CancellationToken cancellationToken);

    Task<IReadOnlyList<OvertimeRequestViewModel>> GetOvertimeRequestsAsync(Guid tenantId, Guid userId, CancellationToken cancellationToken);
    Task<OvertimeRequestViewModel> CreateOvertimeRequestAsync(Guid tenantId, Guid userId, CreateOvertimeRequest request, CancellationToken cancellationToken);
    Task CancelOvertimeRequestAsync(Guid tenantId, Guid userId, Guid overtimeId, CancellationToken cancellationToken);

    Task<IReadOnlyList<EmployeePayslipViewModel>> GetPayslipsAsync(Guid tenantId, Guid userId, CancellationToken cancellationToken);
}
