using StrataRise.Domain.Common;

namespace StrataRise.Domain.Entities.Tenancy;

public sealed class TenantModuleEntitlement : TenantScopedEntity
{
    public string ModuleKey { get; private set; } = string.Empty;
    public bool IsEnabled { get; private set; }
    public DateTimeOffset EffectiveFrom { get; private set; }
    public DateTimeOffset? EffectiveTo { get; private set; }

    private TenantModuleEntitlement()
    {
    }

    public static TenantModuleEntitlement Create(
        Guid tenantId,
        string moduleKey,
        bool isEnabled,
        DateTimeOffset effectiveFrom,
        DateTimeOffset? effectiveTo = null)
    {
        if (tenantId == Guid.Empty)
        {
            throw new DomainException("TenantId is required.");
        }

        if (string.IsNullOrWhiteSpace(moduleKey))
        {
            throw new DomainException("ModuleKey is required.");
        }

        if (effectiveTo.HasValue && effectiveTo.Value < effectiveFrom)
        {
            throw new DomainException("EffectiveTo cannot be earlier than EffectiveFrom.");
        }

        return new TenantModuleEntitlement
        {
            TenantId = tenantId,
            ModuleKey = moduleKey.Trim().ToLowerInvariant(),
            IsEnabled = isEnabled,
            EffectiveFrom = effectiveFrom,
            EffectiveTo = effectiveTo
        };
    }

    public void SetEnabled(bool isEnabled, DateTimeOffset? effectiveTo = null)
    {
        if (effectiveTo.HasValue && effectiveTo.Value < EffectiveFrom)
        {
            throw new DomainException("EffectiveTo cannot be earlier than EffectiveFrom.");
        }

        IsEnabled = isEnabled;
        EffectiveTo = effectiveTo;
        Touch();
    }

    public bool IsActiveAt(DateTimeOffset utcNow)
    {
        if (!IsEnabled)
        {
            return false;
        }

        if (EffectiveFrom > utcNow)
        {
            return false;
        }

        if (EffectiveTo.HasValue && EffectiveTo.Value < utcNow)
        {
            return false;
        }

        return true;
    }
}
