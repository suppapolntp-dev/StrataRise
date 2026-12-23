namespace StrataRise.Application.Features.Hrm;

public sealed record ReviewOvertimeRequestPayload(bool Approve, string? Comment);

public interface IHrmOvertimeReviewRepository
{
    Task<HrmOvertimeSummaryViewModel> ReviewOvertimeAsync(
        Guid overtimeRequestId,
        Guid approverUserId,
        bool approve,
        string? comment,
        CancellationToken ct = default);
}
