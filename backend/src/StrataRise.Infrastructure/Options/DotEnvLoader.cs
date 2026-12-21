using Microsoft.Extensions.Configuration;

namespace StrataRise.Infrastructure.Options;

/// <summary>
/// Loads .env and .env.local into IConfiguration using AppSettings keys, while letting OS env vars override.
/// </summary>
public static class DotEnvLoader
{
    public static IConfigurationBuilder AddDotEnvFiles(this IConfigurationBuilder builder, string contentRootPath)
    {
        var values = new Dictionary<string, string?>(StringComparer.OrdinalIgnoreCase);

        var envPath = Path.Combine(contentRootPath, ".env");
        var envLocalPath = Path.Combine(contentRootPath, ".env.local");

        LoadFile(envPath, values);
        LoadFile(envLocalPath, values);
        ApplyProcessEnvironmentOverrides(values);

        if (values.Count > 0)
        {
            builder.AddInMemoryCollection(values);
        }

        return builder;
    }

    private static void LoadFile(string filePath, IDictionary<string, string?> target)
    {
        if (!File.Exists(filePath))
        {
            return;
        }

        foreach (var rawLine in File.ReadAllLines(filePath))
        {
            var line = rawLine.Trim();
            if (string.IsNullOrEmpty(line) || line.StartsWith('#'))
            {
                continue;
            }

            var separatorIndex = line.IndexOf('=');
            if (separatorIndex <= 0)
            {
                continue;
            }

            var key = line[..separatorIndex].Trim();
            var value = line[(separatorIndex + 1)..].Trim().Trim('"');
            MapKey(key, value, target);
        }
    }

    private static void ApplyProcessEnvironmentOverrides(IDictionary<string, string?> target)
    {
        string[] knownKeys =
        [
            "APP_NAME",
            "API_PREFIX",
            "DATABASE_URL",
            "DATABASE_MIGRATOR_URL",
            "RUN_MIGRATIONS_ON_STARTUP",
            "CORS_ORIGINS",
            "DEFAULT_PAGE_SIZE",
            "SESSION_COOKIE_NAME",
            "CSRF_COOKIE_NAME",
            "SESSION_DURATION_MINUTES",
            "ABSOLUTE_SESSION_MAX_MINUTES",
            "LOGIN_RATE_LIMIT_PER_MINUTE",
            "ALLOW_DEMO_SEED_IN_PRODUCTION",
            "KNOWN_PROXY_IPS",
            "LOG_LEVEL"
        ];

        foreach (var key in knownKeys)
        {
            var envValue = Environment.GetEnvironmentVariable(key);
            if (!string.IsNullOrWhiteSpace(envValue))
            {
                MapKey(key, envValue, target);
            }
        }
    }

    private static void MapKey(string envKey, string value, IDictionary<string, string?> target)
    {
        var mappedKey = envKey switch
        {
            "APP_NAME" => $"{AppSettings.SectionName}:{nameof(AppSettings.AppName)}",
            "API_PREFIX" => $"{AppSettings.SectionName}:{nameof(AppSettings.ApiPrefix)}",
            "DATABASE_URL" => $"{AppSettings.SectionName}:{nameof(AppSettings.DatabaseUrl)}",
            "DATABASE_MIGRATOR_URL" => $"{AppSettings.SectionName}:{nameof(AppSettings.DatabaseMigratorUrl)}",
            "RUN_MIGRATIONS_ON_STARTUP" => $"{AppSettings.SectionName}:{nameof(AppSettings.RunMigrationsOnStartup)}",
            "CORS_ORIGINS" => $"{AppSettings.SectionName}:{nameof(AppSettings.CorsOrigins)}",
            "DEFAULT_PAGE_SIZE" => $"{AppSettings.SectionName}:{nameof(AppSettings.DefaultPageSize)}",
            "SESSION_COOKIE_NAME" => $"{AppSettings.SectionName}:{nameof(AppSettings.SessionCookieName)}",
            "CSRF_COOKIE_NAME" => $"{AppSettings.SectionName}:{nameof(AppSettings.CsrfCookieName)}",
            "SESSION_DURATION_MINUTES" => $"{AppSettings.SectionName}:{nameof(AppSettings.SessionDurationMinutes)}",
            "ABSOLUTE_SESSION_MAX_MINUTES" => $"{AppSettings.SectionName}:{nameof(AppSettings.AbsoluteSessionMaxMinutes)}",
            "LOGIN_RATE_LIMIT_PER_MINUTE" => $"{AppSettings.SectionName}:{nameof(AppSettings.LoginRateLimitPerMinute)}",
            "ALLOW_DEMO_SEED_IN_PRODUCTION" => $"{AppSettings.SectionName}:{nameof(AppSettings.AllowDemoSeedInProduction)}",
            "KNOWN_PROXY_IPS" => $"{AppSettings.SectionName}:{nameof(AppSettings.KnownProxyIps)}",
            "LOG_LEVEL" => $"{AppSettings.SectionName}:{nameof(AppSettings.LogLevel)}",
            _ => null
        };

        if (mappedKey is not null)
        {
            target[mappedKey] = value;
        }
    }
}
