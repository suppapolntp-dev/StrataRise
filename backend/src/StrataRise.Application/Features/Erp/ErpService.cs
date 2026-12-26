namespace StrataRise.Application.Features.Erp;

public sealed class ErpService
{
    private const decimal ThaiVatRate = 0.07m;
    private readonly IErpRepository _repository;

    public ErpService(IErpRepository repository)
    {
        _repository = repository;
    }

    public static decimal CalculateThaiVat(decimal baseAmount)
        => Math.Round(Math.Max(0m, baseAmount) * ThaiVatRate, 2);

    public static decimal CalculateWht(decimal baseAmount, decimal ratePercent)
        => Math.Round(Math.Max(0m, baseAmount) * (Math.Max(0m, ratePercent) / 100m), 2);

    public static string EvaluateBudgetStatus(decimal allocated, decimal spent, int thresholdPercent)
    {
        if (allocated <= 0) return "OK";
        var utilization = (spent / allocated) * 100m;
        if (utilization >= 100m) return "EXCEEDED";
        if (utilization >= thresholdPercent) return "WARNING";
        return "OK";
    }

    public Task<IReadOnlyList<ErpBusinessPartnerViewModel>> GetPartnersAsync(bool? isCustomer, bool? isVendor, CancellationToken ct) => _repository.GetPartnersAsync(isCustomer, isVendor, ct);
    public Task<ErpBusinessPartnerViewModel> GetPartnerByIdAsync(Guid id, CancellationToken ct) => _repository.GetPartnerByIdAsync(id, ct);
    public Task<ErpBusinessPartnerViewModel> CreatePartnerAsync(CreateErpBusinessPartnerRequest req, CancellationToken ct) => _repository.CreatePartnerAsync(req, ct);
    public Task<ErpBusinessPartnerViewModel> UpdatePartnerAsync(Guid id, UpdateErpBusinessPartnerRequest req, CancellationToken ct) => _repository.UpdatePartnerAsync(id, req, ct);
    public Task DeletePartnerAsync(Guid id, CancellationToken ct) => _repository.DeletePartnerAsync(id, ct);

    public Task<IReadOnlyList<CrmPartnerContactViewModel>> GetPartnerContactsAsync(Guid partnerId, CancellationToken ct) => _repository.GetPartnerContactsAsync(partnerId, ct);
    public Task<CrmPartnerContactViewModel> CreatePartnerContactAsync(Guid partnerId, CreateCrmPartnerContactRequest req, CancellationToken ct) => _repository.CreatePartnerContactAsync(partnerId, req, ct);
    public Task<CrmPartnerContactViewModel> UpdatePartnerContactAsync(Guid partnerId, Guid contactId, UpdateCrmPartnerContactRequest req, CancellationToken ct) => _repository.UpdatePartnerContactAsync(partnerId, contactId, req, ct);
    public Task DeletePartnerContactAsync(Guid partnerId, Guid contactId, CancellationToken ct) => _repository.DeletePartnerContactAsync(partnerId, contactId, ct);

    public Task<IReadOnlyList<CrmActivityViewModel>> GetActivitiesAsync(Guid? partnerId, Guid? dealId, Guid? ticketId, string? activityType, string? status, CancellationToken ct) => _repository.GetActivitiesAsync(partnerId, dealId, ticketId, activityType, status, ct);
    public Task<CrmActivityViewModel> CreateActivityAsync(CreateCrmActivityRequest req, CancellationToken ct) => _repository.CreateActivityAsync(req, ct);
    public Task<CrmActivityViewModel> UpdateActivityAsync(Guid id, UpdateCrmActivityRequest req, CancellationToken ct) => _repository.UpdateActivityAsync(id, req, ct);
    public Task<CrmActivityViewModel> CompleteActivityAsync(Guid id, string outcome, CancellationToken ct) => _repository.CompleteActivityAsync(id, outcome, ct);
    public Task DeleteActivityAsync(Guid id, CancellationToken ct) => _repository.DeleteActivityAsync(id, ct);

