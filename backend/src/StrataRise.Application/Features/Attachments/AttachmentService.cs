using System.Security.Cryptography;
using StrataRise.Application.Common.Interfaces;
using StrataRise.Domain.Entities.Core;

namespace StrataRise.Application.Features.Attachments;

public sealed class AttachmentService
{
    public const long MaxFileSizeBytes = 10 * 1024 * 1024; // 10 MB

    private static readonly HashSet<string> AllowedExtensions = new(StringComparer.OrdinalIgnoreCase)
    {
        ".pdf", ".png", ".jpg", ".jpeg", ".webp", ".docx", ".xlsx", ".txt", ".csv"
    };

    private readonly IAttachmentRepository _repository;
    private readonly IFileStorageService _storage;
    private readonly ITenantContext _tenantContext;

    public AttachmentService(
        IAttachmentRepository repository,
        IFileStorageService storage,
        ITenantContext tenantContext)
    {
        _repository = repository;
        _storage = storage;
        _tenantContext = tenantContext;
    }

    public async Task<IReadOnlyList<DocumentAttachmentViewModel>> ListAsync(
        string? entityType,
        Guid? entityId,
        string? docKind,
        CancellationToken cancellationToken = default)
    {
        var items = await _repository.ListAsync(entityType, entityId, docKind, cancellationToken);
        return items.Select(ToViewModel).ToList();
    }

    public async Task<DocumentAttachmentViewModel> UploadAsync(
        UploadAttachmentCommand command,
        CancellationToken cancellationToken = default)
    {
        var tenantId = _tenantContext.CurrentTenantId
            ?? throw new InvalidOperationException("Active tenant context is required to upload attachments.");

        if (string.IsNullOrWhiteSpace(command.EntityType))
            throw new ArgumentException("Entity type is required.");
        if (command.EntityId == Guid.Empty)
            throw new ArgumentException("Entity id is required.");
        if (string.IsNullOrWhiteSpace(command.PurposeNote))
            throw new ArgumentException("Purpose note is required (specify what was borrowed/used/done).");
        if (command.SizeBytes <= 0)
            throw new ArgumentException("Uploaded file is empty.");
        if (command.SizeBytes > MaxFileSizeBytes)
            throw new ArgumentException($"File exceeds maximum allowed size of {MaxFileSizeBytes / (1024 * 1024)} MB.");

        var safeFileName = Path.GetFileName(command.FileName.Trim());
        var ext = Path.GetExtension(safeFileName);
        if (string.IsNullOrWhiteSpace(ext) || !AllowedExtensions.Contains(ext))
            throw new ArgumentException($"File extension '{ext}' is not allowed. Allowed: {string.Join(", ", AllowedExtensions.OrderBy(x => x))}");

        // Buffer into MemoryStream (<= 10 MB) to compute SHA-256 hash cleanly before saving.
        using var buffer = new MemoryStream();
        await command.Content.CopyToAsync(buffer, cancellationToken);
        if (buffer.Length == 0)
            throw new ArgumentException("Uploaded file is empty.");
        if (buffer.Length > MaxFileSizeBytes)
            throw new ArgumentException($"File exceeds maximum allowed size of {MaxFileSizeBytes / (1024 * 1024)} MB.");

        buffer.Position = 0;
        var hashBytes = await SHA256.HashDataAsync(buffer, cancellationToken);
        var sha256 = Convert.ToHexString(hashBytes).ToLowerInvariant();

        buffer.Position = 0;
        var storageKey = await _storage.SaveAsync(tenantId, safeFileName, buffer, cancellationToken);

        var attachment = DocumentAttachment.Create(
            tenantId: tenantId,
            entityType: command.EntityType,
            entityId: command.EntityId,
            docKind: command.DocKind,
            purposeNote: command.PurposeNote,
            fileName: safeFileName,
            mimeType: command.MimeType,
            sizeBytes: buffer.Length,
            storageKey: storageKey,
            sha256Hash: sha256,
            uploadedByUserId: _tenantContext.CurrentUserId ?? Guid.Empty,
            uploadedByName: string.IsNullOrWhiteSpace(command.UploadedByName) ? "User" : command.UploadedByName);

        await _repository.AddAsync(attachment, cancellationToken);
        await _repository.SaveChangesAsync(cancellationToken);

        return ToViewModel(attachment);
    }

    public async Task<DownloadedAttachment?> DownloadAsync(
        Guid id,
        CancellationToken cancellationToken = default)
    {
        var attachment = await _repository.GetByIdAsync(id, cancellationToken);
        if (attachment is null) return null;

        var stream = await _storage.OpenReadAsync(attachment.StorageKey, cancellationToken);
        if (stream is null) return null;

        return new DownloadedAttachment(ToViewModel(attachment), stream);
    }

    public async Task<bool> DeleteAsync(
        Guid id,
        CancellationToken cancellationToken = default)
    {
        var attachment = await _repository.GetByIdAsync(id, cancellationToken);
        if (attachment is null) return false;

        attachment.SoftDelete();
        await _repository.SaveChangesAsync(cancellationToken);
        await _storage.DeleteAsync(attachment.StorageKey, cancellationToken);
        return true;
    }

    private static DocumentAttachmentViewModel ToViewModel(DocumentAttachment a) => new(
        Id: a.Id,
        EntityType: a.EntityType,
        EntityId: a.EntityId,
        DocKind: a.DocKind,
        PurposeNote: a.PurposeNote,
        FileName: a.FileName,
        MimeType: a.MimeType,
        SizeBytes: a.SizeBytes,
        Sha256Hash: a.Sha256Hash,
        UploadedByUserId: a.UploadedByUserId,
        UploadedByName: a.UploadedByName,
        CreatedAt: a.CreatedAt);
}
