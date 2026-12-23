using Microsoft.AspNetCore.Mvc;
using StrataRise.Application.Features.Erp;
using StrataRise.WebApi.Security;

namespace StrataRise.WebApi.Controllers.v1;

[ApiController]
[Route("api/v1/erp")]
[AllowPlatformAdminTenantScope]
public sealed class ErpController : ControllerBase
{
    private readonly ErpService _erp;

    public ErpController(ErpService erp)
    {
        _erp = erp;
    }

    // Sales
    [HttpGet("deals")]
    [RequirePermission("sales.manage")]
    public Task<IReadOnlyList<ErpDealLeadViewModel>> GetDeals(CancellationToken ct) => _erp.GetDealsAsync(ct);

    [HttpPost("deals")]
    [RequirePermission("sales.manage")]
    public Task<ErpDealLeadViewModel> CreateDeal([FromBody] CreateErpDealLeadRequest req, CancellationToken ct) => _erp.CreateDealAsync(req, ct);

    [HttpPut("deals/{id:guid}/stage")]
    [RequirePermission("sales.manage")]
    public Task<ErpDealLeadViewModel> UpdateDealStage(Guid id, [FromBody] UpdateStageRequest req, CancellationToken ct) => _erp.UpdateDealStageAsync(id, req.Stage, ct);

    [HttpGet("sales-docs")]
    [RequirePermission("sales.manage")]
    public Task<IReadOnlyList<ErpSalesDocumentViewModel>> GetSalesDocs([FromQuery] string? docType, CancellationToken ct) => _erp.GetSalesDocsAsync(docType, ct);

    [HttpPost("sales-docs")]
    [RequirePermission("sales.manage")]
    public Task<ErpSalesDocumentViewModel> CreateSalesDoc([FromBody] CreateErpSalesDocumentRequest req, CancellationToken ct) => _erp.CreateSalesDocAsync(req, ct);

    [HttpPut("sales-docs/{id:guid}/status")]
    [RequirePermission("sales.manage")]
    public Task<ErpSalesDocumentViewModel> UpdateSalesDocStatus(Guid id, [FromBody] UpdateDocStatusRequest req, CancellationToken ct) => _erp.UpdateSalesDocStatusAsync(id, req.Status, ct);

    [HttpGet("sales-targets")]
    [RequirePermission("sales.manage")]
    public Task<IReadOnlyList<ErpSalesTargetViewModel>> GetSalesTargets(CancellationToken ct) => _erp.GetSalesTargetsAsync(ct);

    [HttpPost("sales-targets")]
    [RequirePermission("sales.manage")]
    public Task<ErpSalesTargetViewModel> CreateSalesTarget([FromBody] CreateErpSalesTargetRequest req, CancellationToken ct) => _erp.CreateSalesTargetAsync(req, ct);

    // Procurement
    [HttpGet("partners")]
    [RequirePermission("procurement.manage")]
    public Task<IReadOnlyList<ErpBusinessPartnerViewModel>> GetPartners(CancellationToken ct) => _erp.GetPartnersAsync(ct);

    [HttpPost("partners")]
    [RequirePermission("procurement.manage")]
    public Task<ErpBusinessPartnerViewModel> CreatePartner([FromBody] CreateErpBusinessPartnerRequest req, CancellationToken ct) => _erp.CreatePartnerAsync(req, ct);

    [HttpGet("purchase-docs")]
    [RequirePermission("procurement.manage")]
    public Task<IReadOnlyList<ErpPurchaseDocumentViewModel>> GetPurchaseDocs([FromQuery] string? docType, CancellationToken ct) => _erp.GetPurchaseDocsAsync(docType, ct);

    [HttpPost("purchase-docs")]
    [RequirePermission("procurement.manage")]
    public Task<ErpPurchaseDocumentViewModel> CreatePurchaseDoc([FromBody] CreateErpPurchaseDocumentRequest req, CancellationToken ct) => _erp.CreatePurchaseDocAsync(req, ct);

