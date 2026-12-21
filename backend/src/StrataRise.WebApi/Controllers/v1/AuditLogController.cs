using Microsoft.AspNetCore.Mvc;
using StrataRise.Application.Common.Models;
using StrataRise.Application.Features.AuditLogs;
using StrataRise.Domain.Entities.Identity;
using StrataRise.WebApi.Security;

namespace StrataRise.WebApi.Controllers.v1;

[ApiController]
[Route("api/v1/audit-logs")]
public sealed class AuditLogController : ControllerBase
{
    private readonly AuditLogService _auditLogService;

    public AuditLogController(AuditLogService auditLogService)
    {
        _auditLogService = auditLogService;
    }

    [HttpGet]
    [RequirePermission("audit.logs.read")]
    public async Task<ActionResult<PagedResult<AuditLogViewModel>>> GetAuditLogs(
        [FromQuery] AuditLogQuery query,
        CancellationToken cancellationToken)
    {
        var isPlatformAdmin = User.FindFirst("user_type")?.Value == UserType.PlatformAdmin;
        var logs = await _auditLogService.GetAuditLogsAsync(query, isPlatformAdmin, cancellationToken);
        return Ok(logs);
    }
}