    public Task<IReadOnlyList<ErpDealLeadViewModel>> GetDealsAsync(CancellationToken ct) => _repository.GetDealsAsync(ct);
    public Task<ErpDealLeadViewModel> GetDealByIdAsync(Guid id, CancellationToken ct) => _repository.GetDealByIdAsync(id, ct);
    public Task<ErpDealLeadViewModel> CreateDealAsync(CreateErpDealLeadRequest req, CancellationToken ct) => _repository.CreateDealAsync(req, ct);
    public Task<ErpDealLeadViewModel> UpdateDealStageAsync(Guid id, string stage, string? lossReason, string? lossNote, CancellationToken ct) => _repository.UpdateDealStageAsync(id, stage, lossReason, lossNote, ct);
    public Task<ErpDealLeadViewModel> UpdateDealAsync(Guid id, UpdateErpDealLeadRequest req, CancellationToken ct) => _repository.UpdateDealAsync(id, req, ct);
    public Task DeleteDealAsync(Guid id, CancellationToken ct) => _repository.DeleteDealAsync(id, ct);
    public Task<ErpSalesDocumentViewModel> ConvertDealToQuoteAsync(Guid dealId, CancellationToken ct) => _repository.ConvertDealToQuoteAsync(dealId, ct);

    public Task<IReadOnlyList<ErpSalesDocumentViewModel>> GetSalesDocsAsync(string? docType, CancellationToken ct) => _repository.GetSalesDocsAsync(docType, ct);
    public Task<ErpSalesDocDetailViewModel> GetSalesDocDetailAsync(Guid id, CancellationToken ct) => _repository.GetSalesDocDetailAsync(id, ct);
    public Task<ErpSalesDocumentViewModel> CreateSalesDocAsync(CreateErpSalesDocumentRequest req, CancellationToken ct) => _repository.CreateSalesDocAsync(req, ct);
    public Task<ErpSalesDocumentViewModel> UpdateSalesDocStatusAsync(Guid id, string status, CancellationToken ct) => _repository.UpdateSalesDocStatusAsync(id, status, ct);
    public Task<ErpSalesDocumentViewModel> UpdateSalesDocAsync(Guid id, UpdateErpSalesDocumentRequest req, CancellationToken ct) => _repository.UpdateSalesDocAsync(id, req, ct);
    public Task DeleteSalesDocAsync(Guid id, CancellationToken ct) => _repository.DeleteSalesDocAsync(id, ct);
    public Task<ErpSalesDocDetailViewModel> ReplaceSalesDocItemsAsync(Guid salesDocId, ReplaceSalesDocItemsRequest req, CancellationToken ct) => _repository.ReplaceSalesDocItemsAsync(salesDocId, req, ct);
    public Task<ConvertSalesDocResultViewModel> ConvertSalesDocAsync(Guid salesDocId, string targetDocType, CancellationToken ct) => _repository.ConvertSalesDocAsync(salesDocId, targetDocType, ct);

    public Task<IReadOnlyList<ErpSalesTargetViewModel>> GetSalesTargetsAsync(CancellationToken ct) => _repository.GetSalesTargetsAsync(ct);
    public Task<ErpSalesTargetViewModel> CreateSalesTargetAsync(CreateErpSalesTargetRequest req, CancellationToken ct) => _repository.CreateSalesTargetAsync(req, ct);
    public Task<ErpSalesTargetViewModel> UpdateSalesTargetAsync(Guid id, UpdateErpSalesTargetRequest req, CancellationToken ct) => _repository.UpdateSalesTargetAsync(id, req, ct);
    public Task DeleteSalesTargetAsync(Guid id, CancellationToken ct) => _repository.DeleteSalesTargetAsync(id, ct);

