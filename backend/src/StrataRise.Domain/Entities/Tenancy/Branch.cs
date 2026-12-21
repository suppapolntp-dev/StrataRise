using StrataRise.Domain.Common;

namespace StrataRise.Domain.Entities.Tenancy;

public sealed class Branch : TenantScopedEntity
{
    public Guid CompanyId { get; private set; }
    public string Code { get; private set; } = string.Empty;
    public string NameTh { get; private set; } = string.Empty;
    public string NameEn { get; private set; } = string.Empty;
    public bool IsHq { get; private set; }

    private Branch()
    {
    }

    public static Branch Create(
        Guid tenantId,
        Guid companyId,
        string code,
        string nameTh,
        string nameEn,
        bool isHq = false,
        Guid? id = null)
    {
        if (tenantId == Guid.Empty || companyId == Guid.Empty)
        {
            throw new DomainException("TenantId and CompanyId are required.");
        }

        if (string.IsNullOrWhiteSpace(code))
        {
            throw new DomainException("Branch code is required.");
        }

        if (string.IsNullOrWhiteSpace(nameTh) || string.IsNullOrWhiteSpace(nameEn))
        {
            throw new DomainException("Branch Thai and English names are required.");
        }

        var entity = new Branch
        {
            TenantId = tenantId,
            CompanyId = companyId,
            Code = code.Trim().ToUpperInvariant(),
            NameTh = nameTh.Trim(),
            NameEn = nameEn.Trim(),
            IsHq = isHq
        };

        if (id.HasValue)
        {
            entity.Id = id.Value;
        }

        return entity;
    }

    public void Update(string nameTh, string nameEn, bool isHq)
    {
        if (string.IsNullOrWhiteSpace(nameTh) || string.IsNullOrWhiteSpace(nameEn))
        {
            throw new DomainException("Branch Thai and English names are required.");
        }

        NameTh = nameTh.Trim();
        NameEn = nameEn.Trim();
        IsHq = isHq;
        Touch();
    }
}
