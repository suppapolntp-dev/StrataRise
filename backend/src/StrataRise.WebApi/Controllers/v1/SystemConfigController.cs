using Microsoft.AspNetCore.Mvc;
using StrataRise.Application.Features.SystemConfigs;
using StrataRise.WebApi.Security;

namespace StrataRise.WebApi.Controllers.v1;

[ApiController]
[Route("api/v1/configs")]
[RequireModule("it-admin")]
[AllowPlatformAdminTenantScope]
public sealed class SystemConfigController : ControllerBase
{
    private readonly SystemConfigService _configService;

    public SystemConfigController(SystemConfigService configService)
    {
        _configService = configService;
    }

    [HttpGet]
    [RequirePermission("it.config.manage")]
    public async Task<ActionResult<IReadOnlyList<SystemConfigViewModel>>> GetConfigs(
        [FromQuery] Guid? companyId,
        CancellationToken cancellationToken)
    {
        var configs = await _configService.GetConfigsAsync(companyId, cancellationToken);
        return Ok(configs);
    }

    [HttpPut("{configKey}")]
    [RequirePermission("it.config.manage")]
    public async Task<ActionResult<SystemConfigViewModel>> UpsertConfig(
        string configKey,
        [FromBody] UpsertSystemConfigRequestViewModel request,
        CancellationToken cancellationToken)
    {
        var saved = await _configService.UpsertConfigAsync(configKey, request, cancellationToken);
        return Ok(saved);
    }
}
