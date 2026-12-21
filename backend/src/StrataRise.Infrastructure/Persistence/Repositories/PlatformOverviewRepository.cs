using Microsoft.EntityFrameworkCore;
using StrataRise.Application.Common.Interfaces;
using StrataRise.Application.Features.Platform;

namespace StrataRise.Infrastructure.Persistence.Repositories;

/// <summary>
/// Queries Slice 0 platform overview directly from PostgreSQL without hardcoded data.
/// </summary>
public sealed class PlatformOverviewRepository : IPlatformOverviewRepository
{
    private readonly AppDbContext _dbContext;
    private readonly ITenantContext _tenantContext;

    public PlatformOverviewRepository(AppDbContext dbContext, ITenantContext tenantContext)
    {
        _dbContext = dbContext;
        _tenantContext = tenantContext;
    }

    public async Task<PlatformOverviewViewModel> GetOverviewAsync(CancellationToken cancellationToken = default)
    {
        var previousTenant = _tenantContext.CurrentTenantId;
        var previousCompany = _tenantContext.CurrentCompanyId;
        var previousBranch = _tenantContext.CurrentBranchId;
        var previousUser = _tenantContext.CurrentUserId;

        try
        {
            _tenantContext.SetTenant(null, null, null, previousUser);

            var tenants = await _dbContext.Tenants
                .AsNoTracking()
                .OrderBy(t => t.CreatedAt)
                .Select(t => new
                {
                    t.Id,
                    t.Slug,
                    t.Name,
                    t.Status,
                    t.PlanCode,
                    t.MaxEmployees
                })
                .ToListAsync(cancellationToken);

            var totalPermissions = await _dbContext.Permissions
                .AsNoTracking()
                .CountAsync(cancellationToken);

            var tenantSummaries = new List<TenantSummaryViewModel>();
            var totalRoles = 0;
            var totalActiveConfigs = 0;

            foreach (var tenant in tenants)
            {
                _tenantContext.SetTenant(tenant.Id, null, null, previousUser);

                var modules = await _dbContext.TenantModuleEntitlements
                    .AsNoTracking()
                    .Where(m => m.TenantId == tenant.Id)
                    .OrderBy(m => m.ModuleKey)
                    .Select(m => new ModuleEntitlementViewModel(m.ModuleKey, m.IsEnabled, m.EffectiveFrom))
                    .ToListAsync(cancellationToken);

                var tenantRolesCount = await _dbContext.Roles
                    .AsNoTracking()
                    .CountAsync(r => r.TenantId == tenant.Id, cancellationToken);

                var tenantConfigsCount = await _dbContext.SystemConfigs
                    .AsNoTracking()
                    .CountAsync(c => c.TenantId == tenant.Id, cancellationToken);

                totalRoles += tenantRolesCount;
                totalActiveConfigs += tenantConfigsCount;

                tenantSummaries.Add(new TenantSummaryViewModel(
                    tenant.Id,
                    tenant.Slug,
                    tenant.Name,
                    tenant.Status,
                    tenant.PlanCode,
                    tenant.MaxEmployees,
                    modules));
            }

            return new PlatformOverviewViewModel(
                tenants.Count,
                totalPermissions,
                totalRoles,
                totalActiveConfigs,
                tenantSummaries);
        }
        finally
        {
            _tenantContext.SetTenant(previousTenant, previousCompany, previousBranch, previousUser);
        }
    }
}
