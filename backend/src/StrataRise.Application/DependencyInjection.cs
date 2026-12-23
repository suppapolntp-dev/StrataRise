using Microsoft.Extensions.DependencyInjection;
using StrataRise.Application.Features.Attachments;
using StrataRise.Application.Features.AuditLogs;
using StrataRise.Application.Features.Auth;
using StrataRise.Application.Features.Core;
using StrataRise.Application.Features.DocumentSequences;
using StrataRise.Application.Features.Erp;
using StrataRise.Application.Features.Hrm;
using StrataRise.Application.Features.Integrations;
using StrataRise.Application.Features.Ops;
using StrataRise.Application.Features.Organizations;
using StrataRise.Application.Features.Platform;
using StrataRise.Application.Features.Rbac;
using StrataRise.Application.Features.SystemConfigs;

namespace StrataRise.Application;

/// <summary>
/// Registers Application layer services.
/// </summary>
public static class DependencyInjection
{
    public static IServiceCollection AddApplication(this IServiceCollection services)
    {
        services.AddScoped<AuthService>();
        services.AddScoped<CoreService>();
        services.AddScoped<CoreWorkTaskService>();
        services.AddScoped<AttachmentService>();
        services.AddScoped<PlatformOverviewService>();
        services.AddScoped<PlatformManagementService>();
        services.AddScoped<OrganizationService>();
        services.AddScoped<RbacService>();
        services.AddScoped<SystemConfigService>();
        services.AddScoped<DocumentSequenceService>();
        services.AddScoped<IntegrationService>();
        services.AddScoped<AuditLogService>();
        services.AddScoped<HrmService>();
        services.AddScoped<ErpService>();
        services.AddScoped<OpsService>();
        return services;
    }
}
