using StrataRise.Application.Common.Interfaces;

namespace StrataRise.Infrastructure.Persistence;

/// <summary>
/// Scoped tenant execution context for EF Core query filters, audit trail, and PostgreSQL RLS.
/// </summary>
public sealed class TenantContext : ITenantContext
{
    public Guid? CurrentTenantId { get; private set; }
    public Guid? CurrentCompanyId { get; private set; }
    public Guid? CurrentBranchId { get; private set; }
    public Guid? CurrentUserId { get; private set; }
    public string? CorrelationId { get; private set; }
    public string? IpAddress { get; private set; }

    public void SetTenant(Guid? tenantId, Guid? companyId = null, Guid? branchId = null, Guid? userId = null)
    {
        CurrentTenantId = tenantId;
        CurrentCompanyId = companyId;
        CurrentBranchId = branchId;
        CurrentUserId = userId;
    }

    public void SetRequestMetadata(string? correlationId, string? ipAddress)
    {
        CorrelationId = correlationId;
        IpAddress = ipAddress;
    }
}
