using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;
using Microsoft.Extensions.Options;
using StrataRise.Application.Common.Interfaces;
using StrataRise.Application.Features.Core;
using StrataRise.Domain.Entities.Identity;

namespace StrataRise.WebApi.Security;

[AttributeUsage(AttributeTargets.Class | AttributeTargets.Method, AllowMultiple = true)]
public sealed class RequirePermissionAttribute : AuthorizeAttribute
{
    public const string PolicyPrefix = "Permission:";

    public RequirePermissionAttribute(string permissionKey)
    {
        Policy = $"{PolicyPrefix}{permissionKey}";
    }
}

[AttributeUsage(AttributeTargets.Class | AttributeTargets.Method)]
public sealed class RequirePlatformAdminAttribute : AuthorizeAttribute
{
    public const string PolicyName = "PlatformAdminOnly";

    public RequirePlatformAdminAttribute()
    {
        Policy = PolicyName;
    }
}

[AttributeUsage(AttributeTargets.Class | AttributeTargets.Method, AllowMultiple = true)]
public sealed class RequireModuleAttribute : TypeFilterAttribute
{
    public RequireModuleAttribute(string moduleKey)
        : base(typeof(ModuleEntitlementFilter))
    {
        Arguments = [moduleKey];
    }
}

public sealed class ModuleEntitlementFilter : IAsyncActionFilter
{
    private readonly string _moduleKey;
    private readonly IAuthRepository _authRepository;

    public ModuleEntitlementFilter(string moduleKey, IAuthRepository authRepository)
    {
        _moduleKey = moduleKey;
        _authRepository = authRepository;
    }

    public async Task OnActionExecutionAsync(ActionExecutingContext context, ActionExecutionDelegate next)
    {
        var user = context.HttpContext.User;
        if (user.Identity?.IsAuthenticated != true)
        {
            context.Result = new UnauthorizedResult();
            return;
        }

        if (user.FindFirst("user_type")?.Value == UserType.PlatformAdmin)
        {
            await next();
            return;
        }

        var tenantClaim = user.FindFirst("tenant_id")?.Value;
        if (!Guid.TryParse(tenantClaim, out var tenantId))
        {
            context.Result = new ObjectResult(new ProblemDetails
            {
                Status = StatusCodes.Status403Forbidden,
                Title = "Module Access Denied",
                Detail = "An active tenant context is required for this module.",
                Instance = context.HttpContext.Request.Path
            })
            { StatusCode = StatusCodes.Status403Forbidden };
            return;
        }

        var isEnabled = await _authRepository.IsModuleEnabledAsync(tenantId, _moduleKey, context.HttpContext.RequestAborted);
        if (!isEnabled)
        {
            context.Result = new ObjectResult(new ProblemDetails
            {
                Status = StatusCodes.Status403Forbidden,
                Title = "Module Not Entitled",
                Detail = $"Module '{_moduleKey}' is not enabled for this tenant.",
                Instance = context.HttpContext.Request.Path
            })
            { StatusCode = StatusCodes.Status403Forbidden };
            return;
        }

        await next();
    }
}

/// <summary>
/// Allows Platform SuperAdmin (tenant_id = null) to operate tenant-scoped admin endpoints
/// inside an explicit active tenant scope (X-Tenant-Id header or default active tenant)
/// while keeping PostgreSQL FORCE RLS enforced.
/// </summary>
[AttributeUsage(AttributeTargets.Class | AttributeTargets.Method)]
public sealed class AllowPlatformAdminTenantScopeAttribute : TypeFilterAttribute
{
    public AllowPlatformAdminTenantScopeAttribute()
        : base(typeof(PlatformAdminTenantScopeFilter))
    {
    }
}

public sealed class PlatformAdminTenantScopeFilter : IAsyncActionFilter
{
    private readonly CoreService _coreService;

    public PlatformAdminTenantScopeFilter(CoreService coreService)
    {
        _coreService = coreService;
    }

    public async Task OnActionExecutionAsync(ActionExecutingContext context, ActionExecutionDelegate next)
    {
        if (context.HttpContext.User.FindFirst("user_type")?.Value == UserType.PlatformAdmin)
        {
            Guid? requestedTenantId = null;
            if (context.HttpContext.Request.Headers.TryGetValue("X-Tenant-Id", out var rawHeader)
                && Guid.TryParse(rawHeader.FirstOrDefault(), out var parsed))
            {
                requestedTenantId = parsed;
            }

            await _coreService.EnsurePlatformAdminTenantScopeAsync(
                requestedTenantId,
                context.HttpContext.RequestAborted);
        }

        await next();
    }
}

public sealed record PermissionRequirement(string PermissionKey) : IAuthorizationRequirement;

public sealed class PermissionPolicyProvider : DefaultAuthorizationPolicyProvider
{
    public PermissionPolicyProvider(IOptions<AuthorizationOptions> options)
        : base(options)
    {
    }

    public override async Task<AuthorizationPolicy?> GetPolicyAsync(string policyName)
    {
        if (policyName.StartsWith(RequirePermissionAttribute.PolicyPrefix, StringComparison.OrdinalIgnoreCase))
        {
            var permissionKey = policyName[RequirePermissionAttribute.PolicyPrefix.Length..];
            var policy = new AuthorizationPolicyBuilder()
                .AddRequirements(new PermissionRequirement(permissionKey))
                .Build();
            return policy;
        }

        return await base.GetPolicyAsync(policyName);
    }
}

public sealed class PermissionAuthorizationHandler : AuthorizationHandler<PermissionRequirement>
{
    protected override Task HandleRequirementAsync(
        AuthorizationHandlerContext context,
        PermissionRequirement requirement)
    {
        if (context.User.Identity?.IsAuthenticated == true)
        {
            var keys = requirement.PermissionKey.Split('|', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);
            if (keys.Any(k => context.User.HasClaim("permission", k)))
            {
                context.Succeed(requirement);
            }
        }

        return Task.CompletedTask;
    }
}
