using StrataRise.Application.Common.Interfaces;

namespace StrataRise.WebApi.Middleware;

/// <summary>
/// Populates ITenantContext exclusively from the verified session claims (never from raw request headers).
/// </summary>
public sealed class TenantContextMiddleware
{
    private readonly RequestDelegate _next;

    public TenantContextMiddleware(RequestDelegate next)
    {
        _next = next;
    }

    public async Task InvokeAsync(HttpContext context, ITenantContext tenantContext)
    {
        if (context.User.Identity?.IsAuthenticated == true)
        {
            var tenantId = ParseGuidClaim(context, "tenant_id");
            var companyId = ParseGuidClaim(context, "company_id");
            var branchId = ParseGuidClaim(context, "branch_id");
            var userId = ParseGuidClaim(context, "sub");

            tenantContext.SetTenant(tenantId, companyId, branchId, userId);
        }

        await _next(context);
    }

    private static Guid? ParseGuidClaim(HttpContext context, string claimType)
    {
        var raw = context.User.FindFirst(claimType)?.Value;
        return Guid.TryParse(raw, out var parsed) ? parsed : null;
    }
}
