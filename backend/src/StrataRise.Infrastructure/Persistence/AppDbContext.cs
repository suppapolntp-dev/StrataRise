using Microsoft.EntityFrameworkCore;
using StrataRise.Application.Common.Interfaces;
using StrataRise.Domain.Entities.Identity;
using StrataRise.Domain.Entities.Platform;
using StrataRise.Domain.Entities.Tenancy;

namespace StrataRise.Infrastructure.Persistence;

/// <summary>
/// Primary EF Core DbContext configured for PostgreSQL (snake_case) with Defense-in-Depth tenant filters.
/// </summary>
public sealed class AppDbContext : DbContext, IAppDbContext
{
    private readonly ITenantContext _tenantContext;

    public AppDbContext(
        DbContextOptions<AppDbContext> options,
        ITenantContext? tenantContext = null)
        : base(options)
    {
        _tenantContext = tenantContext ?? new TenantContext();
    }

    public DbSet<Tenant> Tenants => Set<Tenant>();
    public DbSet<TenantModuleEntitlement> TenantModuleEntitlements => Set<TenantModuleEntitlement>();
    public DbSet<Company> Companies => Set<Company>();
    public DbSet<Branch> Branches => Set<Branch>();

    public DbSet<User> Users => Set<User>();
    public DbSet<UserSession> UserSessions => Set<UserSession>();
    public DbSet<Role> Roles => Set<Role>();
    public DbSet<Permission> Permissions => Set<Permission>();
    public DbSet<RolePermission> RolePermissions => Set<RolePermission>();
    public DbSet<UserRole> UserRoles => Set<UserRole>();

    public DbSet<SystemConfig> SystemConfigs => Set<SystemConfig>();
    public DbSet<DocumentSequence> DocumentSequences => Set<DocumentSequence>();
    public DbSet<AuditLog> AuditLogs => Set<AuditLog>();
    public DbSet<TenantApiKey> TenantApiKeys => Set<TenantApiKey>();
    public DbSet<TenantWebhook> TenantWebhooks => Set<TenantWebhook>();
    public DbSet<SaasInvoice> SaasInvoices => Set<SaasInvoice>();

    public Task<bool> CanConnectAsync(CancellationToken cancellationToken = default)
    {
        return Database.CanConnectAsync(cancellationToken);
    }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);
        modelBuilder.ApplyConfigurationsFromAssembly(typeof(AppDbContext).Assembly);

        // Soft-delete filters on global tables
        modelBuilder.Entity<Tenant>().HasQueryFilter(e => !e.IsDeleted);
        modelBuilder.Entity<User>().HasQueryFilter(e => !e.IsDeleted);
        modelBuilder.Entity<UserSession>().HasQueryFilter(e => !e.IsDeleted);
        modelBuilder.Entity<Permission>().HasQueryFilter(e => !e.IsDeleted);

        // Defense-in-depth tenant + soft-delete filters on RLS-protected tables
        modelBuilder.Entity<TenantModuleEntitlement>().HasQueryFilter(e =>
            !e.IsDeleted && (!_tenantContext.CurrentTenantId.HasValue || e.TenantId == _tenantContext.CurrentTenantId.Value));
        modelBuilder.Entity<Company>().HasQueryFilter(e =>
            !e.IsDeleted && (!_tenantContext.CurrentTenantId.HasValue || e.TenantId == _tenantContext.CurrentTenantId.Value));
        modelBuilder.Entity<Branch>().HasQueryFilter(e =>
            !e.IsDeleted && (!_tenantContext.CurrentTenantId.HasValue || e.TenantId == _tenantContext.CurrentTenantId.Value));
        modelBuilder.Entity<Role>().HasQueryFilter(e =>
            !e.IsDeleted && (!_tenantContext.CurrentTenantId.HasValue || e.TenantId == _tenantContext.CurrentTenantId.Value));
        modelBuilder.Entity<UserRole>().HasQueryFilter(e =>
            !e.IsDeleted && (!_tenantContext.CurrentTenantId.HasValue || e.TenantId == _tenantContext.CurrentTenantId.Value));
        modelBuilder.Entity<SystemConfig>().HasQueryFilter(e =>
            !e.IsDeleted && (!_tenantContext.CurrentTenantId.HasValue || e.TenantId == _tenantContext.CurrentTenantId.Value));
        modelBuilder.Entity<DocumentSequence>().HasQueryFilter(e =>
            !e.IsDeleted && (!_tenantContext.CurrentTenantId.HasValue || e.TenantId == _tenantContext.CurrentTenantId.Value));
        modelBuilder.Entity<TenantApiKey>().HasQueryFilter(e =>
            !e.IsDeleted && (!_tenantContext.CurrentTenantId.HasValue || e.TenantId == _tenantContext.CurrentTenantId.Value));
        modelBuilder.Entity<TenantWebhook>().HasQueryFilter(e =>
            !e.IsDeleted && (!_tenantContext.CurrentTenantId.HasValue || e.TenantId == _tenantContext.CurrentTenantId.Value));
        modelBuilder.Entity<SaasInvoice>().HasQueryFilter(e =>
            !e.IsDeleted && (!_tenantContext.CurrentTenantId.HasValue || e.TenantId == _tenantContext.CurrentTenantId.Value));
        modelBuilder.Entity<AuditLog>().HasQueryFilter(e =>
            !e.IsDeleted && (!_tenantContext.CurrentTenantId.HasValue || e.TenantId == _tenantContext.CurrentTenantId.Value));
    }
}
