using StrataRise.Application.Common.Interfaces;

namespace StrataRise.Infrastructure.Persistence;

/// <summary>
/// Scoped tenant execution context for EF Core query filters and PostgreSQL RLS.
/// </summary>
public sealed class TenantContext : ITenantContext
{
    public Guid? CurrentTenantId { get; private set; }
    public Guid? CurrentCompanyId { get; private set; }
    public Guid? CurrentBranchId { get; private set; }
    public Guid? CurrentUserId { get; private set; }

    public void SetTenant(Guid? tenantId, Guid? companyId = null, Guid? branchId = null, Guid? userId = null)
    {
        CurrentTenantId = tenantId;
        CurrentCompanyId = companyId;
        CurrentBranchId = branchId;
        CurrentUserId = userId;
    }
}
