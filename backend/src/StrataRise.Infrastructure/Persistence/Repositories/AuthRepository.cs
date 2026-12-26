using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using StrataRise.Application.Common.Interfaces;
using StrataRise.Application.Features.Auth;
using StrataRise.Domain.Common;
using StrataRise.Domain.Entities.Core;
using StrataRise.Domain.Entities.Identity;
using StrataRise.Domain.Entities.Tenancy;
using StrataRise.Infrastructure.Options;
using StrataRise.Infrastructure.Security;

namespace StrataRise.Infrastructure.Persistence.Repositories;

public sealed class AuthRepository : IAuthRepository
{
    private readonly AppDbContext _dbContext;
    private readonly ITenantContext _tenantContext;
    private readonly IPasswordHasher _passwordHasher;
    private readonly AppSettings _settings;
    private readonly ILogger<AuthRepository> _logger;

    public AuthRepository(
        AppDbContext dbContext,
        ITenantContext tenantContext,
        IPasswordHasher passwordHasher,
        IOptions<AppSettings> settings,
        ILogger<AuthRepository> logger)
    {
        _dbContext = dbContext;
        _tenantContext = tenantContext;
        _passwordHasher = passwordHasher;
        _settings = settings.Value;
        _logger = logger;
    }

    public async Task<LoginResultViewModel?> LoginAsync(
        string email,
        string password,
        string? ipAddress,
        string? userAgent,
        CancellationToken cancellationToken = default)
    {
        var normalizedEmail = email.Trim().ToLowerInvariant();
        var user = await _dbContext.Users
            .FirstOrDefaultAsync(u => u.Email == normalizedEmail, cancellationToken);

        if (user is null)
        {
            _logger.LogWarning("Login failed Reason={Reason} Email={Email} Ip={IpAddress}", "user_not_found", normalizedEmail, ipAddress);
            return null;
        }

        if (user.Status != UserStatus.Active)
        {
            _logger.LogWarning("Login failed Reason={Reason} UserId={UserId} Status={Status} Ip={IpAddress}", "user_inactive", user.Id, user.Status, ipAddress);
            return null;
        }

        if (user.IsAccessExpired(DateTimeOffset.UtcNow))
        {
            _logger.LogWarning("Login failed Reason={Reason} UserId={UserId} AccessExpiresAt={AccessExpiresAt} Ip={IpAddress}", "account_expired", user.Id, user.AccessExpiresAt, ipAddress);
            return null;
        }

        if (!_passwordHasher.Verify(password, user.PasswordHash))
        {
            _logger.LogWarning("Login failed Reason={Reason} UserId={UserId} Ip={IpAddress}", "invalid_password", user.Id, ipAddress);
            return null;
        }

        if (user.TenantId.HasValue)
        {
            var tenantStatus = await _dbContext.Tenants
                .AsNoTracking()
                .Where(t => t.Id == user.TenantId.Value)
                .Select(t => t.Status)
                .FirstOrDefaultAsync(cancellationToken);

            if (tenantStatus is null || tenantStatus == TenantStatus.Suspended)
            {
                _logger.LogWarning("Login failed Reason={Reason} UserId={UserId} TenantId={TenantId} TenantStatus={TenantStatus} Ip={IpAddress}", "tenant_unavailable", user.Id, user.TenantId.Value, tenantStatus, ipAddress);
                return null;
            }
        }

        Guid? defaultCompanyId = null;
        Guid? defaultBranchId = null;

        if (user.TenantId.HasValue)
        {
            _tenantContext.SetTenant(user.TenantId.Value, userId: user.Id);

            var isResignedEmployee = await _dbContext.EmployeeProfiles
                .AsNoTracking()
                .AnyAsync(p => p.TenantId == user.TenantId.Value
                    && p.UserId == user.Id
                    && p.EmploymentStatus == EmploymentStatuses.Resigned,
                    cancellationToken);

            if (isResignedEmployee)
            {
                _logger.LogWarning("Login failed Reason={Reason} UserId={UserId} TenantId={TenantId} Ip={IpAddress}", "employee_resigned", user.Id, user.TenantId.Value, ipAddress);
                return null;
            }

            var accessibleCompanyIds = await LoadAccessibleCompanyIdsAsync(user.Id, user.TenantId.Value, cancellationToken);
            var companyQuery = _dbContext.Companies
                .AsNoTracking()
                .Where(c => c.TenantId == user.TenantId.Value);

            if (accessibleCompanyIds is not null)
            {
                companyQuery = companyQuery.Where(c => accessibleCompanyIds.Contains(c.Id));
            }

            var defaultCompany = await companyQuery
                .OrderByDescending(c => c.IsDefault)
                .ThenBy(c => c.Code)
                .FirstOrDefaultAsync(cancellationToken);

            if (defaultCompany is not null)
            {
                defaultCompanyId = defaultCompany.Id;

                var defaultBranch = await _dbContext.Branches
                    .AsNoTracking()
                    .Where(b => b.CompanyId == defaultCompany.Id)
                    .OrderByDescending(b => b.IsHq)
                    .ThenBy(b => b.Code)
                    .FirstOrDefaultAsync(cancellationToken);

                defaultBranchId = defaultBranch?.Id;
            }
        }

        var rawSessionToken = TokenCrypto.GenerateOpaqueToken();
        var rawCsrfToken = TokenCrypto.GenerateOpaqueToken();
        var expiresAt = DateTimeOffset.UtcNow.AddMinutes(_settings.SessionDurationMinutes);

        var session = UserSession.Create(
            user.Id,
            user.TenantId,
            defaultCompanyId,
            defaultBranchId,
            TokenCrypto.Sha256Hex(rawSessionToken),
            TokenCrypto.Sha256Hex(rawCsrfToken),
            expiresAt,
            ipAddress,
            userAgent);

        _dbContext.UserSessions.Add(session);
        user.RecordLogin();
        await _dbContext.SaveChangesAsync(cancellationToken);

        var me = await GetMeAsync(user.Id, user.TenantId, defaultCompanyId, defaultBranchId, cancellationToken);
        if (me is null)
        {
            _logger.LogWarning("Login failed Reason={Reason} UserId={UserId} TenantId={TenantId}", "me_profile_missing", user.Id, user.TenantId);
            return null;
        }

        return new LoginResultViewModel(rawSessionToken, rawCsrfToken, expiresAt, me);
    }

