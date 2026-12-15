using Microsoft.EntityFrameworkCore;
using StrataRise.Application.Common.Interfaces;
using StrataRise.Application.Common.Models;
using StrataRise.Application.Features.Platform;
using StrataRise.Domain.Common;
using StrataRise.Domain.Entities.Identity;
using StrataRise.Domain.Entities.Platform;
using StrataRise.Domain.Entities.Tenancy;

namespace StrataRise.Infrastructure.Persistence.Repositories;

public sealed class PlatformManagementRepository : IPlatformManagementRepository
{
    private readonly AppDbContext _dbContext;
    private readonly ITenantContext _tenantContext;

    public PlatformManagementRepository(AppDbContext dbContext, ITenantContext tenantContext)
    {
        _dbContext = dbContext;
        _tenantContext = tenantContext;
    }

    public async Task<PagedResult<TenantSummaryViewModel>> GetTenantsAsync(
        PagedQuery query,
        CancellationToken cancellationToken = default)
    {
        var totalCount = await _dbContext.Tenants.AsNoTracking().CountAsync(cancellationToken);

        var tenants = await _dbContext.Tenants
            .AsNoTracking()
            .OrderBy(t => t.CreatedAt)
            .Skip((query.NormalizedPage - 1) * query.NormalizedPageSize)
            .Take(query.NormalizedPageSize)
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

        var items = new List<TenantSummaryViewModel>();
        foreach (var tenant in tenants)
        {
            _tenantContext.SetTenant(tenant.Id);
            var modules = await _dbContext.TenantModuleEntitlements
                .AsNoTracking()
                .Where(m => m.TenantId == tenant.Id)
                .OrderBy(m => m.ModuleKey)
                .Select(m => new ModuleEntitlementViewModel(m.ModuleKey, m.IsEnabled, m.EffectiveFrom))
                .ToListAsync(cancellationToken);

            items.Add(new TenantSummaryViewModel(
                tenant.Id,
                tenant.Slug,
                tenant.Name,
                tenant.Status,
                tenant.PlanCode,
                tenant.MaxEmployees,
                modules));
        }

        _tenantContext.SetTenant(null);

        return new PagedResult<TenantSummaryViewModel>(
            items,
            totalCount,
            query.NormalizedPage,
            query.NormalizedPageSize);
    }

    public async Task<TenantSummaryViewModel> CreateTenantAsync(
        CreateTenantRequestViewModel request,
        Guid? actorUserId,
        CancellationToken cancellationToken = default)
    {
        var slug = request.Slug.Trim().ToLowerInvariant();
        var exists = await _dbContext.Tenants.AsNoTracking().AnyAsync(t => t.Slug == slug, cancellationToken);
        if (exists)
        {
            throw new DomainException($"Tenant slug '{slug}' already exists.");
        }

        var now = DateTimeOffset.UtcNow;
        var tenant = Tenant.Create(
            slug,
            request.Name,
            request.PlanCode,
            request.MaxEmployees,
            request.MaxStorageMb);

        await using var transaction = await _dbContext.Database.BeginTransactionAsync(cancellationToken);

        _dbContext.Tenants.Add(tenant);
        await _dbContext.SaveChangesAsync(cancellationToken);

        // Bind tenant context inside explicit transaction so FORCE RLS allows inserting child rows
        _tenantContext.SetTenant(tenant.Id);

        var moduleViews = new List<ModuleEntitlementViewModel>();
        var distinctModules = request.EnabledModules
            .Where(m => !string.IsNullOrWhiteSpace(m))
            .Select(m => m.Trim().ToLowerInvariant())
            .Distinct()
            .ToList();

        foreach (var moduleKey in distinctModules)
        {
            var entitlement = TenantModuleEntitlement.Create(tenant.Id, moduleKey, true, now);
            _dbContext.TenantModuleEntitlements.Add(entitlement);
            moduleViews.Add(new ModuleEntitlementViewModel(entitlement.ModuleKey, entitlement.IsEnabled, entitlement.EffectiveFrom));
        }

        var company = Company.Create(
            tenant.Id,
            request.DefaultCompanyCode,
            request.DefaultCompanyNameTh,
            request.DefaultCompanyNameEn,
            isDefault: true);
        _dbContext.Companies.Add(company);
        await _dbContext.SaveChangesAsync(cancellationToken);

        _dbContext.Branches.Add(Branch.Create(
            tenant.Id,
            company.Id,
            "HQ-01",
            "สำนักงานใหญ่",
            "Headquarters",
            isHq: true));

        (string Code, string Name)[] defaultRoles =
        [
            ("USER", "User"),
            ("OPERATION", "Operation"),
            ("HR", "HR"),
            ("ACCOUNTING", "Accounting"),
            ("ADMIN", "Admin"),
            ("IT", "IT")
        ];

        foreach (var (code, name) in defaultRoles)
        {
            _dbContext.Roles.Add(Role.Create(tenant.Id, code, name, isSystem: true));
        }

        _dbContext.AuditLogs.Add(AuditLog.Create(
            tenant.Id,
            actorUserId,
            "platform-create-tenant",
            "platform-saas",
            "Tenant",
            tenant.Id,
            "CREATE_TENANT",
            newValuesJson: $"{{\"slug\":\"{tenant.Slug}\"}}"));

        await _dbContext.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);
        _tenantContext.SetTenant(null);

