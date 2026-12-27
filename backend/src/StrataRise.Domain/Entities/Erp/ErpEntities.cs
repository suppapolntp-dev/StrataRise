using StrataRise.Domain.Common;

namespace StrataRise.Domain.Entities.Erp;

public sealed class ErpBusinessPartner : TenantScopedEntity
{
    private ErpBusinessPartner() { }

    public string PartnerCode { get; private set; } = string.Empty;
    public string Name { get; private set; } = string.Empty;
    public string TaxId { get; private set; } = string.Empty;
    public bool IsCustomer { get; private set; }
    public bool IsVendor { get; private set; }
    public decimal CreditLimit { get; private set; }
    public decimal ScorecardRating { get; private set; }
    public int PaymentTermsDays { get; private set; }
    public string Status { get; private set; } = "ACTIVE";
    public string EntityType { get; private set; } = "COMPANY";
    public string? Phone { get; private set; }
    public string? Email { get; private set; }
    public string? Website { get; private set; }
    public string? Address { get; private set; }
    public string? Province { get; private set; }
    public string? Industry { get; private set; }
    public string? Source { get; private set; }
    public string? OwnerName { get; private set; }
    public string? Tags { get; private set; }
    public string? Notes { get; private set; }

    public static ErpBusinessPartner Create(
        Guid tenantId, string partnerCode, string name, string taxId,
        bool isCustomer, bool isVendor, decimal creditLimit,
        decimal scorecardRating, int paymentTermsDays, string status = "ACTIVE",
        string? entityType = null, string? phone = null, string? email = null,
        string? website = null, string? address = null, string? province = null,
        string? industry = null, string? source = null, string? ownerName = null,
        string? tags = null, string? notes = null)
    {
        return new ErpBusinessPartner
        {
            Id = Guid.NewGuid(),
            TenantId = tenantId,
            PartnerCode = partnerCode.Trim().ToUpperInvariant(),
            Name = name.Trim(),
            TaxId = taxId.Trim(),
            IsCustomer = isCustomer,
            IsVendor = isVendor,
            CreditLimit = Math.Max(0, creditLimit),
            ScorecardRating = Math.Clamp(scorecardRating, 0m, 5m),
            PaymentTermsDays = Math.Max(0, paymentTermsDays),
            Status = status.Trim().ToUpperInvariant(),
            EntityType = NormalizeEntityType(entityType),
            Phone = TrimOrNull(phone),
            Email = TrimOrNull(email),
            Website = TrimOrNull(website),
            Address = TrimOrNull(address),
            Province = TrimOrNull(province),
            Industry = TrimOrNull(industry),
            Source = TrimOrNull(source),
            OwnerName = TrimOrNull(ownerName),
            Tags = TrimOrNull(tags),
            Notes = TrimOrNull(notes),
            CreatedAt = DateTimeOffset.UtcNow
        };
    }

    public void Update(
        string name, string taxId, bool isCustomer, bool isVendor,
        decimal creditLimit, decimal scorecardRating, int paymentTermsDays, string status,
        string? entityType = null, string? phone = null, string? email = null,
        string? website = null, string? address = null, string? province = null,
        string? industry = null, string? source = null, string? ownerName = null,
        string? tags = null, string? notes = null)
    {
        Name = name.Trim();
        TaxId = taxId.Trim();
        IsCustomer = isCustomer;
        IsVendor = isVendor;
        CreditLimit = Math.Max(0m, creditLimit);
        ScorecardRating = Math.Clamp(scorecardRating, 0m, 5m);
        PaymentTermsDays = Math.Max(0, paymentTermsDays);
        Status = status.Trim().ToUpperInvariant();
        if (entityType is not null) EntityType = NormalizeEntityType(entityType);
        if (phone is not null) Phone = TrimOrNull(phone);
        if (email is not null) Email = TrimOrNull(email);
        if (website is not null) Website = TrimOrNull(website);
        if (address is not null) Address = TrimOrNull(address);
        if (province is not null) Province = TrimOrNull(province);
        if (industry is not null) Industry = TrimOrNull(industry);
        if (source is not null) Source = TrimOrNull(source);
        if (ownerName is not null) OwnerName = TrimOrNull(ownerName);
        if (tags is not null) Tags = TrimOrNull(tags);
        if (notes is not null) Notes = TrimOrNull(notes);
        UpdatedAt = DateTimeOffset.UtcNow;
    }

    public void EnrichIfEmpty(
        string? entityType, string? phone, string? email, string? website,
        string? address, string? province, string? industry, string? source,
        string? ownerName, string? tags, string? notes)
    {
        if (!string.IsNullOrWhiteSpace(entityType)) EntityType = NormalizeEntityType(entityType);
        Phone ??= TrimOrNull(phone);
        Email ??= TrimOrNull(email);
        Website ??= TrimOrNull(website);
        Address ??= TrimOrNull(address);
        Province ??= TrimOrNull(province);
        Industry ??= TrimOrNull(industry);
        Source ??= TrimOrNull(source);
        OwnerName ??= TrimOrNull(ownerName);
        Tags ??= TrimOrNull(tags);
        Notes ??= TrimOrNull(notes);
        UpdatedAt = DateTimeOffset.UtcNow;
    }