    public async Task<AuthenticatedSessionInfo?> GetSessionContextAsync(
        string sessionTokenHash,
        CancellationToken cancellationToken = default)
    {
        var now = DateTimeOffset.UtcNow;

        var sessionRow = await (
            from s in _dbContext.UserSessions.AsNoTracking()
            join u in _dbContext.Users.AsNoTracking() on s.UserId equals u.Id
            where s.SessionTokenHash == sessionTokenHash
                && !s.IsRevoked
                && s.ExpiresAt > now
                && u.Status == UserStatus.Active
                && (u.AccessExpiresAt == null || u.AccessExpiresAt > now)
            select new
            {
                SessionId = s.Id,
                UserId = u.Id,
                u.Email,
                u.UserType,
                s.TenantId,
                s.ActiveCompanyId,
                s.ActiveBranchId,
                s.CsrfTokenHash
            })
            .FirstOrDefaultAsync(cancellationToken);

        if (sessionRow is null)
        {
            return null;
        }

        string? tenantStatus = null;
        if (sessionRow.TenantId.HasValue)
        {
            tenantStatus = await _dbContext.Tenants
                .AsNoTracking()
                .Where(t => t.Id == sessionRow.TenantId.Value)
                .Select(t => t.Status)
                .FirstOrDefaultAsync(cancellationToken);

            if (tenantStatus is null || tenantStatus == TenantStatus.Suspended)
            {
                return null;
            }
        }

        IReadOnlyList<string> permissions;
        if (sessionRow.UserType == UserType.PlatformAdmin)
        {
            permissions = await _dbContext.Permissions
                .AsNoTracking()
                .Select(p => p.PermissionKey)
                .OrderBy(k => k)
                .ToListAsync(cancellationToken);
        }
        else if (sessionRow.TenantId.HasValue)
        {
            _tenantContext.SetTenant(
                sessionRow.TenantId.Value,
                sessionRow.ActiveCompanyId,
                sessionRow.ActiveBranchId,
                sessionRow.UserId);

            var isResignedEmployee = await _dbContext.EmployeeProfiles
                .AsNoTracking()
                .AnyAsync(p => p.TenantId == sessionRow.TenantId.Value
                    && p.UserId == sessionRow.UserId
                    && p.EmploymentStatus == EmploymentStatuses.Resigned,
                    cancellationToken);

            if (isResignedEmployee)
            {
                return null;
            }

            permissions = await LoadTenantUserPermissionsAsync(
                sessionRow.UserId,
                sessionRow.TenantId.Value,
                sessionRow.ActiveCompanyId,
                sessionRow.ActiveBranchId,
                cancellationToken);
        }
        else
        {
            permissions = [];
        }

        return new AuthenticatedSessionInfo(
            sessionRow.SessionId,
            sessionRow.UserId,
            sessionRow.Email,
            sessionRow.UserType,
            sessionRow.TenantId,
            tenantStatus,
            sessionRow.ActiveCompanyId,
            sessionRow.ActiveBranchId,
            sessionRow.CsrfTokenHash,
            permissions);
    }

