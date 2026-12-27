using StrataRise.Domain.Common;

namespace StrataRise.Domain.Entities.Core;

public static class ServiceCategories
{
    public const string It = "IT";
    public const string Facility = "FACILITY";
    public const string Room = "ROOM";
    public const string Vehicle = "VEHICLE";
    public const string Welfare = "WELFARE";
}

public static class ServiceStatuses
{
    public const string Open = "OPEN";
    public const string InProgress = "IN_PROGRESS";
    public const string WaitingApproval = "WAITING_APPROVAL";
    public const string Resolved = "RESOLVED";
    public const string Closed = "CLOSED";
    public const string Rejected = "REJECTED";
}

public static class ExpenseCategories
{
    public const string Medical = "MEDICAL";
    public const string Travel = "TRAVEL";
    public const string Meal = "MEAL";
    public const string ClientMeal = "CLIENT_MEAL";
    public const string ClientDrink = "CLIENT_DRINK";
    public const string Gift = "GIFT";
    public const string Event = "EVENT";
    public const string Training = "TRAINING";
    public const string Equipment = "EQUIPMENT";
    public const string Other = "OTHER";
}

public static class ExpenseStatuses
{
    public const string Pending = "PENDING";
    public const string Approved = "APPROVED";
    public const string Rejected = "REJECTED";
    public const string Reimbursed = "REIMBURSED";
}

public static class VaultCategories
{
    public const string Policy = "POLICY";
    public const string Contract = "CONTRACT";
    public const string Payslip = "PAYSLIP";
    public const string Announcement = "ANNOUNCEMENT";
    public const string Memo = "MEMO";
}

public sealed class ApprovalDelegation : TenantScopedEntity
{
    private ApprovalDelegation() { }

    public Guid DelegatorUserId { get; private set; }
    public Guid DelegateUserId { get; private set; }
    public DateOnly StartDate { get; private set; }
    public DateOnly EndDate { get; private set; }
    public string ModuleScope { get; private set; } = "ALL";
    public string Reason { get; private set; } = string.Empty;
    public bool IsActive { get; private set; } = true;

    public static ApprovalDelegation Create(
        Guid tenantId,
        Guid delegatorUserId,
        Guid delegateUserId,
        DateOnly startDate,
        DateOnly endDate,
        string moduleScope,
        string reason)
    {
        if (delegatorUserId == delegateUserId)
        {
            throw new DomainException("Cannot delegate approval authority to yourself.");
        }

        if (endDate < startDate)
        {
            throw new DomainException("Delegation end date cannot be earlier than start date.");
        }

        return new ApprovalDelegation
        {
            Id = Guid.NewGuid(),
            TenantId = tenantId,
            DelegatorUserId = delegatorUserId,
            DelegateUserId = delegateUserId,
            StartDate = startDate,
            EndDate = endDate,
            ModuleScope = moduleScope.Trim().ToUpperInvariant(),
            Reason = reason.Trim(),
            IsActive = true,
            CreatedAt = DateTimeOffset.UtcNow
        };
    }

    public void Deactivate()
    {
        IsActive = false;
        UpdatedAt = DateTimeOffset.UtcNow;
    }
}

public sealed class ServiceResourceItem : TenantScopedEntity
{
    private ServiceResourceItem() { }

    public string Category { get; private set; } = ServiceCategories.It;
    public string Code { get; private set; } = string.Empty;
    public string Name { get; private set; } = string.Empty;
    public string Description { get; private set; } = string.Empty;
    public int QuantityTotal { get; private set; } = 1;
    public bool IsActive { get; private set; } = true;

    public static ServiceResourceItem Create(
        Guid tenantId,
        string category,
        string code,
        string name,
        string? description,
        int quantityTotal)
    {
        if (string.IsNullOrWhiteSpace(code) || string.IsNullOrWhiteSpace(name))
        {
            throw new DomainException("Resource code and name are required.");
        }

        if (quantityTotal < 1)
        {
            throw new DomainException("Quantity must be at least 1.");
        }

        return new ServiceResourceItem
        {
            Id = Guid.NewGuid(),
            TenantId = tenantId,
            Category = string.IsNullOrWhiteSpace(category) ? ServiceCategories.It : category.Trim().ToUpperInvariant(),
            Code = code.Trim().ToUpperInvariant(),
            Name = name.Trim(),
            Description = description?.Trim() ?? string.Empty,
            QuantityTotal = quantityTotal,
            IsActive = true,
            CreatedAt = DateTimeOffset.UtcNow
        };
    }

