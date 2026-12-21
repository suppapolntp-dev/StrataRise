using System.ComponentModel.DataAnnotations;

namespace StrataRise.Infrastructure.Options;

/// <summary>
/// Strongly-typed application settings validated on startup (Fail-Fast).
/// </summary>
public sealed class AppSettings
{
    public const string SectionName = "AppSettings";

    [Required]
    public string AppName { get; init; } = string.Empty;

    [Required]
    public string ApiPrefix { get; init; } = "/api/v1";

    [Required]
    public string DatabaseUrl { get; init; } = string.Empty;

    public string? DatabaseMigratorUrl { get; init; }

    public bool RunMigrationsOnStartup { get; init; }

    [Required]
    public string CorsOrigins { get; init; } = string.Empty;

    [Range(1, 100)]
    public int DefaultPageSize { get; init; } = 20;

    [Required]
    public string SessionCookieName { get; init; } = "StrataRise.Sid";

    [Required]
    public string CsrfCookieName { get; init; } = "XSRF-TOKEN";

    [Range(5, 1440)]
    public int SessionDurationMinutes { get; init; } = 480;

    [Range(30, 10080)]
    public int AbsoluteSessionMaxMinutes { get; init; } = 720;

    [Range(1, 300)]
    public int LoginRateLimitPerMinute { get; init; } = 20;

    public bool AllowDemoSeedInProduction { get; init; }

    public string KnownProxyIps { get; init; } = string.Empty;

    public string LogLevel { get; init; } = "Information";
}
