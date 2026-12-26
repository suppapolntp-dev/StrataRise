using StrataRise.Application.Common.Interfaces;
using StrataRise.Domain.Common;

namespace StrataRise.Application.Features.Auth;

public sealed class AuthService
{
    private readonly IAuthRepository _authRepository;

    public AuthService(IAuthRepository authRepository)
    {
        _authRepository = authRepository;
    }

    public Task<LoginResultViewModel?> LoginAsync(
        LoginRequestViewModel request,
        string? ipAddress,
        string? userAgent,
        CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(request.Email) || string.IsNullOrWhiteSpace(request.Password))
        {
            throw new DomainException("Email and password are required.");
        }

        return _authRepository.LoginAsync(
            request.Email,
            request.Password,
            ipAddress,
            userAgent,
            cancellationToken);
    }

    public Task<AuthMeViewModel?> GetMeAsync(
        Guid userId,
        Guid? tenantId,
        Guid? activeCompanyId,
        Guid? activeBranchId,
        CancellationToken cancellationToken = default)
    {
        return _authRepository.GetMeAsync(userId, tenantId, activeCompanyId, activeBranchId, cancellationToken);
    }

    public Task<AuthMeViewModel> SwitchContextAsync(
        Guid sessionId,
        Guid userId,
        Guid? tenantId,
        SwitchContextRequestViewModel request,
        CancellationToken cancellationToken = default)
    {
        if (request.CompanyId == Guid.Empty)
        {
            throw new DomainException("CompanyId is required.");
        }

        return _authRepository.SwitchContextAsync(
            sessionId,
            userId,
            tenantId,
            request.CompanyId,
            request.BranchId,
            cancellationToken);
    }

    public Task<DateTimeOffset> RefreshSessionAsync(Guid sessionId, CancellationToken cancellationToken = default)
    {
        return _authRepository.RefreshSessionAsync(sessionId, cancellationToken);
    }

    public Task LogoutAsync(Guid sessionId, CancellationToken cancellationToken = default)
    {
        return _authRepository.RevokeSessionAsync(sessionId, cancellationToken);
    }

    public Task<IReadOnlyList<ActiveSessionViewModel>> GetActiveSessionsAsync(
        Guid userId,
        Guid currentSessionId,
        CancellationToken cancellationToken = default)
    {
        return _authRepository.GetActiveSessionsAsync(userId, currentSessionId, cancellationToken);
    }

    public Task<bool> RevokeUserSessionAsync(
        Guid userId,
        Guid sessionId,
        CancellationToken cancellationToken = default)
    {
        return _authRepository.RevokeUserSessionAsync(userId, sessionId, cancellationToken);
    }

    public Task ChangePasswordAsync(
        Guid userId,
        Guid currentSessionId,
        ChangePasswordRequestViewModel request,
        CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(request.CurrentPassword) || string.IsNullOrWhiteSpace(request.NewPassword))
        {
            throw new DomainException("Current password and new password are required.");
        }

        if (request.NewPassword.Trim().Length < 8)
        {
            throw new DomainException("New password must be at least 8 characters.");
        }

        return _authRepository.ChangePasswordAsync(
            userId,
            currentSessionId,
            request.CurrentPassword,
            request.NewPassword,
            cancellationToken);
    }

    public Task<bool> VerifyPasswordAsync(
        Guid userId,
        VerifyPasswordRequestViewModel request,
        CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(request.Password))
        {
            return Task.FromResult(false);
        }

        return _authRepository.VerifyPasswordAsync(userId, request.Password, cancellationToken);
    }
}
