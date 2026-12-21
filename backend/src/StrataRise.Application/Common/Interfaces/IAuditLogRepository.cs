using StrataRise.Application.Common.Models;
using StrataRise.Application.Features.AuditLogs;

namespace StrataRise.Application.Common.Interfaces;

public interface IAuditLogRepository
{
    Task<PagedResult<AuditLogViewModel>> GetAuditLogsAsync(
        AuditLogQuery query,
        bool isPlatformAdmin,
        CancellationToken cancellationToken = default);
}
