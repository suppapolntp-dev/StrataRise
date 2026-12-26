using Microsoft.AspNetCore.Mvc;
using StrataRise.Application.Common.Models;
using StrataRise.Application.Features.Rbac;
using StrataRise.WebApi.Security;

namespace StrataRise.WebApi.Controllers.v1;

[ApiController]
[Route("api/v1/rbac")]
[RequireModule("it-admin")]
[AllowPlatformAdminTenantScope]
public sealed class RbacController : ControllerBase
{
    private readonly RbacService _rbacService;

    public RbacController(RbacService rbacService)
    {
        _rbacService = rbacService;
    }

    [HttpGet("roles")]
    [RequirePermission("it.rbac.manage")]
    public async Task<ActionResult<IReadOnlyList<RoleViewModel>>> GetRoles(CancellationToken cancellationToken)
    {
        var roles = await _rbacService.GetRolesAsync(cancellationToken);
        return Ok(roles);
    }

    [HttpPost("roles")]
    [RequirePermission("it.rbac.manage")]
    public async Task<ActionResult<RoleViewModel>> CreateRole(
        [FromBody] CreateRoleRequestViewModel request,
        CancellationToken cancellationToken)
    {
        var created = await _rbacService.CreateRoleAsync(request, cancellationToken);
        return Ok(created);
    }

    [HttpPut("roles/{roleId:guid}")]
    [RequirePermission("it.rbac.manage")]
    public async Task<ActionResult<RoleViewModel>> UpdateRole(
        Guid roleId,
        [FromBody] UpdateRoleRequestViewModel request,
        CancellationToken cancellationToken)
    {
        var updated = await _rbacService.UpdateRoleAsync(roleId, request, cancellationToken);
        return Ok(updated);
    }

    [HttpDelete("roles/{roleId:guid}")]
    [RequirePermission("it.rbac.manage")]
    public async Task<IActionResult> DeleteRole(Guid roleId, CancellationToken cancellationToken)
    {
        await _rbacService.DeleteRoleAsync(roleId, cancellationToken);
        return NoContent();
    }

    [HttpGet("permissions")]
    [RequirePermission("it.rbac.manage")]
    public async Task<ActionResult<IReadOnlyList<PermissionViewModel>>> GetPermissions(CancellationToken cancellationToken)
    {
        var permissions = await _rbacService.GetPermissionsAsync(cancellationToken);
        return Ok(permissions);
    }

    [HttpPut("roles/{roleId:guid}/parents")]
    [RequirePermission("it.rbac.manage")]
    public async Task<ActionResult<RoleViewModel>> UpdateRoleParents(
        Guid roleId,
        [FromBody] UpdateRoleParentsRequestViewModel request,
        CancellationToken cancellationToken)
    {
        var updated = await _rbacService.UpdateRoleParentsAsync(roleId, request, cancellationToken);
        return Ok(updated);
    }

    [HttpPut("roles/{roleId:guid}/permissions")]
    [RequirePermission("it.rbac.manage")]
    public async Task<ActionResult<RoleViewModel>> UpdateRolePermissions(
        Guid roleId,
        [FromBody] UpdateRolePermissionsRequestViewModel request,
        CancellationToken cancellationToken)
    {
        var updated = await _rbacService.UpdateRolePermissionsAsync(roleId, request, cancellationToken);
        return Ok(updated);
    }

    [HttpGet("users")]
    [RequirePermission("it.rbac.manage")]
    public async Task<ActionResult<PagedResult<TenantUserViewModel>>> GetUsers(
        [FromQuery] PagedQuery query,
        [FromQuery] string? search,
        CancellationToken cancellationToken)
    {
        var users = await _rbacService.GetUsersAsync(query, search, cancellationToken);
        return Ok(users);
    }

    [HttpPost("users")]
    [RequirePermission("it.rbac.manage")]
    public async Task<ActionResult<TenantUserViewModel>> CreateUser(
        [FromBody] CreateTenantUserRequestViewModel request,
        CancellationToken cancellationToken)
    {
        var created = await _rbacService.CreateUserAsync(request, cancellationToken);
        return Ok(created);
    }

    [HttpPost("users/{userId:guid}/roles")]
    [RequirePermission("it.rbac.manage")]
    public async Task<ActionResult<TenantUserViewModel>> AssignUserRole(
        Guid userId,
        [FromBody] AssignUserRoleRequestViewModel request,
        CancellationToken cancellationToken)
    {
        var updated = await _rbacService.AssignUserRoleAsync(userId, request, cancellationToken);
        return Ok(updated);
    }

    [HttpDelete("users/{userId:guid}/roles/{userRoleId:guid}")]
    [RequirePermission("it.rbac.manage")]
    public async Task<IActionResult> RemoveUserRole(
        Guid userId,
        Guid userRoleId,
        CancellationToken cancellationToken)
    {
        await _rbacService.RemoveUserRoleAsync(userId, userRoleId, cancellationToken);
        return NoContent();
    }
}
