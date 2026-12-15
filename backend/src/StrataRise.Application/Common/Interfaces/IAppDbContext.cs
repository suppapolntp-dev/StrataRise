namespace StrataRise.Application.Common.Interfaces;

/// <summary>
/// Abstraction for database persistence and connectivity checks.
/// </summary>
public interface IAppDbContext
{
    Task<bool> CanConnectAsync(CancellationToken cancellationToken = default);
    Task<int> SaveChangesAsync(CancellationToken cancellationToken = default);
}
