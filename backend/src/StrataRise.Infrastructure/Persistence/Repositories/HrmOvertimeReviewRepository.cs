using Microsoft.EntityFrameworkCore;
using StrataRise.Application.Features.Hrm;
using StrataRise.Domain.Common;

namespace StrataRise.Infrastructure.Persistence.Repositories;

public sealed class HrmOvertimeReviewRepository : IHrmOvertimeReviewRepository
{
    private readonly AppDbContext _db;

    public HrmOvertimeReviewRepository(AppDbContext db)
    {
        _db = db;
    }

    public async Task<HrmOvertimeSummaryViewModel> ReviewOvertimeAsync(
        Guid overtimeRequestId,
        Guid approverUserId,
        bool approve,
        string? comment,
        CancellationToken ct = default)
    {
        var entity = await _db.OvertimeRequests
            .FirstOrDefaultAsync(o => o.Id == overtimeRequestId, ct)
            ?? throw new KeyNotFoundException("Overtime request not found.");

        entity.Review(approve, approverUserId, comment);
        await _db.SaveChangesAsync(ct);

        var empName = await _db.EmployeeProfiles.AsNoTracking()
            .Where(p => p.UserId == entity.UserId)
            .Select(p => p.FullNameEn)
            .FirstOrDefaultAsync(ct) ?? "Employee";

        return new HrmOvertimeSummaryViewModel(
            entity.Id,
            entity.RequestNumber,
            empName,
            entity.WorkDate,
            entity.StartTime,
            entity.EndTime,
            entity.Hours,
            entity.Reason,
            entity.Status);
    }
}
