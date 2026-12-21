using StrataRise.Application.Features.SystemConfigs;

namespace StrataRise.Application.Common.Interfaces;

public interface ISystemConfigRepository
{
    Task<IReadOnlyList<SystemConfigViewModel>> GetConfigsAsync(
        Guid? companyId = null,
        CancellationToken cancellationToken = default);
    Task<SystemConfigViewModel> UpsertConfigAsync(
        string configKey,
        string configValueJson,
        Guid? companyId,
        CancellationToken cancellationToken = default);
}
