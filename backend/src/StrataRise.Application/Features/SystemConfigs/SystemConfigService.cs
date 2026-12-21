using System.Text.Json;
using StrataRise.Application.Common.Interfaces;
using StrataRise.Domain.Common;

namespace StrataRise.Application.Features.SystemConfigs;

public sealed class SystemConfigService
{
    private readonly ISystemConfigRepository _repository;

    public SystemConfigService(ISystemConfigRepository repository)
    {
        _repository = repository;
    }

    public Task<IReadOnlyList<SystemConfigViewModel>> GetConfigsAsync(
        Guid? companyId = null,
        CancellationToken cancellationToken = default)
    {
        return _repository.GetConfigsAsync(companyId, cancellationToken);
    }

    public Task<SystemConfigViewModel> UpsertConfigAsync(
        string configKey,
        UpsertSystemConfigRequestViewModel request,
        CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(configKey))
        {
            throw new DomainException("Config key is required.");
        }

        if (string.IsNullOrWhiteSpace(request.ConfigValueJson))
        {
            throw new DomainException("ConfigValueJson is required.");
        }

        try
        {
            using var _ = JsonDocument.Parse(request.ConfigValueJson);
        }
        catch (JsonException)
        {
            throw new DomainException("ConfigValueJson must be valid JSON.");
        }

        return _repository.UpsertConfigAsync(configKey, request.ConfigValueJson, request.CompanyId, cancellationToken);
    }
}
