using StrataRise.Application.Common.Interfaces;

namespace StrataRise.Application.Features.SystemConfigs;

public sealed class SystemConfigService
{
    private readonly ISystemConfigRepository _repository;

    public SystemConfigService(ISystemConfigRepository repository)
    {
        _repository = repository;
    }

    public Task<IReadOnlyList<SystemConfigViewModel>> GetConfigsAsync(CancellationToken cancellationToken = default)
    {
        return _repository.GetConfigsAsync(cancellationToken);
    }

    public Task<SystemConfigViewModel> UpsertConfigAsync(
        string configKey,
        UpsertSystemConfigRequestViewModel request,
        CancellationToken cancellationToken = default)
    {
        return _repository.UpsertConfigAsync(configKey, request.ConfigValueJson, request.CompanyId, cancellationToken);
    }
}
