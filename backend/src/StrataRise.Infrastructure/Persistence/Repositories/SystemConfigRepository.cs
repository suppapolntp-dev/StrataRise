using Microsoft.EntityFrameworkCore;
using StrataRise.Application.Common.Interfaces;
using StrataRise.Application.Features.SystemConfigs;
using StrataRise.Domain.Common;
using StrataRise.Domain.Entities.Platform;

namespace StrataRise.Infrastructure.Persistence.Repositories;

public sealed class SystemConfigRepository : ISystemConfigRepository
{
    private readonly AppDbContext _dbContext;
    private readonly ITenantContext _tenantContext;

    public SystemConfigRepository(AppDbContext dbContext, ITenantContext tenantContext)
    {
        _dbContext = dbContext;
        _tenantContext = tenantContext;
    }

    public async Task<IReadOnlyList<SystemConfigViewModel>> GetConfigsAsync(
        Guid? companyId = null,
        CancellationToken cancellationToken = default)
    {
        var tenantId = _tenantContext.CurrentTenantId
            ?? throw new DomainException("Active tenant context is required.");

        var query = _dbContext.SystemConfigs
            .AsNoTracking()
            .Where(c => c.TenantId == tenantId);

        if (companyId.HasValue)
        {
            query = query.Where(c => c.CompanyId == companyId.Value || c.CompanyId == null);
        }

        return await query
            .OrderBy(c => c.ConfigKey)
            .Select(c => new SystemConfigViewModel(
                c.Id,
                c.CompanyId,
                c.ConfigKey,
                c.ConfigValue,
                c.EffectiveFrom,
                c.Version))
            .ToListAsync(cancellationToken);
    }

    public async Task<SystemConfigViewModel> UpsertConfigAsync(
        string configKey,
        string configValueJson,
        Guid? companyId,
        CancellationToken cancellationToken = default)
    {
        var tenantId = _tenantContext.CurrentTenantId
            ?? throw new DomainException("Active tenant context is required.");

        var normalizedKey = configKey.Trim().ToLowerInvariant();
        var existing = await _dbContext.SystemConfigs
            .FirstOrDefaultAsync(
                c => c.TenantId == tenantId && c.CompanyId == companyId && c.ConfigKey == normalizedKey,
                cancellationToken);

        if (existing is null)
        {
            existing = SystemConfig.Create(
                tenantId,
                companyId,
                normalizedKey,
                configValueJson,
                DateTimeOffset.UtcNow);
            _dbContext.SystemConfigs.Add(existing);
        }
        else
        {
            existing.UpdateValue(configValueJson);
        }

        await _dbContext.SaveChangesAsync(cancellationToken);

        return new SystemConfigViewModel(
            existing.Id,
            existing.CompanyId,
            existing.ConfigKey,
            existing.ConfigValue,
            existing.EffectiveFrom,
            existing.Version);
    }
}
