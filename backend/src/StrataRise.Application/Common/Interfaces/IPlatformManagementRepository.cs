using StrataRise.Application.Common.Models;
using StrataRise.Application.Features.Platform;

namespace StrataRise.Application.Common.Interfaces;

public interface IPlatformManagementRepository
{
    Task<PagedResult<TenantSummaryViewModel>> GetTenantsAsync(
        PagedQuery query,
        string? search = null,
        string? status = null,
        CancellationToken cancellationToken = default);

    Task<TenantSummaryViewModel?> GetTenantByIdAsync(
        Guid tenantId,
        CancellationToken cancellationToken = default);

    Task<TenantSummaryViewModel> CreateTenantAsync(
        CreateTenantRequestViewModel request,
        Guid? actorUserId,
        CancellationToken cancellationToken = default);

    Task<TenantSummaryViewModel> UpdateTenantAsync(
        Guid tenantId,
        UpdateTenantRequestViewModel request,
        Guid? actorUserId,
        CancellationToken cancellationToken = default);

    Task<TenantSummaryViewModel> UpdateTenantEntitlementsAsync(
        Guid tenantId,
        UpdateEntitlementsRequestViewModel request,
        Guid? actorUserId,
        CancellationToken cancellationToken = default);

    Task<TenantUsageViewModel> GetTenantUsageAsync(
        Guid tenantId,
        CancellationToken cancellationToken = default);

    Task<PagedResult<SaasInvoiceViewModel>> GetInvoicesAsync(
        PagedQuery query,
        Guid? tenantId = null,
        string? status = null,
        CancellationToken cancellationToken = default);

    Task<SaasInvoiceViewModel> CreateInvoiceAsync(
        CreateSaasInvoiceRequestViewModel request,
        Guid? actorUserId,
        CancellationToken cancellationToken = default);

    Task<SaasInvoiceViewModel> MarkInvoicePaidAsync(
        Guid invoiceId,
        Guid? actorUserId,
        CancellationToken cancellationToken = default);

    Task<TenantSummaryViewModel> CloneTenantToSandboxAsync(
        Guid sourceTenantId,
        CloneSandboxRequestViewModel request,
        Guid? actorUserId,
        CancellationToken cancellationToken = default);
}
