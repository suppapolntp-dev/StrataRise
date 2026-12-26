using StrataRise.Application.Common.Interfaces;
using StrataRise.Application.Common.Models;

namespace StrataRise.Application.Features.Rbac;

public sealed class RbacService
{
    private readonly IRbacRepository _repository;

    public RbacService(IRbacRepository repository)
    {
        _repository = repository;
    }

    public Task<IReadOnlyList<RoleViewModel>> GetRolesAsync(CancellationToken cancellationToken = default)
    {
        return _repository.GetRolesAsync(cancellationToken);
    }

    public Task<IReadOnlyList<PermissionViewModel>> GetPermissionsAsync(CancellationToken cancellationToken = default)
    {
        return _repository.GetPermissionsAsync(cancellationToken);
    }

    public Task<RoleViewModel> CreateRoleAsync(
        CreateRoleRequestViewModel request,
        CancellationToken cancellationToken = default)
    {
        return _repository.CreateRoleAsync(request, cancellationToken);
    }

    public Task<RoleViewModel> UpdateRoleAsync(
        Guid roleId,
        UpdateRoleRequestViewModel request,
        CancellationToken cancellationToken = default)
    {
        return _repository.UpdateRoleAsync(roleId, request, cancellationToken);
    }

    public Task DeleteRoleAsync(Guid roleId, CancellationToken cancellationToken = default)
    {
        return _repository.DeleteRoleAsync(roleId, cancellationToken);
    }

    public Task<RoleViewModel> UpdateRoleParentsAsync(
        Guid roleId,
        UpdateRoleParentsRequestViewModel request,
        CancellationToken cancellationToken = default)
    {
        return _repository.UpdateRoleParentsAsync(roleId, request.ParentRoleIds, cancellationToken);
    }

    public Task<RoleViewModel> UpdateRolePermissionsAsync(
        Guid roleId,
        UpdateRolePermissionsRequestViewModel request,
        CancellationToken cancellationToken = default)
    {
        return _repository.UpdateRolePermissionsAsync(roleId, request.PermissionKeys, cancellationToken);
    }

    public Task<PagedResult<TenantUserViewModel>> GetUsersAsync(
        PagedQuery query,
        string? search = null,
        CancellationToken cancellationToken = default)
    {
        return _repository.GetUsersAsync(query, search, cancellationToken);
    }

    public Task<TenantUserViewModel> CreateUserAsync(
        CreateTenantUserRequestViewModel request,
        CancellationToken cancellationToken = default)
    {
        return _repository.CreateUserAsync(request, cancellationToken);
    }

    public Task<TenantUserViewModel> AssignUserRoleAsync(
        Guid userId,
        AssignUserRoleRequestViewModel request,
        CancellationToken cancellationToken = default)
    {
        return _repository.AssignUserRoleAsync(userId, request, cancellationToken);
    }

    public Task RemoveUserRoleAsync(
        Guid userId,
        Guid userRoleId,
        CancellationToken cancellationToken = default)
    {
        return _repository.RemoveUserRoleAsync(userId, userRoleId, cancellationToken);
    }
}