    [HttpPut("purchase-docs/{id:guid}/status")]
    [RequirePermission("procurement.manage")]
    public Task<ErpPurchaseDocumentViewModel> UpdatePurchaseDocStatus(Guid id, [FromBody] UpdateDocStatusRequest req, CancellationToken ct) => _erp.UpdatePurchaseDocStatusAsync(id, req.Status, req.ThreeWayMatchStatus, ct);

    // Inventory
    [HttpGet("skus")]
    [RequirePermission("inventory.manage")]
    public Task<IReadOnlyList<ErpInventoryItemViewModel>> GetSkus(CancellationToken ct) => _erp.GetInventoryItemsAsync(ct);

    [HttpPost("skus")]
    [RequirePermission("inventory.manage")]
    public Task<ErpInventoryItemViewModel> CreateSku([FromBody] CreateErpInventoryItemRequest req, CancellationToken ct) => _erp.CreateInventoryItemAsync(req, ct);

    [HttpGet("stock-movements")]
    [RequirePermission("inventory.manage")]
    public Task<IReadOnlyList<ErpStockMovementViewModel>> GetMovements(CancellationToken ct) => _erp.GetStockMovementsAsync(ct);

    [HttpPost("stock-movements")]
    [RequirePermission("inventory.manage")]
    public Task<ErpStockMovementViewModel> CreateMovement([FromBody] CreateErpStockMovementRequest req, CancellationToken ct) => _erp.CreateStockMovementAsync(req, ct);

    [HttpGet("cycle-counts")]
    [RequirePermission("inventory.manage")]
    public Task<IReadOnlyList<ErpCycleCountViewModel>> GetCycleCounts(CancellationToken ct) => _erp.GetCycleCountsAsync(ct);

    [HttpPost("cycle-counts")]
    [RequirePermission("inventory.manage")]
    public Task<ErpCycleCountViewModel> CreateCycleCount([FromBody] CreateErpCycleCountRequest req, CancellationToken ct) => _erp.CreateCycleCountAsync(req, ct);

    [HttpPut("cycle-counts/{id:guid}/verify")]
    [RequirePermission("inventory.manage")]
    public Task<ErpCycleCountViewModel> VerifyCycleCount(Guid id, [FromBody] VerifyCycleCountRequest req, CancellationToken ct) => _erp.VerifyCycleCountAsync(id, req.CountedQuantity, ct);

    // Accounting
    [HttpGet("journal-entries")]
    [RequirePermission("accounting.manage")]
    public Task<IReadOnlyList<ErpJournalEntryViewModel>> GetJournals(CancellationToken ct) => _erp.GetJournalEntriesAsync(ct);

    [HttpPost("journal-entries")]
    [RequirePermission("accounting.manage")]
    public Task<ErpJournalEntryViewModel> CreateJournal([FromBody] CreateErpJournalEntryRequest req, CancellationToken ct) => _erp.CreateJournalEntryAsync(req, ct);

    [HttpPost("journal-entries/{id:guid}/post")]
    [RequirePermission("accounting.manage")]
    public Task<ErpJournalEntryViewModel> PostJournal(Guid id, CancellationToken ct) => _erp.PostJournalEntryAsync(id, ct);

    [HttpGet("ledger-invoices")]
    [RequirePermission("accounting.manage")]
    public Task<IReadOnlyList<ErpLedgerInvoiceViewModel>> GetLedgerInvoices([FromQuery] string? ledgerType, CancellationToken ct) => _erp.GetLedgerInvoicesAsync(ledgerType, ct);

    [HttpPost("ledger-invoices")]
    [RequirePermission("accounting.manage")]
    public Task<ErpLedgerInvoiceViewModel> CreateLedgerInvoice([FromBody] CreateErpLedgerInvoiceRequest req, CancellationToken ct) => _erp.CreateLedgerInvoiceAsync(req, ct);

    [HttpPost("ledger-invoices/{id:guid}/pay")]
    [RequirePermission("accounting.manage")]
    public Task<ErpLedgerInvoiceViewModel> PayLedgerInvoice(Guid id, [FromBody] RecordPaymentRequest req, CancellationToken ct) => _erp.RecordInvoicePaymentAsync(id, req.PaymentAmount, ct);

