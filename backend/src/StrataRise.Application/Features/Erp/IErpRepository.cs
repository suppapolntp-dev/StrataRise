namespace StrataRise.Application.Features.Erp;

public interface IErpRepository
{
    Task<IReadOnlyList<ErpBusinessPartnerViewModel>> GetPartnersAsync(bool? isCustomer, bool? isVendor, CancellationToken ct);
    Task<ErpBusinessPartnerViewModel> GetPartnerByIdAsync(Guid id, CancellationToken ct);
    Task<ErpBusinessPartnerViewModel> CreatePartnerAsync(CreateErpBusinessPartnerRequest req, CancellationToken ct);
    Task<ErpBusinessPartnerViewModel> UpdatePartnerAsync(Guid id, UpdateErpBusinessPartnerRequest req, CancellationToken ct);
    Task DeletePartnerAsync(Guid id, CancellationToken ct);

    Task<IReadOnlyList<CrmPartnerContactViewModel>> GetPartnerContactsAsync(Guid partnerId, CancellationToken ct);
    Task<CrmPartnerContactViewModel> CreatePartnerContactAsync(Guid partnerId, CreateCrmPartnerContactRequest req, CancellationToken ct);
    Task<CrmPartnerContactViewModel> UpdatePartnerContactAsync(Guid partnerId, Guid contactId, UpdateCrmPartnerContactRequest req, CancellationToken ct);
    Task DeletePartnerContactAsync(Guid partnerId, Guid contactId, CancellationToken ct);

    Task<IReadOnlyList<CrmActivityViewModel>> GetActivitiesAsync(Guid? partnerId, Guid? dealId, Guid? ticketId, string? activityType, string? status, CancellationToken ct);
    Task<CrmActivityViewModel> CreateActivityAsync(CreateCrmActivityRequest req, CancellationToken ct);
    Task<CrmActivityViewModel> UpdateActivityAsync(Guid id, UpdateCrmActivityRequest req, CancellationToken ct);
    Task<CrmActivityViewModel> CompleteActivityAsync(Guid id, string outcome, CancellationToken ct);
    Task DeleteActivityAsync(Guid id, CancellationToken ct);

    Task<IReadOnlyList<ErpDealLeadViewModel>> GetDealsAsync(CancellationToken ct);
    Task<ErpDealLeadViewModel> GetDealByIdAsync(Guid id, CancellationToken ct);
    Task<ErpDealLeadViewModel> CreateDealAsync(CreateErpDealLeadRequest req, CancellationToken ct);
    Task<ErpDealLeadViewModel> UpdateDealStageAsync(Guid id, string stage, string? lossReason, string? lossNote, CancellationToken ct);
    Task<ErpDealLeadViewModel> UpdateDealAsync(Guid id, UpdateErpDealLeadRequest req, CancellationToken ct);
    Task DeleteDealAsync(Guid id, CancellationToken ct);
    Task<ErpSalesDocumentViewModel> ConvertDealToQuoteAsync(Guid dealId, CancellationToken ct);

    Task<IReadOnlyList<ErpSalesDocumentViewModel>> GetSalesDocsAsync(string? docType, CancellationToken ct);
    Task<ErpSalesDocDetailViewModel> GetSalesDocDetailAsync(Guid id, CancellationToken ct);
    Task<ErpSalesDocumentViewModel> CreateSalesDocAsync(CreateErpSalesDocumentRequest req, CancellationToken ct);
    Task<ErpSalesDocumentViewModel> UpdateSalesDocStatusAsync(Guid id, string status, CancellationToken ct);
    Task<ErpSalesDocumentViewModel> UpdateSalesDocAsync(Guid id, UpdateErpSalesDocumentRequest req, CancellationToken ct);
    Task DeleteSalesDocAsync(Guid id, CancellationToken ct);
    Task<ErpSalesDocDetailViewModel> ReplaceSalesDocItemsAsync(Guid salesDocId, ReplaceSalesDocItemsRequest req, CancellationToken ct);
    Task<ConvertSalesDocResultViewModel> ConvertSalesDocAsync(Guid salesDocId, string targetDocType, CancellationToken ct);

    Task<IReadOnlyList<ErpSalesTargetViewModel>> GetSalesTargetsAsync(CancellationToken ct);
    Task<ErpSalesTargetViewModel> CreateSalesTargetAsync(CreateErpSalesTargetRequest req, CancellationToken ct);
    Task<ErpSalesTargetViewModel> UpdateSalesTargetAsync(Guid id, UpdateErpSalesTargetRequest req, CancellationToken ct);
    Task DeleteSalesTargetAsync(Guid id, CancellationToken ct);

