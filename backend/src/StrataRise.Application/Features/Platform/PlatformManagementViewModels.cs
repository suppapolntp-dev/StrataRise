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
    IReadOnlyList<string> EnabledModules,
    string? AdminEmail = null,
    string? AdminPassword = null,
    string? AdminDisplayName = null);

public sealed record UpdateTenantRequestViewModel(
    string Name,
    string PlanCode,
    string Status,
    int MaxEmployees,
    int MaxStorageMb);

public sealed record UpdateEntitlementsRequestViewModel(
    IReadOnlyList<EntitlementToggleItem> Modules);

public sealed record EntitlementToggleItem(
    string ModuleKey,
    bool IsEnabled,
    DateTimeOffset? EffectiveTo = null);

public sealed record TenantUsageViewModel(
    Guid TenantId,
    string Slug,
    string PlanCode,
    string Status,
    int MaxEmployees,
    int CurrentUsers,
    int MaxStorageMb,
    int CompanyCount,
    int BranchCount,
    int ActiveApiKeyCount,
    int UnpaidInvoiceCount);

public sealed record SaasInvoiceViewModel(
    Guid Id,
    Guid TenantId,
    string InvoiceNumber,
    string PlanCode,
    DateOnly BillingPeriodStart,
    DateOnly BillingPeriodEnd,
    decimal Amount,
    string CurrencyCode,
    string Status,
    DateTimeOffset DueDate,
    DateTimeOffset? PaidAt);

public sealed record CreateSaasInvoiceRequestViewModel(
    Guid TenantId,
    string PlanCode,
    DateOnly BillingPeriodStart,
    DateOnly BillingPeriodEnd,
    decimal Amount,
    string CurrencyCode,
    DateTimeOffset DueDate);

public sealed record CloneSandboxRequestViewModel(
    string SandboxSlug,
    string SandboxName);
