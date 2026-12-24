using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using StrataRise.Application.Features.Hrm;
using StrataRise.WebApi.Security;

namespace StrataRise.WebApi.Controllers.v1;

[ApiController]
[Route("api/v1/hrm/payroll-runs")]
[Authorize]
[AllowPlatformAdminTenantScope]
public sealed class HrmPayslipsController : ControllerBase
{
    private readonly IHrmPayslipRepository _repo;

    public HrmPayslipsController(IHrmPayslipRepository repo)
    {
        _repo = repo;
    }

    [HttpGet("{periodCode}/payslips")]
    [RequirePermission("hrm.payroll.run")]
    public Task<IReadOnlyList<HrmEmployeePayslipViewModel>> GetByPeriod(string periodCode, CancellationToken ct)
        => _repo.GetPayslipsByPeriodAsync(periodCode, ct);

    [HttpPost("{periodCode}/payslips/generate")]
    [RequirePermission("hrm.payroll.run")]
    public Task<IReadOnlyList<HrmEmployeePayslipViewModel>> GenerateDrafts(
        string periodCode,
        [FromBody] GeneratePayslipsRequest request,
        CancellationToken ct)
        => _repo.GenerateDraftPayslipsAsync(periodCode, request, ct);

    [HttpPut("payslips/{payslipId:guid}")]
    [RequirePermission("hrm.payroll.run")]
    public Task<HrmEmployeePayslipViewModel> Update(
        Guid payslipId,
        [FromBody] UpdateEmployeePayslipRequest request,
        CancellationToken ct)
        => _repo.UpdatePayslipAsync(payslipId, request, ct);

    [HttpPost("{periodCode}/payslips/lock")]
    [RequirePermission("hrm.payroll.run")]
    public async Task<object> LockPeriod(string periodCode, CancellationToken ct)
        => new { lockedCount = await _repo.LockPeriodPayslipsAsync(periodCode, ct) };
}
