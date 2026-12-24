using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using StrataRise.Application.Common.Interfaces;
using StrataRise.Application.Features.Hrm;
using StrataRise.Domain.Common;
using StrataRise.Domain.Entities.Hrm;
using StrataRise.Infrastructure.Persistence;
using StrataRise.WebApi.Security;

namespace StrataRise.WebApi.Controllers.v1;

public sealed record HrmEmployeeTaxProfileViewModel(
    Guid? Id,
    Guid EmployeeProfileId,
    string EmployeeCode,
    string FullNameTh,
    int TaxYear,
    bool HasSpouseAllowance,
    int ChildCount,
    decimal LifeInsurance,
    decimal RmfSsfAmount,
    decimal HomeLoanInterest,
    decimal TotalAnnualExtraAllowance);

public sealed record UpsertEmployeeTaxProfileRequest(
    int TaxYear,
    bool HasSpouseAllowance,
    int ChildCount,
    decimal LifeInsurance,
    decimal RmfSsfAmount,
    decimal HomeLoanInterest);

[ApiController]
[Route("api/v1/hrm")]
[Authorize]
[AllowPlatformAdminTenantScope]
public sealed class HrmEmployeeTaxProfilesController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly ITenantContext _tenantContext;

    public HrmEmployeeTaxProfilesController(AppDbContext db, ITenantContext tenantContext)
    {
        _db = db;
        _tenantContext = tenantContext;
    }

    [HttpGet("tax-profiles")]
    [RequirePermission("hrm.payroll.run")]
    public async Task<IReadOnlyList<HrmEmployeeTaxProfileViewModel>> List([FromQuery] int? taxYear, CancellationToken ct)
    {
        var year = taxYear ?? DateTime.UtcNow.Year;
        var employees = await _db.EmployeeProfiles.AsNoTracking()
            .OrderBy(e => e.EmployeeCode)
            .ToListAsync(ct);

        var profiles = await _db.HrmEmployeeTaxProfiles.AsNoTracking()
            .Where(t => t.TaxYear == year)
            .ToListAsync(ct);
        var byEmp = profiles.ToDictionary(t => t.EmployeeProfileId);

        return employees.Select(e => Map(e, byEmp.GetValueOrDefault(e.Id), year)).ToList();
    }

    [HttpGet("employees/{employeeProfileId:guid}/tax-profile")]
    [RequirePermission("hrm.employees.manage")]
    public async Task<ActionResult<HrmEmployeeTaxProfileViewModel>> Get(
        Guid employeeProfileId,
        [FromQuery] int? taxYear,
        CancellationToken ct)
    {
        var year = taxYear ?? DateTime.UtcNow.Year;
        var emp = await _db.EmployeeProfiles.AsNoTracking()
            .FirstOrDefaultAsync(e => e.Id == employeeProfileId, ct);
        if (emp is null) return NotFound();

        var profile = await _db.HrmEmployeeTaxProfiles.AsNoTracking()
            .FirstOrDefaultAsync(t => t.EmployeeProfileId == employeeProfileId && t.TaxYear == year, ct);

        return Ok(Map(emp, profile, year));
    }

    [HttpPut("employees/{employeeProfileId:guid}/tax-profile")]
    [RequirePermission("hrm.employees.manage")]
    public async Task<ActionResult<HrmEmployeeTaxProfileViewModel>> Upsert(
        Guid employeeProfileId,
        [FromBody] UpsertEmployeeTaxProfileRequest request,
        CancellationToken ct)
    {
        var tenantId = _tenantContext.CurrentTenantId ?? throw new DomainException("Tenant context is required.");
        if (request.TaxYear < 2020 || request.TaxYear > 2100)
        {
            return BadRequest(new ProblemDetails { Title = "Invalid tax year" });
        }

        var emp = await _db.EmployeeProfiles.AsNoTracking()
            .FirstOrDefaultAsync(e => e.Id == employeeProfileId, ct);
        if (emp is null) return NotFound();

        var existing = await _db.HrmEmployeeTaxProfiles
            .FirstOrDefaultAsync(t => t.EmployeeProfileId == employeeProfileId && t.TaxYear == request.TaxYear, ct);

        if (existing is null)
        {
            existing = HrmEmployeeTaxProfile.Create(
                tenantId,
                employeeProfileId,
                request.TaxYear,
                request.HasSpouseAllowance,
                request.ChildCount,
                request.LifeInsurance,
                request.RmfSsfAmount,
                request.HomeLoanInterest);
            _db.HrmEmployeeTaxProfiles.Add(existing);
        }
        else
        {
            existing.Update(
                request.HasSpouseAllowance,
                request.ChildCount,
                request.LifeInsurance,
                request.RmfSsfAmount,
                request.HomeLoanInterest);
        }

        await _db.SaveChangesAsync(ct);
        return Ok(Map(emp, existing, request.TaxYear));
    }

    private static HrmEmployeeTaxProfileViewModel Map(
        Domain.Entities.Core.EmployeeProfile emp,
        HrmEmployeeTaxProfile? profile,
        int taxYear)
    {
        var hasSpouse = profile?.HasSpouseAllowance ?? false;
        var children = profile?.ChildCount ?? 0;
        var lifeIns = profile?.LifeInsurance ?? 0m;
        var rmfSsf = profile?.RmfSsfAmount ?? 0m;
        var homeLoan = profile?.HomeLoanInterest ?? 0m;
        var total = ThaiTaxCalculator.CalculateAnnualExtraAllowances(hasSpouse, children, lifeIns, rmfSsf, homeLoan);

        return new HrmEmployeeTaxProfileViewModel(
            profile?.Id,
            emp.Id,
            emp.EmployeeCode,
            emp.FullNameTh,
            taxYear,
            hasSpouse,
            children,
            lifeIns,
            rmfSsf,
            homeLoan,
            total);
    }
}
