using StrataRise.Domain.Common;

namespace StrataRise.Domain.Entities.Identity;

public sealed class UserRole : TenantScopedEntity
{
    public Guid UserId { get; private set; }
    public Guid RoleId { get; private set; }
    public Guid? CompanyId { get; private set; }
    public Guid? BranchId { get; private set; }
    public DateTimeOffset? ExpiresAt { get; private set; }

    private UserRole()
    {
    }

    public static UserRole Create(
        Guid tenantId,
        Guid userId,
        Guid roleId,
        Guid? companyId = null,
        Guid? branchId = null,
        DateTimeOffset? expiresAt = null)
    {
        if (tenantId == Guid.Empty || userId == Guid.Empty || roleId == Guid.Empty)
        {
            throw new DomainException("TenantId, UserId, and RoleId are required.");
        }

        return new UserRole
        {
            TenantId = tenantId,
            UserId = userId,
            RoleId = roleId,
            CompanyId = companyId,
            BranchId = branchId,
            ExpiresAt = expiresAt
        };
    }

    public void SetExpiration(DateTimeOffset? expiresAt)
    {
        ExpiresAt = expiresAt;
        Touch();
    }
}
