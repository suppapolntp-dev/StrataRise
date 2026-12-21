using StrataRise.Application.Common.Interfaces;
using StrataRise.Application.Common.Models;

namespace StrataRise.Application.Features.AuditLogs;

public sealed class AuditLogService
{
    private readonly IAuditLogRepository _repository;

    public AuditLogService(IAuditLogRepository repository)
    {
        _repository = repository;
    }

    public Task<PagedResult<AuditLogViewModel>> GetAuditLogsAsync(
        AuditLogQuery query,
        bool isPlatformAdmin,
        CancellationToken cancellationToken = default)
    {
        return _repository.GetAuditLogsAsync(query, isPlatformAdmin, cancellationToken);
    }
}
