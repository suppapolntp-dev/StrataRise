namespace StrataRise.Application.Features.Hrm;

public sealed record HrmBuddySummaryViewModel(
    Guid AssignmentId,
    Guid MentorEmployeeId,
    string MentorCode,
    string MentorNameTh,
    string MentorDepartment,
    string MentorPosition,
    DateOnly StartDate,
    string Status);

public sealed record ReplaceEmployeeBuddiesRequest(
    IReadOnlyList<Guid> MentorEmployeeIds,
    string? Note = null);

public sealed record HrmProbationEvaluationViewModel(
    Guid Id,
    Guid EmployeeProfileId,
    string EmployeeCode,
    string EmployeeNameTh,
    string DepartmentName,
    string PositionTitle,
    string EmploymentStatus,
    DateOnly JoinedDate,
    int MilestoneDay,
    int? Score1,
    int? Score2,
    int? Score3,
    decimal? WeightedTotal,
    string Comment,
    string SubmittedByName,
    DateTimeOffset? SubmittedAt,
    string HrDecision,
    string HrNote,
    string HrReviewedBy,
    DateTimeOffset? HrReviewedAt);

public sealed record SubmitProbationEvaluationRequest(
    Guid EmployeeProfileId,
    int MilestoneDay,
    int Score1,
    int Score2,
    int Score3,
    string? Comment);

public sealed record HrReviewProbationRequest(
    string Decision,
    string? Note);

public sealed record CoreProbationMenteeViewModel(
    Guid EmployeeProfileId,
    string EmployeeCode,
    string FullNameTh,
    string DepartmentName,
    string PositionTitle,
    string EmploymentStatus,
    DateOnly JoinedDate,
    IReadOnlyList<HrmProbationEvaluationViewModel> Evaluations);

public interface IHrmMentoringService
{
    Task<IReadOnlyList<HrmBuddySummaryViewModel>> ListEmployeeBuddiesAsync(
        Guid employeeProfileId,
        CancellationToken ct = default);

    Task<IReadOnlyList<HrmBuddySummaryViewModel>> ReplaceEmployeeBuddiesAsync(
        Guid employeeProfileId,
        ReplaceEmployeeBuddiesRequest request,
        CancellationToken ct = default);

    Task<IReadOnlyList<HrmProbationEvaluationViewModel>> ListProbationEvaluationsAsync(
        Guid? employeeProfileId,
        CancellationToken ct = default);

    Task<HrmProbationEvaluationViewModel> HrReviewProbationAsync(
        Guid evaluationId,
        HrReviewProbationRequest request,
        string actorName,
        CancellationToken ct = default);

    Task<IReadOnlyList<CoreProbationMenteeViewModel>> ListMyProbationMenteesAsync(
        Guid currentUserId,
        bool isAdminOverride,
        CancellationToken ct = default);

    Task<HrmProbationEvaluationViewModel> SubmitProbationEvaluationAsync(
        SubmitProbationEvaluationRequest request,
        Guid currentUserId,
        string actorName,
        bool isAdminOverride,
        CancellationToken ct = default);
}
