using StrataRise.Domain.Common;

namespace StrataRise.Domain.Entities.Identity;

public sealed class UserSession : BaseEntity
{
    public Guid UserId { get; private set; }
    public Guid? TenantId { get; private set; }
    public Guid? ActiveCompanyId { get; private set; }
    public Guid? ActiveBranchId { get; private set; }
    public string SessionTokenHash { get; private set; } = string.Empty;
    public string CsrfTokenHash { get; private set; } = string.Empty;
    public string? IpAddress { get; private set; }
    public string? UserAgent { get; private set; }
    public DateTimeOffset ExpiresAt { get; private set; }
    public bool IsRevoked { get; private set; }

    private UserSession()
    {
    }

    public static UserSession Create(
        Guid userId,
        Guid? tenantId,
        Guid? activeCompanyId,
        Guid? activeBranchId,
        string sessionTokenHash,
        string csrfTokenHash,
        DateTimeOffset expiresAt,
        string? ipAddress = null,
        string? userAgent = null)
    {
        if (userId == Guid.Empty)
        {
            throw new DomainException("UserId is required.");
        }

        if (string.IsNullOrWhiteSpace(sessionTokenHash) || string.IsNullOrWhiteSpace(csrfTokenHash))
        {
            throw new DomainException("Session and CSRF token hashes are required.");
        }

        return new UserSession
        {
            UserId = userId,
            TenantId = tenantId,
            ActiveCompanyId = activeCompanyId,
            ActiveBranchId = activeBranchId,
            SessionTokenHash = sessionTokenHash,
            CsrfTokenHash = csrfTokenHash,
            ExpiresAt = expiresAt,
            IpAddress = ipAddress,
            UserAgent = userAgent,
            IsRevoked = false
        };
    }

    public void Revoke()
    {
        IsRevoked = true;
        Touch();
    }

    public void SwitchContext(Guid? companyId, Guid? branchId)
    {
        ActiveCompanyId = companyId;
        ActiveBranchId = branchId;
        Touch();
    }

    public void ExtendExpiration(DateTimeOffset newExpiresAt)
    {
        if (newExpiresAt <= DateTimeOffset.UtcNow)
        {
            throw new DomainException("New session expiration must be in the future.");
        }

        ExpiresAt = newExpiresAt;
        Touch();
    }
}
