using Microsoft.EntityFrameworkCore;
using StrataRise.Application.Common.Interfaces;
using StrataRise.Application.Features.Organizations;
using StrataRise.Domain.Common;
using StrataRise.Domain.Entities.Tenancy;

namespace StrataRise.Infrastructure.Persistence.Repositories;

public sealed class OrganizationRepository : IOrganizationRepository
{
    private readonly AppDbContext _dbContext;
    private readonly ITenantContext _tenantContext;

    public OrganizationRepository(AppDbContext dbContext, ITenantContext tenantContext)
    {
        _dbContext = dbContext;
        _tenantContext = tenantContext;
    }

    public async Task<IReadOnlyList<CompanyViewModel>> GetCompaniesAsync(CancellationToken cancellationToken = default)
    {
        var tenantId = RequireTenantId();

        return await _dbContext.Companies
            .AsNoTracking()
            .Where(c => c.TenantId == tenantId)
            .OrderByDescending(c => c.IsDefault)
            .ThenBy(c => c.Code)
            .Select(c => new CompanyViewModel(c.Id, c.Code, c.NameTh, c.NameEn, c.TaxId, c.IsDefault))
            .ToListAsync(cancellationToken);
    }

    public async Task<CompanyViewModel> CreateCompanyAsync(
        CreateCompanyRequestViewModel request,
        CancellationToken cancellationToken = default)
    {
        var tenantId = RequireTenantId();
        var code = request.Code.Trim().ToUpperInvariant();

        var exists = await _dbContext.Companies
            .AsNoTracking()
            .AnyAsync(c => c.TenantId == tenantId && c.Code == code, cancellationToken);

        if (exists)
        {
            throw new DomainException($"Company code '{code}' already exists.");
        }

        var company = Company.Create(tenantId, code, request.NameTh, request.NameEn, request.TaxId, request.IsDefault);
        _dbContext.Companies.Add(company);
        await _dbContext.SaveChangesAsync(cancellationToken);

        return new CompanyViewModel(company.Id, company.Code, company.NameTh, company.NameEn, company.TaxId, company.IsDefault);
    }

    public async Task<CompanyViewModel> UpdateCompanyAsync(
        Guid companyId,
        UpdateCompanyRequestViewModel request,
        CancellationToken cancellationToken = default)
    {
        var tenantId = RequireTenantId();

        var company = await _dbContext.Companies
            .FirstOrDefaultAsync(c => c.Id == companyId && c.TenantId == tenantId, cancellationToken);

        if (company is null)
        {
            throw new KeyNotFoundException("Company not found in the active tenant.");
        }

        company.Update(request.NameTh, request.NameEn, request.TaxId, request.IsDefault);
        await _dbContext.SaveChangesAsync(cancellationToken);

        return new CompanyViewModel(company.Id, company.Code, company.NameTh, company.NameEn, company.TaxId, company.IsDefault);
    }

    public async Task<IReadOnlyList<BranchViewModel>> GetBranchesAsync(
        Guid? companyId = null,
        CancellationToken cancellationToken = default)
    {
        var tenantId = RequireTenantId();

        var query = _dbContext.Branches
            .AsNoTracking()
            .Where(b => b.TenantId == tenantId);

        if (companyId.HasValue)
        {
            query = query.Where(b => b.CompanyId == companyId.Value);
        }

        return await query
            .OrderByDescending(b => b.IsHq)
            .ThenBy(b => b.Code)
            .Select(b => new BranchViewModel(b.Id, b.CompanyId, b.Code, b.NameTh, b.NameEn, b.IsHq))
            .ToListAsync(cancellationToken);
    }

    public async Task<BranchViewModel> CreateBranchAsync(
        CreateBranchRequestViewModel request,
        CancellationToken cancellationToken = default)
    {
        var tenantId = RequireTenantId();

        var companyExists = await _dbContext.Companies
            .AsNoTracking()
            .AnyAsync(c => c.Id == request.CompanyId && c.TenantId == tenantId, cancellationToken);

        if (!companyExists)
        {
            throw new KeyNotFoundException("Company not found in the active tenant.");
        }

        var code = request.Code.Trim().ToUpperInvariant();
        var exists = await _dbContext.Branches
            .AsNoTracking()
            .AnyAsync(b => b.CompanyId == request.CompanyId && b.Code == code, cancellationToken);

        if (exists)
        {
            throw new DomainException($"Branch code '{code}' already exists in this company.");
        }

        var branch = Branch.Create(tenantId, request.CompanyId, code, request.NameTh, request.NameEn, request.IsHq);
        _dbContext.Branches.Add(branch);
        await _dbContext.SaveChangesAsync(cancellationToken);

        return new BranchViewModel(branch.Id, branch.CompanyId, branch.Code, branch.NameTh, branch.NameEn, branch.IsHq);
    }

    public async Task<BranchViewModel> UpdateBranchAsync(
        Guid branchId,
        UpdateBranchRequestViewModel request,
        CancellationToken cancellationToken = default)
    {
        var tenantId = RequireTenantId();

        var branch = await _dbContext.Branches
            .FirstOrDefaultAsync(b => b.Id == branchId && b.TenantId == tenantId, cancellationToken);

        if (branch is null)
        {
            throw new KeyNotFoundException("Branch not found in the active tenant.");
        }

        branch.Update(request.NameTh, request.NameEn, request.IsHq);
        await _dbContext.SaveChangesAsync(cancellationToken);

        return new BranchViewModel(branch.Id, branch.CompanyId, branch.Code, branch.NameTh, branch.NameEn, branch.IsHq);
    }

    private Guid RequireTenantId()
    {
        return _tenantContext.CurrentTenantId
            ?? throw new DomainException("Active tenant context is required.");
    }
}
