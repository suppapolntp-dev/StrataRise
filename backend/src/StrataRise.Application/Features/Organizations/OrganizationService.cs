using StrataRise.Application.Common.Interfaces;

namespace StrataRise.Application.Features.Organizations;

public sealed class OrganizationService
{
    private readonly IOrganizationRepository _repository;

    public OrganizationService(IOrganizationRepository repository)
    {
        _repository = repository;
    }

    public Task<IReadOnlyList<CompanyViewModel>> GetCompaniesAsync(CancellationToken cancellationToken = default)
    {
        return _repository.GetCompaniesAsync(cancellationToken);
    }

    public Task<CompanyViewModel> CreateCompanyAsync(
        CreateCompanyRequestViewModel request,
        CancellationToken cancellationToken = default)
    {
        return _repository.CreateCompanyAsync(request, cancellationToken);
    }

    public Task<CompanyViewModel> UpdateCompanyAsync(
        Guid companyId,
        UpdateCompanyRequestViewModel request,
        CancellationToken cancellationToken = default)
    {
        return _repository.UpdateCompanyAsync(companyId, request, cancellationToken);
    }

    public Task<IReadOnlyList<BranchViewModel>> GetBranchesAsync(
        Guid? companyId = null,
        CancellationToken cancellationToken = default)
    {
        return _repository.GetBranchesAsync(companyId, cancellationToken);
    }

    public Task<BranchViewModel> CreateBranchAsync(
        CreateBranchRequestViewModel request,
        CancellationToken cancellationToken = default)
    {
        return _repository.CreateBranchAsync(request, cancellationToken);
    }

    public Task<BranchViewModel> UpdateBranchAsync(
        Guid branchId,
        UpdateBranchRequestViewModel request,
        CancellationToken cancellationToken = default)
    {
        return _repository.UpdateBranchAsync(branchId, request, cancellationToken);
    }
}
