using StrataRise.Application.Common.Models;
using StrataRise.Application.Features.Rbac;

namespace StrataRise.Application.Common.Interfaces;

public interface IRbacRepository
{
    Task<IReadOnlyList<RoleViewModel>> GetRolesAsync(CancellationToken cancellationToken = default);
    Task<IReadOnlyList<PermissionViewModel>> GetPermissionsAsync(CancellationToken cancellationToken = default);
    Task<RoleViewModel> CreateRoleAsync(CreateRoleRequestViewModel request, CancellationToken cancellationToken = default);
    Task<RoleViewModel> UpdateRoleAsync(Guid roleId, UpdateRoleRequestViewModel request, CancellationToken cancellationToken = default);
    Task DeleteRoleAsync(Guid roleId, CancellationToken cancellationToken = default);
    Task<RoleViewModel> UpdateRoleParentsAsync(
        Guid roleId,
        IReadOnlyList<Guid> parentRoleIds,
        CancellationToken cancellationToken = default);
    Task<RoleViewModel> UpdateRolePermissionsAsync(
        Guid roleId,
        IReadOnlyList<string> permissionKeys,
        CancellationToken cancellationToken = default);

    Task<PagedResult<TenantUserViewModel>> GetUsersAsync(PagedQuery query, string? search = null, CancellationToken cancellationToken = default);
    Task<TenantUserViewModel> CreateUserAsync(CreateTenantUserRequestViewModel request, CancellationToken cancellationToken = default);
    Task<TenantUserViewModel> AssignUserRoleAsync(Guid userId, AssignUserRoleRequestViewModel request, CancellationToken cancellationToken = default);
    Task RemoveUserRoleAsync(Guid userId, Guid userRoleId, CancellationToken cancellationToken = default);
}
