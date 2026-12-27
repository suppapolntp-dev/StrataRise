namespace StrataRise.Application.Features.Core;

public sealed record CoreDashboardViewModel(
    string DisplayName,
    string PositionTitle,
    string DepartmentName,
    decimal AnnualLeaveRemaining,
    decimal SickLeaveRemaining,
    int PendingApprovalsCount,
    int UnreadVaultCount,
    decimal WelfareMedicalRemaining,
    decimal WelfareMedicalLimit,
    AttendanceItemViewModel? TodayAttendance,
    IReadOnlyList<ApprovalInboxItemViewModel> PendingApprovalsPreview,
    IReadOnlyList<GoalItemViewModel> QuickGoals,
    IReadOnlyList<int> WeeklyAttendanceBars,
    IReadOnlyList<int> PendingTrendBars);

public sealed record AttendanceItemViewModel(
    Guid Id,
    DateOnly WorkDate,
    DateTimeOffset? ClockInAt,
    DateTimeOffset? ClockOutAt,
    string ShiftCode,
    string WorkMode,
    string Status,
    int LateMinutes,
    int OvertimeMinutes,
    string? Note);

public sealed record ClockActionRequest(string? WorkMode, string? Note);

public sealed record ShiftSwapViewModel(
    Guid Id,
    Guid RequesterUserId,
    string RequesterName,
    Guid? TargetUserId,
    string? TargetName,
    DateOnly WorkDate,
    string CurrentShiftCode,
    string RequestedShiftCode,
    string Reason,
    string Status,
    DateTimeOffset CreatedAt);

public sealed record CreateShiftSwapRequest(
    Guid? TargetUserId,
    DateOnly WorkDate,
    string CurrentShiftCode,
    string RequestedShiftCode,
    string Reason);

public sealed record LeaveBalanceViewModel(
    decimal AnnualRemaining,
    decimal SickRemaining,
    decimal PersonalRemaining,
    decimal PendingDays);

public sealed record LeaveRequestViewModel(
    Guid Id,
    Guid UserId,
    string EmployeeName,
    string DepartmentName,
    string LeaveType,
    DateOnly StartDate,
    DateOnly EndDate,
    decimal DaysCount,
    string Reason,
    string Status,
    string? ReviewComment,
    DateTimeOffset CreatedAt,
    DateTimeOffset? ReviewedAt);

public sealed record LeavesOverviewViewModel(
    LeaveBalanceViewModel Balance,
    IReadOnlyList<LeaveRequestViewModel> Items);

public sealed record CreateLeaveRequest(
    string LeaveType,
    DateOnly StartDate,
    DateOnly EndDate,
    decimal DaysCount,
    string Reason);

public sealed record ApprovalInboxItemViewModel(
    Guid Id,
    string ItemType,
    string ReferenceCode,
    string Title,
    string RequesterName,
    string DepartmentName,
    DateTimeOffset SubmittedAt,
    decimal? Amount,
    decimal? DaysCount,
    string Status,
    string DetailText);

public sealed record ApprovalActionRequest(
    string ItemType,
    bool Approve,
    string? Comment);

public sealed record MyRequestSummaryViewModel(
    int PendingCount,
    int ApprovedCount,
    int RejectedCount,
    int CancelledCount,
    int TotalCount);

public sealed record MyRequestItemViewModel(
    Guid Id,
    string ItemType,
    string ReferenceCode,
    string Title,
    DateTimeOffset SubmittedAt,
    decimal? Amount,
    decimal? DaysCount,
    string Status,
    string DetailText,
    string? ReviewComment,
    bool CanCancel);

public sealed record MyRequestsOverviewViewModel(
    MyRequestSummaryViewModel Summary,
    IReadOnlyList<MyRequestItemViewModel> Items);

public sealed record ServiceResourceItemViewModel(
    Guid Id,
    string Category,
    string Code,
    string Name,
    string Description,
    int QuantityTotal,
    bool IsActive);

public sealed record CreateServiceResourceRequest(
    string Category,
    string Code,
    string Name,
    string? Description,
    int QuantityTotal);

public sealed record DelegationViewModel(
    Guid Id,
    Guid DelegatorUserId,
    string DelegatorName,
    Guid DelegateUserId,
    string DelegateName,
    DateOnly StartDate,
    DateOnly EndDate,
    string ModuleScope,
    string Reason,
    bool IsActive);

public sealed record CreateDelegationRequest(
    Guid DelegateUserId,
    DateOnly StartDate,
    DateOnly EndDate,
    string ModuleScope,
    string Reason);

public sealed record ServiceRequestViewModel(
    Guid Id,
    string RequestNumber,
    Guid RequesterUserId,
    string RequesterName,
    string Category,
    string Title,
    string Description,
    string Priority,
    string Status,
    DateOnly? NeededDate,
    string? ReviewComment,
    DateTimeOffset CreatedAt);

public sealed record CreateServiceRequest(
    string Category,
    string Title,
    string Description,
    string Priority,
    DateOnly? NeededDate);

public sealed record ExpenseClaimViewModel(
    Guid Id,
    string ClaimNumber,
    Guid UserId,
    string EmployeeName,
    string Category,
    string Title,
    DateOnly ExpenseDate,
    decimal Amount,
    string CurrencyCode,
    string? ReceiptFileName,
    long? ReceiptSizeBytes,
    string? Note,
    string Status,
    string? ReviewComment,
    DateTimeOffset CreatedAt,
    Guid? PartnerId = null,
    string? PartnerName = null,
    Guid? DealId = null,
    string? DealCode = null,
    string? DealTitle = null,
    string? Venue = null,
    string? Attendees = null);

