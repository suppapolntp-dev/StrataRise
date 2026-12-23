using StrataRise.Domain.Common;

namespace StrataRise.Domain.Entities.Ops;

public sealed class OpsSupportTicket : TenantScopedEntity
{
    private OpsSupportTicket() { }
    public string TicketNumber { get; private set; } = string.Empty;
    public string RecordKind { get; private set; } = "TICKET";
    public string CustomerName { get; private set; } = string.Empty;
    public string Subject { get; private set; } = string.Empty;
    public string Priority { get; private set; } = "MEDIUM";
    public int SlaHours { get; private set; } = 24;
    public string AssigneeName { get; private set; } = string.Empty;
    public string SerialNumber { get; private set; } = string.Empty;
    public string Status { get; private set; } = "OPEN";

    public static OpsSupportTicket Create(Guid tenantId, string ticketNumber, string recordKind, string customerName, string subject, string priority, int slaHours, string assigneeName, string serialNumber = "", string status = "OPEN")
        => new() { Id = Guid.NewGuid(), TenantId = tenantId, TicketNumber = ticketNumber.Trim().ToUpperInvariant(), RecordKind = recordKind.Trim().ToUpperInvariant(), CustomerName = customerName.Trim(), Subject = subject.Trim(), Priority = priority.Trim().ToUpperInvariant(), SlaHours = Math.Max(1, slaHours), AssigneeName = assigneeName.Trim(), SerialNumber = serialNumber.Trim().ToUpperInvariant(), Status = status.Trim().ToUpperInvariant(), CreatedAt = DateTimeOffset.UtcNow };

    public void UpdateStatus(string status) { Status = status.Trim().ToUpperInvariant(); UpdatedAt = DateTimeOffset.UtcNow; }
    public void Update(string recordKind, string customerName, string subject, string priority, int slaHours, string assigneeName, string serialNumber, string status)
    { RecordKind = recordKind.Trim().ToUpperInvariant(); CustomerName = customerName.Trim(); Subject = subject.Trim(); Priority = priority.Trim().ToUpperInvariant(); SlaHours = Math.Max(1, slaHours); AssigneeName = assigneeName.Trim(); SerialNumber = serialNumber.Trim().ToUpperInvariant(); Status = status.Trim().ToUpperInvariant(); UpdatedAt = DateTimeOffset.UtcNow; }
}

public sealed class OpsBomRouting : TenantScopedEntity
{
    private OpsBomRouting() { }
    public string BomCode { get; private set; } = string.Empty;
    public string ProductName { get; private set; } = string.Empty;
    public string VersionCode { get; private set; } = "v1.0";
    public string WorkCenter { get; private set; } = string.Empty;
    public string ComponentsSummary { get; private set; } = string.Empty;
    public decimal StandardCost { get; private set; }
    public string Status { get; private set; } = "ACTIVE";

    public static OpsBomRouting Create(Guid tenantId, string bomCode, string productName, string versionCode, string workCenter, string componentsSummary, decimal standardCost, string status = "ACTIVE")
        => new() { Id = Guid.NewGuid(), TenantId = tenantId, BomCode = bomCode.Trim().ToUpperInvariant(), ProductName = productName.Trim(), VersionCode = versionCode.Trim(), WorkCenter = workCenter.Trim(), ComponentsSummary = componentsSummary.Trim(), StandardCost = Math.Max(0, standardCost), Status = status.Trim().ToUpperInvariant(), CreatedAt = DateTimeOffset.UtcNow };
    public void Update(string productName, string versionCode, string workCenter, string componentsSummary, decimal standardCost, string status)
    { ProductName = productName.Trim(); VersionCode = versionCode.Trim(); WorkCenter = workCenter.Trim(); ComponentsSummary = componentsSummary.Trim(); StandardCost = Math.Max(0m, standardCost); Status = status.Trim().ToUpperInvariant(); UpdatedAt = DateTimeOffset.UtcNow; }
}

public sealed class OpsWorkOrder : TenantScopedEntity
{
    private OpsWorkOrder() { }
    public string OrderNumber { get; private set; } = string.Empty;
    public string OrderType { get; private set; } = "WORK_ORDER";
    public string ProductName { get; private set; } = string.Empty;
    public decimal PlannedQty { get; private set; }
    public decimal CompletedQty { get; private set; }
    public decimal ScrapQty { get; private set; }
    public DateOnly ScheduledDate { get; private set; }
    public string Status { get; private set; } = "PLANNED";

