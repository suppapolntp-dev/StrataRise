using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using StrataRise.Application.Features.Hrm;
using StrataRise.WebApi.Security;

namespace StrataRise.WebApi.Controllers.v1;

[ApiController]
[Route("api/v1/hrm/internships")]
[RequireModule("hr-payroll")]
[AllowPlatformAdminTenantScope]
public sealed class HrmInternshipsController : ControllerBase
{
    private readonly IHrmInternshipService _service;

    public HrmInternshipsController(IHrmInternshipService service)
    {
        _service = service;
    }

    [HttpGet("config")]
    [RequirePermission("hrm.internships.manage")]
    public Task<HrmInternshipConfigViewModel> GetConfig(CancellationToken ct)
        => _service.GetConfigAsync(ct);

    [HttpPut("config")]
    [RequirePermission("hrm.internships.config")]
    public Task<HrmInternshipConfigViewModel> UpdateConfig([FromBody] UpdateHrmInternshipConfigRequest request, CancellationToken ct)
        => _service.UpdateConfigAsync(request, ct);

    [HttpGet]
    [RequirePermission("hrm.internships.manage")]
    public Task<IReadOnlyList<HrmInternshipViewModel>> List(
        [FromQuery] string? status,
        [FromQuery] string? search,
        [FromQuery] bool mine = false,
        CancellationToken ct = default)
        => _service.ListAsync(status, search, mine, GetUserId(), ct);

    [HttpGet("{id:guid}")]
    [RequirePermission("hrm.internships.manage")]
    public async Task<ActionResult<HrmInternshipViewModel>> GetById(Guid id, CancellationToken ct)
    {
        var item = await _service.GetByIdAsync(id, ct);
        return item is null ? NotFound() : Ok(item);
    }

    [HttpPost]
    [RequirePermission("hrm.internships.manage")]
    public Task<HrmInternshipViewModel> Create([FromBody] UpsertHrmInternshipRequest request, CancellationToken ct)
        => _service.CreateAsync(request, ct);

    [HttpPut("{id:guid}")]
    [RequirePermission("hrm.internships.manage")]
    public Task<HrmInternshipViewModel> Update(Guid id, [FromBody] UpsertHrmInternshipRequest request, CancellationToken ct)
        => _service.UpdateAsync(id, request, ct);

    [HttpDelete("{id:guid}")]
    [RequirePermission("hrm.internships.manage")]
    public async Task<IActionResult> Delete(Guid id, CancellationToken ct)
    {
        await _service.DeleteAsync(id, ct);
        return NoContent();
    }

    [HttpPost("{id:guid}/review")]
    [RequirePermission("hrm.internships.manage")]
    public Task<HrmInternshipViewModel> Review(Guid id, [FromBody] HrReviewInternRequest request, CancellationToken ct)
        => _service.HrReviewAsync(id, request, GetActorName(), ct);

    [HttpPost("{id:guid}/certificate")]
    [RequirePermission("hrm.internships.certificate.issue")]
    public Task<HrmInternshipCertificateViewModel> IssueCertificate(
        Guid id,
        [FromBody] IssueCertificateRequest request,
        CancellationToken ct)
        => _service.IssueCertificateAsync(id, request, GetUserId(), ct);

    [HttpGet("{id:guid}/certificate")]
    [RequirePermission("hrm.internships.manage")]
    public async Task<ActionResult<HrmInternshipCertificateViewModel>> GetCertificate(
        Guid id,
        [FromQuery] bool print = false,
        CancellationToken ct = default)
    {
        var cert = await _service.GetCertificateAsync(id, print, ct);
        return cert is null ? NotFound() : Ok(cert);
    }

    private Guid GetUserId()
        => Guid.TryParse(User.FindFirstValue("sub"), out var id) ? id : Guid.Empty;

    private string GetActorName()
        => User.FindFirstValue("email") ?? "HR";
}

[ApiController]
[Route("api/v1/core/interns")]
[Authorize]
[AllowPlatformAdminTenantScope]
public sealed class CoreInternsController : ControllerBase
{
    private readonly IHrmInternshipService _service;

    public CoreInternsController(IHrmInternshipService service)
    {
        _service = service;
    }

    [HttpGet("config")]
    [RequirePermission("core.interns.evaluate")]
    public Task<HrmInternshipConfigViewModel> GetConfig(CancellationToken ct)
        => _service.GetConfigAsync(ct);

    [HttpGet]
    [RequirePermission("core.interns.evaluate")]
    public Task<IReadOnlyList<HrmInternshipViewModel>> ListMine(CancellationToken ct)
        => _service.ListForMentorAsync(GetUserId(), IsHrOrAdmin(), ct);

    [HttpPost("{id:guid}/evaluate")]
    [RequirePermission("core.interns.evaluate")]
    public Task<HrmInternshipViewModel> Evaluate(
        Guid id,
        [FromBody] SubmitInternEvaluationRequest request,
        CancellationToken ct)
        => _service.SubmitEvaluationAsync(id, request, GetUserId(), GetActorName(), IsHrOrAdmin(), ct);

    private Guid GetUserId()
        => Guid.TryParse(User.FindFirstValue("sub"), out var id) ? id : Guid.Empty;

    private string GetActorName()
        => User.FindFirstValue("email") ?? "Mentor";

    private bool IsHrOrAdmin()
        => User.FindFirstValue("user_type") == "PLATFORM_ADMIN"
            || User.FindAll("permission").Any(c => c.Value == "hrm.internships.manage");
}
