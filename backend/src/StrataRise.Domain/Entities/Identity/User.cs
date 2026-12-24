using StrataRise.Domain.Common;

namespace StrataRise.Domain.Entities.Identity;

public static class UserType
{
    public const string PlatformAdmin = "PLATFORM_ADMIN";
    public const string TenantUser = "TENANT_USER";

    public static bool IsValid(string userType)
    {
        return userType is PlatformAdmin or TenantUser;
    }
}

public static class UserStatus
{
    public const string Active = "ACTIVE";
    public const string Suspended = "SUSPENDED";
    public const string Locked = "LOCKED";
}

public sealed class User : BaseEntity
{
    public Guid? TenantId { get; private set; }
    public string Email { get; private set; } = string.Empty;
    public string PasswordHash { get; private set; } = string.Empty;
    public string DisplayName { get; private set; } = string.Empty;
    public string UserType { get; private set; } = Identity.UserType.TenantUser;
    public string Status { get; private set; } = UserStatus.Active;
    public string PreferredLang { get; private set; } = "th";
    public string PreferredTheme { get; private set; } = "light";
    public DateTimeOffset? LastLoginAt { get; private set; }
    public DateTimeOffset? AccessExpiresAt { get; private set; }

    private User()
    {
    }

    public static User Create(
        Guid? tenantId,
        string email,
        string passwordHash,
        string displayName,
        string userType,
        string preferredLang = "th",
        string preferredTheme = "light",
        Guid? id = null,
        DateTimeOffset? accessExpiresAt = null)
    {
        if (string.IsNullOrWhiteSpace(email))
        {
            throw new DomainException("Email is required.");
        }

        if (string.IsNullOrWhiteSpace(passwordHash))
        {
            throw new DomainException("PasswordHash is required.");
        }

        if (string.IsNullOrWhiteSpace(displayName))
        {
            throw new DomainException("DisplayName is required.");
        }

        if (!Identity.UserType.IsValid(userType))
        {
            throw new DomainException($"Invalid user type '{userType}'.");
        }

        if (userType == Identity.UserType.TenantUser && (!tenantId.HasValue || tenantId.Value == Guid.Empty))
        {
            throw new DomainException("TenantUser must belong to a TenantId.");
        }

        var entity = new User
        {
            TenantId = tenantId,
            Email = email.Trim().ToLowerInvariant(),
            PasswordHash = passwordHash,
            DisplayName = displayName.Trim(),
            UserType = userType,
            Status = UserStatus.Active,
            PreferredLang = string.IsNullOrWhiteSpace(preferredLang) ? "th" : preferredLang.Trim().ToLowerInvariant(),
            PreferredTheme = string.IsNullOrWhiteSpace(preferredTheme) ? "light" : preferredTheme.Trim().ToLowerInvariant(),
            AccessExpiresAt = accessExpiresAt
        };

        if (id.HasValue)
        {
            entity.Id = id.Value;
        }

        return entity;
    }

    public void RecordLogin()
    {
        LastLoginAt = DateTimeOffset.UtcNow;
        Touch();
    }

    public bool IsAccessExpired(DateTimeOffset utcNow)
    {
        return AccessExpiresAt.HasValue && utcNow >= AccessExpiresAt.Value;
    }

    public void SetAccessExpiration(DateTimeOffset? expiresAt)
    {
        AccessExpiresAt = expiresAt;
        Touch();
    }

    public void ChangePassword(string newPasswordHash)
    {
        if (string.IsNullOrWhiteSpace(newPasswordHash))
        {
            throw new DomainException("New password hash is required.");
        }

        PasswordHash = newPasswordHash;
        Touch();
    }

    public void ChangeStatus(string status)
    {
        if (status is not (UserStatus.Active or UserStatus.Suspended or UserStatus.Locked))
        {
            throw new DomainException($"Invalid user status '{status}'.");
        }

        Status = status;
        Touch();
    }

    public void UpdatePreferences(string preferredLang, string preferredTheme)
    {
        if (!string.IsNullOrWhiteSpace(preferredLang))
        {
            PreferredLang = preferredLang.Trim().ToLowerInvariant();
        }

        if (!string.IsNullOrWhiteSpace(preferredTheme))
        {
            PreferredTheme = preferredTheme.Trim().ToLowerInvariant();
        }

        Touch();
    }
}
