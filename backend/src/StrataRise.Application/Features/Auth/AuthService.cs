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
}