    public async Task<AuthMeViewModel?> GetMeAsync(
        Guid userId,
        Guid? tenantId,
        Guid? activeCompanyId,
        Guid? activeBranchId,
        CancellationToken cancellationToken = default)
    {
        var now = DateTimeOffset.UtcNow;

        var user = await _dbContext.Users
            .AsNoTracking()
            .Where(u => u.Id == userId)
            .Select(u => new
            {
                u.Id,
                u.Email,
                u.DisplayName,
                u.UserType,
                u.TenantId,
                u.PreferredLang,
                u.PreferredTheme
            })
            .FirstOrDefaultAsync(cancellationToken);

        if (user is null)
        {
            return null;
        }

        if (user.UserType == UserType.PlatformAdmin && !tenantId.HasValue)
        {
            var allPermissions = await _dbContext.Permissions
                .AsNoTracking()
                .Select(p => p.PermissionKey)
                .OrderBy(k => k)
                .ToListAsync(cancellationToken);

            return new AuthMeViewModel(
                user.Id,
                user.Email,
                user.DisplayName,
                user.UserType,
                null,
                null,
                null,
                user.PreferredLang,
                user.PreferredTheme,
                [],
                [],
                ["platform-saas"],
                allPermissions);
        }

        var effectiveTenantId = tenantId ?? user.TenantId;
        if (!effectiveTenantId.HasValue)
        {
            return null;
        }

        _tenantContext.SetTenant(effectiveTenantId.Value, activeCompanyId, activeBranchId, user.Id);

        var accessibleCompanyIds = user.UserType == UserType.PlatformAdmin
            ? null
            : await LoadAccessibleCompanyIdsAsync(user.Id, effectiveTenantId.Value, cancellationToken);

        var companiesQuery = _dbContext.Companies
            .AsNoTracking()
            .Where(c => c.TenantId == effectiveTenantId.Value);

        if (accessibleCompanyIds is not null)
        {
            companiesQuery = companiesQuery.Where(c => accessibleCompanyIds.Contains(c.Id));
        }

        var companies = await companiesQuery
            .OrderByDescending(c => c.IsDefault)
            .ThenBy(c => c.Code)
            .Select(c => new CompanyOptionViewModel(c.Id, c.Code, c.NameTh, c.NameEn, c.IsDefault))
            .ToListAsync(cancellationToken);

        var companyIds = companies.Select(c => c.Id).ToList();
        var branches = await _dbContext.Branches
            .AsNoTracking()
            .Where(b => b.TenantId == effectiveTenantId.Value && companyIds.Contains(b.CompanyId))
            .OrderByDescending(b => b.IsHq)
            .ThenBy(b => b.Code)
            .Select(b => new BranchOptionViewModel(b.Id, b.CompanyId, b.Code, b.NameTh, b.NameEn, b.IsHq))
            .ToListAsync(cancellationToken);

        var enabledModules = await _dbContext.TenantModuleEntitlements
            .AsNoTracking()
            .Where(m => m.TenantId == effectiveTenantId.Value
                && m.IsEnabled
                && m.EffectiveFrom <= now
                && (!m.EffectiveTo.HasValue || m.EffectiveTo.Value >= now))
            .OrderBy(m => m.ModuleKey)
            .Select(m => m.ModuleKey)
            .ToListAsync(cancellationToken);

        var permissions = await LoadTenantUserPermissionsAsync(
            user.Id,
            effectiveTenantId.Value,
            activeCompanyId,
            activeBranchId,
            cancellationToken);

        return new AuthMeViewModel(
            user.Id,
            user.Email,
            user.DisplayName,
            user.UserType,
            effectiveTenantId,
            activeCompanyId,
            activeBranchId,
            user.PreferredLang,
            user.PreferredTheme,
            companies,
            branches,
            enabledModules,
            permissions);
    }