    public static OpsWorkOrder Create(Guid tenantId, string orderNumber, string orderType, string productName, decimal plannedQty, decimal completedQty, decimal scrapQty, DateOnly scheduledDate, string status = "PLANNED")
        => new() { Id = Guid.NewGuid(), TenantId = tenantId, OrderNumber = orderNumber.Trim().ToUpperInvariant(), OrderType = orderType.Trim().ToUpperInvariant(), ProductName = productName.Trim(), PlannedQty = Math.Max(0, plannedQty), CompletedQty = Math.Max(0, completedQty), ScrapQty = Math.Max(0, scrapQty), ScheduledDate = scheduledDate, Status = status.Trim().ToUpperInvariant(), CreatedAt = DateTimeOffset.UtcNow };

    public void UpdateProgress(decimal completedQty, decimal scrapQty, string status) { CompletedQty = Math.Max(0, completedQty); ScrapQty = Math.Max(0, scrapQty); Status = status.Trim().ToUpperInvariant(); UpdatedAt = DateTimeOffset.UtcNow; }
    public void Update(string orderType, string productName, decimal plannedQty, decimal completedQty, decimal scrapQty, DateOnly scheduledDate, string status)
    { OrderType = orderType.Trim().ToUpperInvariant(); ProductName = productName.Trim(); PlannedQty = Math.Max(0m, plannedQty); CompletedQty = Math.Max(0m, completedQty); ScrapQty = Math.Max(0m, scrapQty); ScheduledDate = scheduledDate; Status = status.Trim().ToUpperInvariant(); UpdatedAt = DateTimeOffset.UtcNow; }
}

public sealed class OpsQualityRecord : TenantScopedEntity
{
    private OpsQualityRecord() { }
    public string RecordType { get; private set; } = "QC_GATE";
    public string ReferenceCode { get; private set; } = string.Empty;
    public string GateOrCategory { get; private set; } = string.Empty;
    public string Title { get; private set; } = string.Empty;
    public string InspectorOrOwner { get; private set; } = string.Empty;
    public string Severity { get; private set; } = "LOW";
    public string Status { get; private set; } = "OPEN";
    public DateOnly OccurredDate { get; private set; }
    public string Notes { get; private set; } = string.Empty;

    public static OpsQualityRecord Create(Guid tenantId, string recordType, string referenceCode, string gateOrCategory, string title, string inspectorOrOwner, string severity, string status, DateOnly occurredDate, string notes = "")
        => new() { Id = Guid.NewGuid(), TenantId = tenantId, RecordType = recordType.Trim().ToUpperInvariant(), ReferenceCode = referenceCode.Trim().ToUpperInvariant(), GateOrCategory = gateOrCategory.Trim().ToUpperInvariant(), Title = title.Trim(), InspectorOrOwner = inspectorOrOwner.Trim(), Severity = severity.Trim().ToUpperInvariant(), Status = status.Trim().ToUpperInvariant(), OccurredDate = occurredDate, Notes = notes.Trim(), CreatedAt = DateTimeOffset.UtcNow };

    public void UpdateStatus(string status) { Status = status.Trim().ToUpperInvariant(); UpdatedAt = DateTimeOffset.UtcNow; }
    public void Update(string recordType, string gateOrCategory, string title, string inspectorOrOwner, string severity, string status, DateOnly occurredDate, string notes)
    { RecordType = recordType.Trim().ToUpperInvariant(); GateOrCategory = gateOrCategory.Trim().ToUpperInvariant(); Title = title.Trim(); InspectorOrOwner = inspectorOrOwner.Trim(); Severity = severity.Trim().ToUpperInvariant(); Status = status.Trim().ToUpperInvariant(); OccurredDate = occurredDate; Notes = notes.Trim(); UpdatedAt = DateTimeOffset.UtcNow; }
}

public sealed class OpsLegalRecord : TenantScopedEntity
{
    private OpsLegalRecord() { }
    public string RecordType { get; private set; } = "CONTRACT";
    public string ReferenceCode { get; private set; } = string.Empty;
    public string Title { get; private set; } = string.Empty;
    public string Counterparty { get; private set; } = string.Empty;
    public DateOnly ExpiryDate { get; private set; }
    public string Status { get; private set; } = "ACTIVE";
    public string Notes { get; private set; } = string.Empty;

    public static OpsLegalRecord Create(Guid tenantId, string recordType, string referenceCode, string title, string counterparty, DateOnly expiryDate, string status = "ACTIVE", string notes = "")
        => new() { Id = Guid.NewGuid(), TenantId = tenantId, RecordType = recordType.Trim().ToUpperInvariant(), ReferenceCode = referenceCode.Trim().ToUpperInvariant(), Title = title.Trim(), Counterparty = counterparty.Trim(), ExpiryDate = expiryDate, Status = status.Trim().ToUpperInvariant(), Notes = notes.Trim(), CreatedAt = DateTimeOffset.UtcNow };

