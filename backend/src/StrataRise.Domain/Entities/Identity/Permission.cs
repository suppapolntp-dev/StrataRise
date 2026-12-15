using StrataRise.Domain.Common;

namespace StrataRise.Domain.Entities.Identity;

public sealed class Permission : BaseEntity
{
    public string ModuleKey { get; private set; } = string.Empty;
    public string PermissionKey { get; private set; } = string.Empty;
    public string Description { get; private set; } = string.Empty;

    private Permission()
    {
    }

    public static Permission Create(string moduleKey, string permissionKey, string description, Guid? id = null)
    {
        if (string.IsNullOrWhiteSpace(moduleKey) || string.IsNullOrWhiteSpace(permissionKey))
        {
            throw new DomainException("ModuleKey and PermissionKey are required.");
        }

        var entity = new Permission
        {
            ModuleKey = moduleKey.Trim().ToLowerInvariant(),
            PermissionKey = permissionKey.Trim().ToLowerInvariant(),
            Description = description?.Trim() ?? string.Empty
        };

        if (id.HasValue)
        {
            entity.Id = id.Value;
        }

        return entity;
    }
}
