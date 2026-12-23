using StrataRise.Application.Features.Hrm;
using Xunit;

namespace StrataRise.UnitTests;

public sealed class HrmPayrollCalculationTests
{
    [Fact]
    public void CalculatePayrollTotals_CapsSocialSecurityAt750PerEmployee()
    {
        var result = HrmService.CalculatePayrollTotals(
            employeeCount: 4,
            averageBaseSalary: 50000m,
            activeLoanMonthlyDeductions: 5000m);

        Assert.Equal(4, result.EmployeeCount);
        Assert.Equal(200000m, result.GrossTotal);
        Assert.Equal(3000m, result.SocialSecurityTotal); // 750 * 4
        Assert.Equal(10000m, result.PvdTotal);           // 5% of 200,000
        Assert.Equal(8000m, result.TaxPnd1Total);        // 4% of 200,000
        Assert.Equal(5000m, result.LoanDeductionTotal);
        Assert.Equal(174000m, result.NetTotal);
    }

    [Fact]
    public void CalculatePayrollTotals_Uses5PercentSsoBelowCap()
    {
        var result = HrmService.CalculatePayrollTotals(
            employeeCount: 2,
            averageBaseSalary: 10000m,
            activeLoanMonthlyDeductions: 0m);

        Assert.Equal(20000m, result.GrossTotal);
        Assert.Equal(1000m, result.SocialSecurityTotal); // 500 * 2
        Assert.Equal(1000m, result.PvdTotal);
        Assert.Equal(800m, result.TaxPnd1Total);
        Assert.Equal(17200m, result.NetTotal);
    }
}