    public Task<IReadOnlyList<ErpPurchaseDocumentViewModel>> GetPurchaseDocsAsync(string? docType, CancellationToken ct) => _repository.GetPurchaseDocsAsync(docType, ct);
    public Task<ErpPurchaseDocumentViewModel> CreatePurchaseDocAsync(CreateErpPurchaseDocumentRequest req, CancellationToken ct) => _repository.CreatePurchaseDocAsync(req, ct);
    public Task<ErpPurchaseDocumentViewModel> UpdatePurchaseDocStatusAsync(Guid id, string status, string? matchStatus, CancellationToken ct) => _repository.UpdatePurchaseDocStatusAsync(id, status, matchStatus, ct);
    public Task<ErpPurchaseDocumentViewModel> UpdatePurchaseDocAsync(Guid id, UpdateErpPurchaseDocumentRequest req, CancellationToken ct) => _repository.UpdatePurchaseDocAsync(id, req, ct);
    public Task DeletePurchaseDocAsync(Guid id, CancellationToken ct) => _repository.DeletePurchaseDocAsync(id, ct);

    public Task<IReadOnlyList<ErpInventoryItemViewModel>> GetInventoryItemsAsync(CancellationToken ct) => _repository.GetInventoryItemsAsync(ct);
    public Task<ErpInventoryItemViewModel> CreateInventoryItemAsync(CreateErpInventoryItemRequest req, CancellationToken ct) => _repository.CreateInventoryItemAsync(req, ct);
    public Task<ErpInventoryItemViewModel> UpdateInventoryItemAsync(Guid id, UpdateErpInventoryItemRequest req, CancellationToken ct) => _repository.UpdateInventoryItemAsync(id, req, ct);
    public Task DeleteInventoryItemAsync(Guid id, CancellationToken ct) => _repository.DeleteInventoryItemAsync(id, ct);

    public Task<IReadOnlyList<ErpStockMovementViewModel>> GetStockMovementsAsync(CancellationToken ct) => _repository.GetStockMovementsAsync(ct);
    public Task<ErpStockMovementViewModel> CreateStockMovementAsync(CreateErpStockMovementRequest req, CancellationToken ct) => _repository.CreateStockMovementAsync(req, ct);
    public Task DeleteStockMovementAsync(Guid id, CancellationToken ct) => _repository.DeleteStockMovementAsync(id, ct);

    public Task<IReadOnlyList<ErpCycleCountViewModel>> GetCycleCountsAsync(CancellationToken ct) => _repository.GetCycleCountsAsync(ct);
    public Task<ErpCycleCountViewModel> CreateCycleCountAsync(CreateErpCycleCountRequest req, CancellationToken ct) => _repository.CreateCycleCountAsync(req, ct);
    public Task<ErpCycleCountViewModel> VerifyCycleCountAsync(Guid id, decimal countedQuantity, CancellationToken ct) => _repository.VerifyCycleCountAsync(id, countedQuantity, ct);
    public Task<ErpCycleCountViewModel> UpdateCycleCountAsync(Guid id, UpdateErpCycleCountRequest req, CancellationToken ct) => _repository.UpdateCycleCountAsync(id, req, ct);
    public Task DeleteCycleCountAsync(Guid id, CancellationToken ct) => _repository.DeleteCycleCountAsync(id, ct);

    public Task<IReadOnlyList<ErpJournalEntryViewModel>> GetJournalEntriesAsync(CancellationToken ct) => _repository.GetJournalEntriesAsync(ct);
    public Task<ErpJournalEntryViewModel> CreateJournalEntryAsync(CreateErpJournalEntryRequest req, CancellationToken ct) => _repository.CreateJournalEntryAsync(req, ct);
    public Task<ErpJournalEntryViewModel> PostJournalEntryAsync(Guid id, CancellationToken ct) => _repository.PostJournalEntryAsync(id, ct);
    public Task<ErpJournalEntryViewModel> UpdateJournalEntryAsync(Guid id, UpdateErpJournalEntryRequest req, CancellationToken ct) => _repository.UpdateJournalEntryAsync(id, req, ct);
    public Task DeleteJournalEntryAsync(Guid id, CancellationToken ct) => _repository.DeleteJournalEntryAsync(id, ct);