public sealed record ExpensesOverviewViewModel(
    decimal MedicalLimit,
    decimal MedicalUsed,
    decimal MedicalRemaining,
    decimal PendingTotal,
    decimal ApprovedTotal,
    IReadOnlyList<ExpenseClaimViewModel> Items);

public sealed record CreateExpenseClaimRequest(
    string Category,
    string Title,
    DateOnly ExpenseDate,
    decimal Amount,
    string? ReceiptFileName,
    long? ReceiptSizeBytes,
    string? Note,
    Guid? PartnerId = null,
    Guid? DealId = null,
    string? Venue = null,
    string? Attendees = null);

public sealed record VaultDocumentViewModel(
    Guid Id,
    string DocCode,
    string Title,
    string Category,
    string Version,
    string ContentSummary,
    string FileName,
    bool RequiresAck,
    DateTimeOffset PublishedAt,
    string PublishedByName,
    bool IsAcknowledged,
    DateTimeOffset? AcknowledgedAt,
    string? AcknowledgedIp);

public sealed record DirectoryEmployeeViewModel(
    Guid Id,
    Guid? UserId,
    Guid? ManagerProfileId,
    string EmployeeCode,
    string FullNameTh,
    string FullNameEn,
    string Email,
    string Phone,
    string DepartmentName,
    string PositionTitle,
    string WorkLocation,
    DateOnly JoinedDate,
    string EmploymentStatus);

public sealed record MyTeamViewModel(
    DirectoryEmployeeViewModel? Self,
    DirectoryEmployeeViewModel? DirectManager,
    DirectoryEmployeeViewModel? DepartmentHead,
    IReadOnlyList<DirectoryEmployeeViewModel> Teammates,
    IReadOnlyList<DirectoryEmployeeViewModel> DirectReports);

public sealed record GoalItemViewModel(
    Guid Id,
    Guid OwnerUserId,
    string OwnerName,
    string CycleCode,
    string Level,
    string Title,
    string MetricUnit,
    decimal TargetValue,
    decimal CurrentValue,
    int ProgressPercent,
    string Status,
    string? LastCheckInNote,
    DateTimeOffset? LastCheckInAt);

public sealed record CreateGoalRequest(
    string CycleCode,
    string Level,
    string Title,
    string MetricUnit,
    decimal TargetValue,
    decimal CurrentValue);

public sealed record GoalCheckInRequest(
    decimal CurrentValue,
    string? StatusOverride,
    string? Note);

public sealed record KnowledgeArticleViewModel(
    Guid Id,
    string Slug,
    string Category,
    string Title,
    string Summary,
    string BodyMarkdown,
    string UpdatedByName,
    int Version,
    DateTimeOffset UpdatedAt);

public sealed record SaveKnowledgeArticleRequest(
    string Category,
    string Title,
    string Summary,
    string BodyMarkdown);

public sealed record UserSettingsViewModel(
    string DisplayName,
    string Email,
    string Theme,
    string Language,
    bool EmailNotifications,
    bool PushNotifications,
    bool ApprovalAlerts,
    bool WeeklyDigest,
    string? Phone,
    string? EmergencyContactName,
    string? EmergencyContactPhone,
    string? AddressText,
    IReadOnlyList<PersonalChangeRequestViewModel> ChangeRequests);

public sealed record UpdateUserPreferencesRequest(
    string Theme,
    string Language,
    bool EmailNotifications,
    bool PushNotifications,
    bool ApprovalAlerts,
    bool WeeklyDigest,
    string? Phone,
    string? EmergencyContactName,
    string? EmergencyContactPhone,
    string? AddressText);

public sealed record PersonalChangeRequestViewModel(
    Guid Id,
    string FieldName,
    string OldValue,
    string NewValue,
    string Reason,
    string Status,
    string? ReviewComment,
    DateTimeOffset CreatedAt);

public sealed record CreatePersonalChangeRequest(
    string FieldName,
    string OldValue,
    string NewValue,
    string Reason);

public sealed record HelpGuideItemViewModel(
    Guid Id,
    string ModuleKey,
    string ItemType,
    string TitleTh,
    string TitleEn,
    string BodyTh,
    string BodyEn,
    string? VersionTag,
    int DisplayOrder);

public sealed record CoreLookupOptionViewModel(
    Guid UserId,
    string DisplayName,
    string DepartmentName,
    string PositionTitle);

public sealed record OvertimeRequestViewModel(
    Guid Id,
    string RequestNumber,
    Guid UserId,
    string EmployeeName,
    DateOnly WorkDate,
    string StartTime,
    string EndTime,
    decimal Hours,
    string Reason,
    string Status,
    string? ReviewComment,
    DateTimeOffset CreatedAt);

public sealed record CreateOvertimeRequest(
    DateOnly WorkDate,
    string StartTime,
    string EndTime,
    decimal Hours,
    string Reason);

public sealed record EmployeePayslipViewModel(
    Guid Id,
    string PeriodCode,
    DateOnly PayDate,
    decimal BaseSalary,
    decimal OvertimePay,
    decimal AllowancePay,
    decimal GrossIncome,
    decimal TaxDeduction,
    decimal SocialSecurityDeduction,
    decimal ProvidentFundDeduction,
    decimal TotalDeductions,
    decimal NetPay,
    bool IsLocked);
