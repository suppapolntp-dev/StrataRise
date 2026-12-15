namespace StrataRise.Application.Features.Platform;

public sealed record CreateTenantRequestViewModel(
    string Slug,
    string Name,
    string PlanCode,
    int MaxEmployees,
    int MaxStorageMb,
    string DefaultCompanyCode,
    string DefaultCompanyNameTh,
    string DefaultCompanyNameEn,
    IReadOnlyList<string> EnabledModules);

public sealed record UpdateEntitlementsRequestViewModel(
    IReadOnlyList<EntitlementToggleItem> Modules);

public sealed record EntitlementToggleItem(
    string ModuleKey,
    bool IsEnabled,
    DateTimeOffset? EffectiveTo = null);