    public void ToggleActive()
    {
        IsActive = !IsActive;
        UpdatedAt = DateTimeOffset.UtcNow;
    }
}

public sealed class ServiceRequest : TenantScopedEntity
{
    private ServiceRequest() { }

    public string RequestNumber { get; private set; } = string.Empty;
    public Guid RequesterUserId { get; private set; }
    public string Category { get; private set; } = ServiceCategories.It;
    public string Title { get; private set; } = string.Empty;
    public string Description { get; private set; } = string.Empty;
    public string Priority { get; private set; } = "NORMAL";
    public string Status { get; private set; } = ServiceStatuses.Open;
    public DateOnly? NeededDate { get; private set; }
    public Guid? ApproverUserId { get; private set; }
    public DateTimeOffset? ReviewedAt { get; private set; }
    public string? ReviewComment { get; private set; }

    public static ServiceRequest Create(
        Guid tenantId,
        string requestNumber,
        Guid requesterUserId,
        string category,
        string title,
        string description,
        string priority,
        DateOnly? neededDate,
        string status = ServiceStatuses.WaitingApproval)
    {
        return new ServiceRequest
        {
            Id = Guid.NewGuid(),
            TenantId = tenantId,
            RequestNumber = requestNumber.Trim(),
            RequesterUserId = requesterUserId,
            Category = category.Trim().ToUpperInvariant(),
            Title = title.Trim(),
            Description = description.Trim(),
            Priority = priority.Trim().ToUpperInvariant(),
            Status = status,
            NeededDate = neededDate,
            CreatedAt = DateTimeOffset.UtcNow
        };
    }

    public void Review(bool approve, Guid approverUserId, string? comment)
    {
        if (Status != ServiceStatuses.WaitingApproval && Status != ServiceStatuses.Open)
        {
            throw new DomainException("This service request cannot be reviewed in its current status.");
        }

        Status = approve ? ServiceStatuses.InProgress : ServiceStatuses.Rejected;
        ApproverUserId = approverUserId;
        ReviewedAt = DateTimeOffset.UtcNow;
        ReviewComment = string.IsNullOrWhiteSpace(comment) ? null : comment.Trim();
        UpdatedAt = DateTimeOffset.UtcNow;
    }
}

public sealed class ExpenseClaim : TenantScopedEntity
{
    private ExpenseClaim() { }

    public string ClaimNumber { get; private set; } = string.Empty;
    public Guid UserId { get; private set; }
    public string Category { get; private set; } = ExpenseCategories.Medical;
    public string Title { get; private set; } = string.Empty;
    public DateOnly ExpenseDate { get; private set; }
    public decimal Amount { get; private set; }
    public string CurrencyCode { get; private set; } = "THB";
    public string? ReceiptFileName { get; private set; }
    public long? ReceiptSizeBytes { get; private set; }
    public string? Note { get; private set; }
    public string Status { get; private set; } = ExpenseStatuses.Pending;
    public Guid? ApproverUserId { get; private set; }
    public DateTimeOffset? ReviewedAt { get; private set; }
    public string? ReviewComment { get; private set; }
    public Guid? PartnerId { get; private set; }
    public Guid? DealId { get; private set; }
    public string? Venue { get; private set; }
    public string? Attendees { get; private set; }

