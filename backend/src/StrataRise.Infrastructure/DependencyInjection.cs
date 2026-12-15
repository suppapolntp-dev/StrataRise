using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Options;
using StrataRise.Application.Common.Interfaces;
using StrataRise.Infrastructure.Options;
using StrataRise.Infrastructure.Persistence;
using StrataRise.Infrastructure.Persistence.Repositories;
using StrataRise.Infrastructure.Persistence.Seeders;
using StrataRise.Infrastructure.Security;

namespace StrataRise.Infrastructure;

/// <summary>
/// Registers Infrastructure layer services (Config, EF Core PostgreSQL, RLS, Security, Repositories).
/// </summary>
public static class DependencyInjection
{
    public static IServiceCollection AddInfrastructure(
        this IServiceCollection services,
        IConfiguration configuration)
    {
        services
            .AddOptions<AppSettings>()
            .Bind(configuration.GetSection(AppSettings.SectionName))
            .ValidateDataAnnotations()
            .ValidateOnStart();

        services.AddScoped<ITenantContext, TenantContext>();
        services.AddScoped<TenantRlsConnectionInterceptor>();

        services.AddDbContext<AppDbContext>((serviceProvider, options) =>
        {
            var settings = serviceProvider.GetRequiredService<IOptions<AppSettings>>().Value;
            var interceptor = serviceProvider.GetRequiredService<TenantRlsConnectionInterceptor>();
            options.UseNpgsql(settings.DatabaseUrl);
            options.AddInterceptors(interceptor);
        });

        services.AddScoped<IAppDbContext>(sp => sp.GetRequiredService<AppDbContext>());
        services.AddSingleton<IPasswordHasher, Pbkdf2PasswordHasher>();

        services.AddScoped<IAuthRepository, AuthRepository>();
        services.AddScoped<IPlatformOverviewRepository, PlatformOverviewRepository>();
        services.AddScoped<IPlatformManagementRepository, PlatformManagementRepository>();
        services.AddScoped<IRbacRepository, RbacRepository>();
        services.AddScoped<ISystemConfigRepository, SystemConfigRepository>();

        return services;
    }

    public static async Task ApplyMigrationsAndSeedIfEnabledAsync(
        this IServiceProvider serviceProvider,
        CancellationToken cancellationToken = default)
    {
        using var scope = serviceProvider.CreateScope();
        var settings = scope.ServiceProvider.GetRequiredService<IOptions<AppSettings>>().Value;

        if (!settings.RunMigrationsOnStartup)
        {
            return;
        }

        var migratorConnectionString = string.IsNullOrWhiteSpace(settings.DatabaseMigratorUrl)
            ? settings.DatabaseUrl
            : settings.DatabaseMigratorUrl;

        var tenantContext = new TenantContext();
        var optionsBuilder = new DbContextOptionsBuilder<AppDbContext>();
        optionsBuilder.UseNpgsql(migratorConnectionString);
        optionsBuilder.AddInterceptors(new TenantRlsConnectionInterceptor(tenantContext));

        await using var migratorDbContext = new AppDbContext(optionsBuilder.Options, tenantContext);
        await migratorDbContext.Database.MigrateAsync(cancellationToken);
        await Slice0DatabaseSeeder.SeedAsync(migratorDbContext, tenantContext, cancellationToken);
    }
}
