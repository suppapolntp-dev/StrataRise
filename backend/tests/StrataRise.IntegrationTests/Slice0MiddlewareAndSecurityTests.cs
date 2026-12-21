using System.Security.Claims;
using System.Text.Json;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Abstractions;
using Microsoft.AspNetCore.Mvc.Filters;
using Microsoft.AspNetCore.Routing;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.FileProviders;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging.Abstractions;
using StrataRise.Application.Common.Interfaces;
using StrataRise.Application.Features.Auth;
using StrataRise.Domain.Common;
using StrataRise.Domain.Entities.Identity;
using StrataRise.Domain.Entities.Tenancy;
using StrataRise.Infrastructure.Persistence;
using StrataRise.Infrastructure.Security;
using StrataRise.WebApi.Middleware;
using StrataRise.WebApi.Security;

namespace StrataRise.IntegrationTests;

public class Slice0MiddlewareAndSecurityTests
{
    [Fact]
    public async Task GlobalExceptionMiddleware_ShouldReturnCamelCaseProblemDetails_ForDomainAndConcurrencyErrors()
    {
        var middleware = new GlobalExceptionMiddleware(
            _ => throw new DomainException("Invalid rule"),
            NullLogger<GlobalExceptionMiddleware>.Instance,
            new StubHostEnvironment());

        var context = new DefaultHttpContext();
        context.Response.Body = new MemoryStream();
        context.Items[CorrelationIdMiddleware.HeaderName] = "corr-123";

        await middleware.InvokeAsync(context);

        Assert.Equal(StatusCodes.Status400BadRequest, context.Response.StatusCode);
        Assert.Equal("application/problem+json", context.Response.ContentType);

        context.Response.Body.Position = 0;
        using var doc = await JsonDocument.ParseAsync(context.Response.Body);
        Assert.Equal(400, doc.RootElement.GetProperty("status").GetInt32());
        Assert.Equal("corr-123", doc.RootElement.GetProperty("correlationId").GetString());

        var concurrencyMiddleware = new GlobalExceptionMiddleware(
            _ => throw new DbUpdateConcurrencyException("conflict"),
            NullLogger<GlobalExceptionMiddleware>.Instance,
            new StubHostEnvironment());

        var conflictCtx = new DefaultHttpContext();
        conflictCtx.Response.Body = new MemoryStream();
        await concurrencyMiddleware.InvokeAsync(conflictCtx);
        Assert.Equal(StatusCodes.Status409Conflict, conflictCtx.Response.StatusCode);
    }

    [Fact]
    public async Task CsrfValidationMiddleware_ShouldBlockMissingToken_AndAllowValidToken_WithCamelCaseProblemDetails()
    {
        var rawToken = TokenCrypto.GenerateOpaqueToken();
        var csrfHash = TokenCrypto.Sha256Hex(rawToken);
        var nextCalled = false;

        var middleware = new CsrfValidationMiddleware(_ =>
        {
            nextCalled = true;
            return Task.CompletedTask;
        });

        var invalidCtx = new DefaultHttpContext();
        invalidCtx.Request.Method = HttpMethods.Post;
        invalidCtx.Request.Path = "/api/v1/configs/test";
        invalidCtx.Response.Body = new MemoryStream();
        invalidCtx.User = BuildPrincipal(csrfHash);

        await middleware.InvokeAsync(invalidCtx);

        Assert.False(nextCalled);
        Assert.Equal(StatusCodes.Status403Forbidden, invalidCtx.Response.StatusCode);
        invalidCtx.Response.Body.Position = 0;
        using var doc = await JsonDocument.ParseAsync(invalidCtx.Response.Body);
        Assert.Equal(403, doc.RootElement.GetProperty("status").GetInt32());
        Assert.Equal("CSRF Validation Failed", doc.RootElement.GetProperty("title").GetString());

        var validCtx = new DefaultHttpContext();
        validCtx.Request.Method = HttpMethods.Post;
        validCtx.Request.Path = "/api/v1/configs/test";
        validCtx.Request.Headers["X-XSRF-TOKEN"] = rawToken;
        validCtx.User = BuildPrincipal(csrfHash);

        await middleware.InvokeAsync(validCtx);
        Assert.True(nextCalled);
    }

    [Fact]
    public async Task TenantContextMiddleware_ShouldBlockWritesWhenTenantIsReadOnly()
    {
        var nextCalled = false;
        var middleware = new TenantContextMiddleware(_ =>
        {
            nextCalled = true;
            return Task.CompletedTask;
        });

        var tenantId = Guid.NewGuid();
        var context = new DefaultHttpContext();
        context.Request.Method = HttpMethods.Post;
        context.Request.Path = "/api/v1/organizations/companies";
        context.Response.Body = new MemoryStream();
        context.User = new ClaimsPrincipal(new ClaimsIdentity(
        [
            new Claim("sub", Guid.NewGuid().ToString()),
            new Claim("tenant_id", tenantId.ToString()),
            new Claim("tenant_status", TenantStatus.ReadOnly)
        ], "CookieSession"));

        var tenantContext = new TenantContext();
        await middleware.InvokeAsync(context, tenantContext);

        Assert.False(nextCalled);
        Assert.Equal(StatusCodes.Status403Forbidden, context.Response.StatusCode);
        Assert.Equal(tenantId, tenantContext.CurrentTenantId);

        // Auth routes must remain allowed so user can log out during READ_ONLY.
        context.Request.Path = "/api/v1/auth/logout";
        await middleware.InvokeAsync(context, tenantContext);
        Assert.True(nextCalled);
    }

