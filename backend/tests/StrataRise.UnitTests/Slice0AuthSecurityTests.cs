using StrataRise.Domain.Common;
using StrataRise.Domain.Entities.Identity;
using StrataRise.Domain.Entities.Platform;
using StrataRise.Domain.Entities.Tenancy;

namespace StrataRise.UnitTests;

public class Slice0AuthSecurityTests
{
    [Fact]
    public void UserSession_SwitchContext_And_Revoke_ShouldMutateState()
    {
        var session = UserSession.Create(
            Guid.NewGuid(),
            Guid.NewGuid(),
            null,
            null,
            "sid-hash",
            "csrf-hash",
            DateTimeOffset.UtcNow.AddHours(2));

        var companyId = Guid.NewGuid();
        var branchId = Guid.NewGuid();
        session.SwitchContext(companyId, branchId);

        Assert.Equal(companyId, session.ActiveCompanyId);
        Assert.Equal(branchId, session.ActiveBranchId);
        Assert.False(session.IsRevoked);

        session.Revoke();
        Assert.True(session.IsRevoked);
    }

    [Fact]
    public void UserSession_ExtendExpiration_WithPastTime_ShouldThrowDomainException()
    {
        var session = UserSession.Create(
            Guid.NewGuid(),
            null,
            null,
            null,
            "sid-hash",
            "csrf-hash",
            DateTimeOffset.UtcNow.AddHours(1));

        Assert.Throws<DomainException>(() =>
            session.ExtendExpiration(DateTimeOffset.UtcNow.AddMinutes(-5)));
    }

    [Fact]
    public void SystemConfig_UpdateValue_ShouldIncrementVersion()
    {
        var config = SystemConfig.Create(
            Guid.NewGuid(),
            null,
            "auth.session_timeout_minutes",
            "{\"minutes\":480}",
            DateTimeOffset.UtcNow);

        config.UpdateValue("{\"minutes\":240}");

        Assert.Equal("{\"minutes\":240}", config.ConfigValue);
        Assert.Equal(2, config.Version);
    }

    [Fact]
    public void TenantModuleEntitlement_SetEnabled_ShouldUpdateStatus()
    {
        var entitlement = TenantModuleEntitlement.Create(
            Guid.NewGuid(),
            "hr-payroll",
            true,
            DateTimeOffset.UtcNow);

        entitlement.SetEnabled(false);
        Assert.False(entitlement.IsEnabled);
    }
}
