using StrataRise.Domain.Common;

namespace StrataRise.Domain.Entities.Core;

public static class DocumentAttachmentKinds
{
    public const string BorrowForm = "BORROW_FORM";
    public const string ReturnProof = "RETURN_PROOF";
    public const string UsageCert = "USAGE_CERT";
    public const string Receipt = "RECEIPT";
    public const string Contract = "CONTRACT";
    public const string Kyc = "KYC";
    public const string Evidence = "EVIDENCE";
    public const string Other = "OTHER";

    public static readonly HashSet<string> All = new(StringComparer.OrdinalIgnoreCase)
    {
        BorrowForm, ReturnProof, UsageCert, Receipt, Contract, Kyc, Evidence, Other
    };

    public static string Normalize(string? raw)
    {
        if (string.IsNullOrWhiteSpace(raw)) return Evidence;
        var upper = raw.Trim().ToUpperInvariant();
        return All.Contains(upper) ? upper : Other;
    }
}

/// <summary>
/// Cross-module attachment & supporting proof record (borrow/return forms, usage certs, receipts, contracts).
/// Physical bytes are stored outside wwwroot via IFileStorageService; access is tenant-isolated by FORCE RLS.
/// </summary>
public sealed class DocumentAttachment : TenantScopedEntity
{
    private DocumentAttachment() { }

    public string EntityType { get; private set; } = string.Empty;
    public Guid EntityId { get; private set; }
    public string DocKind { get; private set; } = DocumentAttachmentKinds.Evidence;
    public string PurposeNote { get; private set; } = string.Empty;
    public string FileName { get; private set; } = string.Empty;
    public string MimeType { get; private set; } = "application/octet-stream";
    public long SizeBytes { get; private set; }
    public string StorageKey { get; private set; } = string.Empty;
    public string Sha256Hash { get; private set; } = string.Empty;
    public Guid UploadedByUserId { get; private set; }
    public string UploadedByName { get; private set; } = string.Empty;

    public static DocumentAttachment Create(
        Guid tenantId,
        string entityType,
        Guid entityId,
        string docKind,
        string purposeNote,
        string fileName,
        string mimeType,
        long sizeBytes,
        string storageKey,
        string sha256Hash,
        Guid uploadedByUserId,
        string uploadedByName)
    {
        if (string.IsNullOrWhiteSpace(entityType))
            throw new ArgumentException("Entity type is required.", nameof(entityType));
        if (entityId == Guid.Empty)
            throw new ArgumentException("Entity id is required.", nameof(entityId));
        if (string.IsNullOrWhiteSpace(fileName))
            throw new ArgumentException("File name is required.", nameof(fileName));
        if (sizeBytes <= 0)
            throw new ArgumentException("File size must be positive.", nameof(sizeBytes));

        return new DocumentAttachment
        {
            Id = Guid.NewGuid(),
            TenantId = tenantId,
            EntityType = entityType.Trim().ToUpperInvariant(),
            EntityId = entityId,
            DocKind = DocumentAttachmentKinds.Normalize(docKind),
            PurposeNote = (purposeNote ?? string.Empty).Trim(),
            FileName = Path.GetFileName(fileName.Trim()),
            MimeType = string.IsNullOrWhiteSpace(mimeType) ? "application/octet-stream" : mimeType.Trim(),
            SizeBytes = sizeBytes,
            StorageKey = storageKey.Trim(),
            Sha256Hash = sha256Hash.Trim().ToLowerInvariant(),
            UploadedByUserId = uploadedByUserId,
            UploadedByName = string.IsNullOrWhiteSpace(uploadedByName) ? "System" : uploadedByName.Trim(),
            CreatedAt = DateTimeOffset.UtcNow
        };
    }

    public void SoftDelete()
    {
        IsDeleted = true;
        DeletedAt = DateTimeOffset.UtcNow;
        UpdatedAt = DateTimeOffset.UtcNow;
    }
}
