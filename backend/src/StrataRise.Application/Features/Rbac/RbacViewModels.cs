namespace StrataRise.Application.Features.Rbac;

public sealed record RoleViewModel(
    Guid Id,
    string Code,
    string Name,
    bool IsSystem,
    IReadOnlyList<string> PermissionKeys,
    IReadOnlyList<Guid>? ParentRoleIds = null);

public sealed record PermissionViewModel(
    Guid Id,
    string ModuleKey,
    string PermissionKey,
    string Description);

public sealed record CreateRoleRequestViewModel(
    string Code,
    string Name,
    IReadOnlyList<Guid>? ParentRoleIds = null);

public sealed record UpdateRoleRequestViewModel(
    string Name);

public sealed record UpdateRoleParentsRequestViewModel(
    IReadOnlyList<Guid> ParentRoleIds);

public sealed record UpdateRolePermissionsRequestViewModel(
    IReadOnlyList<string> PermissionKeys);

public sealed record TenantUserViewModel(
    Guid Id,
    string Email,
    string DisplayName,
    string UserType,
    string Status,
    DateTimeOffset? LastLoginAt,
    IReadOnlyList<UserRoleAssignmentViewModel> Roles,
    DateTimeOffset? AccessExpiresAt = null);

public sealed record UserRoleAssignmentViewModel(
    Guid Id,
    Guid RoleId,
    string RoleCode,
    string RoleName,
    Guid? CompanyId,
    Guid? BranchId);

public sealed record CreateTenantUserRequestViewModel(
    string Email,
    string Password,
    string DisplayName,
    Guid? RoleId = null,
    Guid? CompanyId = null,
    Guid? BranchId = null,
    DateTimeOffset? AccessExpiresAt = null);

public sealed record AssignUserRoleRequestViewModel(
    Guid RoleId,
    Guid? CompanyId = null,
    Guid? BranchId = null);
