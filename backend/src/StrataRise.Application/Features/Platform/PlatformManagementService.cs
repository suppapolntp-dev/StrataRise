using StrataRise.Application.Common.Interfaces;
using StrataRise.Application.Common.Models;

namespace StrataRise.Application.Features.Platform;

public sealed class PlatformManagementService
{
    private readonly IPlatformManagementRepository _repository;

    public PlatformManagementService(IPlatformManagementRepository repository)
    {
        _repository = repository;
    }

    public Task<PagedResult<TenantSummaryViewModel>> GetTenantsAsync(
        PagedQuery query,
        CancellationToken cancellationToken = default)
    {
        return _repository.GetTenantsAsync(query, cancellationToken);
    }

    public Task<TenantSummaryViewModel> CreateTenantAsync(
        CreateTenantRequestViewModel request,
        Guid? actorUserId,
        CancellationToken cancellationToken = default)
    {
        return _repository.CreateTenantAsync(request, actorUserId, cancellationToken);
    }

    public Task<TenantSummaryViewModel> UpdateTenantEntitlementsAsync(
        Guid tenantId,
        UpdateEntitlementsRequestViewModel request,
        Guid? actorUserId,
        CancellationToken cancellationToken = default)
    {
        return _repository.UpdateTenantEntitlementsAsync(tenantId, request, actorUserId, cancellationToken);
    }
}
