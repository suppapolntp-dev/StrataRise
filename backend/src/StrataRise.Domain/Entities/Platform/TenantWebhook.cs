using StrataRise.Domain.Common;

namespace StrataRise.Domain.Entities.Platform;

/// <summary>
/// Outbound webhook subscription scoped to a tenant.
/// </summary>
public sealed class TenantWebhook : TenantScopedEntity
{
    public string Name { get; private set; } = string.Empty;
    public string EndpointUrl { get; private set; } = string.Empty;
    public string EventsJson { get; private set; } = "[]";
    public string SecretHash { get; private set; } = string.Empty;
    public bool IsActive { get; private set; } = true;

    private TenantWebhook()
    {
    }

    public static TenantWebhook Create(
        Guid tenantId,
        string name,
        string endpointUrl,
        string eventsJson,
        string secretHash,
        bool isActive = true)
    {
        if (tenantId == Guid.Empty)
        {
            throw new DomainException("TenantId is required.");
        }

        if (string.IsNullOrWhiteSpace(name))
        {
            throw new DomainException("Webhook name is required.");
        }

        ValidateHttpsOrLocalUrl(endpointUrl);

        if (string.IsNullOrWhiteSpace(secretHash))
        {
            throw new DomainException("Webhook secret hash is required.");
        }

        return new TenantWebhook
        {
            TenantId = tenantId,
            Name = name.Trim(),
            EndpointUrl = endpointUrl.Trim(),
            EventsJson = string.IsNullOrWhiteSpace(eventsJson) ? "[]" : eventsJson.Trim(),
            SecretHash = secretHash.Trim(),
            IsActive = isActive
        };
    }

    public void Update(string name, string endpointUrl, string eventsJson, bool isActive)
    {
        if (string.IsNullOrWhiteSpace(name))
        {
            throw new DomainException("Webhook name is required.");
        }

        ValidateHttpsOrLocalUrl(endpointUrl);

        Name = name.Trim();
        EndpointUrl = endpointUrl.Trim();
        EventsJson = string.IsNullOrWhiteSpace(eventsJson) ? "[]" : eventsJson.Trim();
        IsActive = isActive;
        Touch();
    }

    private static void ValidateHttpsOrLocalUrl(string url)
    {
        if (string.IsNullOrWhiteSpace(url) || !Uri.TryCreate(url.Trim(), UriKind.Absolute, out var uri))
        {
            throw new DomainException("Webhook endpoint URL must be a valid absolute URL.");
        }

        var isAllowed = uri.Scheme.Equals("https", StringComparison.OrdinalIgnoreCase)
            || (uri.Scheme.Equals("http", StringComparison.OrdinalIgnoreCase)
                && uri.IsLoopback);

        if (!isAllowed)
        {
            throw new DomainException("Webhook endpoint URL must use HTTPS (or HTTP loopback for local dev).");
        }
    }
}
