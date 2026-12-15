namespace StrataRise.Application.Features.SystemConfigs;

public sealed record SystemConfigViewModel(
    Guid Id,
    Guid? CompanyId,
    string ConfigKey,
    string ConfigValueJson,
    DateTimeOffset EffectiveFrom,
    int Version);

public sealed record UpsertSystemConfigRequestViewModel(
    string ConfigValueJson,
    Guid? CompanyId = null);
