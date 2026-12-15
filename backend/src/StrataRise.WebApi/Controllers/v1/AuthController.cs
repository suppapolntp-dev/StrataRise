using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Options;
using StrataRise.Application.Features.Auth;
using StrataRise.Infrastructure.Options;

namespace StrataRise.WebApi.Controllers.v1;

[ApiController]
[Route("api/v1/auth")]
public sealed class AuthController : ControllerBase
{
    private readonly AuthService _authService;
    private readonly AppSettings _settings;

    public AuthController(AuthService authService, IOptions<AppSettings> settings)
    {
        _authService = authService;
        _settings = settings.Value;
    }

    [HttpPost("login")]
    [AllowAnonymous]
    public async Task<ActionResult<AuthMeViewModel>> Login(
        [FromBody] LoginRequestViewModel request,
        CancellationToken cancellationToken)
    {
        var ipAddress = HttpContext.Connection.RemoteIpAddress?.ToString();
        var userAgent = Request.Headers.UserAgent.ToString();

        var result = await _authService.LoginAsync(request, ipAddress, userAgent, cancellationToken);
        if (result is null)
        {
            return Unauthorized(new ProblemDetails
            {
                Status = StatusCodes.Status401Unauthorized,
                Title = "Invalid Credentials",
                Detail = "Email or password is incorrect.",
                Instance = HttpContext.Request.Path
            });
        }

        AppendAuthCookies(result.SessionToken, result.CsrfToken, result.ExpiresAt);
        return Ok(result.User);
    }

    [HttpGet("me")]
    [Authorize]
    public async Task<ActionResult<AuthMeViewModel>> Me(CancellationToken cancellationToken)
    {
        var userId = GetGuidClaim("sub");
        var tenantId = GetNullableGuidClaim("tenant_id");
        var companyId = GetNullableGuidClaim("company_id");
        var branchId = GetNullableGuidClaim("branch_id");

        var me = await _authService.GetMeAsync(userId, tenantId, companyId, branchId, cancellationToken);
        if (me is null)
        {
            return Unauthorized();
        }

        return Ok(me);
    }

    [HttpPost("switch-context")]
    [Authorize]
    public async Task<ActionResult<AuthMeViewModel>> SwitchContext(
        [FromBody] SwitchContextRequestViewModel request,
        CancellationToken cancellationToken)
    {
        var sessionId = GetGuidClaim("session_id");
        var userId = GetGuidClaim("sub");
        var tenantId = GetNullableGuidClaim("tenant_id");

        var updated = await _authService.SwitchContextAsync(sessionId, userId, tenantId, request, cancellationToken);
        return Ok(updated);
    }

    [HttpPost("refresh-session")]
    [Authorize]
    public async Task<IActionResult> RefreshSession(CancellationToken cancellationToken)
    {
        var sessionId = GetGuidClaim("session_id");
        var newExpiresAt = await _authService.RefreshSessionAsync(sessionId, cancellationToken);

        if (Request.Cookies.TryGetValue(_settings.SessionCookieName, out var sid)
            && Request.Cookies.TryGetValue(_settings.CsrfCookieName, out var csrf))
        {
            AppendAuthCookies(sid, csrf, newExpiresAt);
        }

        return Ok(new { expiresAt = newExpiresAt });
    }

    [HttpPost("logout")]
    [Authorize]
    public async Task<IActionResult> Logout(CancellationToken cancellationToken)
    {
        var sessionId = GetGuidClaim("session_id");
        await _authService.LogoutAsync(sessionId, cancellationToken);

        Response.Cookies.Delete(_settings.SessionCookieName, new CookieOptions { Path = "/" });
        Response.Cookies.Delete(_settings.CsrfCookieName, new CookieOptions { Path = "/" });
        return NoContent();
    }

    private void AppendAuthCookies(string sessionToken, string csrfToken, DateTimeOffset expiresAt)
    {
        var isHttps = Request.IsHttps;

        Response.Cookies.Append(_settings.SessionCookieName, sessionToken, new CookieOptions
        {
            HttpOnly = true,
            Secure = isHttps,
            SameSite = SameSiteMode.Strict,
            Path = "/",
            Expires = expiresAt
        });

        Response.Cookies.Append(_settings.CsrfCookieName, csrfToken, new CookieOptions
        {
            HttpOnly = false,
            Secure = isHttps,
            SameSite = SameSiteMode.Strict,
            Path = "/",
            Expires = expiresAt
        });
    }

    private Guid GetGuidClaim(string claimType)
    {
        var raw = User.FindFirst(claimType)?.Value;
        return Guid.TryParse(raw, out var parsed)
            ? parsed
            : throw new UnauthorizedAccessException();
    }

    private Guid? GetNullableGuidClaim(string claimType)
    {
        var raw = User.FindFirst(claimType)?.Value;
        return Guid.TryParse(raw, out var parsed) ? parsed : null;
    }
}
