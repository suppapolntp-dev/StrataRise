using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using StrataRise.Application.Features.Hrm;
using StrataRise.WebApi.Security;

namespace StrataRise.WebApi.Controllers.v1;

[ApiController]
[Route("api/v1/core")]
[Authorize]
[AllowPlatformAdminTenantScope]
public sealed class CoreHrmController : ControllerBase
{
    private readonly HrmService _hrmService;

    public CoreHrmController(HrmService hrmService)
    {
        _hrmService = hrmService;
    }

    private Guid? GetCurrentUserId()
    {
        var raw = User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? User.FindFirst("sub")?.Value;
        return Guid.TryParse(raw, out var id) ? id : null;
    }

    private string GetCurrentUserName()
        => User.Identity?.Name ?? User.FindFirst("name")?.Value ?? User.FindFirst(ClaimTypes.Email)?.Value ?? "Employee";

    [HttpGet("open-windows")]
    public Task<CoreOpenWindowsViewModel> GetOpenWindows(CancellationToken ct)
        => _hrmService.GetCoreOpenWindowsAsync(ct);

    [HttpGet("kpi/active")]
    public Task<CoreActiveKpiViewModel> GetActiveKpi(CancellationToken ct)
        => _hrmService.GetCoreActiveKpiAsync(GetCurrentUserId(), ct);

    [HttpPost("kpi/submissions")]
    public Task<IReadOnlyList<HrmKpiSubmissionViewModel>> SubmitKpiScores(
        [FromBody] SubmitKpiScoresRequest request,
        CancellationToken ct)
        => _hrmService.SubmitKpiScoresAsync(GetCurrentUserId(), GetCurrentUserName(), request, ct);

    [HttpGet("calendar")]
    public Task<IReadOnlyList<HrmCalendarEventViewModel>> GetCalendar(
        [FromQuery] DateOnly? from,
        [FromQuery] DateOnly? to,
        CancellationToken ct)
        => _hrmService.GetCalendarEventsForCoreAsync(GetCurrentUserId(), from, to, ct);

    [HttpPost("calendar/personal")]
    public Task<HrmCalendarEventViewModel> CreatePersonalEvent(
        [FromBody] CreatePersonalCalendarEventRequest request,
        CancellationToken ct)
        => _hrmService.CreatePersonalCalendarEventAsync(request, GetCurrentUserId(), GetCurrentUserName(), ct);

    [HttpPut("calendar/personal/{eventId:guid}")]
    public Task<HrmCalendarEventViewModel> UpdatePersonalEvent(
        Guid eventId,
        [FromBody] CreatePersonalCalendarEventRequest request,
        CancellationToken ct)
        => _hrmService.UpdatePersonalCalendarEventAsync(eventId, GetCurrentUserId(), request, ct);

    [HttpDelete("calendar/personal/{eventId:guid}")]
    public async Task<IActionResult> DeletePersonalEvent(Guid eventId, CancellationToken ct)
    {
        await _hrmService.DeletePersonalCalendarEventAsync(eventId, GetCurrentUserId(), ct);
        return NoContent();
    }

    [HttpGet("benefits")]
    public Task<IReadOnlyList<HrmBenefitItemViewModel>> GetBenefits(CancellationToken ct)
        => _hrmService.GetBenefitItemsAsync(activeOnly: true, ct);
}
