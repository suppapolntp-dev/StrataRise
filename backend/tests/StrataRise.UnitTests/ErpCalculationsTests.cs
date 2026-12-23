using StrataRise.Application.Features.Erp;
using Xunit;

namespace StrataRise.UnitTests;

public sealed class ErpCalculationsTests
{
    [Fact]
    public void CalculateThaiVat_Computes7Percent()
    {
        Assert.Equal(700m, ErpService.CalculateThaiVat(10000m));
    }

    [Fact]
    public void CalculateWht_ComputesCustomRate()
    {
        Assert.Equal(2880m, ErpService.CalculateWht(96000m, 3m));
    }

    [Theory]
    [InlineData(100000, 50000, 85, "OK")]
    [InlineData(100000, 86000, 85, "WARNING")]
    [InlineData(100000, 100000, 85, "EXCEEDED")]
    public void EvaluateBudgetStatus_ReturnsExpectedThresholdState(decimal alloc, decimal spent, int threshold, string expected)
    {
        Assert.Equal(expected, ErpService.EvaluateBudgetStatus(alloc, spent, threshold));
    }
}
