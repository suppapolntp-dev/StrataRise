namespace StrataRise.Application.Features.Erp;

public sealed record ErpBusinessPartnerViewModel(
    Guid Id, string PartnerCode, string Name, string TaxId,
    bool IsCustomer, bool IsVendor, decimal CreditLimit,
    decimal ScorecardRating, int PaymentTermsDays, string Status);

public sealed record CreateErpBusinessPartnerRequest(
    string PartnerCode, string Name, string TaxId,
    bool IsCustomer, bool IsVendor, decimal CreditLimit,
    decimal ScorecardRating, int PaymentTermsDays);

public sealed record ErpDealLeadViewModel(
    Guid Id, string DealCode, string Title, string CustomerName,
    string OwnerName, string Stage, decimal ExpectedValue,
    int HealthScore, DateOnly ExpectedCloseDate);

public sealed record CreateErpDealLeadRequest(
    string DealCode, string Title, string CustomerName,
    string OwnerName, string Stage, decimal ExpectedValue,
    int HealthScore, DateOnly ExpectedCloseDate);

public sealed record UpdateStageRequest(string Stage);
public sealed record UpdateDocStatusRequest(string Status, string? ThreeWayMatchStatus = null);

public sealed record ErpSalesDocumentViewModel(
    Guid Id, string DocType, string DocNumber, string CustomerName,
    DateOnly IssueDate, decimal TotalAmount, decimal DepositAmount,
    string Status, string Notes);

public sealed record CreateErpSalesDocumentRequest(
    string DocType, string DocNumber, string CustomerName,
    DateOnly IssueDate, decimal TotalAmount, decimal DepositAmount, string Notes);

public sealed record ErpSalesTargetViewModel(
    Guid Id, string PeriodCode, string RepName, string TeamName,
    decimal QuotaAmount, decimal ActualAmount, decimal AchievementPercent);

public sealed record CreateErpSalesTargetRequest(
    string PeriodCode, string RepName, string TeamName,
    decimal QuotaAmount, decimal ActualAmount);

public sealed record ErpPurchaseDocumentViewModel(
    Guid Id, string DocType, string DocNumber, string VendorName,
    DateOnly IssueDate, decimal TotalAmount, string ThreeWayMatchStatus, string Status);

public sealed record CreateErpPurchaseDocumentRequest(
    string DocType, string DocNumber, string VendorName,
    DateOnly IssueDate, decimal TotalAmount);

public sealed record ErpInventoryItemViewModel(
    Guid Id, string SkuCode, string Name, string WarehouseCode,
    string BinLocation, string UnitOfMeasure, decimal QuantityOnHand,
    decimal ReorderPoint, decimal UnitCostFifo, DateOnly? ExpiryDate, bool IsActive);

public sealed record CreateErpInventoryItemRequest(
    string SkuCode, string Name, string WarehouseCode,
    string BinLocation, string UnitOfMeasure, decimal QuantityOnHand,
    decimal ReorderPoint, decimal UnitCostFifo, DateOnly? ExpiryDate);

public sealed record ErpStockMovementViewModel(
    Guid Id, string MovementNumber, string MovementType, string SkuCode,
    string ItemName, string WarehouseCode, decimal Quantity,
    decimal UnitCost, string ReferenceDoc, DateTimeOffset OccurredAt);

public sealed record CreateErpStockMovementRequest(
    string MovementNumber, string MovementType, string SkuCode,
    string ItemName, string WarehouseCode, decimal Quantity,
    decimal UnitCost, string ReferenceDoc);

public sealed record ErpCycleCountViewModel(
    Guid Id, string CountNumber, string WarehouseCode, string SkuCode,
    decimal SystemQuantity, decimal CountedQuantity, decimal Variance,
    string Status, DateOnly CountDate);

public sealed record CreateErpCycleCountRequest(
    string CountNumber, string WarehouseCode, string SkuCode,
    decimal SystemQuantity, decimal CountedQuantity, DateOnly CountDate);

public sealed record VerifyCycleCountRequest(decimal CountedQuantity);

public sealed record ErpJournalEntryViewModel(
    Guid Id, string EntryNumber, DateOnly EntryDate, string PeriodCode,
    string AccountCode, string AccountName, string Description,
    decimal DebitAmount, decimal CreditAmount, string CostCenter, string Status);