    private static string NormalizeEntityType(string? value)
        => string.Equals(value?.Trim(), "INDIVIDUAL", StringComparison.OrdinalIgnoreCase) ? "INDIVIDUAL" : "COMPANY";

    private static string? TrimOrNull(string? value)
        => string.IsNullOrWhiteSpace(value) ? null : value.Trim();
}

public sealed class ErpDealLead : TenantScopedEntity
{
    private ErpDealLead() { }

    public string DealCode { get; private set; } = string.Empty;
    public string Title { get; private set; } = string.Empty;
    public Guid? PartnerId { get; private set; }
    public string CustomerName { get; private set; } = string.Empty;
    public string OwnerName { get; private set; } = string.Empty;
    public string Stage { get; private set; } = "LEAD";
    public decimal ExpectedValue { get; private set; }
    public int HealthScore { get; private set; }
    public DateOnly ExpectedCloseDate { get; private set; }
    public string? LossReason { get; private set; }
    public string? LossNote { get; private set; }
    public string EntityType { get; private set; } = "COMPANY";
    public string? ContactPhone { get; private set; }
    public string? ContactEmail { get; private set; }
    public string? ContactChannel { get; private set; }
    public string? InterestedProduct { get; private set; }
    public string? Source { get; private set; }
    public string? Notes { get; private set; }

    public static ErpDealLead Create(
        Guid tenantId, string dealCode, string title, string customerName,
        string ownerName, string stage, decimal expectedValue,
        int healthScore, DateOnly expectedCloseDate,
        Guid? partnerId = null, string? lossReason = null, string? lossNote = null,
        string? entityType = null, string? contactPhone = null, string? contactEmail = null,
        string? contactChannel = null, string? interestedProduct = null,
        string? source = null, string? notes = null)
    {
        return new ErpDealLead
        {
            Id = Guid.NewGuid(),
            TenantId = tenantId,
            DealCode = dealCode.Trim().ToUpperInvariant(),
            Title = title.Trim(),
            PartnerId = partnerId,
            CustomerName = customerName.Trim(),
            OwnerName = ownerName.Trim(),
            Stage = stage.Trim().ToUpperInvariant(),
            ExpectedValue = Math.Max(0, expectedValue),
            HealthScore = Math.Clamp(healthScore, 0, 100),
            ExpectedCloseDate = expectedCloseDate,
            LossReason = string.IsNullOrWhiteSpace(lossReason) ? null : lossReason.Trim().ToUpperInvariant(),
            LossNote = string.IsNullOrWhiteSpace(lossNote) ? null : lossNote.Trim(),
            EntityType = string.Equals(entityType?.Trim(), "INDIVIDUAL", StringComparison.OrdinalIgnoreCase) ? "INDIVIDUAL" : "COMPANY",
            ContactPhone = TrimOrNull(contactPhone),
            ContactEmail = TrimOrNull(contactEmail),
            ContactChannel = TrimOrNull(contactChannel)?.ToUpperInvariant(),
            InterestedProduct = TrimOrNull(interestedProduct),
            Source = TrimOrNull(source)?.ToUpperInvariant(),
            Notes = TrimOrNull(notes),
            CreatedAt = DateTimeOffset.UtcNow
        };
    }

    public void UpdateStage(string stage, string? lossReason = null, string? lossNote = null)
    {
        Stage = stage.Trim().ToUpperInvariant();
        if (Stage == "LOST")
        {
            LossReason = string.IsNullOrWhiteSpace(lossReason) ? LossReason : lossReason.Trim().ToUpperInvariant();
            LossNote = string.IsNullOrWhiteSpace(lossNote) ? LossNote : lossNote.Trim();
        }
        else
        {
            LossReason = null;
            LossNote = null;
        }
        UpdatedAt = DateTimeOffset.UtcNow;
    }

    public void Update(
        string title, string customerName, string ownerName, string stage,
        decimal expectedValue, int healthScore, DateOnly expectedCloseDate,
        Guid? partnerId = null, string? lossReason = null, string? lossNote = null,
        string? entityType = null, string? contactPhone = null, string? contactEmail = null,
        string? contactChannel = null, string? interestedProduct = null,
        string? source = null, string? notes = null)
    {
        Title = title.Trim();
        PartnerId = partnerId;
        CustomerName = customerName.Trim();
        OwnerName = ownerName.Trim();
        Stage = stage.Trim().ToUpperInvariant();
        ExpectedValue = Math.Max(0m, expectedValue);
        HealthScore = Math.Clamp(healthScore, 0, 100);
        ExpectedCloseDate = expectedCloseDate;
        if (Stage == "LOST")
        {
            LossReason = string.IsNullOrWhiteSpace(lossReason) ? null : lossReason.Trim().ToUpperInvariant();
            LossNote = string.IsNullOrWhiteSpace(lossNote) ? null : lossNote.Trim();
        }
        else
        {
            LossReason = null;
            LossNote = null;
        }
        if (entityType is not null) EntityType = string.Equals(entityType.Trim(), "INDIVIDUAL", StringComparison.OrdinalIgnoreCase) ? "INDIVIDUAL" : "COMPANY";
        if (contactPhone is not null) ContactPhone = TrimOrNull(contactPhone);
        if (contactEmail is not null) ContactEmail = TrimOrNull(contactEmail);
        if (contactChannel is not null) ContactChannel = TrimOrNull(contactChannel)?.ToUpperInvariant();
        if (interestedProduct is not null) InterestedProduct = TrimOrNull(interestedProduct);
        if (source is not null) Source = TrimOrNull(source)?.ToUpperInvariant();
        if (notes is not null) Notes = TrimOrNull(notes);
        UpdatedAt = DateTimeOffset.UtcNow;
    }

