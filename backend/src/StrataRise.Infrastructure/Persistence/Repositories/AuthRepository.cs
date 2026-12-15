using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using StrataRise.Application.Common.Interfaces;
using StrataRise.Application.Features.Auth;
using StrataRise.Domain.Common;
using StrataRise.Domain.Entities.Identity;
using StrataRise.Infrastructure.Options;
using StrataRise.Infrastructure.Security;

namespace StrataRise.Infrastructure.Persistence.Repositories;

public sealed class AuthRepository : IAuthRepository
{
    private readonly AppDbContext _dbContext;
    private readonly ITenantContext _tenantContext;
    private readonly IPasswordHasher _passwordHasher;
    private readonly AppSettings _settings;

    public AuthRepository(
        AppDbContext dbContext,
        ITenantContext tenantContext,
        IPasswordHasher passwordHasher,
        IOptions<AppSettings> settings)
    {
        _dbContext = dbContext;
        _tenantContext = tenantContext;
        _passwordHasher = passwordHasher;
        _settings = settings.Value;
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

        if (user is null || user.Status != UserStatus.Active)
        {
            return null;
        }

        if (!_passwordHasher.Verify(password, user.PasswordHash))
        {
            return null;
        }

        Guid? defaultCompanyId = null;
        Guid? defaultBranchId = null;

        if (user.TenantId.HasValue)
        {
            _tenantContext.SetTenant(user.TenantId.Value, userId: user.Id);

            var defaultCompany = await _dbContext.Companies
                .AsNoTracking()
                .Where(c => c.TenantId == user.TenantId.Value)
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
            _tenantContext.SetTenant(sessionRow.TenantId.Value, sessionRow.ActiveCompanyId, sessionRow.ActiveBranchId, sessionRow.UserId);
            permissions = await LoadTenantUserPermissionsAsync(sessionRow.UserId, sessionRow.TenantId.Value, cancellationToken);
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

        var companies = await _dbContext.Companies
            .AsNoTracking()
            .Where(c => c.TenantId == effectiveTenantId.Value)
            .OrderByDescending(c => c.IsDefault)
            .ThenBy(c => c.Code)
            .Select(c => new CompanyOptionViewModel(c.Id, c.Code, c.NameTh, c.NameEn, c.IsDefault))
            .ToListAsync(cancellationToken);

        var branches = await _dbContext.Branches
            .AsNoTracking()
            .Where(b => b.TenantId == effectiveTenantId.Value)
            .OrderByDescending(b => b.IsHq)
            .ThenBy(b => b.Code)
            .Select(b => new BranchOptionViewModel(b.Id, b.CompanyId, b.Code, b.NameTh, b.NameEn, b.IsHq))
            .ToListAsync(cancellationToken);

        var enabledModules = await _dbContext.TenantModuleEntitlements
            .AsNoTracking()
            .Where(m => m.TenantId == effectiveTenantId.Value && m.IsEnabled)
            .OrderBy(m => m.ModuleKey)
            .Select(m => m.ModuleKey)
            .ToListAsync(cancellationToken);

        var permissions = await LoadTenantUserPermissionsAsync(user.Id, effectiveTenantId.Value, cancellationToken);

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

        var companyExists = await _dbContext.Companies
            .AsNoTracking()
            .AnyAsync(c => c.Id == companyId && c.TenantId == tenantId.Value, cancellationToken);

        if (!companyExists)
        {
            throw new KeyNotFoundException("Company not found in the active tenant.");
        }

        Guid? resolvedBranchId = null;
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

        var newExpiresAt = DateTimeOffset.UtcNow.AddMinutes(_settings.SessionDurationMinutes);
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

    private async Task<IReadOnlyList<string>> LoadTenantUserPermissionsAsync(
        Guid userId,
        Guid tenantId,
        CancellationToken cancellationToken)
    {
        var permissions = await (
            from ur in _dbContext.UserRoles.AsNoTracking()
            join rp in _dbContext.RolePermissions.AsNoTracking() on ur.RoleId equals rp.RoleId
            join p in _dbContext.Permissions.AsNoTracking() on rp.PermissionId equals p.Id
            where ur.TenantId == tenantId && ur.UserId == userId
            select p.PermissionKey)
            .Distinct()
            .OrderBy(k => k)
            .ToListAsync(cancellationToken);

        return permissions;
    }
}