    Task<IReadOnlyList<ErpPurchaseDocumentViewModel>> GetPurchaseDocsAsync(string? docType, CancellationToken ct);
    Task<ErpPurchaseDocumentViewModel> CreatePurchaseDocAsync(CreateErpPurchaseDocumentRequest req, CancellationToken ct);
    Task<ErpPurchaseDocumentViewModel> UpdatePurchaseDocStatusAsync(Guid id, string status, string? matchStatus, CancellationToken ct);
    Task<ErpPurchaseDocumentViewModel> UpdatePurchaseDocAsync(Guid id, UpdateErpPurchaseDocumentRequest req, CancellationToken ct);
    Task DeletePurchaseDocAsync(Guid id, CancellationToken ct);

    Task<IReadOnlyList<ErpInventoryItemViewModel>> GetInventoryItemsAsync(CancellationToken ct);
    Task<ErpInventoryItemViewModel> CreateInventoryItemAsync(CreateErpInventoryItemRequest req, CancellationToken ct);
    Task<ErpInventoryItemViewModel> UpdateInventoryItemAsync(Guid id, UpdateErpInventoryItemRequest req, CancellationToken ct);
    Task DeleteInventoryItemAsync(Guid id, CancellationToken ct);

    Task<IReadOnlyList<ErpStockMovementViewModel>> GetStockMovementsAsync(CancellationToken ct);
    Task<ErpStockMovementViewModel> CreateStockMovementAsync(CreateErpStockMovementRequest req, CancellationToken ct);
    Task DeleteStockMovementAsync(Guid id, CancellationToken ct);

    Task<IReadOnlyList<ErpCycleCountViewModel>> GetCycleCountsAsync(CancellationToken ct);
    Task<ErpCycleCountViewModel> CreateCycleCountAsync(CreateErpCycleCountRequest req, CancellationToken ct);
    Task<ErpCycleCountViewModel> VerifyCycleCountAsync(Guid id, decimal countedQuantity, CancellationToken ct);
    Task<ErpCycleCountViewModel> UpdateCycleCountAsync(Guid id, UpdateErpCycleCountRequest req, CancellationToken ct);
    Task DeleteCycleCountAsync(Guid id, CancellationToken ct);

    Task<IReadOnlyList<ErpJournalEntryViewModel>> GetJournalEntriesAsync(CancellationToken ct);
    Task<ErpJournalEntryViewModel> CreateJournalEntryAsync(CreateErpJournalEntryRequest req, CancellationToken ct);
    Task<ErpJournalEntryViewModel> PostJournalEntryAsync(Guid id, CancellationToken ct);
    Task<ErpJournalEntryViewModel> UpdateJournalEntryAsync(Guid id, UpdateErpJournalEntryRequest req, CancellationToken ct);
    Task DeleteJournalEntryAsync(Guid id, CancellationToken ct);

    Task<IReadOnlyList<ErpLedgerInvoiceViewModel>> GetLedgerInvoicesAsync(string? ledgerType, CancellationToken ct);
    Task<ErpLedgerInvoiceViewModel> CreateLedgerInvoiceAsync(CreateErpLedgerInvoiceRequest req, CancellationToken ct);
    Task<ErpLedgerInvoiceViewModel> RecordInvoicePaymentAsync(Guid id, decimal amount, CancellationToken ct);
    Task<ErpLedgerInvoiceViewModel> UpdateLedgerInvoiceAsync(Guid id, UpdateErpLedgerInvoiceRequest req, CancellationToken ct);
    Task DeleteLedgerInvoiceAsync(Guid id, CancellationToken ct);

    Task<IReadOnlyList<ErpTaxAssetRecordViewModel>> GetTaxAssetRecordsAsync(string? recordType, CancellationToken ct);
    Task<ErpTaxAssetRecordViewModel> CreateTaxAssetRecordAsync(CreateErpTaxAssetRecordRequest req, decimal computedAmount, CancellationToken ct);
    Task<ErpTaxAssetRecordViewModel> UpdateTaxAssetRecordAsync(Guid id, UpdateErpTaxAssetRecordRequest req, decimal computedAmount, CancellationToken ct);
    Task DeleteTaxAssetRecordAsync(Guid id, CancellationToken ct);

    Task<IReadOnlyList<ErpBudgetControlViewModel>> GetBudgetControlsAsync(CancellationToken ct);
    Task<ErpBudgetControlViewModel> CreateBudgetControlAsync(CreateErpBudgetControlRequest req, string status, CancellationToken ct);
    Task<ErpBudgetControlViewModel> UpdateBudgetControlAsync(Guid id, UpdateErpBudgetControlRequest req, string status, CancellationToken ct);
    Task DeleteBudgetControlAsync(Guid id, CancellationToken ct);
}
