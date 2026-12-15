using StrataRise.Application.Common.Interfaces;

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

    public Task<RoleViewModel> UpdateRolePermissionsAsync(
        Guid roleId,
        UpdateRolePermissionsRequestViewModel request,
        CancellationToken cancellationToken = default)
    {
        return _repository.UpdateRolePermissionsAsync(roleId, request.PermissionKeys, cancellationToken);
    }
}
