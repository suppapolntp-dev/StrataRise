using StrataRise.Domain.Common;
using StrataRise.Domain.Entities.Tenancy;

namespace StrataRise.UnitTests;

public class Slice0DomainTests
{
    [Fact]
    public void Tenant_Create_ShouldNormalizeSlugAndPlanCode()
    {
        var tenant = Tenant.Create(
            slug: "  StrataRise-Demo ",
            name: "StrataRise Demo",
            planCode: "enterprise",
            maxEmployees: 100,
            maxStorageMb: 2048);

        Assert.Equal("stratarise-demo", tenant.Slug);
        Assert.Equal("ENTERPRISE", tenant.PlanCode);
        Assert.Equal(TenantStatus.Active, tenant.Status);
    }

    [Fact]
    public void Tenant_Create_WithInvalidStatus_ShouldThrowDomainException()
    {
        Assert.Throws<DomainException>(() =>
            Tenant.Create("demo", "Demo", "STARTER", 10, 512, "UNKNOWN_STATUS"));
    }

    [Fact]
    public void BaseEntity_SoftDelete_ShouldSetIsDeletedAndDeletedAt()
    {
        var tenant = Tenant.Create("demo", "Demo", "STARTER", 10, 512);
        Assert.False(tenant.IsDeleted);
        Assert.Null(tenant.DeletedAt);

        tenant.SoftDelete();

        Assert.True(tenant.IsDeleted);
        Assert.NotNull(tenant.DeletedAt);
    }

    [Fact]
    public void Company_Create_WithEmptyTenantId_ShouldThrowDomainException()
    {
        Assert.Throws<DomainException>(() =>
            Company.Create(Guid.Empty, "HQ", "บริษัท", "Company"));
    }
}
