using Microsoft.AspNetCore.Mvc;
using StrataRise.Application.Features.Integrations;
using StrataRise.WebApi.Security;

namespace StrataRise.WebApi.Controllers.v1;

[ApiController]
[Route("api/v1/integrations")]
[RequireModule("integrations")]
[AllowPlatformAdminTenantScope]
public sealed class IntegrationsController : ControllerBase
{
    private readonly IntegrationService _integrationService;

    public IntegrationsController(IntegrationService integrationService)
    {
        _integrationService = integrationService;
    }

    [HttpGet("api-keys")]
    [RequirePermission("integrations.manage")]
    public async Task<ActionResult<IReadOnlyList<TenantApiKeyViewModel>>> GetApiKeys(CancellationToken cancellationToken)
    {
        var keys = await _integrationService.GetApiKeysAsync(cancellationToken);
        return Ok(keys);
    }

    [HttpPost("api-keys")]
    [RequirePermission("integrations.manage")]
    public async Task<ActionResult<CreateTenantApiKeyResultViewModel>> CreateApiKey(
        [FromBody] CreateTenantApiKeyRequestViewModel request,
        CancellationToken cancellationToken)
    {
        var created = await _integrationService.CreateApiKeyAsync(request, cancellationToken);
        return Ok(created);
    }

    [HttpPost("api-keys/{apiKeyId:guid}/revoke")]
    [RequirePermission("integrations.manage")]
    public async Task<IActionResult> RevokeApiKey(Guid apiKeyId, CancellationToken cancellationToken)
    {
        await _integrationService.RevokeApiKeyAsync(apiKeyId, cancellationToken);
        return NoContent();
    }

    [HttpGet("webhooks")]
    [RequirePermission("integrations.manage")]
    public async Task<ActionResult<IReadOnlyList<TenantWebhookViewModel>>> GetWebhooks(CancellationToken cancellationToken)
    {
        var webhooks = await _integrationService.GetWebhooksAsync(cancellationToken);
        return Ok(webhooks);
    }

    [HttpPost("webhooks")]
    [RequirePermission("integrations.manage")]
    public async Task<ActionResult<CreateTenantWebhookResultViewModel>> CreateWebhook(
        [FromBody] CreateTenantWebhookRequestViewModel request,
        CancellationToken cancellationToken)
    {
        var created = await _integrationService.CreateWebhookAsync(request, cancellationToken);
        return Ok(created);
    }

    [HttpPut("webhooks/{webhookId:guid}")]
    [RequirePermission("integrations.manage")]
    public async Task<ActionResult<TenantWebhookViewModel>> UpdateWebhook(
        Guid webhookId,
        [FromBody] UpdateTenantWebhookRequestViewModel request,
        CancellationToken cancellationToken)
    {
        var updated = await _integrationService.UpdateWebhookAsync(webhookId, request, cancellationToken);
        return Ok(updated);
    }

    [HttpDelete("webhooks/{webhookId:guid}")]
    [RequirePermission("integrations.manage")]
    public async Task<IActionResult> DeleteWebhook(Guid webhookId, CancellationToken cancellationToken)
    {
        await _integrationService.DeleteWebhookAsync(webhookId, cancellationToken);
        return NoContent();
    }
}
