using StrataRise.Application.Features.Hrm;
using StrataRise.Domain.Common;
using StrataRise.Domain.Entities.Hrm;
using Xunit;

namespace StrataRise.UnitTests;

public sealed class HrmKpiAndCalendarTests
{
    [Theory]
    [InlineData("OPEN", "2026-01-01", "2026-01-30", "2026-01-15", true)]
    [InlineData("OPEN", "2026-01-01", "2026-01-30", "2026-01-01", true)]
    [InlineData("OPEN", "2026-01-01", "2026-01-30", "2026-01-30", true)]
    [InlineData("OPEN", "2026-01-01", "2026-01-30", "2026-01-31", false)]
    [InlineData("OPEN", "2026-01-01", "2026-01-30", "2025-12-31", false)]
    [InlineData("DRAFT", "2026-01-01", "2026-01-30", "2026-01-15", false)]
    [InlineData("CLOSED", "2026-01-01", "2026-01-30", "2026-01-15", false)]
    public void IsKpiCycleWindowOpen_MatchesDateAndStatus(
        string status,
        string start,
        string end,
        string today,
        bool expected)
    {
        var open = HrmService.IsKpiCycleWindowOpen(
            status,
            DateOnly.Parse(start),
            DateOnly.Parse(end),
            DateOnly.Parse(today));

        Assert.Equal(expected, open);
    }

    [Fact]
    public void KpiCycle_ThrowsWhenEndDateBeforeStartDate()
    {
        Assert.Throws<DomainException>(() => HrmKpiCycle.Create(
            Guid.NewGuid(),
            "KPI-2026-Q1",
            "Q1 Review",
            "Annual cycle",
            new DateOnly(2026, 1, 30),
            new DateOnly(2026, 1, 1)));
    }

    [Fact]
    public void KpiCriterion_ValidatesWeightAndMaxScore()
    {
        Assert.Throws<DomainException>(() => HrmKpiCriterion.Create(
            Guid.NewGuid(), Guid.NewGuid(), "Quality", "", 101m, 5m, 1));
        Assert.Throws<DomainException>(() => HrmKpiCriterion.Create(
            Guid.NewGuid(), Guid.NewGuid(), "Quality", "", 20m, 0m, 1));
    }

    [Fact]
    public void KpiSubmission_ClampsScoreToCriterionRange()
    {
        var sub = HrmKpiSubmission.Create(
            Guid.NewGuid(),
            Guid.NewGuid(),
            Guid.NewGuid(),
            Guid.NewGuid(),
            "Evaluator",
            null,
            "Employee",
            "SELF",
            9.5m,
            5m,
            "Exceeded");

        Assert.Equal(5m, sub.Score);
    }

    [Fact]
    public void CalendarEvent_NormalizesVisibilityByScope()
    {
        var companyEvent = HrmCalendarEvent.Create(
            Guid.NewGuid(),
            "HOL-01",
            "New Year",
            HrmCalendarEventTypes.Holiday,
            HrmCalendarScopes.Company,
            "PRIVATE",
            null,
            "HR",
            "ALL",
            new DateOnly(2026, 1, 1),
            new DateOnly(2026, 1, 1));
        Assert.Equal(HrmCalendarVisibilities.Public, companyEvent.Visibility);

        var privatePersonal = HrmCalendarEvent.Create(
            Guid.NewGuid(),
            null,
            "Doctor",
            HrmCalendarEventTypes.Personal,
            HrmCalendarScopes.Personal,
            "PRIVATE",
            Guid.NewGuid(),
            "Guy",
            "ALL",
            new DateOnly(2026, 1, 10),
            new DateOnly(2026, 1, 10));
        Assert.Equal(HrmCalendarVisibilities.Private, privatePersonal.Visibility);
        Assert.False(HrmService.CanHrViewPersonalEvent(privatePersonal.Visibility));
        Assert.True(HrmService.CanHrViewPersonalEvent(HrmCalendarVisibilities.HrOnly));
        Assert.True(HrmService.CanHrViewPersonalEvent(HrmCalendarVisibilities.Team));
    }
}
