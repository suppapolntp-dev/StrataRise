using System.Net;
using System.Text.Json;
using System.Threading.RateLimiting;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.AspNetCore.RateLimiting;
using StrataRise.Application;
using StrataRise.Domain.Entities.Identity;
using StrataRise.Infrastructure;
using StrataRise.Infrastructure.Options;
using StrataRise.WebApi.Middleware;
using StrataRise.WebApi.Security;

var builder = WebApplication.CreateBuilder(args);

var backendRoot = Path.GetFullPath(Path.Combine(builder.Environment.ContentRootPath, "..", ".."));
builder.Configuration.AddDotEnvFiles(backendRoot);
builder.Configuration.AddDotEnvFiles(builder.Environment.ContentRootPath);

builder.Services.AddApplication();
builder.Services.AddInfrastructure(builder.Configuration);

builder.Services
    .AddAuthentication(CookieSessionAuthHandler.SchemeName)
    .AddScheme<AuthenticationSchemeOptions, CookieSessionAuthHandler>(CookieSessionAuthHandler.SchemeName, null);

builder.Services.AddAuthorization(options =>
{
    options.AddPolicy(RequirePlatformAdminAttribute.PolicyName, policy =>
    {
        policy.RequireAuthenticatedUser();
        policy.RequireClaim("user_type", UserType.PlatformAdmin);
    });
});
builder.Services.AddSingleton<IAuthorizationPolicyProvider, PermissionPolicyProvider>();
builder.Services.AddSingleton<IAuthorizationHandler, PermissionAuthorizationHandler>();

var loginLimitPerMinute = builder.Configuration.GetValue<int?>(
    $"{AppSettings.SectionName}:{nameof(AppSettings.LoginRateLimitPerMinute)}") ?? 20;

builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    options.AddPolicy("AuthLogin", httpContext =>
    {
        var ip = httpContext.Connection.RemoteIpAddress?.ToString() ?? "unknown";
        return RateLimitPartition.GetFixedWindowLimiter(
            partitionKey: ip,
            factory: _ => new FixedWindowRateLimiterOptions
            {
                PermitLimit = loginLimitPerMinute,
                Window = TimeSpan.FromMinutes(1),
                QueueLimit = 0,
                AutoReplenishment = true
            });
    });
});

var knownProxyIpsRaw = builder.Configuration[$"{AppSettings.SectionName}:{nameof(AppSettings.KnownProxyIps)}"] ?? string.Empty;
builder.Services.Configure<ForwardedHeadersOptions>(options =>
{
    options.ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto;
    foreach (var rawIp in knownProxyIpsRaw.Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries))
    {
        if (IPAddress.TryParse(rawIp, out var ip))
        {
            options.KnownProxies.Add(ip);
        }
    }
});

builder.Services
    .AddControllers()
    .AddJsonOptions(options =>
    {
        options.JsonSerializerOptions.PropertyNamingPolicy = JsonNamingPolicy.CamelCase;
    });

builder.Services.AddOpenApi();

var corsOriginsRaw = builder.Configuration[$"{AppSettings.SectionName}:{nameof(AppSettings.CorsOrigins)}"]
    ?? string.Empty;
var corsOrigins = corsOriginsRaw
    .Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);

builder.Services.AddCors(options =>
{
    options.AddPolicy("FrontendPolicy", policy =>
    {
        if (corsOrigins.Length > 0)
        {
            policy.WithOrigins(corsOrigins)
                .AllowAnyHeader()
                .AllowAnyMethod()
                .AllowCredentials();
        }
    });
});

var app = builder.Build();

await app.Services.ApplyMigrationsAndSeedIfEnabledAsync(app.Environment.IsProduction());

app.UseForwardedHeaders();
app.UseMiddleware<CorrelationIdMiddleware>();
app.UseMiddleware<GlobalExceptionMiddleware>();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

if (corsOrigins.Length > 0)
{
    app.UseCors("FrontendPolicy");
}

app.UseRateLimiter();
app.UseAuthentication();
app.UseMiddleware<TenantContextMiddleware>();
app.UseMiddleware<CsrfValidationMiddleware>();
app.UseAuthorization();
app.MapControllers();

app.Run();

public partial class Program;
