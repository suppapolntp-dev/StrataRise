using StrataRise.Application.Features.Auth;

namespace StrataRise.Application.Common.Interfaces;

public interface IAuthRepository
{
    Task<LoginResultViewModel?> LoginAsync(
        string email,
        string password,
        string? ipAddress,
        string? userAgent,
        CancellationToken cancellationToken = default);

    Task<AuthenticatedSessionInfo?> GetSessionContextAsync(
        string sessionTokenHash,
        CancellationToken cancellationToken = default);

    Task<AuthMeViewModel?> GetMeAsync(
        Guid userId,
        Guid? tenantId,
        Guid? activeCompanyId,
        Guid? activeBranchId,
        CancellationToken cancellationToken = default);

    Task<AuthMeViewModel> SwitchContextAsync(
        Guid sessionId,
        Guid userId,
        Guid? tenantId,
        Guid companyId,
        Guid? branchId,
        CancellationToken cancellationToken = default);

    Task<DateTimeOffset> RefreshSessionAsync(
        Guid sessionId,
        CancellationToken cancellationToken = default);

    Task RevokeSessionAsync(
        Guid sessionId,
        CancellationToken cancellationToken = default);

    Task<bool> RevokeUserSessionAsync(
        Guid userId,
        Guid sessionId,
        CancellationToken cancellationToken = default);

    Task<IReadOnlyList<ActiveSessionViewModel>> GetActiveSessionsAsync(
        Guid userId,
        Guid currentSessionId,
        CancellationToken cancellationToken = default);

    Task ChangePasswordAsync(
        Guid userId,
        Guid currentSessionId,
        string currentPassword,
        string newPassword,
        CancellationToken cancellationToken = default);

    Task<bool> VerifyPasswordAsync(
        Guid userId,
        string password,
        CancellationToken cancellationToken = default);

    Task<bool> IsModuleEnabledAsync(
        Guid tenantId,
        string moduleKey,
        CancellationToken cancellationToken = default);
}
