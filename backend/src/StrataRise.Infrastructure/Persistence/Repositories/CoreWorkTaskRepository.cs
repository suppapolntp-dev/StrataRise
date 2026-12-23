using Microsoft.EntityFrameworkCore;
using StrataRise.Application.Features.Core;
using StrataRise.Domain.Entities.Core;

namespace StrataRise.Infrastructure.Persistence.Repositories;

public sealed class CoreWorkTaskRepository : ICoreWorkTaskRepository
{
    private readonly AppDbContext _db;

    public CoreWorkTaskRepository(AppDbContext db)
    {
        _db = db;
    }

    public async Task<IReadOnlyList<CoreWorkTask>> GetInboxAsync(Guid userId, string? status, CancellationToken ct = default)
    {
        var query = _db.CoreWorkTasks.AsNoTracking()
            .Where(x => x.AssigneeUserId == userId);

        if (!string.IsNullOrWhiteSpace(status))
        {
            var normalized = status.Trim().ToUpperInvariant();
            query = query.Where(x => x.Status == normalized);
        }

        return await query
            .OrderByDescending(x => x.CreatedAt)
            .ToListAsync(ct);
    }

    public async Task<IReadOnlyList<CoreWorkTask>> GetSentAsync(Guid userId, string? status, CancellationToken ct = default)
    {
        var query = _db.CoreWorkTasks.AsNoTracking()
            .Where(x => x.SenderUserId == userId);

        if (!string.IsNullOrWhiteSpace(status))
        {
            var normalized = status.Trim().ToUpperInvariant();
            query = query.Where(x => x.Status == normalized);
        }

        return await query
            .OrderByDescending(x => x.CreatedAt)
            .ToListAsync(ct);
    }

    public async Task<IReadOnlyList<CoreWorkTask>> GetHistoryForUserAsync(Guid userId, CancellationToken ct = default)
    {
        return await _db.CoreWorkTasks.AsNoTracking()
            .Where(x => (x.AssigneeUserId == userId || x.SenderUserId == userId)
                && (x.Status == WorkTaskStatuses.Done || x.Status == WorkTaskStatuses.Cancelled))
            .OrderByDescending(x => x.CompletedAt ?? x.UpdatedAt ?? x.CreatedAt)
            .ToListAsync(ct);
    }

    public Task<CoreWorkTask?> GetByIdAsync(Guid taskId, CancellationToken ct = default)
        => _db.CoreWorkTasks.FirstOrDefaultAsync(x => x.Id == taskId, ct);

    public async Task<int> GetNextSequenceAsync(Guid tenantId, CancellationToken ct = default)
    {
        var count = await _db.CoreWorkTasks.IgnoreQueryFilters()
            .CountAsync(x => x.TenantId == tenantId, ct);
        return count + 1;
    }

    public async Task<IReadOnlyList<EmployeeProfile>> GetActiveProfilesAsync(CancellationToken ct = default)
    {
        return await _db.EmployeeProfiles.AsNoTracking()
            .Where(x => x.EmploymentStatus != EmploymentStatuses.Resigned)
            .ToListAsync(ct);
    }

    public Task AddAsync(CoreWorkTask task, CancellationToken ct = default)
        => _db.CoreWorkTasks.AddAsync(task, ct).AsTask();

    public Task SaveChangesAsync(CancellationToken ct = default)
        => _db.SaveChangesAsync(ct);
}
