using Microsoft.AspNetCore.Mvc;
using StrataRise.Application.Common.Models;
using StrataRise.Application.Features.Platform;
using StrataRise.WebApi.Security;

namespace StrataRise.WebApi.Controllers.v1;

[ApiController]
[Route("api/v1/platform")]
[RequirePlatformAdmin]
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
        [FromQuery] string? search,
        [FromQuery] string? status,
        CancellationToken cancellationToken)
    {
        var result = await _managementService.GetTenantsAsync(query, search, status, cancellationToken);
        return Ok(result);
    }

    [HttpGet("tenants/{tenantId:guid}")]
    [RequirePermission("platform.tenants.manage")]
    public async Task<ActionResult<TenantSummaryViewModel>> GetTenantById(
        Guid tenantId,
        CancellationToken cancellationToken)
    {
        var tenant = await _managementService.GetTenantByIdAsync(tenantId, cancellationToken);
        if (tenant is null)
        {
            return NotFound();
        }

        return Ok(tenant);
    }

    [HttpPost("tenants")]
    [RequirePermission("platform.tenants.manage")]
    public async Task<ActionResult<TenantSummaryViewModel>> CreateTenant(
        [FromBody] CreateTenantRequestViewModel request,
        CancellationToken cancellationToken)
    {
        var actorUserId = GetActorUserId();
        var created = await _managementService.CreateTenantAsync(request, actorUserId, cancellationToken);
        return CreatedAtAction(nameof(GetTenantById), new { tenantId = created.Id }, created);
    }

    [HttpPut("tenants/{tenantId:guid}")]
    [RequirePermission("platform.tenants.manage")]
    public async Task<ActionResult<TenantSummaryViewModel>> UpdateTenant(
        Guid tenantId,
        [FromBody] UpdateTenantRequestViewModel request,
        CancellationToken cancellationToken)
    {
        var actorUserId = GetActorUserId();
        var updated = await _managementService.UpdateTenantAsync(tenantId, request, actorUserId, cancellationToken);
        return Ok(updated);
    }

    [HttpPut("tenants/{tenantId:guid}/entitlements")]
    [RequirePermission("platform.billing.manage")]
    public async Task<ActionResult<TenantSummaryViewModel>> UpdateEntitlements(
        Guid tenantId,
        [FromBody] UpdateEntitlementsRequestViewModel request,
        CancellationToken cancellationToken)
    {
        var actorUserId = GetActorUserId();
        var updated = await _managementService.UpdateTenantEntitlementsAsync(tenantId, request, actorUserId, cancellationToken);
        return Ok(updated);
    }

    [HttpGet("tenants/{tenantId:guid}/usage")]
    [RequirePermission("platform.billing.manage")]
    public async Task<ActionResult<TenantUsageViewModel>> GetTenantUsage(
        Guid tenantId,
        CancellationToken cancellationToken)
    {
        var usage = await _managementService.GetTenantUsageAsync(tenantId, cancellationToken);
        return Ok(usage);
    }

    [HttpPost("tenants/{tenantId:guid}/clone-sandbox")]
    [RequirePermission("platform.tenants.manage")]
    public async Task<ActionResult<TenantSummaryViewModel>> CloneSandbox(
        Guid tenantId,
        [FromBody] CloneSandboxRequestViewModel request,
        CancellationToken cancellationToken)
    {
        var actorUserId = GetActorUserId();
        var cloned = await _managementService.CloneTenantToSandboxAsync(tenantId, request, actorUserId, cancellationToken);
        return CreatedAtAction(nameof(GetTenantById), new { tenantId = cloned.Id }, cloned);
    }

    [HttpGet("billing/invoices")]
    [RequirePermission("platform.billing.manage")]
    public async Task<ActionResult<PagedResult<SaasInvoiceViewModel>>> GetInvoices(
        [FromQuery] PagedQuery query,
        [FromQuery] Guid? tenantId,
        [FromQuery] string? status,
        CancellationToken cancellationToken)
    {
        var invoices = await _managementService.GetInvoicesAsync(query, tenantId, status, cancellationToken);
        return Ok(invoices);
    }

    [HttpPost("billing/invoices")]
    [RequirePermission("platform.billing.manage")]
    public async Task<ActionResult<SaasInvoiceViewModel>> CreateInvoice(
        [FromBody] CreateSaasInvoiceRequestViewModel request,
        CancellationToken cancellationToken)
    {
        var actorUserId = GetActorUserId();
        var created = await _managementService.CreateInvoiceAsync(request, actorUserId, cancellationToken);
        return Ok(created);
    }

    [HttpPost("billing/invoices/{invoiceId:guid}/pay")]
    [RequirePermission("platform.billing.manage")]
    public async Task<ActionResult<SaasInvoiceViewModel>> MarkInvoicePaid(
        Guid invoiceId,
        CancellationToken cancellationToken)
    {
        var actorUserId = GetActorUserId();
        var updated = await _managementService.MarkInvoicePaidAsync(invoiceId, actorUserId, cancellationToken);
        return Ok(updated);
    }

    private Guid? GetActorUserId()
    {
        return Guid.TryParse(User.FindFirst("sub")?.Value, out var id) ? id : null;
    }
}