    public void UpdateStatus(string status) { Status = status.Trim().ToUpperInvariant(); UpdatedAt = DateTimeOffset.UtcNow; }
    public void Update(string recordType, string title, string counterparty, DateOnly expiryDate, string status, string notes)
    { RecordType = recordType.Trim().ToUpperInvariant(); Title = title.Trim(); Counterparty = counterparty.Trim(); ExpiryDate = expiryDate; Status = status.Trim().ToUpperInvariant(); Notes = notes.Trim(); UpdatedAt = DateTimeOffset.UtcNow; }
}

public sealed class OpsFacilityRecord : TenantScopedEntity
{
    private OpsFacilityRecord() { }
    public string RecordType { get; private set; } = "BOOKING";
    public string ReferenceCode { get; private set; } = string.Empty;
    public string AssetOrRoom { get; private set; } = string.Empty;
    public string Title { get; private set; } = string.Empty;
    public string RequestedBy { get; private set; } = string.Empty;
    public DateOnly ScheduledDate { get; private set; }
    public decimal CostAmount { get; private set; }
    public string Status { get; private set; } = "SCHEDULED";

    public static OpsFacilityRecord Create(Guid tenantId, string recordType, string referenceCode, string assetOrRoom, string title, string requestedBy, DateOnly scheduledDate, decimal costAmount, string status = "SCHEDULED")
        => new() { Id = Guid.NewGuid(), TenantId = tenantId, RecordType = recordType.Trim().ToUpperInvariant(), ReferenceCode = referenceCode.Trim().ToUpperInvariant(), AssetOrRoom = assetOrRoom.Trim(), Title = title.Trim(), RequestedBy = requestedBy.Trim(), ScheduledDate = scheduledDate, CostAmount = Math.Max(0, costAmount), Status = status.Trim().ToUpperInvariant(), CreatedAt = DateTimeOffset.UtcNow };

    public void UpdateStatus(string status) { Status = status.Trim().ToUpperInvariant(); UpdatedAt = DateTimeOffset.UtcNow; }
    public void Update(string recordType, string assetOrRoom, string title, string requestedBy, DateOnly scheduledDate, decimal costAmount, string status)
    { RecordType = recordType.Trim().ToUpperInvariant(); AssetOrRoom = assetOrRoom.Trim(); Title = title.Trim(); RequestedBy = requestedBy.Trim(); ScheduledDate = scheduledDate; CostAmount = Math.Max(0m, costAmount); Status = status.Trim().ToUpperInvariant(); UpdatedAt = DateTimeOffset.UtcNow; }
}

public sealed class OpsMarketingItem : TenantScopedEntity
{
    private OpsMarketingItem() { }
    public string ItemType { get; private set; } = "CAMPAIGN";
    public string Code { get; private set; } = string.Empty;
    public string Title { get; private set; } = string.Empty;
    public string ChannelOrRule { get; private set; } = string.Empty;
    public decimal BudgetOrDiscount { get; private set; }
    public decimal RevenueGenerated { get; private set; }
    public string Status { get; private set; } = "ACTIVE";

    public static OpsMarketingItem Create(Guid tenantId, string itemType, string code, string title, string channelOrRule, decimal budgetOrDiscount, decimal revenueGenerated, string status = "ACTIVE")
        => new() { Id = Guid.NewGuid(), TenantId = tenantId, ItemType = itemType.Trim().ToUpperInvariant(), Code = code.Trim().ToUpperInvariant(), Title = title.Trim(), ChannelOrRule = channelOrRule.Trim(), BudgetOrDiscount = Math.Max(0, budgetOrDiscount), RevenueGenerated = Math.Max(0, revenueGenerated), Status = status.Trim().ToUpperInvariant(), CreatedAt = DateTimeOffset.UtcNow };
    public void Update(string itemType, string title, string channelOrRule, decimal budgetOrDiscount, decimal revenueGenerated, string status)
    { ItemType = itemType.Trim().ToUpperInvariant(); Title = title.Trim(); ChannelOrRule = channelOrRule.Trim(); BudgetOrDiscount = Math.Max(0m, budgetOrDiscount); RevenueGenerated = Math.Max(0m, revenueGenerated); Status = status.Trim().ToUpperInvariant(); UpdatedAt = DateTimeOffset.UtcNow; }
}

public sealed class OpsCreativeItem : TenantScopedEntity
{
    private OpsCreativeItem() { }
    public string ItemType { get; private set; } = "KANBAN";
    public string Code { get; private set; } = string.Empty;
    public string Title { get; private set; } = string.Empty;
    public string AssigneeOrCreator { get; private set; } = string.Empty;
    public string StageOrCategory { get; private set; } = "BRIEF";
    public decimal Amount { get; private set; }
    public string Status { get; private set; } = "ACTIVE";

