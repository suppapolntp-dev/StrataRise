using StrataRise.Domain.Common;

namespace StrataRise.Domain.Entities.Platform;

/// <summary>
/// Public API key metadata scoped to a tenant. Only the SHA-256 hash is persisted.
/// </summary>
public sealed class TenantApiKey : TenantScopedEntity
{
    public string Name { get; private set; } = string.Empty;
    public string KeyPrefix { get; private set; } = string.Empty;
    public string KeyHash { get; private set; } = string.Empty;
    public string ScopesJson { get; private set; } = "[]";
    public DateTimeOffset? ExpiresAt { get; private set; }
    public DateTimeOffset? RevokedAt { get; private set; }
    public DateTimeOffset? LastUsedAt { get; private set; }

    private TenantApiKey()
    {
    }

    public static TenantApiKey Create(
        Guid tenantId,
        string name,
        string keyPrefix,
        string keyHash,
        string scopesJson = "[]",
        DateTimeOffset? expiresAt = null)
    {
        if (tenantId == Guid.Empty)
        {
            throw new DomainException("TenantId is required.");
        }

        if (string.IsNullOrWhiteSpace(name))
        {
            throw new DomainException("API key name is required.");
        }

        if (string.IsNullOrWhiteSpace(keyPrefix) || string.IsNullOrWhiteSpace(keyHash))
        {
            throw new DomainException("API key prefix and hash are required.");
        }

        return new TenantApiKey
        {
            TenantId = tenantId,
            Name = name.Trim(),
            KeyPrefix = keyPrefix.Trim(),
            KeyHash = keyHash.Trim(),
            ScopesJson = string.IsNullOrWhiteSpace(scopesJson) ? "[]" : scopesJson.Trim(),
            ExpiresAt = expiresAt
        };
    }

    public void Revoke()
    {
        if (RevokedAt.HasValue)
        {
            return;
        }

        RevokedAt = DateTimeOffset.UtcNow;
        Touch();
    }

    public void RecordUsage()
    {
        LastUsedAt = DateTimeOffset.UtcNow;
        Touch();
    }
}
