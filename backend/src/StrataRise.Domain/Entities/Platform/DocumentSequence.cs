using StrataRise.Domain.Common;

namespace StrataRise.Domain.Entities.Platform;

public sealed class DocumentSequence : TenantScopedEntity
{
    public Guid CompanyId { get; private set; }
    public string DocType { get; private set; } = string.Empty;
    public string Prefix { get; private set; } = string.Empty;
    public string DateFormat { get; private set; } = "yyyyMM";
    public long LastNumber { get; private set; }
    public int Version { get; private set; } = 1;

    private DocumentSequence()
    {
    }

    public static DocumentSequence Create(
        Guid tenantId,
        Guid companyId,
        string docType,
        string prefix,
        string dateFormat = "yyyyMM",
        long lastNumber = 0)
    {
        if (tenantId == Guid.Empty || companyId == Guid.Empty)
        {
            throw new DomainException("TenantId and CompanyId are required.");
        }

        if (string.IsNullOrWhiteSpace(docType) || string.IsNullOrWhiteSpace(prefix))
        {
            throw new DomainException("DocType and Prefix are required.");
        }

        return new DocumentSequence
        {
            TenantId = tenantId,
            CompanyId = companyId,
            DocType = docType.Trim().ToUpperInvariant(),
            Prefix = prefix.Trim().ToUpperInvariant(),
            DateFormat = string.IsNullOrWhiteSpace(dateFormat) ? "yyyyMM" : dateFormat.Trim(),
            LastNumber = lastNumber >= 0 ? lastNumber : 0,
            Version = 1
        };
    }

    public long NextNumber()
    {
        LastNumber++;
        Version++;
        Touch();
        return LastNumber;
    }

    public void UpdateFormat(string prefix, string dateFormat)
    {
        if (string.IsNullOrWhiteSpace(prefix))
        {
            throw new DomainException("Prefix is required.");
        }

        Prefix = prefix.Trim().ToUpperInvariant();
        DateFormat = string.IsNullOrWhiteSpace(dateFormat) ? "yyyyMM" : dateFormat.Trim();
        Version++;
        Touch();
    }

    public string FormatNumber(long number, DateTimeOffset issuedAtUtc)
    {
        var datePart = issuedAtUtc.ToString(DateFormat, System.Globalization.CultureInfo.InvariantCulture);
        return $"{Prefix}-{datePart}-{number:D4}";
    }
}
