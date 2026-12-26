using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using StrataRise.Application.Features.Hrm;
using StrataRise.WebApi.Security;

namespace StrataRise.WebApi.Controllers.v1;

[ApiController]
[Route("api/v1/hrm/mentoring")]
[RequireModule("hr-payroll")]
[AllowPlatformAdminTenantScope]
public sealed class HrmMentoringController : ControllerBase
{
    private readonly IHrmMentoringService _service;

    public HrmMentoringController(IHrmMentoringService service)
    {
        _service = service;
    }

    [HttpGet("employees/{employeeId:guid}/buddies")]
    [RequirePermission("hrm.employees.read")]
    public Task<IReadOnlyList<HrmBuddySummaryViewModel>> ListBuddies(Guid employeeId, CancellationToken ct)
        => _service.ListEmployeeBuddiesAsync(employeeId, ct);

    [HttpPut("employees/{employeeId:guid}/buddies")]
    [RequirePermission("hrm.employees.write")]
    public Task<IReadOnlyList<HrmBuddySummaryViewModel>> ReplaceBuddies(
        Guid employeeId,
        [FromBody] ReplaceEmployeeBuddiesRequest request,
        CancellationToken ct)
        => _service.ReplaceEmployeeBuddiesAsync(employeeId, request, ct);

    [HttpGet("probation-evaluations")]
    [RequirePermission("hrm.employees.read")]
    public Task<IReadOnlyList<HrmProbationEvaluationViewModel>> ListProbationEvaluations(
        [FromQuery] Guid? employeeId,
        CancellationToken ct)
        => _service.ListProbationEvaluationsAsync(employeeId, ct);

    [HttpPost("probation-evaluations/{id:guid}/review")]
    [RequirePermission("hrm.employees.write")]
    public Task<HrmProbationEvaluationViewModel> ReviewProbation(
        Guid id,
        [FromBody] HrReviewProbationRequest request,
        CancellationToken ct)
        => _service.HrReviewProbationAsync(id, request, GetActorName(), ct);

    private string GetActorName()
        => User.FindFirstValue("email") ?? "HR";
}

[ApiController]
[Route("api/v1/core/mentees")]
[Authorize]
[AllowPlatformAdminTenantScope]
public sealed class CoreMenteesController : ControllerBase
{
    private readonly IHrmMentoringService _service;

    public CoreMenteesController(IHrmMentoringService service)
    {
        _service = service;
    }

    [HttpGet("probation")]
    [RequirePermission("core.interns.evaluate")]
    public Task<IReadOnlyList<CoreProbationMenteeViewModel>> ListProbationMentees(CancellationToken ct)
        => _service.ListMyProbationMenteesAsync(GetUserId(), IsHrOrAdmin(), ct);

    [HttpPost("probation/evaluate")]
    [RequirePermission("core.interns.evaluate")]
    public Task<HrmProbationEvaluationViewModel> SubmitProbationEvaluation(
        [FromBody] SubmitProbationEvaluationRequest request,
        CancellationToken ct)
        => _service.SubmitProbationEvaluationAsync(request, GetUserId(), GetActorName(), IsHrOrAdmin(), ct);

    private Guid GetUserId()
        => Guid.TryParse(User.FindFirstValue("sub"), out var id) ? id : Guid.Empty;

    private string GetActorName()
        => User.FindFirstValue("email") ?? "Mentor";

    private bool IsHrOrAdmin()
        => User.HasClaim("user_type", "PLATFORM_ADMIN")
           || User.HasClaim("permission", "hrm.employees.write")
           || User.HasClaim("permission", "hrm.internships.manage");
}
