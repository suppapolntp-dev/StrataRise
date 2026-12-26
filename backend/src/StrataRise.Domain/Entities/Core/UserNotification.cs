using StrataRise.Domain.Common;

namespace StrataRise.Domain.Entities.Core;

public sealed class UserNotification : TenantScopedEntity
{
    public Guid UserId { get; private set; }
    public string Title { get; private set; } = string.Empty;
    public string Message { get; private set; } = string.Empty;
    public string Category { get; private set; } = "SYSTEM";
    public string LinkRoute { get; private set; } = string.Empty;
    public bool IsRead { get; private set; }
    public DateTimeOffset? ReadAt { get; private set; }

    private UserNotification() { }

    public static UserNotification Create(
        Guid tenantId,
        Guid userId,
        string title,
        string message,
        string category,
        string? linkRoute = null)
    {
        return new UserNotification
        {
            Id = Guid.NewGuid(),
            TenantId = tenantId,
            UserId = userId,
            Title = title.Trim(),
            Message = message.Trim(),
            Category = string.IsNullOrWhiteSpace(category) ? "SYSTEM" : category.Trim().ToUpperInvariant(),
            LinkRoute = (linkRoute ?? string.Empty).Trim(),
            IsRead = false,
            CreatedAt = DateTimeOffset.UtcNow,
        };
    }

    public void MarkAsRead()
    {
        if (IsRead) return;
        IsRead = true;
        ReadAt = DateTimeOffset.UtcNow;
        UpdatedAt = DateTimeOffset.UtcNow;
    }
}
