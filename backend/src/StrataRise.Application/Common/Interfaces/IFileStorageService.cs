namespace StrataRise.Application.Common.Interfaces;

/// <summary>
/// Abstraction for storing attachment file bytes outside wwwroot (local disk in dev, S3/MinIO/R2 in prod).
/// </summary>
public interface IFileStorageService
{
    Task<string> SaveAsync(
        Guid tenantId,
        string safeFileName,
        Stream content,
        CancellationToken cancellationToken = default);

    Task<Stream?> OpenReadAsync(
        string storageKey,
        CancellationToken cancellationToken = default);

    Task DeleteAsync(
        string storageKey,
        CancellationToken cancellationToken = default);
}