    [HttpGet("tax-assets")]
    [RequirePermission("accounting.manage")]
    public Task<IReadOnlyList<ErpTaxAssetRecordViewModel>> GetTaxAssets([FromQuery] string? recordType, CancellationToken ct) => _erp.GetTaxAssetRecordsAsync(recordType, ct);

    [HttpPost("tax-assets")]
    [RequirePermission("accounting.manage")]
    public Task<ErpTaxAssetRecordViewModel> CreateTaxAsset([FromBody] CreateErpTaxAssetRecordRequest req, CancellationToken ct) => _erp.CreateTaxAssetRecordAsync(req, ct);

    [HttpGet("budgets")]
    [RequirePermission("accounting.manage")]
    public Task<IReadOnlyList<ErpBudgetControlViewModel>> GetBudgets(CancellationToken ct) => _erp.GetBudgetControlsAsync(ct);

    [HttpPost("budgets")]
    [RequirePermission("accounting.manage")]
    public Task<ErpBudgetControlViewModel> CreateBudget([FromBody] CreateErpBudgetControlRequest req, CancellationToken ct) => _erp.CreateBudgetControlAsync(req, ct);

    [HttpPut("deals/{id:guid}")]
    [RequirePermission("sales.manage")]
    public Task<ErpDealLeadViewModel> UpdateDeal(Guid id, [FromBody] UpdateErpDealLeadRequest req, CancellationToken ct) => _erp.UpdateDealAsync(id, req, ct);

    [HttpDelete("deals/{id:guid}")]
    [RequirePermission("sales.manage")]
    public async Task<IActionResult> DeleteDeal(Guid id, CancellationToken ct) { await _erp.DeleteDealAsync(id, ct); return NoContent(); }

    [HttpPut("sales-docs/{id:guid}")]
    [RequirePermission("sales.manage")]
    public Task<ErpSalesDocumentViewModel> UpdateSalesDoc(Guid id, [FromBody] UpdateErpSalesDocumentRequest req, CancellationToken ct) => _erp.UpdateSalesDocAsync(id, req, ct);

    [HttpDelete("sales-docs/{id:guid}")]
    [RequirePermission("sales.manage")]
    public async Task<IActionResult> DeleteSalesDoc(Guid id, CancellationToken ct) { await _erp.DeleteSalesDocAsync(id, ct); return NoContent(); }

    [HttpPut("sales-targets/{id:guid}")]
    [RequirePermission("sales.manage")]
    public Task<ErpSalesTargetViewModel> UpdateSalesTarget(Guid id, [FromBody] UpdateErpSalesTargetRequest req, CancellationToken ct) => _erp.UpdateSalesTargetAsync(id, req, ct);

    [HttpDelete("sales-targets/{id:guid}")]
    [RequirePermission("sales.manage")]
    public async Task<IActionResult> DeleteSalesTarget(Guid id, CancellationToken ct) { await _erp.DeleteSalesTargetAsync(id, ct); return NoContent(); }

    [HttpPut("partners/{id:guid}")]
    [RequirePermission("procurement.manage")]
    public Task<ErpBusinessPartnerViewModel> UpdatePartner(Guid id, [FromBody] UpdateErpBusinessPartnerRequest req, CancellationToken ct) => _erp.UpdatePartnerAsync(id, req, ct);

    [HttpDelete("partners/{id:guid}")]
    [RequirePermission("procurement.manage")]
    public async Task<IActionResult> DeletePartner(Guid id, CancellationToken ct) { await _erp.DeletePartnerAsync(id, ct); return NoContent(); }

    [HttpPut("purchase-docs/{id:guid}")]
    [RequirePermission("procurement.manage")]
    public Task<ErpPurchaseDocumentViewModel> UpdatePurchaseDoc(Guid id, [FromBody] UpdateErpPurchaseDocumentRequest req, CancellationToken ct) => _erp.UpdatePurchaseDocAsync(id, req, ct);

    [HttpDelete("purchase-docs/{id:guid}")]
    [RequirePermission("procurement.manage")]
    public async Task<IActionResult> DeletePurchaseDoc(Guid id, CancellationToken ct) { await _erp.DeletePurchaseDocAsync(id, ct); return NoContent(); }

