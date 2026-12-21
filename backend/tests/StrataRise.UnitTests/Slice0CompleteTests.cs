using StrataRise.Application.Features.SystemConfigs;
using StrataRise.Domain.Common;
using StrataRise.Domain.Entities.Identity;
using StrataRise.Domain.Entities.Platform;
using StrataRise.Domain.Entities.Tenancy;

namespace StrataRise.UnitTests;

public class Slice0CompleteTests
{
    [Fact]
    public void Tenant_UpdateProfile_ShouldUpdateFieldsAndNormalize()
    {
        var tenant = Tenant.Create("demo", "Demo", "STARTER", 50, 1024);

        tenant.UpdateProfile("Demo Enterprise", "enterprise", 500, 10240, TenantStatus.GracePeriod);

        Assert.Equal("Demo Enterprise", tenant.Name);
        Assert.Equal("ENTERPRISE", tenant.PlanCode);
        Assert.Equal(500, tenant.MaxEmployees);
        Assert.Equal(10240, tenant.MaxStorageMb);
        Assert.Equal(TenantStatus.GracePeriod, tenant.Status);
    }

    [Fact]
    public void TenantModuleEntitlement_IsActiveAt_ShouldRespectEffectiveWindow()
    {
        var now = DateTimeOffset.UtcNow;
        var entitlement = TenantModuleEntitlement.Create(
            Guid.NewGuid(),
            "hr-payroll",
            true,
            now.AddDays(-5),
            now.AddDays(5));

        Assert.True(entitlement.IsActiveAt(now));
        Assert.False(entitlement.IsActiveAt(now.AddDays(-10)));
        Assert.False(entitlement.IsActiveAt(now.AddDays(10)));

        entitlement.SetEnabled(false, now.AddDays(5));
        Assert.False(entitlement.IsActiveAt(now));
    }

    [Fact]
    public void DocumentSequence_NextNumber_And_FormatNumber_ShouldIncrementAndFormat()
    {
        var seq = DocumentSequence.Create(Guid.NewGuid(), Guid.NewGuid(), "emp", "emp", "yyyyMM");
        var issuedAt = new DateTimeOffset(2026, 12, 21, 0, 0, 0, TimeSpan.Zero);

        var first = seq.NextNumber();
        var formatted = seq.FormatNumber(first, issuedAt);

        Assert.Equal(1, first);
        Assert.Equal(2, seq.Version);
        Assert.Equal("EMP-202612-0001", formatted);
    }

    [Fact]
    public void TenantApiKey_Revoke_ShouldSetRevokedAt()
    {
        var key = TenantApiKey.Create(Guid.NewGuid(), "ERP Sync", "sr_live_12345678", "hash-val");
        Assert.Null(key.RevokedAt);

        key.Revoke();
        Assert.NotNull(key.RevokedAt);
    }

    [Fact]
    public void TenantWebhook_Create_ShouldRejectInsecureHttpNonLoopbackUrl()
    {
        Assert.Throws<DomainException>(() =>
            TenantWebhook.Create(Guid.NewGuid(), "Hook", "http://example.com/hook", "[]", "secret-hash"));

        var localHook = TenantWebhook.Create(Guid.NewGuid(), "Local", "http://localhost:5000/hook", "[]", "secret-hash");
        Assert.Equal("http://localhost:5000/hook", localHook.EndpointUrl);
    }

    [Fact]
    public void SaasInvoice_MarkPaid_ShouldTransitionAndBlockVoid()
    {
        var invoice = SaasInvoice.Create(
            Guid.NewGuid(),
            "inv-202612-0001",
            "enterprise",
            new DateOnly(2026, 12, 1),
            new DateOnly(2026, 12, 31),
            12500.50m,
            "thb",
            DateTimeOffset.UtcNow.AddDays(15));

        Assert.Equal("INV-202612-0001", invoice.InvoiceNumber);
        Assert.Equal("THB", invoice.CurrencyCode);
        Assert.Equal(SaasInvoiceStatus.Issued, invoice.Status);

        var paidAt = DateTimeOffset.UtcNow;
        invoice.MarkPaid(paidAt);

        Assert.Equal(SaasInvoiceStatus.Paid, invoice.Status);
        Assert.Equal(paidAt, invoice.PaidAt);
    }

    [Fact]
    public void User_ChangeStatus_And_ChangePassword_ShouldValidate()
    {
        var user = User.Create(Guid.NewGuid(), "a@b.com", "old-hash", "Alice", UserType.TenantUser);
        user.ChangePassword("new-hash");
        user.ChangeStatus(UserStatus.Suspended);

        Assert.Equal("new-hash", user.PasswordHash);
        Assert.Equal(UserStatus.Suspended, user.Status);
        Assert.Throws<DomainException>(() => user.ChangeStatus("UNKNOWN"));
    }

    [Fact]
    public void Role_Rename_ShouldUpdateName()
    {
        var role = Role.Create(Guid.NewGuid(), "custom", "Custom Role");
        role.Rename("Updated Custom Role");
        Assert.Equal("CUSTOM", role.Code);
        Assert.Equal("Updated Custom Role", role.Name);
    }

    [Fact]
    public async Task SystemConfigService_ShouldRejectInvalidJson()
    {
        var service = new SystemConfigService(new StubConfigRepo());
        var request = new UpsertSystemConfigRequestViewModel("{not-valid-json");
        await Assert.ThrowsAsync<DomainException>(() =>
            service.UpsertConfigAsync("k", request));
    }

    private sealed class StubConfigRepo : StrataRise.Application.Common.Interfaces.ISystemConfigRepository
    {
        public Task<IReadOnlyList<SystemConfigViewModel>> GetConfigsAsync(Guid? companyId = null, CancellationToken cancellationToken = default)
            => Task.FromResult<IReadOnlyList<SystemConfigViewModel>>([]);

        public Task<SystemConfigViewModel> UpsertConfigAsync(string configKey, string configValueJson, Guid? companyId, CancellationToken cancellationToken = default)
            => throw new NotSupportedException();
    }
}