    public async Task<AuthMeViewModel> SwitchContextAsync(
        Guid sessionId,
        Guid userId,
        Guid? tenantId,
        Guid companyId,
        Guid? branchId,
        CancellationToken cancellationToken = default)
    {
        if (!tenantId.HasValue)
        {
            throw new DomainException("Tenant context is required to switch company.");
        }

        _tenantContext.SetTenant(tenantId.Value, companyId, branchId, userId);

        var userType = await _dbContext.Users
            .AsNoTracking()
            .Where(u => u.Id == userId)
            .Select(u => u.UserType)
            .FirstOrDefaultAsync(cancellationToken);

        if (userType != UserType.PlatformAdmin)
        {
            var now = DateTimeOffset.UtcNow;
            var hasAccess = await _dbContext.UserRoles
                .AsNoTracking()
                .AnyAsync(ur => ur.TenantId == tenantId.Value
                    && ur.UserId == userId
                    && (ur.ExpiresAt == null || ur.ExpiresAt > now)
                    && (ur.CompanyId == null || ur.CompanyId == companyId)
                    && (!branchId.HasValue || ur.BranchId == null || ur.BranchId == branchId.Value),
                    cancellationToken);

            if (!hasAccess)
            {
                throw new UnauthorizedAccessException("User does not have access to the selected company or branch.");
            }
        }

        var companyExists = await _dbContext.Companies
            .AsNoTracking()
            .AnyAsync(c => c.Id == companyId && c.TenantId == tenantId.Value, cancellationToken);

        if (!companyExists)
        {
            throw new KeyNotFoundException("Company not found in the active tenant.");
        }

        Guid? resolvedBranchId;
        if (branchId.HasValue)
        {
            var branchExists = await _dbContext.Branches
                .AsNoTracking()
                .AnyAsync(b => b.Id == branchId.Value && b.CompanyId == companyId, cancellationToken);

            if (!branchExists)
            {
                throw new KeyNotFoundException("Branch not found in the selected company.");
            }

            resolvedBranchId = branchId.Value;
        }
        else
        {
            resolvedBranchId = await _dbContext.Branches
                .AsNoTracking()
                .Where(b => b.CompanyId == companyId)
                .OrderByDescending(b => b.IsHq)
                .ThenBy(b => b.Code)
                .Select(b => (Guid?)b.Id)
                .FirstOrDefaultAsync(cancellationToken);
        }

        var session = await _dbContext.UserSessions
            .FirstOrDefaultAsync(s => s.Id == sessionId && s.UserId == userId && !s.IsRevoked, cancellationToken);

        if (session is null)
        {
            throw new UnauthorizedAccessException();
        }

        session.SwitchContext(companyId, resolvedBranchId);
        await _dbContext.SaveChangesAsync(cancellationToken);

        var updatedMe = await GetMeAsync(userId, tenantId, companyId, resolvedBranchId, cancellationToken);
        return updatedMe ?? throw new KeyNotFoundException("User not found.");
    }

