using Microsoft.EntityFrameworkCore;
using StrataRise.Application.Features.Attachments;
using StrataRise.Domain.Entities.Core;

namespace StrataRise.Infrastructure.Persistence.Repositories;

public sealed class AttachmentRepository : IAttachmentRepository
{
    private readonly AppDbContext _dbContext;

    public AttachmentRepository(AppDbContext dbContext)
    {
        _dbContext = dbContext;
    }

    public async Task<IReadOnlyList<DocumentAttachment>> ListAsync(
        string? entityType,
        Guid? entityId,
        string? docKind,
        CancellationToken cancellationToken = default)
    {
        var query = _dbContext.DocumentAttachments.AsNoTracking();

        if (!string.IsNullOrWhiteSpace(entityType))
        {
            var normalizedType = entityType.Trim().ToUpperInvariant();
            query = query.Where(x => x.EntityType == normalizedType);
        }

        if (entityId.HasValue && entityId.Value != Guid.Empty)
        {
            query = query.Where(x => x.EntityId == entityId.Value);
        }

        if (!string.IsNullOrWhiteSpace(docKind))
        {
            var normalizedKind = DocumentAttachmentKinds.Normalize(docKind);
            query = query.Where(x => x.DocKind == normalizedKind);
        }

        return await query
            .OrderByDescending(x => x.CreatedAt)
            .ToListAsync(cancellationToken);
    }

    public Task<DocumentAttachment?> GetByIdAsync(
        Guid id,
        CancellationToken cancellationToken = default)
    {
        return _dbContext.DocumentAttachments.FirstOrDefaultAsync(x => x.Id == id, cancellationToken);
    }

    public async Task AddAsync(
        DocumentAttachment attachment,
        CancellationToken cancellationToken = default)
    {
        await _dbContext.DocumentAttachments.AddAsync(attachment, cancellationToken);
    }

    public Task SaveChangesAsync(CancellationToken cancellationToken = default)
    {
        return _dbContext.SaveChangesAsync(cancellationToken);
    }
}
