using StrataRise.Application.Common.Models;
using StrataRise.Application.Features.Platform;

namespace StrataRise.Application.Common.Interfaces;

public interface IPlatformManagementRepository
{
    Task<PagedResult<TenantSummaryViewModel>> GetTenantsAsync(
        PagedQuery query,
        CancellationToken cancellationToken = default);

    Task<TenantSummaryViewModel> CreateTenantAsync(
        CreateTenantRequestViewModel request,
        Guid? actorUserId,
        CancellationToken cancellationToken = default);

    Task<TenantSummaryViewModel> UpdateTenantEntitlementsAsync(
        Guid tenantId,
        UpdateEntitlementsRequestViewModel request,
        Guid? actorUserId,
        CancellationToken cancellationToken = default);
}
