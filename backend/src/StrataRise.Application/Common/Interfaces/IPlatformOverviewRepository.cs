using StrataRise.Application.Features.Platform;

namespace StrataRise.Application.Common.Interfaces;

/// <summary>
/// Read-only repository for Platform overview metrics queried from PostgreSQL.
/// </summary>
public interface IPlatformOverviewRepository
{
    Task<PlatformOverviewViewModel> GetOverviewAsync(CancellationToken cancellationToken = default);
}
