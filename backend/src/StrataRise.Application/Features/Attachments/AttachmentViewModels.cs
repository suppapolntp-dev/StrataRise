namespace StrataRise.Application.Features.Attachments;

public sealed record DocumentAttachmentViewModel(
    Guid Id,
    string EntityType,
    Guid EntityId,
    string DocKind,
    string PurposeNote,
    string FileName,
    string MimeType,
    long SizeBytes,
    string Sha256Hash,
    Guid UploadedByUserId,
    string UploadedByName,
    DateTimeOffset CreatedAt);

public sealed record UploadAttachmentCommand(
    string EntityType,
    Guid EntityId,
    string DocKind,
    string PurposeNote,
    string FileName,
    string MimeType,
    long SizeBytes,
    Stream Content,
    string? UploadedByName = null);

public sealed record DownloadedAttachment(
    DocumentAttachmentViewModel Metadata,
    Stream Content);
