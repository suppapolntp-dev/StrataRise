using StrataRise.Domain.Common;

namespace StrataRise.Domain.Entities.Identity;

public sealed class RolePermission
{
    public Guid RoleId { get; private set; }
    public Guid PermissionId { get; private set; }

    private RolePermission()
    {
    }

    public static RolePermission Create(Guid roleId, Guid permissionId)
    {
        if (roleId == Guid.Empty || permissionId == Guid.Empty)
        {
            throw new DomainException("RoleId and PermissionId are required.");
        }

        return new RolePermission
        {
            RoleId = roleId,
            PermissionId = permissionId
        };
    }
}
