using StrataRise.Application.Features.Rbac;

namespace StrataRise.Application.Common.Interfaces;

public interface IRbacRepository
{
    Task<IReadOnlyList<RoleViewModel>> GetRolesAsync(CancellationToken cancellationToken = default);
    Task<IReadOnlyList<PermissionViewModel>> GetPermissionsAsync(CancellationToken cancellationToken = default);
    Task<RoleViewModel> UpdateRolePermissionsAsync(
        Guid roleId,
        IReadOnlyList<string> permissionKeys,
        CancellationToken cancellationToken = default);
}
