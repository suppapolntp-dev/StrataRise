namespace StrataRise.Application.Features.Ops;

public sealed record OpsSupportTicketViewModel(Guid Id, string TicketNumber, string RecordKind, string CustomerName, string Subject, string Priority, int SlaHours, string AssigneeName, string SerialNumber, string Status);
public sealed record CreateOpsSupportTicketRequest(string TicketNumber, string RecordKind, string CustomerName, string Subject, string Priority, int SlaHours, string AssigneeName, string SerialNumber = "");

public sealed record OpsBomRoutingViewModel(Guid Id, string BomCode, string ProductName, string VersionCode, string WorkCenter, string ComponentsSummary, decimal StandardCost, string Status);
public sealed record CreateOpsBomRoutingRequest(string BomCode, string ProductName, string VersionCode, string WorkCenter, string ComponentsSummary, decimal StandardCost);

public sealed record OpsWorkOrderViewModel(Guid Id, string OrderNumber, string OrderType, string ProductName, decimal PlannedQty, decimal CompletedQty, decimal ScrapQty, DateOnly ScheduledDate, string Status);
public sealed record CreateOpsWorkOrderRequest(string OrderNumber, string OrderType, string ProductName, decimal PlannedQty, DateOnly ScheduledDate);
public sealed record UpdateWorkOrderProgressRequest(decimal CompletedQty, decimal ScrapQty, string Status);

public sealed record OpsQualityRecordViewModel(Guid Id, string RecordType, string ReferenceCode, string GateOrCategory, string Title, string InspectorOrOwner, string Severity, string Status, DateOnly OccurredDate, string Notes);
public sealed record CreateOpsQualityRecordRequest(string RecordType, string ReferenceCode, string GateOrCategory, string Title, string InspectorOrOwner, string Severity, DateOnly OccurredDate, string Notes);

public sealed record OpsLegalRecordViewModel(Guid Id, string RecordType, string ReferenceCode, string Title, string Counterparty, DateOnly ExpiryDate, string Status, string Notes);
public sealed record CreateOpsLegalRecordRequest(string RecordType, string ReferenceCode, string Title, string Counterparty, DateOnly ExpiryDate, string Notes);

public sealed record OpsFacilityRecordViewModel(Guid Id, string RecordType, string ReferenceCode, string AssetOrRoom, string Title, string RequestedBy, DateOnly ScheduledDate, decimal CostAmount, string Status);
public sealed record CreateOpsFacilityRecordRequest(string RecordType, string ReferenceCode, string AssetOrRoom, string Title, string RequestedBy, DateOnly ScheduledDate, decimal CostAmount);

public sealed record OpsMarketingItemViewModel(Guid Id, string ItemType, string Code, string Title, string ChannelOrRule, decimal BudgetOrDiscount, decimal RevenueGenerated, decimal RoiPercent, string Status);
public sealed record CreateOpsMarketingItemRequest(string ItemType, string Code, string Title, string ChannelOrRule, decimal BudgetOrDiscount, decimal RevenueGenerated);

public sealed record OpsCreativeItemViewModel(Guid Id, string ItemType, string Code, string Title, string AssigneeOrCreator, string StageOrCategory, decimal Amount, string Status);
public sealed record CreateOpsCreativeItemRequest(string ItemType, string Code, string Title, string AssigneeOrCreator, string StageOrCategory, decimal Amount);

public sealed record OpsProjectItemViewModel(Guid Id, string ItemType, string Code, string ProjectName, string OwnerName, decimal BudgetOrHours, decimal ActualCostOrBillable, decimal ProgressPercent, string Status);
public sealed record CreateOpsProjectItemRequest(string ItemType, string Code, string ProjectName, string OwnerName, decimal BudgetOrHours, decimal ActualCostOrBillable, decimal ProgressPercent);

public sealed record OpsPosTransactionViewModel(Guid Id, string ReceiptNumber, string Channel, string CustomerName, string ItemSummary, int ItemCount, decimal TotalAmount, string PaymentMethod, string Status, DateTimeOffset OccurredAt);
public sealed record CreateOpsPosTransactionRequest(string ReceiptNumber, string Channel, string CustomerName, string ItemSummary, int ItemCount, decimal TotalAmount, string PaymentMethod);

public sealed record StatusUpdateRequest(string Status);
public sealed record StageUpdateRequest(string Stage);

public sealed record ExecutiveBiSummaryViewModel(
    decimal TotalSalesRevenue,
    decimal TotalPosRevenue,
    decimal OutstandingAr,
    decimal OutstandingAp,
    decimal InventoryValueFifo,
    decimal LatestPayrollGross,
    decimal PayrollToRevenuePercent,
    decimal CashRunwayMonths,
    int LowStockSkuCount,
    int OpenQualityAlerts);

public sealed record UpdateOpsSupportTicketRequest(string RecordKind, string CustomerName, string Subject, string Priority, int SlaHours, string AssigneeName, string SerialNumber, string Status);
public sealed record UpdateOpsBomRoutingRequest(string ProductName, string VersionCode, string WorkCenter, string ComponentsSummary, decimal StandardCost, string Status);
public sealed record UpdateOpsWorkOrderRequest(string OrderType, string ProductName, decimal PlannedQty, decimal CompletedQty, decimal ScrapQty, DateOnly ScheduledDate, string Status);
public sealed record UpdateOpsQualityRecordRequest(string RecordType, string GateOrCategory, string Title, string InspectorOrOwner, string Severity, string Status, DateOnly OccurredDate, string Notes);
public sealed record UpdateOpsLegalRecordRequest(string RecordType, string Title, string Counterparty, DateOnly ExpiryDate, string Status, string Notes);
public sealed record UpdateOpsFacilityRecordRequest(string RecordType, string AssetOrRoom, string Title, string RequestedBy, DateOnly ScheduledDate, decimal CostAmount, string Status);
public sealed record UpdateOpsMarketingItemRequest(string ItemType, string Title, string ChannelOrRule, decimal BudgetOrDiscount, decimal RevenueGenerated, string Status);
public sealed record UpdateOpsCreativeItemRequest(string ItemType, string Title, string AssigneeOrCreator, string StageOrCategory, decimal Amount, string Status);
public sealed record UpdateOpsProjectItemRequest(string ItemType, string ProjectName, string OwnerName, decimal BudgetOrHours, decimal ActualCostOrBillable, decimal ProgressPercent, string Status);
