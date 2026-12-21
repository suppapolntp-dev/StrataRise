using StrataRise.Domain.Common;

namespace StrataRise.Domain.Entities.Platform;

public static class SaasInvoiceStatus
{
    public const string Issued = "ISSUED";
    public const string Paid = "PAID";
    public const string Overdue = "OVERDUE";
    public const string Void = "VOID";

    public static bool IsValid(string status)
    {
        return status is Issued or Paid or Overdue or Void;
    }
}

/// <summary>
/// Platform SaaS billing invoice for a tenant subscription period.
/// </summary>
public sealed class SaasInvoice : TenantScopedEntity
{
    public string InvoiceNumber { get; private set; } = string.Empty;
    public string PlanCode { get; private set; } = string.Empty;
    public DateOnly BillingPeriodStart { get; private set; }
    public DateOnly BillingPeriodEnd { get; private set; }
    public decimal Amount { get; private set; }
    public string CurrencyCode { get; private set; } = "THB";
    public string Status { get; private set; } = SaasInvoiceStatus.Issued;
    public DateTimeOffset DueDate { get; private set; }
    public DateTimeOffset? PaidAt { get; private set; }

    private SaasInvoice()
    {
    }

    public static SaasInvoice Create(
        Guid tenantId,
        string invoiceNumber,
        string planCode,
        DateOnly billingPeriodStart,
        DateOnly billingPeriodEnd,
        decimal amount,
        string currencyCode,
        DateTimeOffset dueDate)
    {
        if (tenantId == Guid.Empty)
        {
            throw new DomainException("TenantId is required.");
        }

        if (string.IsNullOrWhiteSpace(invoiceNumber))
        {
            throw new DomainException("Invoice number is required.");
        }

        if (string.IsNullOrWhiteSpace(planCode))
        {
            throw new DomainException("Plan code is required.");
        }

        if (billingPeriodEnd < billingPeriodStart)
        {
            throw new DomainException("Billing period end cannot be earlier than start date.");
        }

        if (amount < 0)
        {
            throw new DomainException("Invoice amount cannot be negative.");
        }

        if (string.IsNullOrWhiteSpace(currencyCode) || currencyCode.Trim().Length != 3)
        {
            throw new DomainException("Currency code must be a 3-letter ISO code.");
        }

        return new SaasInvoice
        {
            TenantId = tenantId,
            InvoiceNumber = invoiceNumber.Trim().ToUpperInvariant(),
            PlanCode = planCode.Trim().ToUpperInvariant(),
            BillingPeriodStart = billingPeriodStart,
            BillingPeriodEnd = billingPeriodEnd,
            Amount = decimal.Round(amount, 4, MidpointRounding.AwayFromZero),
            CurrencyCode = currencyCode.Trim().ToUpperInvariant(),
            Status = SaasInvoiceStatus.Issued,
            DueDate = dueDate
        };
    }

    public void MarkPaid(DateTimeOffset paidAt)
    {
        if (Status == SaasInvoiceStatus.Void)
        {
            throw new DomainException("Cannot pay a void invoice.");
        }

        if (Status == SaasInvoiceStatus.Paid)
        {
            return;
        }

        Status = SaasInvoiceStatus.Paid;
        PaidAt = paidAt;
        Touch();
    }
}