    public void EnrichIfEmpty(
        string? entityType, string? contactPhone, string? contactEmail,
        string? contactChannel, string? interestedProduct, string? source, string? notes)
    {
        if (!string.IsNullOrWhiteSpace(entityType))
            EntityType = string.Equals(entityType.Trim(), "INDIVIDUAL", StringComparison.OrdinalIgnoreCase) ? "INDIVIDUAL" : "COMPANY";
        ContactPhone ??= TrimOrNull(contactPhone);
        ContactEmail ??= TrimOrNull(contactEmail);
        ContactChannel ??= TrimOrNull(contactChannel)?.ToUpperInvariant();
        InterestedProduct ??= TrimOrNull(interestedProduct);
        Source ??= TrimOrNull(source)?.ToUpperInvariant();
        Notes ??= TrimOrNull(notes);
        UpdatedAt = DateTimeOffset.UtcNow;
    }

    private static string? TrimOrNull(string? value)
        => string.IsNullOrWhiteSpace(value) ? null : value.Trim();
}

public sealed class ErpSalesDocument : TenantScopedEntity
{
    private ErpSalesDocument() { }

    public string DocType { get; private set; } = "QUOTATION";
    public string DocNumber { get; private set; } = string.Empty;
    public Guid? PartnerId { get; private set; }
    public Guid? SourceDealId { get; private set; }
    public Guid? SourceDocId { get; private set; }
    public string CustomerName { get; private set; } = string.Empty;
    public DateOnly IssueDate { get; private set; }
    public decimal SubtotalAmount { get; private set; }
    public decimal DiscountAmount { get; private set; }
    public decimal VatAmount { get; private set; }
    public decimal TotalAmount { get; private set; }
    public decimal DepositAmount { get; private set; }
    public string Status { get; private set; } = "DRAFT";
    public string Notes { get; private set; } = string.Empty;

    public static ErpSalesDocument Create(
        Guid tenantId, string docType, string docNumber, string customerName,
        DateOnly issueDate, decimal totalAmount, decimal depositAmount,
        string status = "DRAFT", string notes = "",
        Guid? partnerId = null, Guid? sourceDealId = null, Guid? sourceDocId = null,
        decimal subtotalAmount = 0m, decimal discountAmount = 0m, decimal vatAmount = 0m)
    {
        var safeTotal = Math.Max(0, totalAmount);
        var safeSub = subtotalAmount > 0 ? subtotalAmount : safeTotal;
        return new ErpSalesDocument
        {
            Id = Guid.NewGuid(),
            TenantId = tenantId,
            DocType = docType.Trim().ToUpperInvariant(),
            DocNumber = docNumber.Trim().ToUpperInvariant(),
            PartnerId = partnerId,
            SourceDealId = sourceDealId,
            SourceDocId = sourceDocId,
            CustomerName = customerName.Trim(),
            IssueDate = issueDate,
            SubtotalAmount = Math.Max(0m, safeSub),
            DiscountAmount = Math.Max(0m, discountAmount),
            VatAmount = Math.Max(0m, vatAmount),
            TotalAmount = safeTotal,
            DepositAmount = Math.Max(0, depositAmount),
            Status = status.Trim().ToUpperInvariant(),
            Notes = notes.Trim(),
            CreatedAt = DateTimeOffset.UtcNow
        };
    }

    public void UpdateStatus(string status)
    {
        Status = status.Trim().ToUpperInvariant();
        UpdatedAt = DateTimeOffset.UtcNow;
    }

    public void UpdateTotals(decimal subtotalAmount, decimal discountAmount, decimal vatAmount, decimal totalAmount)
    {
        SubtotalAmount = Math.Max(0m, subtotalAmount);
        DiscountAmount = Math.Max(0m, discountAmount);
        VatAmount = Math.Max(0m, vatAmount);
        TotalAmount = Math.Max(0m, totalAmount);
        UpdatedAt = DateTimeOffset.UtcNow;
    }

    public void Update(
        string docType, string customerName, DateOnly issueDate,
        decimal totalAmount, decimal depositAmount, string status, string notes,
        Guid? partnerId = null)
    {
        DocType = docType.Trim().ToUpperInvariant();
        if (partnerId.HasValue) PartnerId = partnerId;
        CustomerName = customerName.Trim();
        IssueDate = issueDate;
        TotalAmount = Math.Max(0m, totalAmount);
        DepositAmount = Math.Max(0m, depositAmount);
        Status = status.Trim().ToUpperInvariant();
        Notes = notes.Trim();
        UpdatedAt = DateTimeOffset.UtcNow;
    }
}

public sealed class CrmPartnerContact : TenantScopedEntity
{
    private CrmPartnerContact() { }