    public static ExpenseClaim Create(
        Guid tenantId,
        string claimNumber,
        Guid userId,
        string category,
        string title,
        DateOnly expenseDate,
        decimal amount,
        string? receiptFileName = null,
        long? receiptSizeBytes = null,
        string? note = null,
        string status = ExpenseStatuses.Pending,
        Guid? partnerId = null,
        Guid? dealId = null,
        string? venue = null,
        string? attendees = null)
    {
        if (amount <= 0)
        {
            throw new DomainException("Expense claim amount must be greater than zero.");
        }

        return new ExpenseClaim
        {
            Id = Guid.NewGuid(),
            TenantId = tenantId,
            ClaimNumber = claimNumber.Trim(),
            UserId = userId,
            Category = category.Trim().ToUpperInvariant(),
            Title = title.Trim(),
            ExpenseDate = expenseDate,
            Amount = decimal.Round(amount, 2),
            CurrencyCode = "THB",
            ReceiptFileName = string.IsNullOrWhiteSpace(receiptFileName) ? null : receiptFileName.Trim(),
            ReceiptSizeBytes = receiptSizeBytes,
            Note = string.IsNullOrWhiteSpace(note) ? null : note.Trim(),
            Status = status,
            PartnerId = partnerId,
            DealId = dealId,
            Venue = string.IsNullOrWhiteSpace(venue) ? null : venue.Trim(),
            Attendees = string.IsNullOrWhiteSpace(attendees) ? null : attendees.Trim(),
            CreatedAt = DateTimeOffset.UtcNow
        };
    }

    public void Review(bool approve, Guid approverUserId, string? comment)
    {
        if (Status != ExpenseStatuses.Pending)
        {
            throw new DomainException("This expense claim has already been reviewed.");
        }

        Status = approve ? ExpenseStatuses.Approved : ExpenseStatuses.Rejected;
        ApproverUserId = approverUserId;
        ReviewedAt = DateTimeOffset.UtcNow;
        ReviewComment = string.IsNullOrWhiteSpace(comment) ? null : comment.Trim();
        UpdatedAt = DateTimeOffset.UtcNow;
    }
}

public sealed class VaultDocument : TenantScopedEntity
{
    private VaultDocument() { }

    public string DocCode { get; private set; } = string.Empty;
    public string Title { get; private set; } = string.Empty;
    public string Category { get; private set; } = VaultCategories.Policy;
    public string Version { get; private set; } = "1.0";
    public string ContentSummary { get; private set; } = string.Empty;
    public string FileName { get; private set; } = string.Empty;
    public bool RequiresAck { get; private set; } = true;
    public DateTimeOffset PublishedAt { get; private set; }
    public string PublishedByName { get; private set; } = string.Empty;
    public bool IsActive { get; private set; } = true;

    public static VaultDocument Create(
        Guid tenantId,
        string docCode,
        string title,
        string category,
        string version,
        string contentSummary,
        string fileName,
        bool requiresAck,
        DateTimeOffset publishedAt,
        string publishedByName)
    {
        return new VaultDocument
        {
            Id = Guid.NewGuid(),
            TenantId = tenantId,
            DocCode = docCode.Trim(),
            Title = title.Trim(),
            Category = category.Trim().ToUpperInvariant(),
            Version = version.Trim(),
            ContentSummary = contentSummary.Trim(),
            FileName = fileName.Trim(),
            RequiresAck = requiresAck,
            PublishedAt = publishedAt,
            PublishedByName = publishedByName.Trim(),
            IsActive = true,
            CreatedAt = DateTimeOffset.UtcNow
        };
    }
}

public sealed class VaultDocumentAck : TenantScopedEntity
{
    private VaultDocumentAck() { }

    public Guid DocumentId { get; private set; }
    public Guid UserId { get; private set; }
    public DateTimeOffset AcknowledgedAt { get; private set; }
    public string IpAddress { get; private set; } = string.Empty;

    public static VaultDocumentAck Create(
        Guid tenantId,
        Guid documentId,
        Guid userId,
        string? ipAddress)
    {
        return new VaultDocumentAck
        {
            Id = Guid.NewGuid(),
            TenantId = tenantId,
            DocumentId = documentId,
            UserId = userId,
            AcknowledgedAt = DateTimeOffset.UtcNow,
            IpAddress = string.IsNullOrWhiteSpace(ipAddress) ? "unknown" : ipAddress.Trim(),
            CreatedAt = DateTimeOffset.UtcNow
        };
    }
}