    public static OpsCreativeItem Create(Guid tenantId, string itemType, string code, string title, string assigneeOrCreator, string stageOrCategory, decimal amount, string status = "ACTIVE")
        => new() { Id = Guid.NewGuid(), TenantId = tenantId, ItemType = itemType.Trim().ToUpperInvariant(), Code = code.Trim().ToUpperInvariant(), Title = title.Trim(), AssigneeOrCreator = assigneeOrCreator.Trim(), StageOrCategory = stageOrCategory.Trim().ToUpperInvariant(), Amount = Math.Max(0, amount), Status = status.Trim().ToUpperInvariant(), CreatedAt = DateTimeOffset.UtcNow };

    public void UpdateStage(string stage) { StageOrCategory = stage.Trim().ToUpperInvariant(); UpdatedAt = DateTimeOffset.UtcNow; }
    public void Update(string itemType, string title, string assigneeOrCreator, string stageOrCategory, decimal amount, string status)
    { ItemType = itemType.Trim().ToUpperInvariant(); Title = title.Trim(); AssigneeOrCreator = assigneeOrCreator.Trim(); StageOrCategory = stageOrCategory.Trim().ToUpperInvariant(); Amount = Math.Max(0m, amount); Status = status.Trim().ToUpperInvariant(); UpdatedAt = DateTimeOffset.UtcNow; }
}

public sealed class OpsProjectItem : TenantScopedEntity
{
    private OpsProjectItem() { }
    public string ItemType { get; private set; } = "PROJECT";
    public string Code { get; private set; } = string.Empty;
    public string ProjectName { get; private set; } = string.Empty;
    public string OwnerName { get; private set; } = string.Empty;
    public decimal BudgetOrHours { get; private set; }
    public decimal ActualCostOrBillable { get; private set; }
    public decimal ProgressPercent { get; private set; }
    public string Status { get; private set; } = "ACTIVE";

    public static OpsProjectItem Create(Guid tenantId, string itemType, string code, string projectName, string ownerName, decimal budgetOrHours, decimal actualCostOrBillable, decimal progressPercent, string status = "ACTIVE")
        => new() { Id = Guid.NewGuid(), TenantId = tenantId, ItemType = itemType.Trim().ToUpperInvariant(), Code = code.Trim().ToUpperInvariant(), ProjectName = projectName.Trim(), OwnerName = ownerName.Trim(), BudgetOrHours = Math.Max(0, budgetOrHours), ActualCostOrBillable = Math.Max(0, actualCostOrBillable), ProgressPercent = Math.Clamp(progressPercent, 0m, 100m), Status = status.Trim().ToUpperInvariant(), CreatedAt = DateTimeOffset.UtcNow };
    public void Update(string itemType, string projectName, string ownerName, decimal budgetOrHours, decimal actualCostOrBillable, decimal progressPercent, string status)
    { ItemType = itemType.Trim().ToUpperInvariant(); ProjectName = projectName.Trim(); OwnerName = ownerName.Trim(); BudgetOrHours = Math.Max(0m, budgetOrHours); ActualCostOrBillable = Math.Max(0m, actualCostOrBillable); ProgressPercent = Math.Clamp(progressPercent, 0m, 100m); Status = status.Trim().ToUpperInvariant(); UpdatedAt = DateTimeOffset.UtcNow; }
}

public sealed class OpsPosTransaction : TenantScopedEntity
{
    private OpsPosTransaction() { }
    public string ReceiptNumber { get; private set; } = string.Empty;
    public string Channel { get; private set; } = "POS";
    public string CustomerName { get; private set; } = "Walk-in Customer";
    public string ItemSummary { get; private set; } = string.Empty;
    public int ItemCount { get; private set; } = 1;
    public decimal TotalAmount { get; private set; }
    public string PaymentMethod { get; private set; } = "QR_PROMPTPAY";
    public string Status { get; private set; } = "COMPLETED";
    public DateTimeOffset OccurredAt { get; private set; } = DateTimeOffset.UtcNow;

    public static OpsPosTransaction Create(Guid tenantId, string receiptNumber, string channel, string customerName, string itemSummary, int itemCount, decimal totalAmount, string paymentMethod, string status = "COMPLETED")
        => new() { Id = Guid.NewGuid(), TenantId = tenantId, ReceiptNumber = receiptNumber.Trim().ToUpperInvariant(), Channel = channel.Trim().ToUpperInvariant(), CustomerName = customerName.Trim(), ItemSummary = itemSummary.Trim(), ItemCount = Math.Max(1, itemCount), TotalAmount = Math.Max(0, totalAmount), PaymentMethod = paymentMethod.Trim().ToUpperInvariant(), Status = status.Trim().ToUpperInvariant(), OccurredAt = DateTimeOffset.UtcNow, CreatedAt = DateTimeOffset.UtcNow };
}
