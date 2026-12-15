using StrataRise.Domain.Common;

namespace StrataRise.Domain.Entities.Platform;

public sealed class SystemConfig : TenantScopedEntity
{
    public Guid? CompanyId { get; private set; }
    public string ConfigKey { get; private set; } = string.Empty;
    public string ConfigValue { get; private set; } = "{}";
    public DateTimeOffset EffectiveFrom { get; private set; }
    public int Version { get; private set; } = 1;

    private SystemConfig()
    {
    }

    public static SystemConfig Create(
        Guid tenantId,
        Guid? companyId,
        string configKey,
        string configValueJson,
        DateTimeOffset effectiveFrom,
        int version = 1)
    {
        if (tenantId == Guid.Empty)
        {
            throw new DomainException("TenantId is required.");
        }

        if (string.IsNullOrWhiteSpace(configKey))
        {
            throw new DomainException("ConfigKey is required.");
        }

        if (string.IsNullOrWhiteSpace(configValueJson))
        {
            throw new DomainException("ConfigValue JSON is required.");
        }

        return new SystemConfig
        {
            TenantId = tenantId,
            CompanyId = companyId,
            ConfigKey = configKey.Trim().ToLowerInvariant(),
            ConfigValue = configValueJson,
            EffectiveFrom = effectiveFrom,
            Version = version > 0 ? version : 1
        };
    }

    public void UpdateValue(string configValueJson)
    {
        if (string.IsNullOrWhiteSpace(configValueJson))
        {
            throw new DomainException("ConfigValue JSON is required.");
        }

        ConfigValue = configValueJson;
        Version++;
        Touch();
    }
}