    public Guid PartnerId { get; private set; }
    public string FullName { get; private set; } = string.Empty;
    public string Title { get; private set; } = string.Empty;
    public string Department { get; private set; } = string.Empty;
    public string Email { get; private set; } = string.Empty;
    public string Phone { get; private set; } = string.Empty;
    public string DecisionRole { get; private set; } = "OTHER";
    public bool IsPrimary { get; private set; }
    public string Notes { get; private set; } = string.Empty;

    public static CrmPartnerContact Create(
        Guid tenantId, Guid partnerId, string fullName, string title,
        string department, string email, string phone, string decisionRole,
        bool isPrimary, string notes = "")
    {
        return new CrmPartnerContact
        {
            Id = Guid.NewGuid(),
            TenantId = tenantId,
            PartnerId = partnerId,
            FullName = fullName.Trim(),
            Title = title.Trim(),
            Department = department.Trim(),
            Email = email.Trim(),
            Phone = phone.Trim(),
            DecisionRole = string.IsNullOrWhiteSpace(decisionRole) ? "OTHER" : decisionRole.Trim().ToUpperInvariant(),
            IsPrimary = isPrimary,
            Notes = notes.Trim(),
            CreatedAt = DateTimeOffset.UtcNow
        };
    }

    public void Update(
        string fullName, string title, string department, string email,
        string phone, string decisionRole, bool isPrimary, string notes)
    {
        FullName = fullName.Trim();
        Title = title.Trim();
        Department = department.Trim();
        Email = email.Trim();
        Phone = phone.Trim();
        DecisionRole = string.IsNullOrWhiteSpace(decisionRole) ? "OTHER" : decisionRole.Trim().ToUpperInvariant();
        IsPrimary = isPrimary;
        Notes = notes.Trim();
        UpdatedAt = DateTimeOffset.UtcNow;
    }

    public void SetPrimary(bool isPrimary)
    {
        IsPrimary = isPrimary;
        UpdatedAt = DateTimeOffset.UtcNow;
    }
}

public sealed class CrmActivity : TenantScopedEntity
{
    private CrmActivity() { }

    public string ActivityType { get; private set; } = "NOTE";
    public string Subject { get; private set; } = string.Empty;
    public string Description { get; private set; } = string.Empty;
    public Guid? PartnerId { get; private set; }
    public Guid? DealId { get; private set; }
    public Guid? TicketId { get; private set; }
    public string OwnerName { get; private set; } = string.Empty;
    public string Status { get; private set; } = "OPEN";
    public DateTimeOffset? DueAt { get; private set; }
    public DateTimeOffset? CompletedAt { get; private set; }
    public string Outcome { get; private set; } = string.Empty;

    public static CrmActivity Create(
        Guid tenantId, string activityType, string subject, string description,
        Guid? partnerId, Guid? dealId, Guid? ticketId, string ownerName,
        DateTimeOffset? dueAt, string status = "OPEN", string outcome = "")
    {
        var normStatus = string.IsNullOrWhiteSpace(status) ? "OPEN" : status.Trim().ToUpperInvariant();
        return new CrmActivity
        {
            Id = Guid.NewGuid(),
            TenantId = tenantId,
            ActivityType = string.IsNullOrWhiteSpace(activityType) ? "NOTE" : activityType.Trim().ToUpperInvariant(),
            Subject = subject.Trim(),
            Description = description.Trim(),
            PartnerId = partnerId,
            DealId = dealId,
            TicketId = ticketId,
            OwnerName = ownerName.Trim(),
            Status = normStatus,
            DueAt = dueAt,
            CompletedAt = normStatus == "COMPLETED" ? DateTimeOffset.UtcNow : null,
            Outcome = outcome.Trim(),
            CreatedAt = DateTimeOffset.UtcNow
        };
    }

    public void Update(
        string activityType, string subject, string description,
        Guid? partnerId, Guid? dealId, Guid? ticketId, string ownerName,
        DateTimeOffset? dueAt, string status, string outcome)
    {
        ActivityType = string.IsNullOrWhiteSpace(activityType) ? "NOTE" : activityType.Trim().ToUpperInvariant();
        Subject = subject.Trim();
        Description = description.Trim();
        PartnerId = partnerId;
        DealId = dealId;
        TicketId = ticketId;
        OwnerName = ownerName.Trim();
        DueAt = dueAt;
        Status = string.IsNullOrWhiteSpace(status) ? "OPEN" : status.Trim().ToUpperInvariant();
        if (Status == "COMPLETED" && CompletedAt is null) CompletedAt = DateTimeOffset.UtcNow;
        else if (Status != "COMPLETED") CompletedAt = null;
        Outcome = outcome.Trim();
        UpdatedAt = DateTimeOffset.UtcNow;
    }

    public void MarkCompleted(string outcome)
    {
        Status = "COMPLETED";
        CompletedAt = DateTimeOffset.UtcNow;
        if (!string.IsNullOrWhiteSpace(outcome)) Outcome = outcome.Trim();
        UpdatedAt = DateTimeOffset.UtcNow;
    }
}

public sealed class ErpSalesDocItem : TenantScopedEntity
{
    private ErpSalesDocItem() { }

