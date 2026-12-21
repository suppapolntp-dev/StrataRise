namespace StrataRise.Application.Features.DocumentSequences;

public sealed record DocumentSequenceViewModel(
    Guid Id,
    Guid CompanyId,
    string DocType,
    string Prefix,
    string DateFormat,
    long LastNumber,
    int Version);

public sealed record CreateDocumentSequenceRequestViewModel(
    Guid CompanyId,
    string DocType,
    string Prefix,
    string DateFormat = "yyyyMM");

public sealed record UpdateDocumentSequenceRequestViewModel(
    string Prefix,
    string DateFormat);

public sealed record IssuedDocumentNumberViewModel(
    string DocType,
    long SequenceNumber,
    string FormattedNumber,
    DateTimeOffset IssuedAtUtc);
