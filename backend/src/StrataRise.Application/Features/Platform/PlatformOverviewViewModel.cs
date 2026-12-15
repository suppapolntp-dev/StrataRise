namespace StrataRise.Application.Features.Platform;

public sealed record PlatformOverviewViewModel(
    int TotalTenants,
    int TotalPermissions,
    int TotalRoles,
    int TotalActiveConfigs,
    IReadOnlyList<TenantSummaryViewModel> Tenants);

public sealed record TenantSummaryViewModel(
    Guid Id,
    string Slug,
    string Name,
    string Status,
    string PlanCode,
    int MaxEmployees,
    IReadOnlyList<ModuleEntitlementViewModel> Modules);

public sealed record ModuleEntitlementViewModel(
    string ModuleKey,
    bool IsEnabled,
    DateTimeOffset EffectiveFrom);
