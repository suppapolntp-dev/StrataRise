using System.Text.Json;
using Microsoft.AspNetCore.Mvc;
using StrataRise.Application.Common.Interfaces;
using StrataRise.Domain.Entities.Tenancy;

namespace StrataRise.WebApi.Middleware;

/// <summary>
/// Populates ITenantContext exclusively from verified session claims (never raw headers)
/// and blocks state-changing requests when a tenant is in READ_ONLY status.
/// </summary>
public sealed class TenantContextMiddleware
{
    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase
    };

    private readonly RequestDelegate _next;

    public TenantContextMiddleware(RequestDelegate next)
    {
        _next = next;
    }

    public async Task InvokeAsync(HttpContext context, ITenantContext tenantContext)
    {
        var correlationId = context.Items[CorrelationIdMiddleware.HeaderName]?.ToString();
        var forwardedFor = context.Request.Headers["X-Forwarded-For"].ToString()
            .Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
            .FirstOrDefault();
        var ipAddress = !string.IsNullOrWhiteSpace(forwardedFor)
            ? forwardedFor
            : context.Connection.RemoteIpAddress?.ToString();
        tenantContext.SetRequestMetadata(correlationId, ipAddress);

        if (context.User.Identity?.IsAuthenticated == true)
        {
            var tenantId = ParseGuidClaim(context, "tenant_id");
            var companyId = ParseGuidClaim(context, "company_id");
            var branchId = ParseGuidClaim(context, "branch_id");
            var userId = ParseGuidClaim(context, "sub");
            var tenantStatus = context.User.FindFirst("tenant_status")?.Value;

            tenantContext.SetTenant(tenantId, companyId, branchId, userId);

            if (tenantStatus == TenantStatus.ReadOnly
                && IsStateChangingMethod(context.Request.Method)
                && !context.Request.Path.StartsWithSegments("/api/v1/auth", StringComparison.OrdinalIgnoreCase))
            {
                var problem = new ProblemDetails
                {
                    Status = StatusCodes.Status403Forbidden,
                    Title = "Tenant Read-Only",
                    Detail = "This tenant is currently in read-only mode. Please contact billing support.",
                    Instance = context.Request.Path
                };
                problem.Extensions["correlationId"] = correlationId ?? context.TraceIdentifier;

                context.Response.StatusCode = StatusCodes.Status403Forbidden;
                context.Response.ContentType = "application/problem+json";
                await context.Response.WriteAsync(JsonSerializer.Serialize(problem, JsonOptions));
                return;
            }
        }

        await _next(context);
    }

    private static bool IsStateChangingMethod(string method)
    {
        return HttpMethods.IsPost(method)
            || HttpMethods.IsPut(method)
            || HttpMethods.IsPatch(method)
            || HttpMethods.IsDelete(method);
    }

    private static Guid? ParseGuidClaim(HttpContext context, string claimType)
    {
        var raw = context.User.FindFirst(claimType)?.Value;
        return Guid.TryParse(raw, out var parsed) ? parsed : null;
    }
}