    public async Task<DateTimeOffset> RefreshSessionAsync(Guid sessionId, CancellationToken cancellationToken = default)
    {
        var session = await _dbContext.UserSessions
            .FirstOrDefaultAsync(s => s.Id == sessionId && !s.IsRevoked, cancellationToken);

        if (session is null)
        {
            throw new UnauthorizedAccessException();
        }

        var now = DateTimeOffset.UtcNow;
        if (session.ExpiresAt <= now)
        {
            session.Revoke();
            await _dbContext.SaveChangesAsync(cancellationToken);
            throw new UnauthorizedAccessException();
        }

        var absoluteMaxExpiry = session.CreatedAt.AddMinutes(_settings.AbsoluteSessionMaxMinutes);
        if (now >= absoluteMaxExpiry)
        {
            session.Revoke();
            await _dbContext.SaveChangesAsync(cancellationToken);
            throw new DomainException("Session has reached its maximum lifetime. Please sign in again.");
        }

        var userActive = await _dbContext.Users
            .AsNoTracking()
            .AnyAsync(u => u.Id == session.UserId && u.Status == UserStatus.Active, cancellationToken);

        if (!userActive)
        {
            session.Revoke();
            await _dbContext.SaveChangesAsync(cancellationToken);
            throw new UnauthorizedAccessException();
        }

        if (session.TenantId.HasValue)
        {
            var tenantStatus = await _dbContext.Tenants
                .AsNoTracking()
                .Where(t => t.Id == session.TenantId.Value)
                .Select(t => t.Status)
                .FirstOrDefaultAsync(cancellationToken);

            if (tenantStatus is null || tenantStatus == TenantStatus.Suspended)
            {
                session.Revoke();
                await _dbContext.SaveChangesAsync(cancellationToken);
                throw new UnauthorizedAccessException();
            }

            var prevTenantId = _tenantContext.CurrentTenantId;
            var prevCompanyId = _tenantContext.CurrentCompanyId;
            var prevBranchId = _tenantContext.CurrentBranchId;
            var prevUserId = _tenantContext.CurrentUserId;

            bool isResignedEmployee;
            try
            {
                _tenantContext.SetTenant(session.TenantId.Value, session.ActiveCompanyId, session.ActiveBranchId, session.UserId);
                isResignedEmployee = await _dbContext.EmployeeProfiles
                    .AsNoTracking()
                    .AnyAsync(p => p.TenantId == session.TenantId.Value
                        && p.UserId == session.UserId
                        && p.EmploymentStatus == EmploymentStatuses.Resigned,
                        cancellationToken);
            }
            finally
            {
                _tenantContext.SetTenant(prevTenantId, prevCompanyId, prevBranchId, prevUserId);
            }

            if (isResignedEmployee)
            {
                session.Revoke();
                await _dbContext.SaveChangesAsync(cancellationToken);
                throw new UnauthorizedAccessException();
            }
        }

        var slidingExpiry = now.AddMinutes(_settings.SessionDurationMinutes);
        var newExpiresAt = slidingExpiry > absoluteMaxExpiry ? absoluteMaxExpiry : slidingExpiry;

        session.ExtendExpiration(newExpiresAt);
        await _dbContext.SaveChangesAsync(cancellationToken);
        return newExpiresAt;
    }

    public async Task RevokeSessionAsync(Guid sessionId, CancellationToken cancellationToken = default)
    {
        var session = await _dbContext.UserSessions
            .FirstOrDefaultAsync(s => s.Id == sessionId && !s.IsRevoked, cancellationToken);

        if (session is null)
        {
            return;
        }

        session.Revoke();
        await _dbContext.SaveChangesAsync(cancellationToken);
    }

    public async Task<bool> RevokeUserSessionAsync(
        Guid userId,
        Guid sessionId,
        CancellationToken cancellationToken = default)
    {
        var session = await _dbContext.UserSessions
            .FirstOrDefaultAsync(s => s.Id == sessionId && s.UserId == userId && !s.IsRevoked, cancellationToken);

        if (session is null)
        {
            return false;
        }

        session.Revoke();
        await _dbContext.SaveChangesAsync(cancellationToken);
        return true;
    }

    public async Task<IReadOnlyList<ActiveSessionViewModel>> GetActiveSessionsAsync(
        Guid userId,
        Guid currentSessionId,
        CancellationToken cancellationToken = default)
    {
        var now = DateTimeOffset.UtcNow;

        return await _dbContext.UserSessions
            .AsNoTracking()
            .Where(s => s.UserId == userId && !s.IsRevoked && s.ExpiresAt > now)
            .OrderByDescending(s => s.CreatedAt)
            .Select(s => new ActiveSessionViewModel(
                s.Id,
                s.ActiveCompanyId,
                s.ActiveBranchId,
                s.IpAddress,
                s.UserAgent,
                s.CreatedAt,
                s.ExpiresAt,
                s.Id == currentSessionId))
            .ToListAsync(cancellationToken);
    }

