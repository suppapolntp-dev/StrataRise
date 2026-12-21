using System.Security.Claims;
using System.Text.Encodings.Web;
using Microsoft.AspNetCore.Authentication;
using Microsoft.Extensions.Options;
using StrataRise.Application.Common.Interfaces;
using StrataRise.Infrastructure.Options;
using StrataRise.Infrastructure.Security;

namespace StrataRise.WebApi.Security;

public sealed class CookieSessionAuthHandler : AuthenticationHandler<AuthenticationSchemeOptions>
{
    public const string SchemeName = "CookieSession";

    private readonly IAuthRepository _authRepository;
    private readonly AppSettings _settings;

    public CookieSessionAuthHandler(
        IOptionsMonitor<AuthenticationSchemeOptions> options,
        ILoggerFactory logger,
        UrlEncoder encoder,
        IAuthRepository authRepository,
        IOptions<AppSettings> settings)
        : base(options, logger, encoder)
    {
        _authRepository = authRepository;
        _settings = settings.Value;
    }

    protected override async Task<AuthenticateResult> HandleAuthenticateAsync()
    {
        if (!Request.Cookies.TryGetValue(_settings.SessionCookieName, out var rawSessionToken)
            || string.IsNullOrWhiteSpace(rawSessionToken))
        {
            return AuthenticateResult.NoResult();
        }

        var tokenHash = TokenCrypto.Sha256Hex(rawSessionToken);
        var session = await _authRepository.GetSessionContextAsync(tokenHash, Context.RequestAborted);

        if (session is null)
        {
            return AuthenticateResult.Fail("Invalid or expired session.");
        }

        var claims = new List<Claim>
        {
            new("sub", session.UserId.ToString()),
            new("email", session.Email),
            new("user_type", session.UserType),
            new("session_id", session.SessionId.ToString()),
            new("csrf_hash", session.CsrfTokenHash)
        };

        if (session.TenantId.HasValue)
        {
            claims.Add(new Claim("tenant_id", session.TenantId.Value.ToString()));
        }

        if (!string.IsNullOrWhiteSpace(session.TenantStatus))
        {
            claims.Add(new Claim("tenant_status", session.TenantStatus));
        }

        if (session.ActiveCompanyId.HasValue)
        {
            claims.Add(new Claim("company_id", session.ActiveCompanyId.Value.ToString()));
        }

        if (session.ActiveBranchId.HasValue)
        {
            claims.Add(new Claim("branch_id", session.ActiveBranchId.Value.ToString()));
        }

        foreach (var permission in session.Permissions)
        {
            claims.Add(new Claim("permission", permission));
        }

        var identity = new ClaimsIdentity(claims, SchemeName);
        var principal = new ClaimsPrincipal(identity);
        var ticket = new AuthenticationTicket(principal, SchemeName);

        return AuthenticateResult.Success(ticket);
    }
}
