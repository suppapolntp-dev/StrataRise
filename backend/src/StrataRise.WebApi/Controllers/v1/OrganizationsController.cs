using Microsoft.AspNetCore.Mvc;
using StrataRise.Application.Features.Organizations;
using StrataRise.WebApi.Security;

namespace StrataRise.WebApi.Controllers.v1;

[ApiController]
[Route("api/v1/organizations")]
[RequireModule("it-admin")]
[AllowPlatformAdminTenantScope]
public sealed class OrganizationsController : ControllerBase
{
    private readonly OrganizationService _organizationService;

    public OrganizationsController(OrganizationService organizationService)
    {
        _organizationService = organizationService;
    }

    [HttpGet("companies")]
    [RequirePermission("it.organizations.manage")]
    public async Task<ActionResult<IReadOnlyList<CompanyViewModel>>> GetCompanies(CancellationToken cancellationToken)
    {
        var companies = await _organizationService.GetCompaniesAsync(cancellationToken);
        return Ok(companies);
    }

    [HttpPost("companies")]
    [RequirePermission("it.organizations.manage")]
    public async Task<ActionResult<CompanyViewModel>> CreateCompany(
        [FromBody] CreateCompanyRequestViewModel request,
        CancellationToken cancellationToken)
    {
        var created = await _organizationService.CreateCompanyAsync(request, cancellationToken);
        return Ok(created);
    }

    [HttpPut("companies/{companyId:guid}")]
    [RequirePermission("it.organizations.manage")]
    public async Task<ActionResult<CompanyViewModel>> UpdateCompany(
        Guid companyId,
        [FromBody] UpdateCompanyRequestViewModel request,
        CancellationToken cancellationToken)
    {
        var updated = await _organizationService.UpdateCompanyAsync(companyId, request, cancellationToken);
        return Ok(updated);
    }

    [HttpGet("branches")]
    [RequirePermission("it.organizations.manage")]
    public async Task<ActionResult<IReadOnlyList<BranchViewModel>>> GetBranches(
        [FromQuery] Guid? companyId,
        CancellationToken cancellationToken)
    {
        var branches = await _organizationService.GetBranchesAsync(companyId, cancellationToken);
        return Ok(branches);
    }

    [HttpPost("branches")]
    [RequirePermission("it.organizations.manage")]
    public async Task<ActionResult<BranchViewModel>> CreateBranch(
        [FromBody] CreateBranchRequestViewModel request,
        CancellationToken cancellationToken)
    {
        var created = await _organizationService.CreateBranchAsync(request, cancellationToken);
        return Ok(created);
    }

    [HttpPut("branches/{branchId:guid}")]
    [RequirePermission("it.organizations.manage")]
    public async Task<ActionResult<BranchViewModel>> UpdateBranch(
        Guid branchId,
        [FromBody] UpdateBranchRequestViewModel request,
        CancellationToken cancellationToken)
    {
        var updated = await _organizationService.UpdateBranchAsync(branchId, request, cancellationToken);
        return Ok(updated);
    }
}