    [HttpPut("skus/{id:guid}")]
    [RequirePermission("inventory.manage")]
    public Task<ErpInventoryItemViewModel> UpdateSku(Guid id, [FromBody] UpdateErpInventoryItemRequest req, CancellationToken ct) => _erp.UpdateInventoryItemAsync(id, req, ct);

    [HttpDelete("skus/{id:guid}")]
    [RequirePermission("inventory.manage")]
    public async Task<IActionResult> DeleteSku(Guid id, CancellationToken ct) { await _erp.DeleteInventoryItemAsync(id, ct); return NoContent(); }

    [HttpDelete("stock-movements/{id:guid}")]
    [RequirePermission("inventory.manage")]
    public async Task<IActionResult> DeleteMovement(Guid id, CancellationToken ct) { await _erp.DeleteStockMovementAsync(id, ct); return NoContent(); }

    [HttpPut("cycle-counts/{id:guid}")]
    [RequirePermission("inventory.manage")]
    public Task<ErpCycleCountViewModel> UpdateCycleCount(Guid id, [FromBody] UpdateErpCycleCountRequest req, CancellationToken ct) => _erp.UpdateCycleCountAsync(id, req, ct);

    [HttpDelete("cycle-counts/{id:guid}")]
    [RequirePermission("inventory.manage")]
    public async Task<IActionResult> DeleteCycleCount(Guid id, CancellationToken ct) { await _erp.DeleteCycleCountAsync(id, ct); return NoContent(); }

    [HttpPut("journal-entries/{id:guid}")]
    [RequirePermission("accounting.manage")]
    public Task<ErpJournalEntryViewModel> UpdateJournal(Guid id, [FromBody] UpdateErpJournalEntryRequest req, CancellationToken ct) => _erp.UpdateJournalEntryAsync(id, req, ct);

    [HttpDelete("journal-entries/{id:guid}")]
    [RequirePermission("accounting.manage")]
    public async Task<IActionResult> DeleteJournal(Guid id, CancellationToken ct) { await _erp.DeleteJournalEntryAsync(id, ct); return NoContent(); }

    [HttpPut("ledger-invoices/{id:guid}")]
    [RequirePermission("accounting.manage")]
    public Task<ErpLedgerInvoiceViewModel> UpdateLedgerInvoice(Guid id, [FromBody] UpdateErpLedgerInvoiceRequest req, CancellationToken ct) => _erp.UpdateLedgerInvoiceAsync(id, req, ct);

    [HttpDelete("ledger-invoices/{id:guid}")]
    [RequirePermission("accounting.manage")]
    public async Task<IActionResult> DeleteLedgerInvoice(Guid id, CancellationToken ct) { await _erp.DeleteLedgerInvoiceAsync(id, ct); return NoContent(); }

    [HttpPut("tax-assets/{id:guid}")]
    [RequirePermission("accounting.manage")]
    public Task<ErpTaxAssetRecordViewModel> UpdateTaxAsset(Guid id, [FromBody] UpdateErpTaxAssetRecordRequest req, CancellationToken ct) => _erp.UpdateTaxAssetRecordAsync(id, req, ct);

    [HttpDelete("tax-assets/{id:guid}")]
    [RequirePermission("accounting.manage")]
    public async Task<IActionResult> DeleteTaxAsset(Guid id, CancellationToken ct) { await _erp.DeleteTaxAssetRecordAsync(id, ct); return NoContent(); }

    [HttpPut("budgets/{id:guid}")]
    [RequirePermission("accounting.manage")]
    public Task<ErpBudgetControlViewModel> UpdateBudget(Guid id, [FromBody] UpdateErpBudgetControlRequest req, CancellationToken ct) => _erp.UpdateBudgetControlAsync(id, req, ct);

    [HttpDelete("budgets/{id:guid}")]
    [RequirePermission("accounting.manage")]
    public async Task<IActionResult> DeleteBudget(Guid id, CancellationToken ct) { await _erp.DeleteBudgetControlAsync(id, ct); return NoContent(); }
}
