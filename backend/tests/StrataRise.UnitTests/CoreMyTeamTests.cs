using StrataRise.Application.Features.Core;
using StrataRise.Domain.Entities.Core;
using Xunit;

namespace StrataRise.UnitTests;

public sealed class CoreMyTeamTests
{
    private static readonly Guid TenantId = Guid.NewGuid();
    private static readonly Guid CompanyId = Guid.NewGuid();
    private static readonly Guid BranchId = Guid.NewGuid();

    [Fact]
    public void BuildMyTeam_ForTeamMember_ShowsDeptHeadDirectManagerAndOwnTeam_HidesSiblingTeam()
    {
        var ceo = MakeProfile("EMP-0001", "Executive", "CEO", Guid.NewGuid(), null);
        var deptHead = MakeProfile("EMP-0003", "Engineering", "VP of Engineering", Guid.NewGuid(), ceo.Id);

        var platformLead = MakeProfile("EMP-0008", "Engineering", "Platform Team Lead", Guid.NewGuid(), deptHead.Id);
        var wipadaUserId = Guid.NewGuid();
        var wipada = MakeProfile("EMP-0007", "Engineering", "Software Engineer", wipadaUserId, platformLead.Id);
        var pitiphat = MakeProfile("EMP-0006", "Engineering", "Full-Stack Engineer", Guid.NewGuid(), platformLead.Id);

        var mobileLead = MakeProfile("EMP-0009", "Engineering", "Mobile Team Lead", Guid.NewGuid(), deptHead.Id);
        var sarawut = MakeProfile("EMP-0010", "Engineering", "iOS Engineer", Guid.NewGuid(), mobileLead.Id);
        var pornpan = MakeProfile("EMP-0011", "Engineering", "Android Engineer", Guid.NewGuid(), mobileLead.Id);

        var result = CoreService.BuildMyTeam(
            [ceo, deptHead, platformLead, wipada, pitiphat, mobileLead, sarawut, pornpan],
            wipadaUserId);

        Assert.NotNull(result.Self);
        Assert.Equal("EMP-0007", result.Self.EmployeeCode);

        Assert.NotNull(result.DirectManager);
        Assert.Equal("EMP-0008", result.DirectManager.EmployeeCode);

        Assert.NotNull(result.DepartmentHead);
        Assert.Equal("EMP-0003", result.DepartmentHead.EmployeeCode);

        Assert.Single(result.Teammates);
        Assert.Equal("EMP-0006", result.Teammates[0].EmployeeCode);

        Assert.Empty(result.DirectReports);

        // Ensure sibling team (Mobile) is completely excluded from the response
        var allCodes = new HashSet<string>
        {
            result.Self.EmployeeCode,
            result.DirectManager.EmployeeCode,
            result.DepartmentHead.EmployeeCode,
        };
        foreach (var p in result.Teammates) allCodes.Add(p.EmployeeCode);
        foreach (var p in result.DirectReports) allCodes.Add(p.EmployeeCode);

        Assert.DoesNotContain("EMP-0009", allCodes);
        Assert.DoesNotContain("EMP-0010", allCodes);
        Assert.DoesNotContain("EMP-0011", allCodes);
    }

    [Fact]
    public void BuildMyTeam_ForTeamLead_ShowsDeptHeadAndOwnDirectReports_HidesSiblingTeam()
    {
        var ceo = MakeProfile("EMP-0001", "Executive", "CEO", Guid.NewGuid(), null);
        var deptHead = MakeProfile("EMP-0003", "Engineering", "VP of Engineering", Guid.NewGuid(), ceo.Id);

        var platformLeadUserId = Guid.NewGuid();
        var platformLead = MakeProfile("EMP-0008", "Engineering", "Platform Team Lead", platformLeadUserId, deptHead.Id);
        var wipada = MakeProfile("EMP-0007", "Engineering", "Software Engineer", Guid.NewGuid(), platformLead.Id);

        var mobileLead = MakeProfile("EMP-0009", "Engineering", "Mobile Team Lead", Guid.NewGuid(), deptHead.Id);
        var sarawut = MakeProfile("EMP-0010", "Engineering", "iOS Engineer", Guid.NewGuid(), mobileLead.Id);

        var result = CoreService.BuildMyTeam(
            [ceo, deptHead, platformLead, wipada, mobileLead, sarawut],
            platformLeadUserId);

        Assert.Equal("EMP-0003", result.DepartmentHead?.EmployeeCode);
        Assert.Equal("EMP-0003", result.DirectManager?.EmployeeCode);
        Assert.Empty(result.Teammates);
        Assert.Single(result.DirectReports);
        Assert.Equal("EMP-0007", result.DirectReports[0].EmployeeCode);
    }

    private static EmployeeProfile MakeProfile(
        string code,
        string dept,
        string title,
        Guid userId,
        Guid? managerProfileId) =>
        EmployeeProfile.Create(
            TenantId, CompanyId, BranchId, userId, managerProfileId,
            code, code, code, $"{code.ToLowerInvariant()}@stratarise.local", "080-000-0000",
            dept, title, "HQ Bangkok", new DateOnly(2024, 1, 1));
}