    public Guid SalesDocumentId { get; private set; }
    public Guid? InventoryItemId { get; private set; }
    public string SkuCode { get; private set; } = string.Empty;
    public string Description { get; private set; } = string.Empty;
    public decimal Quantity { get; private set; }
    public decimal UnitPrice { get; private set; }
    public decimal DiscountPercent { get; private set; }
    public decimal LineTotal { get; private set; }
    public int SortOrder { get; private set; }

    public static ErpSalesDocItem Create(
        Guid tenantId, Guid salesDocumentId, Guid? inventoryItemId,
        string skuCode, string description, decimal quantity,
        decimal unitPrice, decimal discountPercent, int sortOrder)
    {
        var qty = Math.Max(0m, quantity);
        var price = Math.Max(0m, unitPrice);
        var discPct = Math.Clamp(discountPercent, 0m, 100m);
        var gross = qty * price;
        var net = Math.Round(gross * (1m - (discPct / 100m)), 2);

        return new ErpSalesDocItem
        {
            Id = Guid.NewGuid(),
            TenantId = tenantId,
            SalesDocumentId = salesDocumentId,
            InventoryItemId = inventoryItemId,
            SkuCode = skuCode.Trim().ToUpperInvariant(),
            Description = description.Trim(),
            Quantity = qty,
            UnitPrice = price,
            DiscountPercent = discPct,
            LineTotal = net,
            SortOrder = sortOrder,
            CreatedAt = DateTimeOffset.UtcNow
        };
    }
}

public sealed class ErpSalesTarget : TenantScopedEntity
{
    private ErpSalesTarget() { }

    public string PeriodCode { get; private set; } = string.Empty;
    public string RepName { get; private set; } = string.Empty;
    public string TeamName { get; private set; } = string.Empty;
    public decimal QuotaAmount { get; private set; }
    public decimal ActualAmount { get; private set; }

    public static ErpSalesTarget Create(
        Guid tenantId, string periodCode, string repName, string teamName,
        decimal quotaAmount, decimal actualAmount)
    {
        return new ErpSalesTarget
        {
            Id = Guid.NewGuid(),
            TenantId = tenantId,
            PeriodCode = periodCode.Trim().ToUpperInvariant(),
            RepName = repName.Trim(),
            TeamName = teamName.Trim(),
            QuotaAmount = Math.Max(0, quotaAmount),
            ActualAmount = Math.Max(0, actualAmount),
            CreatedAt = DateTimeOffset.UtcNow
        };
    }

    public void Update(string periodCode, string repName, string teamName, decimal quotaAmount, decimal actualAmount)
    {
        PeriodCode = periodCode.Trim().ToUpperInvariant();
        RepName = repName.Trim();
        TeamName = teamName.Trim();
        QuotaAmount = Math.Max(0m, quotaAmount);
        ActualAmount = Math.Max(0m, actualAmount);
        UpdatedAt = DateTimeOffset.UtcNow;
    }
}

public sealed class ErpPurchaseDocument : TenantScopedEntity
{
    private ErpPurchaseDocument() { }

    public string DocType { get; private set; } = "PR";
    public string DocNumber { get; private set; } = string.Empty;
    public string VendorName { get; private set; } = string.Empty;
    public DateOnly IssueDate { get; private set; }
    public decimal TotalAmount { get; private set; }
    public string ThreeWayMatchStatus { get; private set; } = "PENDING";
    public string Status { get; private set; } = "DRAFT";

    public static ErpPurchaseDocument Create(
        Guid tenantId, string docType, string docNumber, string vendorName,
        DateOnly issueDate, decimal totalAmount,
        string threeWayMatchStatus = "PENDING", string status = "DRAFT")
    {
        return new ErpPurchaseDocument
        {
            Id = Guid.NewGuid(),
            TenantId = tenantId,
            DocType = docType.Trim().ToUpperInvariant(),
            DocNumber = docNumber.Trim().ToUpperInvariant(),
            VendorName = vendorName.Trim(),
            IssueDate = issueDate,
            TotalAmount = Math.Max(0, totalAmount),
            ThreeWayMatchStatus = threeWayMatchStatus.Trim().ToUpperInvariant(),
            Status = status.Trim().ToUpperInvariant(),
            CreatedAt = DateTimeOffset.UtcNow
        };
    }

    public void UpdateStatus(string status, string? threeWayMatchStatus)
    {
        Status = status.Trim().ToUpperInvariant();
        if (!string.IsNullOrWhiteSpace(threeWayMatchStatus))
        {
            ThreeWayMatchStatus = threeWayMatchStatus.Trim().ToUpperInvariant();
        }
        UpdatedAt = DateTimeOffset.UtcNow;
    }

    public void Update(
        string docType, string vendorName, DateOnly issueDate,
        decimal totalAmount, string threeWayMatchStatus, string status)
    {
        DocType = docType.Trim().ToUpperInvariant();
        VendorName = vendorName.Trim();
        IssueDate = issueDate;
        TotalAmount = Math.Max(0m, totalAmount);
        ThreeWayMatchStatus = threeWayMatchStatus.Trim().ToUpperInvariant();
        Status = status.Trim().ToUpperInvariant();
        UpdatedAt = DateTimeOffset.UtcNow;
    }
}

