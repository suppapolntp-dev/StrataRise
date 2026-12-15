namespace StrataRise.Domain.Common;

/// <summary>
/// Base entity for all tenant-isolated tables protected by PostgreSQL FORCE RLS.
/// </summary>
public abstract class TenantScopedEntity : BaseEntity
{
    public Guid TenantId { get; protected set; }
}
