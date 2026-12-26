using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Options;
using StrataRise.Application.Common.Interfaces;
using StrataRise.Application.Features.Attachments;
using StrataRise.Application.Features.Core;
using StrataRise.Application.Features.Erp;
using StrataRise.Infrastructure.Storage;
using StrataRise.Application.Features.Hrm;
using StrataRise.Application.Features.Ops;
using StrataRise.Infrastructure.BackgroundJobs;
using StrataRise.Infrastructure.Options;
using StrataRise.Infrastructure.Persistence;
using StrataRise.Infrastructure.Persistence.Repositories;
using StrataRise.Infrastructure.Persistence.Seeders;
using StrataRise.Infrastructure.Security;

namespace StrataRise.Infrastructure;

/// <summary>
/// Registers Infrastructure layer services (Config, EF Core PostgreSQL, RLS, Audit, Security, Repositories).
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
        services.AddScoped<AuditSaveChangesInterceptor>();

        services.AddDbContext<AppDbContext>((serviceProvider, options) =>
        {
            var settings = serviceProvider.GetRequiredService<IOptions<AppSettings>>().Value;
            var rlsInterceptor = serviceProvider.GetRequiredService<TenantRlsConnectionInterceptor>();
            var auditInterceptor = serviceProvider.GetRequiredService<AuditSaveChangesInterceptor>();
            options.UseNpgsql(settings.DatabaseUrl);
            options.AddInterceptors(rlsInterceptor, auditInterceptor);
        });

        services.AddScoped<IAppDbContext>(sp => sp.GetRequiredService<AppDbContext>());
        services.AddSingleton<IPasswordHasher, Pbkdf2PasswordHasher>();
        services.AddSingleton<IFileStorageService, LocalFileStorageService>();

        services.AddScoped<IAuthRepository, AuthRepository>();
        services.AddScoped<IPlatformOverviewRepository, PlatformOverviewRepository>();
        services.AddScoped<IPlatformManagementRepository, PlatformManagementRepository>();
        services.AddScoped<IOrganizationRepository, OrganizationRepository>();
        services.AddScoped<IRbacRepository, RbacRepository>();
        services.AddScoped<ISystemConfigRepository, SystemConfigRepository>();
        services.AddScoped<IDocumentSequenceRepository, DocumentSequenceRepository>();
        services.AddScoped<IIntegrationRepository, IntegrationRepository>();
        services.AddScoped<IAuditLogRepository, AuditLogRepository>();
        services.AddScoped<ICoreRepository, CoreRepository>();
        services.AddScoped<ICoreWorkTaskRepository, CoreWorkTaskRepository>();
        services.AddScoped<IAttachmentRepository, AttachmentRepository>();
        services.AddScoped<IHrmRepository, HrmRepository>();
        services.AddScoped<IHrmKpiScoreboardRepository, HrmKpiScoreboardRepository>();
        services.AddScoped<IHrmOvertimeReviewRepository, HrmOvertimeReviewRepository>();
        services.AddScoped<IHrmPayslipRepository, HrmPayslipRepository>();
        services.AddScoped<IHrmInternshipService, HrmInternshipService>();
        services.AddScoped<IHrmMentoringService, HrmMentoringService>();
        services.AddScoped<IEmailSender, StrataRise.Infrastructure.Email.SmtpEmailSender>();
        services.AddScoped<IErpRepository, ErpRepository>();
        services.AddScoped<IOpsRepository, OpsRepository>();
        services.AddHostedService<HrmInternshipExpiryHostedService>();

        return services;
    }

    public static async Task ApplyMigrationsAndSeedIfEnabledAsync(
        this IServiceProvider serviceProvider,
        bool isProduction,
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

        var includeDemoUsers = !isProduction || settings.AllowDemoSeedInProduction;
        await Slice0DatabaseSeeder.SeedAsync(migratorDbContext, tenantContext, includeDemoUsers, cancellationToken);
        if (includeDemoUsers)
        {
            await Slice1CoreSeeder.SeedAsync(migratorDbContext, tenantContext, cancellationToken);
            await Slice2HrmSeeder.SeedAsync(migratorDbContext, tenantContext, cancellationToken);
            await Slice3ErpSeeder.SeedAsync(migratorDbContext, tenantContext, cancellationToken);
            await Slice4OpsSeeder.SeedAsync(migratorDbContext, tenantContext, cancellationToken);
        }
    }
}
