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
        string? search = null,
        string? status = null,
        CancellationToken cancellationToken = default)
    {
        return _repository.GetTenantsAsync(query, search, status, cancellationToken);
    }

    public Task<TenantSummaryViewModel?> GetTenantByIdAsync(
        Guid tenantId,
        CancellationToken cancellationToken = default)
    {
        return _repository.GetTenantByIdAsync(tenantId, cancellationToken);
    }

    public Task<TenantSummaryViewModel> CreateTenantAsync(
        CreateTenantRequestViewModel request,
        Guid? actorUserId,
        CancellationToken cancellationToken = default)
    {
        return _repository.CreateTenantAsync(request, actorUserId, cancellationToken);
    }

    public Task<TenantSummaryViewModel> UpdateTenantAsync(
        Guid tenantId,
        UpdateTenantRequestViewModel request,
        Guid? actorUserId,
        CancellationToken cancellationToken = default)
    {
        return _repository.UpdateTenantAsync(tenantId, request, actorUserId, cancellationToken);
    }

    public Task<TenantSummaryViewModel> UpdateTenantEntitlementsAsync(
        Guid tenantId,
        UpdateEntitlementsRequestViewModel request,
        Guid? actorUserId,
        CancellationToken cancellationToken = default)
    {
        return _repository.UpdateTenantEntitlementsAsync(tenantId, request, actorUserId, cancellationToken);
    }

    public Task<TenantUsageViewModel> GetTenantUsageAsync(
        Guid tenantId,
        CancellationToken cancellationToken = default)
    {
        return _repository.GetTenantUsageAsync(tenantId, cancellationToken);
    }

    public Task<PagedResult<SaasInvoiceViewModel>> GetInvoicesAsync(
        PagedQuery query,
        Guid? tenantId = null,
        string? status = null,
        CancellationToken cancellationToken = default)
    {
        return _repository.GetInvoicesAsync(query, tenantId, status, cancellationToken);
    }

    public Task<SaasInvoiceViewModel> CreateInvoiceAsync(
        CreateSaasInvoiceRequestViewModel request,
        Guid? actorUserId,
        CancellationToken cancellationToken = default)
    {
        return _repository.CreateInvoiceAsync(request, actorUserId, cancellationToken);
    }

    public Task<SaasInvoiceViewModel> MarkInvoicePaidAsync(
        Guid invoiceId,
        Guid? actorUserId,
        CancellationToken cancellationToken = default)
    {
        return _repository.MarkInvoicePaidAsync(invoiceId, actorUserId, cancellationToken);
    }

    public Task<TenantSummaryViewModel> CloneTenantToSandboxAsync(
        Guid sourceTenantId,
        CloneSandboxRequestViewModel request,
        Guid? actorUserId,
        CancellationToken cancellationToken = default)
    {
        return _repository.CloneTenantToSandboxAsync(sourceTenantId, request, actorUserId, cancellationToken);
    }
}
