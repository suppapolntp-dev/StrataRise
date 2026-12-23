using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using StrataRise.Application.Features.Hrm;
using StrataRise.WebApi.Security;

namespace StrataRise.WebApi.Controllers.v1;

[ApiController]
[Route("api/v1/hrm/kpi")]
[Authorize]
[AllowPlatformAdminTenantScope]
public sealed class HrmKpiScoreboardController : ControllerBase
{
    private readonly IHrmKpiScoreboardRepository _repo;

    public HrmKpiScoreboardController(IHrmKpiScoreboardRepository repo)
    {
        _repo = repo;
    }

    [HttpGet("cycles/{cycleId:guid}/scoreboard")]
    [RequirePermission("hrm.employees.manage")]
    public Task<HrmKpiScoreboardResponseViewModel> GetScoreboard(
        Guid cycleId,
        [FromQuery] decimal voteWeight = 50m,
        [FromQuery] decimal attendanceWeight = 25m,
        [FromQuery] decimal workWeight = 25m,
        CancellationToken ct = default)
        => _repo.GetScoreboardAsync(cycleId, voteWeight, attendanceWeight, workWeight, ct);
}
