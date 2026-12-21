namespace StrataRise.Application.Features.Organizations;

public sealed record CompanyViewModel(
    Guid Id,
    string Code,
    string NameTh,
    string NameEn,
    string? TaxId,
    bool IsDefault);

public sealed record CreateCompanyRequestViewModel(
    string Code,
    string NameTh,
    string NameEn,
    string? TaxId = null,
    bool IsDefault = false);

public sealed record UpdateCompanyRequestViewModel(
    string NameTh,
    string NameEn,
    string? TaxId = null,
    bool IsDefault = false);

public sealed record BranchViewModel(
    Guid Id,
    Guid CompanyId,
    string Code,
    string NameTh,
    string NameEn,
    bool IsHq);

public sealed record CreateBranchRequestViewModel(
    Guid CompanyId,
    string Code,
    string NameTh,
    string NameEn,
    bool IsHq = false);

public sealed record UpdateBranchRequestViewModel(
    string NameTh,
    string NameEn,
    bool IsHq = false);
