using StrataRise.Domain.Common;

namespace StrataRise.Domain.Entities.Tenancy;

public static class TenantStatus
{
    public const string Active = "ACTIVE";
    public const string GracePeriod = "GRACE_PERIOD";
    public const string ReadOnly = "READ_ONLY";
    public const string Suspended = "SUSPENDED";

    public static bool IsValid(string status)
    {
        return status is Active or GracePeriod or ReadOnly or Suspended;
    }
}

public sealed class Tenant : BaseEntity
{
    public string Slug { get; private set; } = string.Empty;
    public string Name { get; private set; } = string.Empty;
    public string Status { get; private set; } = TenantStatus.Active;
    public string PlanCode { get; private set; } = string.Empty;
    public int MaxEmployees { get; private set; }
    public int MaxStorageMb { get; private set; }

    private Tenant()
    {
    }

    public static Tenant Create(
        string slug,
        string name,
        string planCode,
        int maxEmployees,
        int maxStorageMb,
        string status = TenantStatus.Active,
        Guid? id = null)
    {
        if (string.IsNullOrWhiteSpace(slug))
        {
            throw new DomainException("Tenant slug is required.");
        }

        if (string.IsNullOrWhiteSpace(name))
        {
            throw new DomainException("Tenant name is required.");
        }

        if (string.IsNullOrWhiteSpace(planCode))
        {
            throw new DomainException("Tenant plan code is required.");
        }

        if (!TenantStatus.IsValid(status))
        {
            throw new DomainException($"Invalid tenant status '{status}'.");
        }

        if (maxEmployees <= 0)
        {
            throw new DomainException("MaxEmployees must be greater than zero.");
        }

        if (maxStorageMb <= 0)
        {
            throw new DomainException("MaxStorageMb must be greater than zero.");
        }

        var entity = new Tenant
        {
            Slug = slug.Trim().ToLowerInvariant(),
            Name = name.Trim(),
            PlanCode = planCode.Trim().ToUpperInvariant(),
            MaxEmployees = maxEmployees,
            MaxStorageMb = maxStorageMb,
            Status = status
        };

        if (id.HasValue)
        {
            entity.Id = id.Value;
        }

        return entity;
    }

    public void ChangeStatus(string status)
    {
        if (!TenantStatus.IsValid(status))
        {
            throw new DomainException($"Invalid tenant status '{status}'.");
        }

        Status = status;
        Touch();
    }

    public void UpdateProfile(string name, string planCode, int maxEmployees, int maxStorageMb, string status)
    {
        if (string.IsNullOrWhiteSpace(name))
        {
            throw new DomainException("Tenant name is required.");
        }

        if (string.IsNullOrWhiteSpace(planCode))
        {
            throw new DomainException("Tenant plan code is required.");
        }

        if (!TenantStatus.IsValid(status))
        {
            throw new DomainException($"Invalid tenant status '{status}'.");
        }

        if (maxEmployees <= 0)
        {
            throw new DomainException("MaxEmployees must be greater than zero.");
        }

        if (maxStorageMb <= 0)
        {
            throw new DomainException("MaxStorageMb must be greater than zero.");
        }

        Name = name.Trim();
        PlanCode = planCode.Trim().ToUpperInvariant();
        MaxEmployees = maxEmployees;
        MaxStorageMb = maxStorageMb;
        Status = status;
        Touch();
    }
}
