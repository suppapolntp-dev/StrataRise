using StrataRise.Domain.Entities.Core;

namespace StrataRise.Application.Features.Core;

public interface ICoreWorkTaskRepository
{
    Task<IReadOnlyList<CoreWorkTask>> GetInboxAsync(Guid userId, string? status, CancellationToken ct = default);
    Task<IReadOnlyList<CoreWorkTask>> GetSentAsync(Guid userId, string? status, CancellationToken ct = default);
    Task<IReadOnlyList<CoreWorkTask>> GetHistoryForUserAsync(Guid userId, CancellationToken ct = default);
    Task<CoreWorkTask?> GetByIdAsync(Guid taskId, CancellationToken ct = default);
    Task<int> GetNextSequenceAsync(Guid tenantId, CancellationToken ct = default);
    Task<IReadOnlyList<EmployeeProfile>> GetActiveProfilesAsync(CancellationToken ct = default);
    Task AddAsync(CoreWorkTask task, CancellationToken ct = default);
    Task SaveChangesAsync(CancellationToken ct = default);
}
