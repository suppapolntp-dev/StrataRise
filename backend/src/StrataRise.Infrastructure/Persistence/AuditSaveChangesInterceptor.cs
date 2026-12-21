using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.ChangeTracking;
using Microsoft.EntityFrameworkCore.Diagnostics;
using StrataRise.Application.Common.Interfaces;
using StrataRise.Domain.Common;
using StrataRise.Domain.Entities.Identity;
using StrataRise.Domain.Entities.Platform;

namespace StrataRise.Infrastructure.Persistence;

/// <summary>
/// Automatically appends immutable AuditLog rows for entity changes while masking secrets.
/// </summary>
public sealed class AuditSaveChangesInterceptor : SaveChangesInterceptor
{
    private static readonly HashSet<string> SensitivePropertyNames = new(StringComparer.OrdinalIgnoreCase)
    {
        "PasswordHash",
        "SessionTokenHash",
        "CsrfTokenHash",
        "KeyHash",
        "SecretHash"
    };

    private static readonly HashSet<string> ExcludedEntityNames = new(StringComparer.OrdinalIgnoreCase)
    {
        nameof(AuditLog),
        nameof(UserSession)
    };

    private readonly ITenantContext _tenantContext;

    public AuditSaveChangesInterceptor(ITenantContext tenantContext)
    {
        _tenantContext = tenantContext;
    }

    public override InterceptionResult<int> SavingChanges(
        DbContextEventData eventData,
        InterceptionResult<int> result)
    {
        if (eventData.Context is not null)
        {
            AppendAuditEntries(eventData.Context);
        }

        return base.SavingChanges(eventData, result);
    }

    public override ValueTask<InterceptionResult<int>> SavingChangesAsync(
        DbContextEventData eventData,
        InterceptionResult<int> result,
        CancellationToken cancellationToken = default)
    {
        if (eventData.Context is not null)
        {
            AppendAuditEntries(eventData.Context);
        }

        return base.SavingChangesAsync(eventData, result, cancellationToken);
    }

    private void AppendAuditEntries(DbContext context)
    {
        var entries = context.ChangeTracker.Entries()
            .Where(e => e.State is EntityState.Added or EntityState.Modified or EntityState.Deleted)
            .Where(e => !ExcludedEntityNames.Contains(e.Entity.GetType().Name))
            .ToList();

        if (entries.Count == 0)
        {
            return;
        }

        var auditLogs = new List<AuditLog>();
        foreach (var entry in entries)
        {
            var entityType = entry.Entity.GetType();
            var entityName = entityType.Name;
            var action = ResolveAction(entry);
            var moduleKey = ResolveModuleKey(entityName);
            var entityId = ResolveEntityId(entry.Entity);
            var tenantId = ResolveTenantId(entry.Entity);

            var oldValues = entry.State is EntityState.Modified or EntityState.Deleted
                ? SerializeProperties(entry, useOriginalValues: true)
                : null;
            var newValues = entry.State is EntityState.Added or EntityState.Modified
                ? SerializeProperties(entry, useOriginalValues: false)
                : null;

            auditLogs.Add(AuditLog.Create(
                tenantId,
                _tenantContext.CurrentUserId,
                _tenantContext.CorrelationId ?? string.Empty,
                moduleKey,
                entityName,
                entityId,
                action,
                oldValues,
                newValues,
                _tenantContext.IpAddress));
        }

        context.Set<AuditLog>().AddRange(auditLogs);
    }

    private static string ResolveAction(EntityEntry entry)
    {
        if (entry.State == EntityState.Added)
        {
            return "CREATE";
        }

        if (entry.State == EntityState.Deleted)
        {
            return "DELETE";
        }

        var isDeletedProp = entry.Properties.FirstOrDefault(p => p.Metadata.Name == nameof(BaseEntity.IsDeleted));
        if (isDeletedProp is not null && isDeletedProp.IsModified && isDeletedProp.CurrentValue is true)
        {
            return "SOFT_DELETE";
        }

        return "UPDATE";
    }

    private static string ResolveModuleKey(string entityName)
    {
        return entityName switch
        {
            nameof(Role) or nameof(RolePermission) or nameof(UserRole) or nameof(User) => "it-admin",
            nameof(SystemConfig) or nameof(DocumentSequence) => "it-admin",
            nameof(TenantApiKey) or nameof(TenantWebhook) => "integrations",
            nameof(SaasInvoice) => "platform-saas",
            _ => "platform-saas"
        };
    }

    private static Guid? ResolveEntityId(object entity)
    {
        if (entity is BaseEntity baseEntity)
        {
            return baseEntity.Id;
        }

        return null;
    }

    private Guid? ResolveTenantId(object entity)
    {
        if (entity is TenantScopedEntity scopedEntity)
        {
            return scopedEntity.TenantId;
        }

        if (entity is User user)
        {
            return user.TenantId;
        }

        return _tenantContext.CurrentTenantId;
    }

    private static string SerializeProperties(EntityEntry entry, bool useOriginalValues)
    {
        var values = new Dictionary<string, object?>();
        foreach (var property in entry.Properties)
        {
            if (entry.State == EntityState.Modified && !property.IsModified)
            {
                continue;
            }

            var name = property.Metadata.Name;
            if (SensitivePropertyNames.Contains(name))
            {
                values[name] = "***";
                continue;
            }

            values[name] = useOriginalValues ? property.OriginalValue : property.CurrentValue;
        }

        return JsonSerializer.Serialize(values);
    }
}
