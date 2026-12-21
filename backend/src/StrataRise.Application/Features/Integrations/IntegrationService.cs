using StrataRise.Application.Common.Interfaces;

namespace StrataRise.Application.Features.Integrations;

public sealed class IntegrationService
{
    private readonly IIntegrationRepository _repository;

    public IntegrationService(IIntegrationRepository repository)
    {
        _repository = repository;
    }

    public Task<IReadOnlyList<TenantApiKeyViewModel>> GetApiKeysAsync(CancellationToken cancellationToken = default)
    {
        return _repository.GetApiKeysAsync(cancellationToken);
    }

    public Task<CreateTenantApiKeyResultViewModel> CreateApiKeyAsync(
        CreateTenantApiKeyRequestViewModel request,
        CancellationToken cancellationToken = default)
    {
        return _repository.CreateApiKeyAsync(request, cancellationToken);
    }

    public Task RevokeApiKeyAsync(Guid apiKeyId, CancellationToken cancellationToken = default)
    {
        return _repository.RevokeApiKeyAsync(apiKeyId, cancellationToken);
    }

    public Task<IReadOnlyList<TenantWebhookViewModel>> GetWebhooksAsync(CancellationToken cancellationToken = default)
    {
        return _repository.GetWebhooksAsync(cancellationToken);
    }

    public Task<CreateTenantWebhookResultViewModel> CreateWebhookAsync(
        CreateTenantWebhookRequestViewModel request,
        CancellationToken cancellationToken = default)
    {
        return _repository.CreateWebhookAsync(request, cancellationToken);
    }

    public Task<TenantWebhookViewModel> UpdateWebhookAsync(
        Guid webhookId,
        UpdateTenantWebhookRequestViewModel request,
        CancellationToken cancellationToken = default)
    {
        return _repository.UpdateWebhookAsync(webhookId, request, cancellationToken);
    }

    public Task DeleteWebhookAsync(Guid webhookId, CancellationToken cancellationToken = default)
    {
        return _repository.DeleteWebhookAsync(webhookId, cancellationToken);
    }
}
