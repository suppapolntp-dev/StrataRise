namespace StrataRise.Application.Features.Integrations;

public sealed record TenantApiKeyViewModel(
    Guid Id,
    string Name,
    string KeyPrefix,
    string ScopesJson,
    DateTimeOffset? ExpiresAt,
    DateTimeOffset? RevokedAt,
    DateTimeOffset? LastUsedAt,
    DateTimeOffset CreatedAt);

public sealed record CreateTenantApiKeyRequestViewModel(
    string Name,
    IReadOnlyList<string> Scopes,
    DateTimeOffset? ExpiresAt = null);

public sealed record CreateTenantApiKeyResultViewModel(
    TenantApiKeyViewModel Key,
    string RawApiKey);

public sealed record TenantWebhookViewModel(
    Guid Id,
    string Name,
    string EndpointUrl,
    string EventsJson,
    bool IsActive,
    DateTimeOffset CreatedAt);

public sealed record CreateTenantWebhookRequestViewModel(
    string Name,
    string EndpointUrl,
    IReadOnlyList<string> Events,
    bool IsActive = true);

public sealed record CreateTenantWebhookResultViewModel(
    TenantWebhookViewModel Webhook,
    string RawSigningSecret);

public sealed record UpdateTenantWebhookRequestViewModel(
    string Name,
    string EndpointUrl,
    IReadOnlyList<string> Events,
    bool IsActive);
