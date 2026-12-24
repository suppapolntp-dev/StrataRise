using StrataRise.Application.Features.Hrm;

namespace StrataRise.UnitTests;

public sealed class ThaiTaxCalculatorTests
{
    [Fact]
    public void MonthlyGross25000_IsTaxExempt()
    {
        var tax = ThaiTaxCalculator.CalculateMonthlyWithholdingTax(25_000m, 750m, 1_250m);
        Assert.Equal(0m, tax);
    }

    [Fact]
    public void MonthlyGross50000_ComputesProgressiveBracketWithholding()
    {
        // Annual 600,000 - Expense 100,000 - Personal 60,000 - SSO 9,000 - PVD 30,000 = 401,000 taxable
        // 150k..300k @ 5% = 7,500; 300k..401k @ 10% = 10,100; total = 17,600 / 12 = 1,466.67
        var tax = ThaiTaxCalculator.CalculateMonthlyWithholdingTax(50_000m, 750m, 2_500m);
        Assert.Equal(1_466.67m, tax);
    }

    [Fact]
    public void ZeroGross_ReturnsZero()
    {
        Assert.Equal(0m, ThaiTaxCalculator.CalculateMonthlyWithholdingTax(0m, 0m, 0m));
    }

    [Fact]
    public void ExtraAllowances_AreCappedProperly()
    {
        var extra = ThaiTaxCalculator.CalculateAnnualExtraAllowances(
            hasSpouseAllowance: true,
            childCount: 2,
            lifeInsurance: 150_000m,
            rmfSsfAmount: 600_000m,
            homeLoanInterest: 120_000m);

        // 60k spouse + 60k (2*30k) + 100k life cap + 500k RMF/SSF cap + 100k home loan cap = 820,000
        Assert.Equal(820_000m, extra);
    }

    [Fact]
    public void MonthlyGross50000_WithSpouseAndLifeInsurance_ReducesWithholding()
    {
        var baseTax = ThaiTaxCalculator.CalculateMonthlyWithholdingTax(50_000m, 750m, 2_500m, 0m);
        var extra = ThaiTaxCalculator.CalculateAnnualExtraAllowances(true, 1, 50_000m, 0m, 0m); // 140,000
        var reducedTax = ThaiTaxCalculator.CalculateMonthlyWithholdingTax(50_000m, 750m, 2_500m, extra);
        Assert.True(reducedTax < baseTax);
    }
}
