using System.Text.Json;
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
    private readonly IPasswordHasher _passwordHasher;

    public PlatformManagementRepository(
        AppDbContext dbContext,
        ITenantContext tenantContext,
        IPasswordHasher passwordHasher)
    {
        _dbContext = dbContext;
        _tenantContext = tenantContext;
        _passwordHasher = passwordHasher;
    }

    public async Task<PagedResult<TenantSummaryViewModel>> GetTenantsAsync(
        PagedQuery query,
        string? search = null,
        string? status = null,
        CancellationToken cancellationToken = default)
    {
        var previousTenant = _tenantContext.CurrentTenantId;
        var previousCompany = _tenantContext.CurrentCompanyId;
        var previousBranch = _tenantContext.CurrentBranchId;
        var previousUser = _tenantContext.CurrentUserId;

        try
        {
            _tenantContext.SetTenant(null, null, null, previousUser);

            var tenantsQuery = _dbContext.Tenants.AsNoTracking();

            if (!string.IsNullOrWhiteSpace(search))
            {
                var term = search.Trim().ToLowerInvariant();
                tenantsQuery = tenantsQuery.Where(t =>
                    t.Slug.Contains(term) || t.Name.ToLower().Contains(term));
            }

            if (!string.IsNullOrWhiteSpace(status))
            {
                var normalizedStatus = status.Trim().ToUpperInvariant();
                tenantsQuery = tenantsQuery.Where(t => t.Status == normalizedStatus);
            }

            var totalCount = await tenantsQuery.CountAsync(cancellationToken);

            var tenants = await tenantsQuery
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
                _tenantContext.SetTenant(tenant.Id, null, null, previousUser);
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

            return new PagedResult<TenantSummaryViewModel>(
                items,
                totalCount,
                query.NormalizedPage,
                query.NormalizedPageSize);
        }
        finally
        {
            _tenantContext.SetTenant(previousTenant, previousCompany, previousBranch, previousUser);
        }
    }

    public async Task<TenantSummaryViewModel?> GetTenantByIdAsync(
        Guid tenantId,
        CancellationToken cancellationToken = default)
    {
        var previousTenant = _tenantContext.CurrentTenantId;
        var previousCompany = _tenantContext.CurrentCompanyId;
        var previousBranch = _tenantContext.CurrentBranchId;
        var previousUser = _tenantContext.CurrentUserId;

        try
        {
            _tenantContext.SetTenant(null, null, null, previousUser);

            var tenant = await _dbContext.Tenants
                .AsNoTracking()
                .FirstOrDefaultAsync(t => t.Id == tenantId, cancellationToken);

            if (tenant is null)
            {
                return null;
            }

            _tenantContext.SetTenant(tenant.Id, null, null, previousUser);

            var modules = await _dbContext.TenantModuleEntitlements
                .AsNoTracking()
                .Where(m => m.TenantId == tenant.Id)
                .OrderBy(m => m.ModuleKey)
                .Select(m => new ModuleEntitlementViewModel(m.ModuleKey, m.IsEnabled, m.EffectiveFrom))
                .ToListAsync(cancellationToken);

            return new TenantSummaryViewModel(
                tenant.Id,
                tenant.Slug,
                tenant.Name,
                tenant.Status,
                tenant.PlanCode,
                tenant.MaxEmployees,
                modules);
        }
        finally
        {
            _tenantContext.SetTenant(previousTenant, previousCompany, previousBranch, previousUser);
        }
    }

    public async Task<TenantSummaryViewModel> CreateTenantAsync(
        CreateTenantRequestViewModel request,
        Guid? actorUserId,
        CancellationToken cancellationToken = default)
    {
        var previousTenant = _tenantContext.CurrentTenantId;
        var previousCompany = _tenantContext.CurrentCompanyId;
        var previousBranch = _tenantContext.CurrentBranchId;
        var previousUser = _tenantContext.CurrentUserId;

        try
        {
            _tenantContext.SetTenant(null, null, null, actorUserId);

            var slug = request.Slug.Trim().ToLowerInvariant();
            var exists = await _dbContext.Tenants.AsNoTracking().AnyAsync(t => t.Slug == slug, cancellationToken);
            if (exists)
            {
                throw new DomainException($"Tenant slug '{slug}' already exists.");
            }

            var hasAdminEmail = !string.IsNullOrWhiteSpace(request.AdminEmail);
            if (hasAdminEmail)
            {
                if (string.IsNullOrWhiteSpace(request.AdminPassword) || request.AdminPassword.Trim().Length < 8)
                {
                    throw new DomainException("AdminPassword must be at least 8 characters when AdminEmail is provided.");
                }

                var normalizedEmail = request.AdminEmail!.Trim().ToLowerInvariant();
                var emailExists = await _dbContext.Users.AsNoTracking().AnyAsync(u => u.Email == normalizedEmail, cancellationToken);
                if (emailExists)
                {
                    throw new DomainException($"User email '{normalizedEmail}' already exists.");
                }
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

            _tenantContext.SetTenant(tenant.Id, null, null, actorUserId);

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

            Role? adminRole = null;
            foreach (var (code, name) in defaultRoles)
            {
                var role = Role.Create(tenant.Id, code, name, isSystem: true);
                _dbContext.Roles.Add(role);
                if (code == "ADMIN")
                {
                    adminRole = role;
                }
            }

            await _dbContext.SaveChangesAsync(cancellationToken);

            if (adminRole is not null)
            {
                var tenantPermissions = await _dbContext.Permissions
                    .AsNoTracking()
                    .Where(p => p.ModuleKey != "platform-saas")
                    .ToListAsync(cancellationToken);

                foreach (var perm in tenantPermissions)
                {
                    _dbContext.RolePermissions.Add(RolePermission.Create(adminRole.Id, perm.Id));
                }

                if (hasAdminEmail)
                {
                    var adminUser = User.Create(
                        tenant.Id,
                        request.AdminEmail!,
                        _passwordHasher.Hash(request.AdminPassword!),
                        string.IsNullOrWhiteSpace(request.AdminDisplayName) ? "Tenant Admin" : request.AdminDisplayName!,
                        UserType.TenantUser);
                    _dbContext.Users.Add(adminUser);
                    await _dbContext.SaveChangesAsync(cancellationToken);

                    _dbContext.UserRoles.Add(UserRole.Create(tenant.Id, adminUser.Id, adminRole.Id, company.Id));
                }
            }

            var payloadJson = JsonSerializer.Serialize(new { slug = tenant.Slug, planCode = tenant.PlanCode });
            _dbContext.AuditLogs.Add(AuditLog.Create(
                tenant.Id,
                actorUserId,
                _tenantContext.CorrelationId ?? "platform-create-tenant",
                "platform-saas",
                "Tenant",
                tenant.Id,
                "CREATE_TENANT",
                newValuesJson: payloadJson,
                ipAddress: _tenantContext.IpAddress));

            await _dbContext.SaveChangesAsync(cancellationToken);
            await transaction.CommitAsync(cancellationToken);

            return new TenantSummaryViewModel(
                tenant.Id,
                tenant.Slug,
                tenant.Name,
                tenant.Status,
                tenant.PlanCode,
                tenant.MaxEmployees,
                moduleViews);
        }
        finally
        {
            _tenantContext.SetTenant(previousTenant, previousCompany, previousBranch, previousUser);
        }
    }

    public async Task<TenantSummaryViewModel> UpdateTenantAsync(
        Guid tenantId,
        UpdateTenantRequestViewModel request,
        Guid? actorUserId,
        CancellationToken cancellationToken = default)
    {
        var previousTenant = _tenantContext.CurrentTenantId;
        var previousCompany = _tenantContext.CurrentCompanyId;
        var previousBranch = _tenantContext.CurrentBranchId;
        var previousUser = _tenantContext.CurrentUserId;

        try
        {
            _tenantContext.SetTenant(null, null, null, actorUserId);

            var tenant = await _dbContext.Tenants
                .FirstOrDefaultAsync(t => t.Id == tenantId, cancellationToken);

            if (tenant is null)
            {
                throw new KeyNotFoundException("Tenant not found.");
            }

            tenant.UpdateProfile(
                request.Name,
                request.PlanCode,
                request.MaxEmployees,
                request.MaxStorageMb,
                request.Status.Trim().ToUpperInvariant());

            await _dbContext.SaveChangesAsync(cancellationToken);

            _tenantContext.SetTenant(tenant.Id, null, null, actorUserId);
            var modules = await _dbContext.TenantModuleEntitlements
                .AsNoTracking()
                .Where(m => m.TenantId == tenant.Id)
                .OrderBy(m => m.ModuleKey)
                .Select(m => new ModuleEntitlementViewModel(m.ModuleKey, m.IsEnabled, m.EffectiveFrom))
                .ToListAsync(cancellationToken);

            return new TenantSummaryViewModel(
                tenant.Id,
                tenant.Slug,
                tenant.Name,
                tenant.Status,
                tenant.PlanCode,
                tenant.MaxEmployees,
                modules);
        }
        finally
        {
            _tenantContext.SetTenant(previousTenant, previousCompany, previousBranch, previousUser);
        }
    }

    public async Task<TenantSummaryViewModel> UpdateTenantEntitlementsAsync(
        Guid tenantId,
        UpdateEntitlementsRequestViewModel request,
        Guid? actorUserId,
        CancellationToken cancellationToken = default)
    {
        var previousTenant = _tenantContext.CurrentTenantId;
        var previousCompany = _tenantContext.CurrentCompanyId;
        var previousBranch = _tenantContext.CurrentBranchId;
        var previousUser = _tenantContext.CurrentUserId;

        try
        {
            _tenantContext.SetTenant(null, null, null, actorUserId);

            var tenant = await _dbContext.Tenants
                .AsNoTracking()
                .FirstOrDefaultAsync(t => t.Id == tenantId, cancellationToken);

            if (tenant is null)
            {
                throw new KeyNotFoundException("Tenant not found.");
            }

            var now = DateTimeOffset.UtcNow;
            await using var transaction = await _dbContext.Database.BeginTransactionAsync(cancellationToken);
            _tenantContext.SetTenant(tenantId, null, null, actorUserId);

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

            var payloadJson = JsonSerializer.Serialize(request.Modules);
            _dbContext.AuditLogs.Add(AuditLog.Create(
                tenantId,
                actorUserId,
                _tenantContext.CorrelationId ?? "platform-update-entitlements",
                "platform-saas",
                "TenantModuleEntitlement",
                tenantId,
                "UPDATE_ENTITLEMENTS",
                newValuesJson: payloadJson,
                ipAddress: _tenantContext.IpAddress));

            await _dbContext.SaveChangesAsync(cancellationToken);
            await transaction.CommitAsync(cancellationToken);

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
        finally
        {
            _tenantContext.SetTenant(previousTenant, previousCompany, previousBranch, previousUser);
        }
    }

    public async Task<TenantUsageViewModel> GetTenantUsageAsync(
        Guid tenantId,
        CancellationToken cancellationToken = default)
    {
        var previousTenant = _tenantContext.CurrentTenantId;
        var previousCompany = _tenantContext.CurrentCompanyId;
        var previousBranch = _tenantContext.CurrentBranchId;
        var previousUser = _tenantContext.CurrentUserId;

        try
        {
            _tenantContext.SetTenant(null, null, null, previousUser);

            var tenant = await _dbContext.Tenants
                .AsNoTracking()
                .FirstOrDefaultAsync(t => t.Id == tenantId, cancellationToken);

            if (tenant is null)
            {
                throw new KeyNotFoundException("Tenant not found.");
            }

            var currentUsers = await _dbContext.Users
                .AsNoTracking()
                .CountAsync(u => u.TenantId == tenantId, cancellationToken);

            _tenantContext.SetTenant(tenantId, null, null, previousUser);

            var companyCount = await _dbContext.Companies.AsNoTracking().CountAsync(cancellationToken);
            var branchCount = await _dbContext.Branches.AsNoTracking().CountAsync(cancellationToken);
            var activeApiKeyCount = await _dbContext.TenantApiKeys
                .AsNoTracking()
                .CountAsync(k => k.RevokedAt == null, cancellationToken);
            var unpaidInvoiceCount = await _dbContext.SaasInvoices
                .AsNoTracking()
                .CountAsync(i => i.Status == SaasInvoiceStatus.Issued || i.Status == SaasInvoiceStatus.Overdue, cancellationToken);

            return new TenantUsageViewModel(
                tenant.Id,
                tenant.Slug,
                tenant.PlanCode,
                tenant.Status,
                tenant.MaxEmployees,
                currentUsers,
                tenant.MaxStorageMb,
                companyCount,
                branchCount,
                activeApiKeyCount,
                unpaidInvoiceCount);
        }
        finally
        {
            _tenantContext.SetTenant(previousTenant, previousCompany, previousBranch, previousUser);
        }
    }

    public async Task<PagedResult<SaasInvoiceViewModel>> GetInvoicesAsync(
        PagedQuery query,
        Guid? tenantId = null,
        string? status = null,
        CancellationToken cancellationToken = default)
    {
        var previousTenant = _tenantContext.CurrentTenantId;
        var previousCompany = _tenantContext.CurrentCompanyId;
        var previousBranch = _tenantContext.CurrentBranchId;
        var previousUser = _tenantContext.CurrentUserId;

        try
        {
            _tenantContext.SetTenant(tenantId, null, null, previousUser);

            var invoicesQuery = _dbContext.SaasInvoices.AsNoTracking();
            if (tenantId.HasValue)
            {
                invoicesQuery = invoicesQuery.Where(i => i.TenantId == tenantId.Value);
            }

            if (!string.IsNullOrWhiteSpace(status))
            {
                var normalizedStatus = status.Trim().ToUpperInvariant();
                invoicesQuery = invoicesQuery.Where(i => i.Status == normalizedStatus);
            }

            var totalCount = await invoicesQuery.CountAsync(cancellationToken);
            var items = await invoicesQuery
                .OrderByDescending(i => i.CreatedAt)
                .Skip((query.NormalizedPage - 1) * query.NormalizedPageSize)
                .Take(query.NormalizedPageSize)
                .Select(i => new SaasInvoiceViewModel(
                    i.Id,
                    i.TenantId,
                    i.InvoiceNumber,
                    i.PlanCode,
                    i.BillingPeriodStart,
                    i.BillingPeriodEnd,
                    i.Amount,
                    i.CurrencyCode,
                    i.Status,
                    i.DueDate,
                    i.PaidAt))
                .ToListAsync(cancellationToken);

            return new PagedResult<SaasInvoiceViewModel>(
                items,
                totalCount,
                query.NormalizedPage,
                query.NormalizedPageSize);
        }
        finally
        {
            _tenantContext.SetTenant(previousTenant, previousCompany, previousBranch, previousUser);
        }
    }

    public async Task<SaasInvoiceViewModel> CreateInvoiceAsync(
        CreateSaasInvoiceRequestViewModel request,
        Guid? actorUserId,
        CancellationToken cancellationToken = default)
    {
        var previousTenant = _tenantContext.CurrentTenantId;
        var previousCompany = _tenantContext.CurrentCompanyId;
        var previousBranch = _tenantContext.CurrentBranchId;
        var previousUser = _tenantContext.CurrentUserId;

        try
        {
            _tenantContext.SetTenant(null, null, null, actorUserId);

            var tenantExists = await _dbContext.Tenants
                .AsNoTracking()
                .AnyAsync(t => t.Id == request.TenantId, cancellationToken);

            if (!tenantExists)
            {
                throw new KeyNotFoundException("Tenant not found.");
            }

            _tenantContext.SetTenant(request.TenantId, null, null, actorUserId);

            var now = DateTimeOffset.UtcNow;
            var suffix = Guid.NewGuid().ToString("N")[..6].ToUpperInvariant();
            var invoiceNumber = $"INV-{now:yyyyMM}-{suffix}";

            var invoice = SaasInvoice.Create(
                request.TenantId,
                invoiceNumber,
                request.PlanCode,
                request.BillingPeriodStart,
                request.BillingPeriodEnd,
                request.Amount,
                request.CurrencyCode,
                request.DueDate);

            _dbContext.SaasInvoices.Add(invoice);
            await _dbContext.SaveChangesAsync(cancellationToken);

            return new SaasInvoiceViewModel(
                invoice.Id,
                invoice.TenantId,
                invoice.InvoiceNumber,
                invoice.PlanCode,
                invoice.BillingPeriodStart,
                invoice.BillingPeriodEnd,
                invoice.Amount,
                invoice.CurrencyCode,
                invoice.Status,
                invoice.DueDate,
                invoice.PaidAt);
        }
        finally
        {
            _tenantContext.SetTenant(previousTenant, previousCompany, previousBranch, previousUser);
        }
    }

    public async Task<SaasInvoiceViewModel> MarkInvoicePaidAsync(
        Guid invoiceId,
        Guid? actorUserId,
        CancellationToken cancellationToken = default)
    {
        var previousTenant = _tenantContext.CurrentTenantId;
        var previousCompany = _tenantContext.CurrentCompanyId;
        var previousBranch = _tenantContext.CurrentBranchId;
        var previousUser = _tenantContext.CurrentUserId;

        try
        {
            _tenantContext.SetTenant(null, null, null, actorUserId);

            var invoice = await _dbContext.SaasInvoices
                .FirstOrDefaultAsync(i => i.Id == invoiceId, cancellationToken);

            if (invoice is null)
            {
                throw new KeyNotFoundException("Invoice not found.");
            }

            _tenantContext.SetTenant(invoice.TenantId, null, null, actorUserId);
            invoice.MarkPaid(DateTimeOffset.UtcNow);
            await _dbContext.SaveChangesAsync(cancellationToken);

            return new SaasInvoiceViewModel(
                invoice.Id,
                invoice.TenantId,
                invoice.InvoiceNumber,
                invoice.PlanCode,
                invoice.BillingPeriodStart,
                invoice.BillingPeriodEnd,
                invoice.Amount,
                invoice.CurrencyCode,
                invoice.Status,
                invoice.DueDate,
                invoice.PaidAt);
        }
        finally
        {
            _tenantContext.SetTenant(previousTenant, previousCompany, previousBranch, previousUser);
        }
    }

    public async Task<TenantSummaryViewModel> CloneTenantToSandboxAsync(
        Guid sourceTenantId,
        CloneSandboxRequestViewModel request,
        Guid? actorUserId,
        CancellationToken cancellationToken = default)
    {
        var previousTenant = _tenantContext.CurrentTenantId;
        var previousCompany = _tenantContext.CurrentCompanyId;
        var previousBranch = _tenantContext.CurrentBranchId;
        var previousUser = _tenantContext.CurrentUserId;

        try
        {
            _tenantContext.SetTenant(null, null, null, actorUserId);

            var sourceTenant = await _dbContext.Tenants
                .AsNoTracking()
                .FirstOrDefaultAsync(t => t.Id == sourceTenantId, cancellationToken);

            if (sourceTenant is null)
            {
                throw new KeyNotFoundException("Source tenant not found.");
            }

            var sandboxSlug = request.SandboxSlug.Trim().ToLowerInvariant();
            var slugTaken = await _dbContext.Tenants
                .AsNoTracking()
                .AnyAsync(t => t.Slug == sandboxSlug, cancellationToken);

            if (slugTaken)
            {
                throw new DomainException($"Tenant slug '{sandboxSlug}' already exists.");
            }

            _tenantContext.SetTenant(sourceTenantId, null, null, actorUserId);

            var sourceModules = await _dbContext.TenantModuleEntitlements.AsNoTracking().ToListAsync(cancellationToken);
            var sourceCompanies = await _dbContext.Companies.AsNoTracking().ToListAsync(cancellationToken);
            var sourceBranches = await _dbContext.Branches.AsNoTracking().ToListAsync(cancellationToken);
            var sourceRoles = await _dbContext.Roles.AsNoTracking().ToListAsync(cancellationToken);
            var sourceConfigs = await _dbContext.SystemConfigs.AsNoTracking().ToListAsync(cancellationToken);

            var now = DateTimeOffset.UtcNow;
            var sandboxTenant = Tenant.Create(
                sandboxSlug,
                request.SandboxName,
                $"{sourceTenant.PlanCode}-SANDBOX",
                sourceTenant.MaxEmployees,
                sourceTenant.MaxStorageMb);

            await using var transaction = await _dbContext.Database.BeginTransactionAsync(cancellationToken);

            _tenantContext.SetTenant(null, null, null, actorUserId);
            _dbContext.Tenants.Add(sandboxTenant);
            await _dbContext.SaveChangesAsync(cancellationToken);

            _tenantContext.SetTenant(sandboxTenant.Id, null, null, actorUserId);

            var moduleViews = new List<ModuleEntitlementViewModel>();
            foreach (var module in sourceModules)
            {
                var copy = TenantModuleEntitlement.Create(sandboxTenant.Id, module.ModuleKey, module.IsEnabled, now);
                _dbContext.TenantModuleEntitlements.Add(copy);
                moduleViews.Add(new ModuleEntitlementViewModel(copy.ModuleKey, copy.IsEnabled, copy.EffectiveFrom));
            }

            var companyIdMap = new Dictionary<Guid, Guid>();
            foreach (var company in sourceCompanies)
            {
                var copy = Company.Create(sandboxTenant.Id, company.Code, company.NameTh, company.NameEn, company.TaxId, company.IsDefault);
                _dbContext.Companies.Add(copy);
                companyIdMap[company.Id] = copy.Id;
            }

            await _dbContext.SaveChangesAsync(cancellationToken);

            foreach (var branch in sourceBranches)
            {
                if (!companyIdMap.TryGetValue(branch.CompanyId, out var newCompanyId))
                {
                    continue;
                }

                _dbContext.Branches.Add(Branch.Create(
                    sandboxTenant.Id,
                    newCompanyId,
                    branch.Code,
                    branch.NameTh,
                    branch.NameEn,
                    branch.IsHq));
            }

            foreach (var role in sourceRoles)
            {
                _dbContext.Roles.Add(Role.Create(sandboxTenant.Id, role.Code, role.Name, role.IsSystem));
            }

            foreach (var config in sourceConfigs)
            {
                Guid? mappedCompanyId = null;
                if (config.CompanyId.HasValue && companyIdMap.TryGetValue(config.CompanyId.Value, out var newId))
                {
                    mappedCompanyId = newId;
                }

                _dbContext.SystemConfigs.Add(SystemConfig.Create(
                    sandboxTenant.Id,
                    mappedCompanyId,
                    config.ConfigKey,
                    config.ConfigValue,
                    now));
            }

            var payloadJson = JsonSerializer.Serialize(new { sourceTenantId, sandboxSlug });
            _dbContext.AuditLogs.Add(AuditLog.Create(
                sandboxTenant.Id,
                actorUserId,
                _tenantContext.CorrelationId ?? "platform-clone-sandbox",
                "platform-saas",
                "Tenant",
                sandboxTenant.Id,
                "CLONE_SANDBOX",
                newValuesJson: payloadJson,
                ipAddress: _tenantContext.IpAddress));

            await _dbContext.SaveChangesAsync(cancellationToken);
            await transaction.CommitAsync(cancellationToken);

            return new TenantSummaryViewModel(
                sandboxTenant.Id,
                sandboxTenant.Slug,
                sandboxTenant.Name,
                sandboxTenant.Status,
                sandboxTenant.PlanCode,
                sandboxTenant.MaxEmployees,
                moduleViews);
        }
        finally
        {
            _tenantContext.SetTenant(previousTenant, previousCompany, previousBranch, previousUser);
        }
    }
}
