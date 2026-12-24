namespace StrataRise.Application.Features.Hrm;

public sealed record HrmInternshipConfigViewModel(
    string Criterion1Label,
    int Criterion1Weight,
    string Criterion2Label,
    int Criterion2Weight,
    string Criterion3Label,
    int Criterion3Weight,
    decimal PassScoreThreshold,
    string CertificatePrefix,
    string DefaultSignerName,
    string DefaultSignerTitle,
    string CompanyDisplayName);

public sealed record UpdateHrmInternshipConfigRequest(
    string Criterion1Label,
    int Criterion1Weight,
    string Criterion2Label,
    int Criterion2Weight,
    string Criterion3Label,
    int Criterion3Weight,
    decimal PassScoreThreshold,
    string CertificatePrefix,
    string DefaultSignerName,
    string DefaultSignerTitle,
    string CompanyDisplayName);

public sealed record HrmInternshipViewModel(
    Guid Id,
    Guid CompanyId,
    string InternCode,
    string FullNameTh,
    string FullNameEn,
    string Email,
    string Phone,
    string University,
    string Faculty,
    string StudentCode,
    string InternshipType,
    string DepartmentName,
    string PositionTitle,
    string ProjectTitle,
    DateOnly StartDate,
    DateOnly EndDate,
    int TotalDays,
    decimal DailyAllowance,
    Guid? UserId,
    DateTimeOffset? AccountAccessExpiresAt,
    Guid? MentorEmployeeId,
    string MentorName,
    Guid? TeamLeadEmployeeId,
    string TeamLeadName,
    Guid? HrOwnerEmployeeId,
    string HrOwnerName,
    string Status,
    int? EvalScore1,
    int? EvalScore2,
    int? EvalScore3,
    decimal? EvalWeightedTotal,
    string EvalComment,
    string EvalSubmittedBy,
    DateTimeOffset? EvalSubmittedAt,
    string HrReviewedBy,
    DateTimeOffset? HrReviewedAt,
    string HrReviewNote,
    string OverrideReason,
    bool HasCertificate,
    string? CertificateNumber);

public sealed record UpsertHrmInternshipRequest(
    string InternCode,
    string FullNameTh,
    string FullNameEn,
    string Email,
    string Phone,
    string University,
    string Faculty,
    string StudentCode,
    string InternshipType,
    string DepartmentName,
    string PositionTitle,
    string ProjectTitle,
    DateOnly StartDate,
    DateOnly EndDate,
    decimal DailyAllowance,
    Guid? UserId,
    Guid? MentorEmployeeId,
    string MentorName,
    Guid? TeamLeadEmployeeId,
    string TeamLeadName,
    Guid? HrOwnerEmployeeId,
    string HrOwnerName,
    string? Status);

public sealed record SubmitInternEvaluationRequest(
    int Score1,
    int Score2,
    int Score3,
    string Comment);

public sealed record HrReviewInternRequest(
    string DecisionStatus,
    string ReviewNote,
    string? OverrideReason,
    int? OverrideScore1,
    int? OverrideScore2,
    int? OverrideScore3);

public sealed record IssueCertificateRequest(
    string? SignerName,
    string? SignerTitle,
    string? CompanyDisplayName);

public sealed record HrmInternshipCertificateViewModel(
    Guid Id,
    Guid InternshipId,
    string CertificateNumber,
    string VerificationCode,
    string CompanyDisplayName,
    string InternFullNameTh,
    string InternFullNameEn,
    string University,
    string Faculty,
    string StudentCode,
    string InternshipType,
    string DepartmentName,
    string PositionTitle,
    string ProjectTitle,
    DateOnly StartDate,
    DateOnly EndDate,
    int TotalDays,
    decimal? FinalScore,
    string SignerName,
    string SignerTitle,
    DateTimeOffset IssuedAt,
    int PrintCount);

public interface IHrmInternshipService
{
    Task<HrmInternshipConfigViewModel> GetConfigAsync(CancellationToken ct = default);
    Task<HrmInternshipConfigViewModel> UpdateConfigAsync(UpdateHrmInternshipConfigRequest request, CancellationToken ct = default);

    Task<IReadOnlyList<HrmInternshipViewModel>> ListAsync(string? status, string? search, bool mineAsHr, Guid currentUserId, CancellationToken ct = default);
    Task<HrmInternshipViewModel?> GetByIdAsync(Guid id, CancellationToken ct = default);
    Task<HrmInternshipViewModel> CreateAsync(UpsertHrmInternshipRequest request, CancellationToken ct = default);
    Task<HrmInternshipViewModel> UpdateAsync(Guid id, UpsertHrmInternshipRequest request, CancellationToken ct = default);
    Task DeleteAsync(Guid id, CancellationToken ct = default);

    Task<HrmInternshipViewModel> HrReviewAsync(Guid id, HrReviewInternRequest request, string reviewerName, CancellationToken ct = default);
    Task<HrmInternshipCertificateViewModel> IssueCertificateAsync(Guid id, IssueCertificateRequest request, Guid issuedByUserId, CancellationToken ct = default);
    Task<HrmInternshipCertificateViewModel?> GetCertificateAsync(Guid id, bool incrementPrintCount, CancellationToken ct = default);

    // Core Mentor/TeamLead operations
    Task<IReadOnlyList<HrmInternshipViewModel>> ListForMentorAsync(Guid currentUserId, bool isAdminOverride, CancellationToken ct = default);
    Task<HrmInternshipViewModel> SubmitEvaluationAsync(Guid id, SubmitInternEvaluationRequest request, Guid currentUserId, string submittedByName, bool isAdminOverride, CancellationToken ct = default);
}