public sealed class ErpInventoryItem : TenantScopedEntity
{
    private ErpInventoryItem() { }

    public string SkuCode { get; private set; } = string.Empty;
    public string Name { get; private set; } = string.Empty;
    public string WarehouseCode { get; private set; } = "WH-HQ";
    public string BinLocation { get; private set; } = "A-01";
    public string UnitOfMeasure { get; private set; } = "PCS";
    public decimal QuantityOnHand { get; private set; }
    public decimal ReorderPoint { get; private set; }
    public decimal UnitCostFifo { get; private set; }
    public DateOnly? ExpiryDate { get; private set; }
    public bool IsActive { get; private set; } = true;

    public static ErpInventoryItem Create(
        Guid tenantId, string skuCode, string name, string warehouseCode,
        string binLocation, string unitOfMeasure, decimal quantityOnHand,
        decimal reorderPoint, decimal unitCostFifo, DateOnly? expiryDate = null)
    {
        return new ErpInventoryItem
        {
            Id = Guid.NewGuid(),
            TenantId = tenantId,
            SkuCode = skuCode.Trim().ToUpperInvariant(),
            Name = name.Trim(),
            WarehouseCode = warehouseCode.Trim().ToUpperInvariant(),
            BinLocation = binLocation.Trim().ToUpperInvariant(),
            UnitOfMeasure = unitOfMeasure.Trim().ToUpperInvariant(),
            QuantityOnHand = quantityOnHand,
            ReorderPoint = Math.Max(0, reorderPoint),
            UnitCostFifo = Math.Max(0, unitCostFifo),
            ExpiryDate = expiryDate,
            IsActive = true,
            CreatedAt = DateTimeOffset.UtcNow
        };
    }

    public void AdjustQuantity(decimal delta)
    {
        QuantityOnHand = Math.Max(0, QuantityOnHand + delta);
        UpdatedAt = DateTimeOffset.UtcNow;
    }

    public void Update(
        string name, string warehouseCode, string binLocation, string unitOfMeasure,
        decimal quantityOnHand, decimal reorderPoint, decimal unitCostFifo, DateOnly? expiryDate, bool isActive)
    {
        Name = name.Trim();
        WarehouseCode = warehouseCode.Trim().ToUpperInvariant();
        BinLocation = binLocation.Trim().ToUpperInvariant();
        UnitOfMeasure = unitOfMeasure.Trim().ToUpperInvariant();
        QuantityOnHand = Math.Max(0m, quantityOnHand);
        ReorderPoint = Math.Max(0m, reorderPoint);
        UnitCostFifo = Math.Max(0m, unitCostFifo);
        ExpiryDate = expiryDate;
        IsActive = isActive;
        UpdatedAt = DateTimeOffset.UtcNow;
    }
}

public sealed class ErpStockMovement : TenantScopedEntity
{
    private ErpStockMovement() { }

    public string MovementNumber { get; private set; } = string.Empty;
    public string MovementType { get; private set; } = "GR";
    public string SkuCode { get; private set; } = string.Empty;
    public string ItemName { get; private set; } = string.Empty;
    public string WarehouseCode { get; private set; } = "WH-HQ";
    public decimal Quantity { get; private set; }
    public decimal UnitCost { get; private set; }
    public string ReferenceDoc { get; private set; } = string.Empty;
    public DateTimeOffset OccurredAt { get; private set; } = DateTimeOffset.UtcNow;

    public static ErpStockMovement Create(
        Guid tenantId, string movementNumber, string movementType, string skuCode,
        string itemName, string warehouseCode, decimal quantity,
        decimal unitCost, string referenceDoc)
    {
        return new ErpStockMovement
        {
            Id = Guid.NewGuid(),
            TenantId = tenantId,
            MovementNumber = movementNumber.Trim().ToUpperInvariant(),
            MovementType = movementType.Trim().ToUpperInvariant(),
            SkuCode = skuCode.Trim().ToUpperInvariant(),
            ItemName = itemName.Trim(),
            WarehouseCode = warehouseCode.Trim().ToUpperInvariant(),
            Quantity = Math.Max(0, quantity),
            UnitCost = Math.Max(0, unitCost),
            ReferenceDoc = referenceDoc.Trim().ToUpperInvariant(),
            OccurredAt = DateTimeOffset.UtcNow,
            CreatedAt = DateTimeOffset.UtcNow
        };
    }
}

public sealed class ErpCycleCount : TenantScopedEntity
{
    private ErpCycleCount() { }

    public string CountNumber { get; private set; } = string.Empty;
    public string WarehouseCode { get; private set; } = "WH-HQ";
    public string SkuCode { get; private set; } = string.Empty;
    public decimal SystemQuantity { get; private set; }
    public decimal CountedQuantity { get; private set; }
    public string Status { get; private set; } = "PENDING";
    public DateOnly CountDate { get; private set; }

