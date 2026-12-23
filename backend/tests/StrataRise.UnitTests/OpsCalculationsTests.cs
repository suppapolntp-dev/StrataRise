using StrataRise.Application.Features.Ops;
using Xunit;

namespace StrataRise.UnitTests;

public sealed class OpsCalculationsTests
{
    [Fact]
    public void CalculateCashRunwayMonths_HandlesPositiveAndZeroBurn()
    {
        Assert.Equal(6.0m, OpsService.CalculateCashRunwayMonths(600000m, 100000m));
        Assert.Equal(0m, OpsService.CalculateCashRunwayMonths(600000m, 0m));
    }

    [Fact]
    public void CalculatePayrollToRevenuePercent_ComputesRatio()
    {
        Assert.Equal(25.0m, OpsService.CalculatePayrollToRevenuePercent(250000m, 1000000m));
    }

    [Fact]
    public void CalculateMarketingRoiPercent_ComputesReturn()
    {
        Assert.Equal(300.0m, OpsService.CalculateMarketingRoiPercent(400000m, 100000m));
    }
}
