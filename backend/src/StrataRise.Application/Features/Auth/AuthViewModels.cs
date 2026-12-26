namespace StrataRise.Application.Features.Auth;

public sealed record LoginRequestViewModel(string Email, string Password);

public sealed record LoginResultViewModel(
    string SessionToken,
    string CsrfToken,
    DateTimeOffset ExpiresAt,
    AuthMeViewModel User);

public sealed record AuthMeViewModel(
    Guid UserId,
    string Email,
    string DisplayName,
    string UserType,
    Guid? TenantId,
    Guid? ActiveCompanyId,
    Guid? ActiveBranchId,
    string PreferredLang,
    string PreferredTheme,
    IReadOnlyList<CompanyOptionViewModel> Companies,
    IReadOnlyList<BranchOptionViewModel> Branches,
    IReadOnlyList<string> EnabledModules,
    IReadOnlyList<string> Permissions);

public sealed record CompanyOptionViewModel(
    Guid Id,
    string Code,
    string NameTh,
    string NameEn,
    bool IsDefault);

public sealed record BranchOptionViewModel(
    Guid Id,
    Guid CompanyId,
    string Code,
    string NameTh,
    string NameEn,
    bool IsHq);

public sealed record SwitchContextRequestViewModel(Guid CompanyId, Guid? BranchId);

public sealed record AuthenticatedSessionInfo(
    Guid SessionId,
    Guid UserId,
    string Email,
    string UserType,
    Guid? TenantId,
    string? TenantStatus,
    Guid? ActiveCompanyId,
    Guid? ActiveBranchId,
    string CsrfTokenHash,
    IReadOnlyList<string> Permissions);

public sealed record ChangePasswordRequestViewModel(
    string CurrentPassword,
    string NewPassword);

public sealed record VerifyPasswordRequestViewModel(
    string Password);

public sealed record ActiveSessionViewModel(
    Guid Id,
    Guid? ActiveCompanyId,
    Guid? ActiveBranchId,
    string? IpAddress,
    string? UserAgent,
    DateTimeOffset CreatedAt,
    DateTimeOffset ExpiresAt,
    bool IsCurrent);