    public static ErpCycleCount Create(
        Guid tenantId, string countNumber, string warehouseCode, string skuCode,
        decimal systemQuantity, decimal countedQuantity, DateOnly countDate, string status = "PENDING")
    {
        return new ErpCycleCount
        {
            Id = Guid.NewGuid(),
            TenantId = tenantId,
            CountNumber = countNumber.Trim().ToUpperInvariant(),
            WarehouseCode = warehouseCode.Trim().ToUpperInvariant(),
            SkuCode = skuCode.Trim().ToUpperInvariant(),
            SystemQuantity = systemQuantity,
            CountedQuantity = countedQuantity,
            Status = status.Trim().ToUpperInvariant(),
            CountDate = countDate,
            CreatedAt = DateTimeOffset.UtcNow
        };
    }

    public void VerifyCount(decimal countedQuantity)
    {
        CountedQuantity = Math.Max(0, countedQuantity);
        Status = "VERIFIED";
        UpdatedAt = DateTimeOffset.UtcNow;
    }

    public void Update(string warehouseCode, string skuCode, decimal systemQuantity, decimal countedQuantity, DateOnly countDate, string status)
    {
        WarehouseCode = warehouseCode.Trim().ToUpperInvariant();
        SkuCode = skuCode.Trim().ToUpperInvariant();
        SystemQuantity = Math.Max(0m, systemQuantity);
        CountedQuantity = Math.Max(0m, countedQuantity);
        CountDate = countDate;
        Status = status.Trim().ToUpperInvariant();
        UpdatedAt = DateTimeOffset.UtcNow;
    }
}

public sealed class ErpJournalEntry : TenantScopedEntity
{
    private ErpJournalEntry() { }

    public string EntryNumber { get; private set; } = string.Empty;
    public DateOnly EntryDate { get; private set; }
    public string PeriodCode { get; private set; } = string.Empty;
    public string AccountCode { get; private set; } = string.Empty;
    public string AccountName { get; private set; } = string.Empty;
    public string Description { get; private set; } = string.Empty;
    public decimal DebitAmount { get; private set; }
    public decimal CreditAmount { get; private set; }
    public string CostCenter { get; private set; } = "CORP";
    public string Status { get; private set; } = "DRAFT";

    public static ErpJournalEntry Create(
        Guid tenantId, string entryNumber, DateOnly entryDate, string periodCode,
        string accountCode, string accountName, string description,
        decimal debitAmount, decimal creditAmount, string costCenter, string status = "DRAFT")
    {
        return new ErpJournalEntry
        {
            Id = Guid.NewGuid(),
            TenantId = tenantId,
            EntryNumber = entryNumber.Trim().ToUpperInvariant(),
            EntryDate = entryDate,
            PeriodCode = periodCode.Trim().ToUpperInvariant(),
            AccountCode = accountCode.Trim().ToUpperInvariant(),
            AccountName = accountName.Trim(),
            Description = description.Trim(),
            DebitAmount = Math.Max(0, debitAmount),
            CreditAmount = Math.Max(0, creditAmount),
            CostCenter = costCenter.Trim().ToUpperInvariant(),
            Status = status.Trim().ToUpperInvariant(),
            CreatedAt = DateTimeOffset.UtcNow
        };
    }

    public void Post()
    {
        Status = "POSTED";
        UpdatedAt = DateTimeOffset.UtcNow;
    }

    public void UpdateDraft(
        DateOnly entryDate, string periodCode, string accountCode, string accountName,
        string description, decimal debitAmount, decimal creditAmount, string costCenter)
    {
        if (Status == "POSTED")
            throw new DomainException("Posted journal entries cannot be edited.");
        EntryDate = entryDate;
        PeriodCode = periodCode.Trim().ToUpperInvariant();
        AccountCode = accountCode.Trim().ToUpperInvariant();
        AccountName = accountName.Trim();
        Description = description.Trim();
        DebitAmount = Math.Max(0m, debitAmount);
        CreditAmount = Math.Max(0m, creditAmount);
        CostCenter = costCenter.Trim().ToUpperInvariant();
        UpdatedAt = DateTimeOffset.UtcNow;
    }
}

public sealed class ErpLedgerInvoice : TenantScopedEntity
{
    private ErpLedgerInvoice() { }

    public string LedgerType { get; private set; } = "AR";
    public string InvoiceNumber { get; private set; } = string.Empty;
    public string PartnerName { get; private set; } = string.Empty;
    public DateOnly IssueDate { get; private set; }
    public DateOnly DueDate { get; private set; }
    public decimal Amount { get; private set; }
    public decimal PaidAmount { get; private set; }
    public string CurrencyCode { get; private set; } = "THB";
    public string Status { get; private set; } = "OPEN";

    public static ErpLedgerInvoice Create(
        Guid tenantId, string ledgerType, string invoiceNumber, string partnerName,
        DateOnly issueDate, DateOnly dueDate, decimal amount,
        decimal paidAmount = 0m, string currencyCode = "THB", string status = "OPEN")
    {
        return new ErpLedgerInvoice
        {
            Id = Guid.NewGuid(),
            TenantId = tenantId,
            LedgerType = ledgerType.Trim().ToUpperInvariant(),
            InvoiceNumber = invoiceNumber.Trim().ToUpperInvariant(),
            PartnerName = partnerName.Trim(),
            IssueDate = issueDate,
            DueDate = dueDate,
            Amount = Math.Max(0, amount),
            PaidAmount = Math.Max(0, paidAmount),
            CurrencyCode = currencyCode.Trim().ToUpperInvariant(),
            Status = status.Trim().ToUpperInvariant(),
            CreatedAt = DateTimeOffset.UtcNow
        };
    }

