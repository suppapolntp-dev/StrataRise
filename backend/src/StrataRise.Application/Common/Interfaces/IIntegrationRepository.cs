using StrataRise.Application.Features.Integrations;

namespace StrataRise.Application.Common.Interfaces;

public interface IIntegrationRepository
{
    Task<IReadOnlyList<TenantApiKeyViewModel>> GetApiKeysAsync(CancellationToken cancellationToken = default);
    Task<CreateTenantApiKeyResultViewModel> CreateApiKeyAsync(CreateTenantApiKeyRequestViewModel request, CancellationToken cancellationToken = default);
    Task RevokeApiKeyAsync(Guid apiKeyId, CancellationToken cancellationToken = default);

    Task<IReadOnlyList<TenantWebhookViewModel>> GetWebhooksAsync(CancellationToken cancellationToken = default);
    Task<CreateTenantWebhookResultViewModel> CreateWebhookAsync(CreateTenantWebhookRequestViewModel request, CancellationToken cancellationToken = default);
    Task<TenantWebhookViewModel> UpdateWebhookAsync(Guid webhookId, UpdateTenantWebhookRequestViewModel request, CancellationToken cancellationToken = default);
    Task DeleteWebhookAsync(Guid webhookId, CancellationToken cancellationToken = default);
}
