using System.Text.Json;
using Microsoft.AspNetCore.Mvc;
using StrataRise.Infrastructure.Security;

namespace StrataRise.WebApi.Middleware;

/// <summary>
/// Validates X-XSRF-TOKEN on state-changing authenticated requests (POST, PUT, PATCH, DELETE).
/// </summary>
public sealed class CsrfValidationMiddleware
{
    private const string HeaderName = "X-XSRF-TOKEN";
    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase
    };

    private readonly RequestDelegate _next;

    public CsrfValidationMiddleware(RequestDelegate next)
    {
        _next = next;
    }

    public async Task InvokeAsync(HttpContext context)
    {
        var method = context.Request.Method;
        var isStateChanging = HttpMethods.IsPost(method)
            || HttpMethods.IsPut(method)
            || HttpMethods.IsPatch(method)
            || HttpMethods.IsDelete(method);

        if (isStateChanging
            && context.User.Identity?.IsAuthenticated == true
            && !context.Request.Path.StartsWithSegments("/api/v1/auth/login", StringComparison.OrdinalIgnoreCase))
        {
            var expectedHash = context.User.FindFirst("csrf_hash")?.Value;
            var headerToken = context.Request.Headers[HeaderName].FirstOrDefault();

            if (string.IsNullOrWhiteSpace(expectedHash)
                || string.IsNullOrWhiteSpace(headerToken)
                || !TokenCrypto.FixedTimeEqualsHex(TokenCrypto.Sha256Hex(headerToken), expectedHash))
            {
                var correlationId = context.Items[CorrelationIdMiddleware.HeaderName]?.ToString()
                    ?? context.TraceIdentifier;

                var problem = new ProblemDetails
                {
                    Status = StatusCodes.Status403Forbidden,
                    Title = "CSRF Validation Failed",
                    Detail = "Missing or invalid X-XSRF-TOKEN header.",
                    Instance = context.Request.Path
                };
                problem.Extensions["correlationId"] = correlationId;

                context.Response.StatusCode = StatusCodes.Status403Forbidden;
                context.Response.ContentType = "application/problem+json";
                await context.Response.WriteAsync(JsonSerializer.Serialize(problem, JsonOptions));
                return;
            }
        }

        await _next(context);
    }
}
