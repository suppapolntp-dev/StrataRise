using StrataRise.Application.Features.Organizations;

namespace StrataRise.Application.Common.Interfaces;

public interface IOrganizationRepository
{
    Task<IReadOnlyList<CompanyViewModel>> GetCompaniesAsync(CancellationToken cancellationToken = default);
    Task<CompanyViewModel> CreateCompanyAsync(CreateCompanyRequestViewModel request, CancellationToken cancellationToken = default);
    Task<CompanyViewModel> UpdateCompanyAsync(Guid companyId, UpdateCompanyRequestViewModel request, CancellationToken cancellationToken = default);

    Task<IReadOnlyList<BranchViewModel>> GetBranchesAsync(Guid? companyId = null, CancellationToken cancellationToken = default);
    Task<BranchViewModel> CreateBranchAsync(CreateBranchRequestViewModel request, CancellationToken cancellationToken = default);
    Task<BranchViewModel> UpdateBranchAsync(Guid branchId, UpdateBranchRequestViewModel request, CancellationToken cancellationToken = default);
}
