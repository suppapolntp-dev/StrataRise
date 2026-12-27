namespace StrataRise.Application.Features.Erp;

public sealed record ErpBusinessPartnerViewModel(
    Guid Id, string PartnerCode, string Name, string TaxId,
    bool IsCustomer, bool IsVendor, decimal CreditLimit,
    decimal ScorecardRating, int PaymentTermsDays, string Status,
    string EntityType = "COMPANY", string? Phone = null, string? Email = null,
    string? Website = null, string? Address = null, string? Province = null,
    string? Industry = null, string? Source = null, string? OwnerName = null,
    string? Tags = null, string? Notes = null);

public sealed record CreateErpBusinessPartnerRequest(
    string PartnerCode, string Name, string TaxId,
    bool IsCustomer, bool IsVendor, decimal CreditLimit,
    decimal ScorecardRating, int PaymentTermsDays,
    string? EntityType = null, string? Phone = null, string? Email = null,
    string? Website = null, string? Address = null, string? Province = null,
    string? Industry = null, string? Source = null, string? OwnerName = null,
    string? Tags = null, string? Notes = null);

public sealed record ErpDealLeadViewModel(
    Guid Id, string DealCode, string Title, string CustomerName,
    string OwnerName, string Stage, decimal ExpectedValue,
    int HealthScore, DateOnly ExpectedCloseDate,
    Guid? PartnerId = null, string? LossReason = null, string? LossNote = null,
    string EntityType = "COMPANY", string? ContactPhone = null, string? ContactEmail = null,
    string? ContactChannel = null, string? InterestedProduct = null,
    string? Source = null, string? Notes = null);

public sealed record CreateErpDealLeadRequest(
    string DealCode, string Title, string CustomerName,
    string OwnerName, string Stage, decimal ExpectedValue,
    int HealthScore, DateOnly ExpectedCloseDate,
    Guid? PartnerId = null, string? LossReason = null, string? LossNote = null,
    string? EntityType = null, string? ContactPhone = null, string? ContactEmail = null,
    string? ContactChannel = null, string? InterestedProduct = null,
    string? Source = null, string? Notes = null);

public sealed record UpdateStageRequest(string Stage, string? LossReason = null, string? LossNote = null);
public sealed record UpdateDocStatusRequest(string Status, string? ThreeWayMatchStatus = null);

public sealed record ErpSalesDocumentViewModel(
    Guid Id, string DocType, string DocNumber, string CustomerName,
    DateOnly IssueDate, decimal TotalAmount, decimal DepositAmount,
    string Status, string Notes,
    Guid? PartnerId = null, Guid? SourceDealId = null, Guid? SourceDocId = null,
    decimal SubtotalAmount = 0m, decimal DiscountAmount = 0m, decimal VatAmount = 0m);

public sealed record CreateErpSalesDocumentRequest(
    string DocType, string DocNumber, string CustomerName,
    DateOnly IssueDate, decimal TotalAmount, decimal DepositAmount, string Notes,
    Guid? PartnerId = null, Guid? SourceDealId = null);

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
    decimal CreditLimit, decimal ScorecardRating, int PaymentTermsDays, string Status,
    string? EntityType = null, string? Phone = null, string? Email = null,
    string? Website = null, string? Address = null, string? Province = null,
    string? Industry = null, string? Source = null, string? OwnerName = null,
    string? Tags = null, string? Notes = null);

public sealed record UpdateErpDealLeadRequest(
    string Title, string CustomerName, string OwnerName, string Stage,
    decimal ExpectedValue, int HealthScore, DateOnly ExpectedCloseDate,
    Guid? PartnerId = null, string? LossReason = null, string? LossNote = null,
    string? EntityType = null, string? ContactPhone = null, string? ContactEmail = null,
    string? ContactChannel = null, string? InterestedProduct = null,
    string? Source = null, string? Notes = null);

public sealed record UpdateErpSalesDocumentRequest(
    string DocType, string CustomerName, DateOnly IssueDate,
    decimal TotalAmount, decimal DepositAmount, string Status, string Notes,
    Guid? PartnerId = null);

public sealed record CrmPartnerContactViewModel(
    Guid Id, Guid PartnerId, string FullName, string Title,
    string Department, string Email, string Phone, string DecisionRole,
    bool IsPrimary, string Notes, DateTimeOffset CreatedAt);

public sealed record CreateCrmPartnerContactRequest(
    string FullName, string Title, string Department, string Email,
    string Phone, string DecisionRole, bool IsPrimary, string Notes = "");

public sealed record UpdateCrmPartnerContactRequest(
    string FullName, string Title, string Department, string Email,
    string Phone, string DecisionRole, bool IsPrimary, string Notes = "");

public sealed record CrmActivityViewModel(
    Guid Id, string ActivityType, string Subject, string Description,
    Guid? PartnerId, Guid? DealId, Guid? TicketId, string OwnerName,
    string Status, DateTimeOffset? DueAt, DateTimeOffset? CompletedAt,
    string Outcome, DateTimeOffset CreatedAt);

public sealed record CreateCrmActivityRequest(
    string ActivityType, string Subject, string Description,
    Guid? PartnerId, Guid? DealId, Guid? TicketId, string OwnerName,
    DateTimeOffset? DueAt, string Status = "OPEN", string Outcome = "");

public sealed record UpdateCrmActivityRequest(
    string ActivityType, string Subject, string Description,
    Guid? PartnerId, Guid? DealId, Guid? TicketId, string OwnerName,
    DateTimeOffset? DueAt, string Status, string Outcome);

public sealed record CompleteCrmActivityRequest(string Outcome = "");

public sealed record ErpSalesDocItemViewModel(
    Guid Id, Guid SalesDocumentId, Guid? InventoryItemId, string SkuCode,
    string Description, decimal Quantity, decimal UnitPrice,
    decimal DiscountPercent, decimal LineTotal, int SortOrder);

public sealed record SalesDocItemInput(
    Guid? InventoryItemId, string SkuCode, string Description,
    decimal Quantity, decimal UnitPrice, decimal DiscountPercent);

public sealed record ReplaceSalesDocItemsRequest(
    IReadOnlyList<SalesDocItemInput> Items, decimal HeaderDiscountAmount = 0m, bool ApplyVat = true);

public sealed record ConvertSalesDocRequest(string TargetDocType);

public sealed record ErpSalesDocDetailViewModel(
    ErpSalesDocumentViewModel Document,
    IReadOnlyList<ErpSalesDocItemViewModel> Items);

public sealed record ConvertSalesDocResultViewModel(
    string TargetDocType,
    ErpSalesDocumentViewModel? SalesDocument,
    ErpLedgerInvoiceViewModel? LedgerInvoice);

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
