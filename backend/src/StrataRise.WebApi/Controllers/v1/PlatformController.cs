using Microsoft.AspNetCore.Mvc;
using StrataRise.Application.Common.Models;
using StrataRise.Application.Features.Platform;
using StrataRise.WebApi.Security;

namespace StrataRise.WebApi.Controllers.v1;

[ApiController]
[Route("api/v1/platform")]
public sealed class PlatformController : ControllerBase
{
    private readonly PlatformOverviewService _overviewService;
    private readonly PlatformManagementService _managementService;

    public PlatformController(
        PlatformOverviewService overviewService,
        PlatformManagementService managementService)
    {
        _overviewService = overviewService;
        _managementService = managementService;
    }

    [HttpGet("overview")]
    [RequirePermission("platform.tenants.manage")]
    public async Task<ActionResult<PlatformOverviewViewModel>> GetOverview(CancellationToken cancellationToken)
    {
        var viewModel = await _overviewService.GetOverviewAsync(cancellationToken);
        return Ok(viewModel);
    }

    [HttpGet("tenants")]
    [RequirePermission("platform.tenants.manage")]
    public async Task<ActionResult<PagedResult<TenantSummaryViewModel>>> GetTenants(
        [FromQuery] PagedQuery query,
        CancellationToken cancellationToken)
    {
        var result = await _managementService.GetTenantsAsync(query, cancellationToken);
        return Ok(result);
    }

    [HttpPost("tenants")]
    [RequirePermission("platform.tenants.manage")]
    public async Task<ActionResult<TenantSummaryViewModel>> CreateTenant(
        [FromBody] CreateTenantRequestViewModel request,
        CancellationToken cancellationToken)
    {
        var actorUserId = Guid.TryParse(User.FindFirst("sub")?.Value, out var id) ? id : (Guid?)null;
        var created = await _managementService.CreateTenantAsync(request, actorUserId, cancellationToken);
        return CreatedAtAction(nameof(GetTenants), new { id = created.Id }, created);
    }

    [HttpPut("tenants/{tenantId:guid}/entitlements")]
    [RequirePermission("platform.billing.manage")]
    public async Task<ActionResult<TenantSummaryViewModel>> UpdateEntitlements(
        Guid tenantId,
        [FromBody] UpdateEntitlementsRequestViewModel request,
        CancellationToken cancellationToken)
    {
        var actorUserId = Guid.TryParse(User.FindFirst("sub")?.Value, out var id) ? id : (Guid?)null;
        var updated = await _managementService.UpdateTenantEntitlementsAsync(tenantId, request, actorUserId, cancellationToken);
        return Ok(updated);
    }
}
