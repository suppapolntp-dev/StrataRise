using StrataRise.Domain.Common;

namespace StrataRise.Domain.Entities.Tenancy;

public sealed class Company : TenantScopedEntity
{
    public string Code { get; private set; } = string.Empty;
    public string NameTh { get; private set; } = string.Empty;
    public string NameEn { get; private set; } = string.Empty;
    public string? TaxId { get; private set; }
    public bool IsDefault { get; private set; }

    private Company()
    {
    }

    public static Company Create(
        Guid tenantId,
        string code,
        string nameTh,
        string nameEn,
        string? taxId = null,
        bool isDefault = false,
        Guid? id = null)
    {
        if (tenantId == Guid.Empty)
        {
            throw new DomainException("TenantId is required.");
        }

        if (string.IsNullOrWhiteSpace(code))
        {
            throw new DomainException("Company code is required.");
        }

        if (string.IsNullOrWhiteSpace(nameTh) || string.IsNullOrWhiteSpace(nameEn))
        {
            throw new DomainException("Company Thai and English names are required.");
        }

        var entity = new Company
        {
            TenantId = tenantId,
            Code = code.Trim().ToUpperInvariant(),
            NameTh = nameTh.Trim(),
            NameEn = nameEn.Trim(),
            TaxId = string.IsNullOrWhiteSpace(taxId) ? null : taxId.Trim(),
            IsDefault = isDefault
        };

        if (id.HasValue)
        {
            entity.Id = id.Value;
        }

        return entity;
    }

    public void Update(string nameTh, string nameEn, string? taxId, bool isDefault)
    {
        if (string.IsNullOrWhiteSpace(nameTh) || string.IsNullOrWhiteSpace(nameEn))
        {
            throw new DomainException("Company Thai and English names are required.");
        }

        NameTh = nameTh.Trim();
        NameEn = nameEn.Trim();
        TaxId = string.IsNullOrWhiteSpace(taxId) ? null : taxId.Trim();
        IsDefault = isDefault;
        Touch();
    }
}
