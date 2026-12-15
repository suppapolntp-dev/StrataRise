using StrataRise.Domain.Common;

namespace StrataRise.Domain.Entities.Platform;

/// <summary>
/// Append-only immutable audit log entry.
/// </summary>
public sealed class AuditLog : BaseEntity
{
    public Guid? TenantId { get; private set; }
    public Guid? ActorUserId { get; private set; }
    public string CorrelationId { get; private set; } = string.Empty;
    public string ModuleKey { get; private set; } = string.Empty;
    public string EntityName { get; private set; } = string.Empty;
    public Guid? EntityId { get; private set; }
    public string Action { get; private set; } = string.Empty;
    public string? OldValues { get; private set; }
    public string? NewValues { get; private set; }
    public string? IpAddress { get; private set; }
    public DateTimeOffset OccurredAt { get; private set; }

    private AuditLog()
    {
    }

    public static AuditLog Create(
        Guid? tenantId,
        Guid? actorUserId,
        string correlationId,
        string moduleKey,
        string entityName,
        Guid? entityId,
        string action,
        string? oldValuesJson = null,
        string? newValuesJson = null,
        string? ipAddress = null)
    {
        if (string.IsNullOrWhiteSpace(moduleKey) || string.IsNullOrWhiteSpace(entityName) || string.IsNullOrWhiteSpace(action))
        {
            throw new DomainException("ModuleKey, EntityName, and Action are required for AuditLog.");
        }

        return new AuditLog
        {
            TenantId = tenantId,
            ActorUserId = actorUserId,
            CorrelationId = string.IsNullOrWhiteSpace(correlationId) ? Guid.NewGuid().ToString("N") : correlationId.Trim(),
            ModuleKey = moduleKey.Trim().ToLowerInvariant(),
            EntityName = entityName.Trim(),
            EntityId = entityId,
            Action = action.Trim().ToUpperInvariant(),
            OldValues = oldValuesJson,
            NewValues = newValuesJson,
            IpAddress = ipAddress,
            OccurredAt = DateTimeOffset.UtcNow
        };
    }
}