    public Task<IReadOnlyList<ErpLedgerInvoiceViewModel>> GetLedgerInvoicesAsync(string? ledgerType, CancellationToken ct) => _repository.GetLedgerInvoicesAsync(ledgerType, ct);
    public Task<ErpLedgerInvoiceViewModel> CreateLedgerInvoiceAsync(CreateErpLedgerInvoiceRequest req, CancellationToken ct) => _repository.CreateLedgerInvoiceAsync(req, ct);
    public Task<ErpLedgerInvoiceViewModel> RecordInvoicePaymentAsync(Guid id, decimal amount, CancellationToken ct) => _repository.RecordInvoicePaymentAsync(id, amount, ct);
    public Task<ErpLedgerInvoiceViewModel> UpdateLedgerInvoiceAsync(Guid id, UpdateErpLedgerInvoiceRequest req, CancellationToken ct) => _repository.UpdateLedgerInvoiceAsync(id, req, ct);
    public Task DeleteLedgerInvoiceAsync(Guid id, CancellationToken ct) => _repository.DeleteLedgerInvoiceAsync(id, ct);

    public Task<IReadOnlyList<ErpTaxAssetRecordViewModel>> GetTaxAssetRecordsAsync(string? recordType, CancellationToken ct) => _repository.GetTaxAssetRecordsAsync(recordType, ct);
    public Task<ErpTaxAssetRecordViewModel> CreateTaxAssetRecordAsync(CreateErpTaxAssetRecordRequest req, CancellationToken ct)
    {
        var computed = req.RecordType.Equals("VAT", StringComparison.OrdinalIgnoreCase)
            ? CalculateThaiVat(req.BaseAmount)
            : CalculateWht(req.BaseAmount, req.RatePercent);
        return _repository.CreateTaxAssetRecordAsync(req, computed, ct);
    }
    public Task<ErpTaxAssetRecordViewModel> UpdateTaxAssetRecordAsync(Guid id, UpdateErpTaxAssetRecordRequest req, CancellationToken ct)
    {
        var computed = req.RecordType.Equals("VAT", StringComparison.OrdinalIgnoreCase)
            ? CalculateThaiVat(req.BaseAmount)
            : CalculateWht(req.BaseAmount, req.RatePercent);
        return _repository.UpdateTaxAssetRecordAsync(id, req, computed, ct);
    }
    public Task DeleteTaxAssetRecordAsync(Guid id, CancellationToken ct) => _repository.DeleteTaxAssetRecordAsync(id, ct);

    public Task<IReadOnlyList<ErpBudgetControlViewModel>> GetBudgetControlsAsync(CancellationToken ct) => _repository.GetBudgetControlsAsync(ct);
    public Task<ErpBudgetControlViewModel> CreateBudgetControlAsync(CreateErpBudgetControlRequest req, CancellationToken ct)
    {
        var status = EvaluateBudgetStatus(req.AllocatedAmount, req.SpentAmount, req.ThresholdPercent);
        return _repository.CreateBudgetControlAsync(req, status, ct);
    }
    public Task<ErpBudgetControlViewModel> UpdateBudgetControlAsync(Guid id, UpdateErpBudgetControlRequest req, CancellationToken ct)
    {
        var status = EvaluateBudgetStatus(req.AllocatedAmount, req.SpentAmount, req.ThresholdPercent);
        return _repository.UpdateBudgetControlAsync(id, req, status, ct);
    }
    public Task DeleteBudgetControlAsync(Guid id, CancellationToken ct) => _repository.DeleteBudgetControlAsync(id, ct);
}