public sealed record CreateErpJournalEntryRequest(
    string EntryNumber, DateOnly EntryDate, string PeriodCode,
    string AccountCode, string AccountName, string Description,
    decimal DebitAmount, decimal CreditAmount, string CostCenter);

public sealed record ErpLedgerInvoiceViewModel(
    Guid Id, string LedgerType, string InvoiceNumber, string PartnerName,
    DateOnly IssueDate, DateOnly DueDate, decimal Amount, decimal PaidAmount,
    decimal Balance, string CurrencyCode, string Status);

public sealed record CreateErpLedgerInvoiceRequest(
    string LedgerType, string InvoiceNumber, string PartnerName,
    DateOnly IssueDate, DateOnly DueDate, decimal Amount, string CurrencyCode);

public sealed record RecordPaymentRequest(decimal PaymentAmount);

public sealed record ErpTaxAssetRecordViewModel(
    Guid Id, string RecordType, string ReferenceCode, string Title,
    string PeriodCode, decimal BaseAmount, decimal TaxOrDepreciationAmount, string Status);

public sealed record CreateErpTaxAssetRecordRequest(
    string RecordType, string ReferenceCode, string Title,
    string PeriodCode, decimal BaseAmount, decimal RatePercent);

public sealed record ErpBudgetControlViewModel(
    Guid Id, string BudgetCode, string FiscalYear, string DepartmentName,
    string ProjectName, decimal AllocatedAmount, decimal SpentAmount,
    decimal UtilizationPercent, int ThresholdPercent, string Status);

public sealed record CreateErpBudgetControlRequest(
    string BudgetCode, string FiscalYear, string DepartmentName,
    string ProjectName, decimal AllocatedAmount, decimal SpentAmount, int ThresholdPercent);

public sealed record UpdateErpBusinessPartnerRequest(
    string Name, string TaxId, bool IsCustomer, bool IsVendor,
    decimal CreditLimit, decimal ScorecardRating, int PaymentTermsDays, string Status);

public sealed record UpdateErpDealLeadRequest(
    string Title, string CustomerName, string OwnerName, string Stage,
    decimal ExpectedValue, int HealthScore, DateOnly ExpectedCloseDate);

public sealed record UpdateErpSalesDocumentRequest(
    string DocType, string CustomerName, DateOnly IssueDate,
    decimal TotalAmount, decimal DepositAmount, string Status, string Notes);

public sealed record UpdateErpSalesTargetRequest(
    string PeriodCode, string RepName, string TeamName,
    decimal QuotaAmount, decimal ActualAmount);

public sealed record UpdateErpPurchaseDocumentRequest(
    string DocType, string VendorName, DateOnly IssueDate,
    decimal TotalAmount, string ThreeWayMatchStatus, string Status);

public sealed record UpdateErpInventoryItemRequest(
    string Name, string WarehouseCode, string BinLocation, string UnitOfMeasure,
    decimal QuantityOnHand, decimal ReorderPoint, decimal UnitCostFifo, DateOnly? ExpiryDate, bool IsActive);

public sealed record UpdateErpCycleCountRequest(
    string WarehouseCode, string SkuCode, decimal SystemQuantity,
    decimal CountedQuantity, DateOnly CountDate, string Status);

public sealed record UpdateErpJournalEntryRequest(
    DateOnly EntryDate, string PeriodCode, string AccountCode, string AccountName,
    string Description, decimal DebitAmount, decimal CreditAmount, string CostCenter);

public sealed record UpdateErpLedgerInvoiceRequest(
    string LedgerType, string PartnerName, DateOnly IssueDate, DateOnly DueDate,
    decimal Amount, decimal PaidAmount, string CurrencyCode, string Status);

public sealed record UpdateErpTaxAssetRecordRequest(
    string RecordType, string Title, string PeriodCode,
    decimal BaseAmount, decimal RatePercent, string Status);

public sealed record UpdateErpBudgetControlRequest(
    string FiscalYear, string DepartmentName, string ProjectName,
    decimal AllocatedAmount, decimal SpentAmount, int ThresholdPercent);
