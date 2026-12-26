using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.Extensions.Options;
using StrataRise.Application.Features.Auth;
using StrataRise.Infrastructure.Options;
using StrataRise.WebApi.Middleware;

namespace StrataRise.WebApi.Controllers.v1;

[ApiController]
[Route("api/v1/auth")]
public sealed class AuthController : ControllerBase
{
    private readonly AuthService _authService;
    private readonly AppSettings _settings;
    private readonly ILogger<AuthController> _logger;

    public AuthController(
        AuthService authService,
        IOptions<AppSettings> settings,
        ILogger<AuthController> logger)
    {
        _authService = authService;
        _settings = settings.Value;
        _logger = logger;
    }

    [HttpPost("login")]
    [AllowAnonymous]
    [EnableRateLimiting("AuthLogin")]
    public async Task<ActionResult<AuthMeViewModel>> Login(
        [FromBody] LoginRequestViewModel request,
        CancellationToken cancellationToken)
    {
        var ipAddress = HttpContext.Connection.RemoteIpAddress?.ToString();
        var userAgent = Request.Headers.UserAgent.ToString();

        var result = await _authService.LoginAsync(request, ipAddress, userAgent, cancellationToken);
        if (result is null)
        {
            var correlationId = HttpContext.Items[CorrelationIdMiddleware.HeaderName]?.ToString()
                ?? HttpContext.TraceIdentifier;

            _logger.LogWarning(
                "Unauthorized login attempt Email={Email} Ip={IpAddress} CorrelationId={CorrelationId}",
                request.Email.Trim().ToLowerInvariant(),
                ipAddress,
                correlationId);

            var problem = new ProblemDetails
            {
                Status = StatusCodes.Status401Unauthorized,
                Title = "Invalid Credentials",
                Detail = "Email or password is incorrect.",
                Instance = HttpContext.Request.Path
            };
            problem.Extensions["correlationId"] = correlationId;

            return Unauthorized(problem);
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

    [HttpGet("sessions")]
    [Authorize]
    public async Task<ActionResult<IReadOnlyList<ActiveSessionViewModel>>> GetActiveSessions(
        CancellationToken cancellationToken)
    {
        var userId = GetGuidClaim("sub");
        var sessionId = GetGuidClaim("session_id");
        var sessions = await _authService.GetActiveSessionsAsync(userId, sessionId, cancellationToken);
        return Ok(sessions);
    }

    [HttpDelete("sessions/{targetSessionId:guid}")]
    [Authorize]
    public async Task<IActionResult> RevokeSession(Guid targetSessionId, CancellationToken cancellationToken)
    {
        var userId = GetGuidClaim("sub");
        var revoked = await _authService.RevokeUserSessionAsync(userId, targetSessionId, cancellationToken);
        if (!revoked)
        {
            return NotFound();
        }

        var currentSessionId = GetGuidClaim("session_id");
        if (targetSessionId == currentSessionId)
        {
            DeleteAuthCookies();
        }

        return NoContent();
    }

    [HttpPost("change-password")]
    [Authorize]
    public async Task<IActionResult> ChangePassword(
        [FromBody] ChangePasswordRequestViewModel request,
        CancellationToken cancellationToken)
    {
        var userId = GetGuidClaim("sub");
        var sessionId = GetGuidClaim("session_id");
        await _authService.ChangePasswordAsync(userId, sessionId, request, cancellationToken);
        return NoContent();
    }

    [HttpPost("verify-password")]
    [Authorize]
    [EnableRateLimiting("AuthLogin")]
    public async Task<IActionResult> VerifyPassword(
        [FromBody] VerifyPasswordRequestViewModel request,
        CancellationToken cancellationToken)
    {
        var userId = GetGuidClaim("sub");
        var verified = await _authService.VerifyPasswordAsync(userId, request, cancellationToken);
        if (!verified)
        {
            return Unauthorized(new ProblemDetails
            {
                Status = StatusCodes.Status401Unauthorized,
                Title = "Verification Failed",
                Detail = "รหัสผ่านไม่ถูกต้อง",
                Instance = HttpContext.Request.Path
            });
        }

        return Ok(new { verified = true });
    }

    [HttpPost("logout")]
    [Authorize]
    public async Task<IActionResult> Logout(CancellationToken cancellationToken)
    {
        var sessionId = GetGuidClaim("session_id");
        await _authService.LogoutAsync(sessionId, cancellationToken);
        DeleteAuthCookies();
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

    private void DeleteAuthCookies()
    {
        var isHttps = Request.IsHttps;

        Response.Cookies.Delete(_settings.SessionCookieName, new CookieOptions
        {
            HttpOnly = true,
            Secure = isHttps,
            SameSite = SameSiteMode.Strict,
            Path = "/"
        });

        Response.Cookies.Delete(_settings.CsrfCookieName, new CookieOptions
        {
            HttpOnly = false,
            Secure = isHttps,
            SameSite = SameSiteMode.Strict,
            Path = "/"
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
