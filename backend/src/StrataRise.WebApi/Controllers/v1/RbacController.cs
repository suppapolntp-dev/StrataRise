using Microsoft.AspNetCore.Mvc;
using StrataRise.Application.Features.Rbac;
using StrataRise.WebApi.Security;

namespace StrataRise.WebApi.Controllers.v1;

[ApiController]
[Route("api/v1/rbac")]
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

    [HttpGet("permissions")]
    [RequirePermission("it.rbac.manage")]
    public async Task<ActionResult<IReadOnlyList<PermissionViewModel>>> GetPermissions(CancellationToken cancellationToken)
    {
        var permissions = await _rbacService.GetPermissionsAsync(cancellationToken);
        return Ok(permissions);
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
}
