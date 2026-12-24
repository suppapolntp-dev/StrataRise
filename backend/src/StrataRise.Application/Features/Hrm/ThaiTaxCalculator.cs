namespace StrataRise.Application.Features.Hrm;

/// <summary>
/// Pure Thai Personal Income Tax (ภ.ง.ด.1) monthly withholding calculator using official 0%–35% progressive brackets.
/// Deducts 50% standard expense (capped at 100,000 THB/yr), 60,000 THB personal allowance, annual SSO, and annual PVD.
/// </summary>
public static class ThaiTaxCalculator
{
    public static decimal CalculateMonthlyWithholdingTax(
        decimal monthlyGross,
        decimal monthlySso,
        decimal monthlyPvd,
        decimal annualExtraAllowance = 0m)
    {
        if (monthlyGross <= 0m)
        {
            return 0m;
        }

        var annualIncome = monthlyGross * 12m;
        var standardExpense = Math.Min(100_000m, annualIncome * 0.5m);
        var personalAllowance = 60_000m;
        var annualSso = Math.Min(9_000m, monthlySso * 12m);
        var annualPvd = Math.Min(500_000m, monthlyPvd * 12m);

        var taxableIncome = annualIncome - standardExpense - personalAllowance - annualSso - annualPvd - Math.Max(0m, annualExtraAllowance);
        if (taxableIncome <= 150_000m)
        {
            return 0m;
        }

        decimal annualTax = 0m;
        annualTax += Bracket(taxableIncome, 150_000m, 300_000m, 0.05m);
        annualTax += Bracket(taxableIncome, 300_000m, 500_000m, 0.10m);
        annualTax += Bracket(taxableIncome, 500_000m, 750_000m, 0.15m);
        annualTax += Bracket(taxableIncome, 750_000m, 1_000_000m, 0.20m);
        annualTax += Bracket(taxableIncome, 1_000_000m, 2_000_000m, 0.25m);
        annualTax += Bracket(taxableIncome, 2_000_000m, 5_000_000m, 0.30m);
        annualTax += Bracket(taxableIncome, 5_000_000m, decimal.MaxValue, 0.35m);

        return Math.Round(annualTax / 12m, 2);
    }

    private static decimal Bracket(decimal income, decimal minExclusive, decimal maxInclusive, decimal rate)
    {
        if (income <= minExclusive)
        {
            return 0m;
        }

        var upper = Math.Min(income, maxInclusive);
        return (upper - minExclusive) * rate;
    }

    /// <summary>
    /// Computes capped annual extra personal tax allowances (ภ.ง.ด.90/91 / ล.ย.01):
    /// Spouse (60k), Children (30k each), Life Insurance (100k cap), RMF/SSF (500k cap), Home Loan Interest (100k cap).
    /// </summary>
    public static decimal CalculateAnnualExtraAllowances(
        bool hasSpouseAllowance,
        int childCount,
        decimal lifeInsurance,
        decimal rmfSsfAmount,
        decimal homeLoanInterest)
    {
        var spouse = hasSpouseAllowance ? 60_000m : 0m;
        var children = Math.Max(0, childCount) * 30_000m;
        var insurance = Math.Clamp(lifeInsurance, 0m, 100_000m);
        var rmfSsf = Math.Clamp(rmfSsfAmount, 0m, 500_000m);
        var homeLoan = Math.Clamp(homeLoanInterest, 0m, 100_000m);
        return spouse + children + insurance + rmfSsf + homeLoan;
    }
}
