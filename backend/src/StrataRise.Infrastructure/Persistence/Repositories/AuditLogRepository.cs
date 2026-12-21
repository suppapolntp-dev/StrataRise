using Microsoft.EntityFrameworkCore;
using StrataRise.Application.Common.Interfaces;
using StrataRise.Application.Common.Models;
using StrataRise.Application.Features.AuditLogs;
using StrataRise.Domain.Common;

namespace StrataRise.Infrastructure.Persistence.Repositories;

public sealed class AuditLogRepository : IAuditLogRepository
{
    private readonly AppDbContext _dbContext;
    private readonly ITenantContext _tenantContext;

    public AuditLogRepository(AppDbContext dbContext, ITenantContext tenantContext)
    {
        _dbContext = dbContext;
        _tenantContext = tenantContext;
    }

    public async Task<PagedResult<AuditLogViewModel>> GetAuditLogsAsync(
        AuditLogQuery query,
        bool isPlatformAdmin,
        CancellationToken cancellationToken = default)
    {
        var logsQuery = _dbContext.AuditLogs.AsNoTracking();

        if (!isPlatformAdmin)
        {
            var tenantId = _tenantContext.CurrentTenantId
                ?? throw new DomainException("Active tenant context is required.");
            logsQuery = logsQuery.Where(a => a.TenantId == tenantId);
        }

        if (!string.IsNullOrWhiteSpace(query.ModuleKey))
        {
            var module = query.ModuleKey.Trim().ToLowerInvariant();
            logsQuery = logsQuery.Where(a => a.ModuleKey == module);
        }

        if (!string.IsNullOrWhiteSpace(query.EntityName))
        {
            var entity = query.EntityName.Trim();
            logsQuery = logsQuery.Where(a => a.EntityName == entity);
        }

        if (!string.IsNullOrWhiteSpace(query.Action))
        {
            var action = query.Action.Trim().ToUpperInvariant();
            logsQuery = logsQuery.Where(a => a.Action == action);
        }

        if (query.ActorUserId.HasValue)
        {
            logsQuery = logsQuery.Where(a => a.ActorUserId == query.ActorUserId.Value);
        }

        if (query.FromUtc.HasValue)
        {
            logsQuery = logsQuery.Where(a => a.OccurredAt >= query.FromUtc.Value);
        }

        if (query.ToUtc.HasValue)
        {
            logsQuery = logsQuery.Where(a => a.OccurredAt <= query.ToUtc.Value);
        }

        var totalCount = await logsQuery.CountAsync(cancellationToken);

        var items = await logsQuery
            .OrderByDescending(a => a.OccurredAt)
            .Skip((query.NormalizedPage - 1) * query.NormalizedPageSize)
            .Take(query.NormalizedPageSize)
            .Select(a => new AuditLogViewModel(
                a.Id,
                a.TenantId,
                a.ActorUserId,
                a.CorrelationId,
                a.ModuleKey,
                a.EntityName,
                a.EntityId,
                a.Action,
                a.OldValues,
                a.NewValues,
                a.IpAddress,
                a.OccurredAt))
            .ToListAsync(cancellationToken);

        return new PagedResult<AuditLogViewModel>(items, totalCount, query.NormalizedPage, query.NormalizedPageSize);
    }
}
