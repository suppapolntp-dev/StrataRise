namespace StrataRise.Application.Features.Rbac;

public sealed record RoleViewModel(
    Guid Id,
    string Code,
    string Name,
    bool IsSystem,
    IReadOnlyList<string> PermissionKeys);

public sealed record PermissionViewModel(
    Guid Id,
    string ModuleKey,
    string PermissionKey,
    string Description);

public sealed record UpdateRolePermissionsRequestViewModel(
    IReadOnlyList<string> PermissionKeys);
