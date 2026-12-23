using StrataRise.Domain.Entities.Core;

namespace StrataRise.Application.Features.Attachments;

public interface IAttachmentRepository
{
    Task<IReadOnlyList<DocumentAttachment>> ListAsync(
        string? entityType,
        Guid? entityId,
        string? docKind,
        CancellationToken cancellationToken = default);

    Task<DocumentAttachment?> GetByIdAsync(
        Guid id,
        CancellationToken cancellationToken = default);

    Task AddAsync(
        DocumentAttachment attachment,
        CancellationToken cancellationToken = default);

    Task SaveChangesAsync(CancellationToken cancellationToken = default);
}