    public async Task ChangePasswordAsync(
        Guid userId,
        Guid currentSessionId,
        string currentPassword,
        string newPassword,
        CancellationToken cancellationToken = default)
    {
        var user = await _dbContext.Users
            .FirstOrDefaultAsync(u => u.Id == userId && u.Status == UserStatus.Active, cancellationToken);

        if (user is null)
        {
            throw new UnauthorizedAccessException();
        }

        if (!_passwordHasher.Verify(currentPassword, user.PasswordHash))
        {
            throw new DomainException("Current password is incorrect.");
        }

        user.ChangePassword(_passwordHasher.Hash(newPassword));

        // Revoke all other active sessions so compromised sessions cannot persist.
        var otherSessions = await _dbContext.UserSessions
            .Where(s => s.UserId == userId && s.Id != currentSessionId && !s.IsRevoked)
            .ToListAsync(cancellationToken);

        foreach (var session in otherSessions)
        {
            session.Revoke();
        }

        await _dbContext.SaveChangesAsync(cancellationToken);
    }

    public async Task<bool> VerifyPasswordAsync(
        Guid userId,
        string password,
        CancellationToken cancellationToken = default)
    {
        var user = await _dbContext.Users
            .AsNoTracking()
            .FirstOrDefaultAsync(u => u.Id == userId && u.Status == UserStatus.Active, cancellationToken);

        return user is not null && _passwordHasher.Verify(password, user.PasswordHash);
    }

    public async Task<bool> IsModuleEnabledAsync(
        Guid tenantId,
        string moduleKey,
        CancellationToken cancellationToken = default)
    {
        var normalizedKey = moduleKey.Trim().ToLowerInvariant();
        var now = DateTimeOffset.UtcNow;

        var previousTenantId = _tenantContext.CurrentTenantId;
        var previousCompanyId = _tenantContext.CurrentCompanyId;
        var previousBranchId = _tenantContext.CurrentBranchId;
        var previousUserId = _tenantContext.CurrentUserId;

        try
        {
            _tenantContext.SetTenant(tenantId, previousCompanyId, previousBranchId, previousUserId);

            return await _dbContext.TenantModuleEntitlements
                .AsNoTracking()
                .AnyAsync(m => m.TenantId == tenantId
                    && m.ModuleKey == normalizedKey
                    && m.IsEnabled
                    && m.EffectiveFrom <= now
                    && (!m.EffectiveTo.HasValue || m.EffectiveTo.Value >= now),
                    cancellationToken);
        }
        finally
        {
            _tenantContext.SetTenant(previousTenantId, previousCompanyId, previousBranchId, previousUserId);
        }
    }

    private async Task<HashSet<Guid>?> LoadAccessibleCompanyIdsAsync(
        Guid userId,
        Guid tenantId,
        CancellationToken cancellationToken)
    {
        var now = DateTimeOffset.UtcNow;
        var roleScopes = await _dbContext.UserRoles
            .AsNoTracking()
            .Where(ur => ur.TenantId == tenantId && ur.UserId == userId && (ur.ExpiresAt == null || ur.ExpiresAt > now))
            .Select(ur => ur.CompanyId)
            .ToListAsync(cancellationToken);

        if (roleScopes.Any(c => !c.HasValue))
        {
            return null;
        }

        return roleScopes
            .Where(c => c.HasValue)
            .Select(c => c!.Value)
            .ToHashSet();
    }

    private async Task<IReadOnlyList<string>> LoadTenantUserPermissionsAsync(
        Guid userId,
        Guid tenantId,
        Guid? activeCompanyId,
        Guid? activeBranchId,
        CancellationToken cancellationToken)
    {
        var now = DateTimeOffset.UtcNow;
        var permissions = await (
            from ur in _dbContext.UserRoles.AsNoTracking()
            join rp in _dbContext.RolePermissions.AsNoTracking() on ur.RoleId equals rp.RoleId
            join p in _dbContext.Permissions.AsNoTracking() on rp.PermissionId equals p.Id
            where ur.TenantId == tenantId
                && ur.UserId == userId
                && (ur.ExpiresAt == null || ur.ExpiresAt > now)
                && (ur.CompanyId == null || (activeCompanyId.HasValue && ur.CompanyId == activeCompanyId.Value))
                && (ur.BranchId == null || (activeBranchId.HasValue && ur.BranchId == activeBranchId.Value))
            select p.PermissionKey)
            .Distinct()
            .OrderBy(k => k)
            .ToListAsync(cancellationToken);

        return permissions;
    }
}