        return new TenantSummaryViewModel(
            tenant.Id,
            tenant.Slug,
            tenant.Name,
            tenant.Status,
            tenant.PlanCode,
            tenant.MaxEmployees,
            moduleViews);
    }

    public async Task<TenantSummaryViewModel> UpdateTenantEntitlementsAsync(
        Guid tenantId,
        UpdateEntitlementsRequestViewModel request,
        Guid? actorUserId,
        CancellationToken cancellationToken = default)
    {
        var tenant = await _dbContext.Tenants
            .AsNoTracking()
            .FirstOrDefaultAsync(t => t.Id == tenantId, cancellationToken);

        if (tenant is null)
        {
            throw new KeyNotFoundException("Tenant not found.");
        }

        var now = DateTimeOffset.UtcNow;
        await using var transaction = await _dbContext.Database.BeginTransactionAsync(cancellationToken);
        _tenantContext.SetTenant(tenantId);

        var existing = await _dbContext.TenantModuleEntitlements
            .Where(m => m.TenantId == tenantId)
            .ToListAsync(cancellationToken);

        foreach (var item in request.Modules)
        {
            var key = item.ModuleKey.Trim().ToLowerInvariant();
            var match = existing.FirstOrDefault(e => e.ModuleKey == key);
            if (match is null)
            {
                var created = TenantModuleEntitlement.Create(tenantId, key, item.IsEnabled, now, item.EffectiveTo);
                _dbContext.TenantModuleEntitlements.Add(created);
                existing.Add(created);
            }
            else
            {
                match.SetEnabled(item.IsEnabled, item.EffectiveTo);
            }
        }

        _dbContext.AuditLogs.Add(AuditLog.Create(
            tenantId,
            actorUserId,
            "platform-update-entitlements",
            "platform-saas",
            "TenantModuleEntitlement",
            tenantId,
            "UPDATE_ENTITLEMENTS"));

        await _dbContext.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);
        _tenantContext.SetTenant(null);

        var moduleViews = existing
            .OrderBy(m => m.ModuleKey)
            .Select(m => new ModuleEntitlementViewModel(m.ModuleKey, m.IsEnabled, m.EffectiveFrom))
            .ToList();

        return new TenantSummaryViewModel(
            tenant.Id,
            tenant.Slug,
            tenant.Name,
            tenant.Status,
            tenant.PlanCode,
            tenant.MaxEmployees,
            moduleViews);
    }
}
