using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using StrataRise.Application.Features.Hrm;
using StrataRise.WebApi.Security;

namespace StrataRise.WebApi.Controllers.v1;

[ApiController]
[Route("api/v1/hrm/overtime-requests")]
[Authorize]
[AllowPlatformAdminTenantScope]
public sealed class HrmOvertimeReviewController : ControllerBase
{
    private readonly IHrmOvertimeReviewRepository _repo;

    public HrmOvertimeReviewController(IHrmOvertimeReviewRepository repo)
    {
        _repo = repo;
    }

    [HttpPut("{overtimeRequestId:guid}/review")]
    [RequirePermission("hrm.attendance.manage")]
    public Task<HrmOvertimeSummaryViewModel> Review(
        Guid overtimeRequestId,
        [FromBody] ReviewOvertimeRequestPayload payload,
        CancellationToken ct)
    {
        var raw = User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? User.FindFirst("sub")?.Value;
        var approverId = Guid.TryParse(raw, out var id) ? id : Guid.Empty;
        return _repo.ReviewOvertimeAsync(overtimeRequestId, approverId, payload.Approve, payload.Comment, ct);
    }
}