    [Fact]
    public async Task ModuleEntitlementFilter_ShouldBlockDisabledModuleForTenantUser_AndAllowPlatformAdmin()
    {
        var filter = new ModuleEntitlementFilter("integrations", new StubAuthRepo(enabled: false));

        var tenantCtx = BuildActionContext(UserType.TenantUser, Guid.NewGuid());
        await filter.OnActionExecutionAsync(tenantCtx, () => Task.FromResult(BuildExecutedContext(tenantCtx)));
        var deniedResult = Assert.IsType<ObjectResult>(tenantCtx.Result);
        Assert.Equal(StatusCodes.Status403Forbidden, deniedResult.StatusCode);

        var platformCtx = BuildActionContext(UserType.PlatformAdmin, null);
        var nextExecuted = false;
        await filter.OnActionExecutionAsync(platformCtx, () =>
        {
            nextExecuted = true;
            return Task.FromResult(BuildExecutedContext(platformCtx));
        });
        Assert.True(nextExecuted);
    }

    [Fact]
    public async Task PermissionAuthorizationHandler_ShouldRequireMatchingPermissionClaim()
    {
        var handler = new PermissionAuthorizationHandler();
        var requirement = new PermissionRequirement("it.rbac.manage");

        var deniedPrincipal = new ClaimsPrincipal(new ClaimsIdentity([new Claim("permission", "core.dashboard.view")], "CookieSession"));
        var deniedCtx = new AuthorizationHandlerContext([requirement], deniedPrincipal, null);
        await handler.HandleAsync(deniedCtx);
        Assert.False(deniedCtx.HasSucceeded);

        var allowedPrincipal = new ClaimsPrincipal(new ClaimsIdentity([new Claim("permission", "it.rbac.manage")], "CookieSession"));
        var allowedCtx = new AuthorizationHandlerContext([requirement], allowedPrincipal, null);
        await handler.HandleAsync(allowedCtx);
        Assert.True(allowedCtx.HasSucceeded);
    }

    private static ClaimsPrincipal BuildPrincipal(string csrfHash)
    {
        return new ClaimsPrincipal(new ClaimsIdentity(
        [
            new Claim("sub", Guid.NewGuid().ToString()),
            new Claim("csrf_hash", csrfHash)
        ], "CookieSession"));
    }

    private static ActionExecutingContext BuildActionContext(string userType, Guid? tenantId)
    {
        var claims = new List<Claim>
        {
            new("sub", Guid.NewGuid().ToString()),
            new("user_type", userType)
        };
        if (tenantId.HasValue)
        {
            claims.Add(new Claim("tenant_id", tenantId.Value.ToString()));
        }

        var httpContext = new DefaultHttpContext
        {
            User = new ClaimsPrincipal(new ClaimsIdentity(claims, "CookieSession"))
        };
        var actionContext = new ActionContext(httpContext, new RouteData(), new ActionDescriptor());
        return new ActionExecutingContext(actionContext, [], new Dictionary<string, object?>(), new object());
    }

    private static ActionExecutedContext BuildExecutedContext(ActionExecutingContext executingContext)
    {
        return new ActionExecutedContext(executingContext, [], executingContext.Controller);
    }

    private sealed class StubHostEnvironment : IHostEnvironment
    {
        public string EnvironmentName { get; set; } = Environments.Production;
        public string ApplicationName { get; set; } = "StrataRise.Tests";
        public string ContentRootPath { get; set; } = string.Empty;
        public IFileProvider ContentRootFileProvider { get; set; } = new NullFileProvider();
    }

    private sealed class StubAuthRepo : IAuthRepository
    {
        private readonly bool _enabled;
        public StubAuthRepo(bool enabled) => _enabled = enabled;

        public Task<bool> IsModuleEnabledAsync(Guid tenantId, string moduleKey, CancellationToken cancellationToken = default)
            => Task.FromResult(_enabled);

        public Task<LoginResultViewModel?> LoginAsync(string email, string password, string? ipAddress, string? userAgent, CancellationToken cancellationToken = default)
            => throw new NotSupportedException();
        public Task<AuthenticatedSessionInfo?> GetSessionContextAsync(string sessionTokenHash, CancellationToken cancellationToken = default)
            => throw new NotSupportedException();
        public Task<AuthMeViewModel?> GetMeAsync(Guid userId, Guid? tenantId, Guid? activeCompanyId, Guid? activeBranchId, CancellationToken cancellationToken = default)
            => throw new NotSupportedException();
        public Task<AuthMeViewModel> SwitchContextAsync(Guid sessionId, Guid userId, Guid? tenantId, Guid companyId, Guid? branchId, CancellationToken cancellationToken = default)
            => throw new NotSupportedException();
        public Task<DateTimeOffset> RefreshSessionAsync(Guid sessionId, CancellationToken cancellationToken = default)
            => throw new NotSupportedException();
        public Task RevokeSessionAsync(Guid sessionId, CancellationToken cancellationToken = default)
            => throw new NotSupportedException();
        public Task<bool> RevokeUserSessionAsync(Guid userId, Guid sessionId, CancellationToken cancellationToken = default)
            => throw new NotSupportedException();
        public Task<IReadOnlyList<ActiveSessionViewModel>> GetActiveSessionsAsync(Guid userId, Guid currentSessionId, CancellationToken cancellationToken = default)
            => throw new NotSupportedException();
        public Task ChangePasswordAsync(Guid userId, Guid currentSessionId, string currentPassword, string newPassword, CancellationToken cancellationToken = default)
            => throw new NotSupportedException();
    }
}
