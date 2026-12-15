using System.Text.Json;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authorization;
using StrataRise.Application;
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

builder.Services.AddAuthorization();
builder.Services.AddSingleton<IAuthorizationPolicyProvider, PermissionPolicyProvider>();
builder.Services.AddSingleton<IAuthorizationHandler, PermissionAuthorizationHandler>();

builder.Services
    .AddControllers()
    .AddJsonOptions(options =>
    {
        options.JsonSerializerOptions.PropertyNamingPolicy = JsonNamingPolicy.CamelCase;
    });

builder.Services.AddOpenApi();

var corsOriginsRaw = builder.Configuration[$"{AppSettings.SectionName}:{nameof(AppSettings.CorsOrigins)}"]
    ?? "http://localhost:4200";
var corsOrigins = corsOriginsRaw
    .Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);

builder.Services.AddCors(options =>
{
    options.AddPolicy("FrontendPolicy", policy =>
    {
        policy.WithOrigins(corsOrigins)
            .AllowAnyHeader()
            .AllowAnyMethod()
            .AllowCredentials();
    });
});

var app = builder.Build();

await app.Services.ApplyMigrationsAndSeedIfEnabledAsync();

app.UseMiddleware<CorrelationIdMiddleware>();
app.UseMiddleware<GlobalExceptionMiddleware>();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

app.UseCors("FrontendPolicy");
app.UseAuthentication();
app.UseMiddleware<TenantContextMiddleware>();
app.UseMiddleware<CsrfValidationMiddleware>();
app.UseAuthorization();
app.MapControllers();

app.Run();

public partial class Program;
