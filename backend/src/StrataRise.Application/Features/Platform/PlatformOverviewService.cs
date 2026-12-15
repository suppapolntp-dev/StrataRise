using StrataRise.Application.Common.Interfaces;

namespace StrataRise.Application.Features.Platform;

/// <summary>
/// Application service (ViewModel coordinator) for Platform Slice 0 overview.
/// </summary>
public sealed class PlatformOverviewService
{
    private readonly IPlatformOverviewRepository _repository;

    public PlatformOverviewService(IPlatformOverviewRepository repository)
    {
        _repository = repository;
    }

    public Task<PlatformOverviewViewModel> GetOverviewAsync(CancellationToken cancellationToken = default)
    {
        return _repository.GetOverviewAsync(cancellationToken);
    }
}
