namespace StrataRise.Domain.Entities.Identity;

public sealed class RoleParent
{
    public Guid TenantId { get; private set; }
    public Guid RoleId { get; private set; }
    public Guid ParentRoleId { get; private set; }

    private RoleParent()
    {
    }

    public static RoleParent Create(Guid tenantId, Guid roleId, Guid parentRoleId)
    {
        return new RoleParent
        {
            TenantId = tenantId,
            RoleId = roleId,
            ParentRoleId = parentRoleId
        };
    }
}