    public void RecordPayment(decimal paymentAmount)
    {
        PaidAmount = Math.Min(Amount, PaidAmount + Math.Max(0, paymentAmount));
        Status = PaidAmount >= Amount ? "PAID" : "PARTIAL";
        UpdatedAt = DateTimeOffset.UtcNow;
    }

    public void Update(
        string ledgerType, string partnerName, DateOnly issueDate,
        DateOnly dueDate, decimal amount, decimal paidAmount, string currencyCode, string status)
    {
        LedgerType = ledgerType.Trim().ToUpperInvariant();
        PartnerName = partnerName.Trim();
        IssueDate = issueDate;
        DueDate = dueDate;
        Amount = Math.Max(0m, amount);
        PaidAmount = Math.Clamp(paidAmount, 0m, Amount);
        CurrencyCode = currencyCode.Trim().ToUpperInvariant();
        Status = status.Trim().ToUpperInvariant();
        UpdatedAt = DateTimeOffset.UtcNow;
    }
}

public sealed class ErpTaxAssetRecord : TenantScopedEntity
{
    private ErpTaxAssetRecord() { }

    public string RecordType { get; private set; } = "VAT";
    public string ReferenceCode { get; private set; } = string.Empty;
    public string Title { get; private set; } = string.Empty;
    public string PeriodCode { get; private set; } = string.Empty;
    public decimal BaseAmount { get; private set; }
    public decimal TaxOrDepreciationAmount { get; private set; }
    public string Status { get; private set; } = "DRAFT";

    public static ErpTaxAssetRecord Create(
        Guid tenantId, string recordType, string referenceCode, string title,
        string periodCode, decimal baseAmount, decimal taxOrDepreciationAmount, string status = "DRAFT")
    {
        return new ErpTaxAssetRecord
        {
            Id = Guid.NewGuid(),
            TenantId = tenantId,
            RecordType = recordType.Trim().ToUpperInvariant(),
            ReferenceCode = referenceCode.Trim().ToUpperInvariant(),
            Title = title.Trim(),
            PeriodCode = periodCode.Trim().ToUpperInvariant(),
            BaseAmount = Math.Max(0, baseAmount),
            TaxOrDepreciationAmount = Math.Max(0, taxOrDepreciationAmount),
            Status = status.Trim().ToUpperInvariant(),
            CreatedAt = DateTimeOffset.UtcNow
        };
    }

    public void Update(
        string recordType, string title, string periodCode,
        decimal baseAmount, decimal taxOrDepreciationAmount, string status)
    {
        RecordType = recordType.Trim().ToUpperInvariant();
        Title = title.Trim();
        PeriodCode = periodCode.Trim().ToUpperInvariant();
        BaseAmount = Math.Max(0m, baseAmount);
        TaxOrDepreciationAmount = Math.Max(0m, taxOrDepreciationAmount);
        Status = status.Trim().ToUpperInvariant();
        UpdatedAt = DateTimeOffset.UtcNow;
    }
}

public sealed class ErpBudgetControl : TenantScopedEntity
{
    private ErpBudgetControl() { }

    public string BudgetCode { get; private set; } = string.Empty;
    public string FiscalYear { get; private set; } = "2026";
    public string DepartmentName { get; private set; } = string.Empty;
    public string ProjectName { get; private set; } = string.Empty;
    public decimal AllocatedAmount { get; private set; }
    public decimal SpentAmount { get; private set; }
    public int ThresholdPercent { get; private set; } = 85;
    public string Status { get; private set; } = "OK";

    public static ErpBudgetControl Create(
        Guid tenantId, string budgetCode, string fiscalYear, string departmentName,
        string projectName, decimal allocatedAmount, decimal spentAmount,
        int thresholdPercent, string status)
    {
        return new ErpBudgetControl
        {
            Id = Guid.NewGuid(),
            TenantId = tenantId,
            BudgetCode = budgetCode.Trim().ToUpperInvariant(),
            FiscalYear = fiscalYear.Trim(),
            DepartmentName = departmentName.Trim(),
            ProjectName = projectName.Trim(),
            AllocatedAmount = Math.Max(0, allocatedAmount),
            SpentAmount = Math.Max(0, spentAmount),
            ThresholdPercent = Math.Clamp(thresholdPercent, 1, 100),
            Status = status.Trim().ToUpperInvariant(),
            CreatedAt = DateTimeOffset.UtcNow
        };
    }

    public void Update(
        string fiscalYear, string departmentName, string projectName,
        decimal allocatedAmount, decimal spentAmount, int thresholdPercent, string status)
    {
        FiscalYear = fiscalYear.Trim();
        DepartmentName = departmentName.Trim();
        ProjectName = projectName.Trim();
        AllocatedAmount = Math.Max(0m, allocatedAmount);
        SpentAmount = Math.Max(0m, spentAmount);
        ThresholdPercent = Math.Clamp(thresholdPercent, 1, 100);
        Status = status.Trim().ToUpperInvariant();
        UpdatedAt = DateTimeOffset.UtcNow;
    }
}
