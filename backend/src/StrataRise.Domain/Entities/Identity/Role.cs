using StrataRise.Domain.Common;

namespace StrataRise.Domain.Entities.Identity;

public sealed class Role : TenantScopedEntity
{
    public string Code { get; private set; } = string.Empty;
    public string Name { get; private set; } = string.Empty;
    public bool IsSystem { get; private set; }

    private Role()
    {
    }

    public static Role Create(Guid tenantId, string code, string name, bool isSystem = false, Guid? id = null)
    {
        if (tenantId == Guid.Empty)
        {
            throw new DomainException("TenantId is required.");
        }

        if (string.IsNullOrWhiteSpace(code) || string.IsNullOrWhiteSpace(name))
        {
            throw new DomainException("Role code and name are required.");
        }

        var entity = new Role
        {
            TenantId = tenantId,
            Code = code.Trim().ToUpperInvariant(),
            Name = name.Trim(),
            IsSystem = isSystem
        };

        if (id.HasValue)
        {
            entity.Id = id.Value;
        }

        return entity;
    }

    public void Rename(string name)
    {
        if (string.IsNullOrWhiteSpace(name))
        {
            throw new DomainException("Role name is required.");
        }

        Name = name.Trim();
        Touch();
    }
}
