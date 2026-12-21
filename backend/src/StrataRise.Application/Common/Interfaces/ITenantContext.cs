namespace StrataRise.Application.Common.Interfaces;

/// <summary>
/// Scoped tenant, company, branch, and user execution context for defense-in-depth and RLS.
/// </summary>
public interface ITenantContext
{
    Guid? CurrentTenantId { get; }
    Guid? CurrentCompanyId { get; }
    Guid? CurrentBranchId { get; }
    Guid? CurrentUserId { get; }
    string? CorrelationId { get; }
    string? IpAddress { get; }

    void SetTenant(Guid? tenantId, Guid? companyId = null, Guid? branchId = null, Guid? userId = null);
    void SetRequestMetadata(string? correlationId, string? ipAddress);
}
