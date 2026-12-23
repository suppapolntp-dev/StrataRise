using Microsoft.EntityFrameworkCore;
using StrataRise.Application.Common.Interfaces;
using StrataRise.Application.Features.Erp;
using StrataRise.Domain.Common;
using StrataRise.Domain.Entities.Erp;

namespace StrataRise.Infrastructure.Persistence.Repositories;

public sealed class ErpRepository : IErpRepository
{
    private readonly AppDbContext _dbContext;
    private readonly ITenantContext _tenantContext;

    public ErpRepository(AppDbContext dbContext, ITenantContext tenantContext)
    {
        _dbContext = dbContext;
        _tenantContext = tenantContext;
    }

    private Guid RequireTenantId()
    {
        if (!_tenantContext.CurrentTenantId.HasValue)
            throw new DomainException("Active tenant context is required.");
        return _tenantContext.CurrentTenantId.Value;
    }

    public async Task<IReadOnlyList<ErpBusinessPartnerViewModel>> GetPartnersAsync(CancellationToken ct)
        => await _dbContext.ErpBusinessPartners.AsNoTracking()
            .OrderBy(x => x.PartnerCode)
            .Select(x => new ErpBusinessPartnerViewModel(x.Id, x.PartnerCode, x.Name, x.TaxId, x.IsCustomer, x.IsVendor, x.CreditLimit, x.ScorecardRating, x.PaymentTermsDays, x.Status))
            .ToListAsync(ct);

    public async Task<ErpBusinessPartnerViewModel> CreatePartnerAsync(CreateErpBusinessPartnerRequest req, CancellationToken ct)
    {
        var e = ErpBusinessPartner.Create(RequireTenantId(), req.PartnerCode, req.Name, req.TaxId, req.IsCustomer, req.IsVendor, req.CreditLimit, req.ScorecardRating, req.PaymentTermsDays);
        _dbContext.ErpBusinessPartners.Add(e);
        await _dbContext.SaveChangesAsync(ct);
        return new ErpBusinessPartnerViewModel(e.Id, e.PartnerCode, e.Name, e.TaxId, e.IsCustomer, e.IsVendor, e.CreditLimit, e.ScorecardRating, e.PaymentTermsDays, e.Status);
    }

    public async Task<IReadOnlyList<ErpDealLeadViewModel>> GetDealsAsync(CancellationToken ct)
        => await _dbContext.ErpDealLeads.AsNoTracking()
            .OrderByDescending(x => x.ExpectedValue)
            .Select(x => new ErpDealLeadViewModel(x.Id, x.DealCode, x.Title, x.CustomerName, x.OwnerName, x.Stage, x.ExpectedValue, x.HealthScore, x.ExpectedCloseDate))
            .ToListAsync(ct);

    public async Task<ErpDealLeadViewModel> CreateDealAsync(CreateErpDealLeadRequest req, CancellationToken ct)
    {
        var e = ErpDealLead.Create(RequireTenantId(), req.DealCode, req.Title, req.CustomerName, req.OwnerName, req.Stage, req.ExpectedValue, req.HealthScore, req.ExpectedCloseDate);
        _dbContext.ErpDealLeads.Add(e);
        await _dbContext.SaveChangesAsync(ct);
        return new ErpDealLeadViewModel(e.Id, e.DealCode, e.Title, e.CustomerName, e.OwnerName, e.Stage, e.ExpectedValue, e.HealthScore, e.ExpectedCloseDate);
    }

    public async Task<ErpDealLeadViewModel> UpdateDealStageAsync(Guid id, string stage, CancellationToken ct)
    {
        var e = await _dbContext.ErpDealLeads.FirstOrDefaultAsync(x => x.Id == id, ct)
            ?? throw new DomainException("Deal not found.");
        e.UpdateStage(stage);
        await _dbContext.SaveChangesAsync(ct);
        return new ErpDealLeadViewModel(e.Id, e.DealCode, e.Title, e.CustomerName, e.OwnerName, e.Stage, e.ExpectedValue, e.HealthScore, e.ExpectedCloseDate);
    }

    public async Task<IReadOnlyList<ErpSalesDocumentViewModel>> GetSalesDocsAsync(string? docType, CancellationToken ct)
    {
        var q = _dbContext.ErpSalesDocuments.AsNoTracking();
        if (!string.IsNullOrWhiteSpace(docType) && docType != "ALL")
        {
            var norm = docType.Trim().ToUpperInvariant();
            q = q.Where(x => x.DocType == norm);
        }
        return await q.OrderByDescending(x => x.IssueDate)
            .Select(x => new ErpSalesDocumentViewModel(x.Id, x.DocType, x.DocNumber, x.CustomerName, x.IssueDate, x.TotalAmount, x.DepositAmount, x.Status, x.Notes))
            .ToListAsync(ct);
    }

    public async Task<ErpSalesDocumentViewModel> CreateSalesDocAsync(CreateErpSalesDocumentRequest req, CancellationToken ct)
    {
        var e = ErpSalesDocument.Create(RequireTenantId(), req.DocType, req.DocNumber, req.CustomerName, req.IssueDate, req.TotalAmount, req.DepositAmount, "DRAFT", req.Notes);
        _dbContext.ErpSalesDocuments.Add(e);
        await _dbContext.SaveChangesAsync(ct);
        return new ErpSalesDocumentViewModel(e.Id, e.DocType, e.DocNumber, e.CustomerName, e.IssueDate, e.TotalAmount, e.DepositAmount, e.Status, e.Notes);
    }

    public async Task<ErpSalesDocumentViewModel> UpdateSalesDocStatusAsync(Guid id, string status, CancellationToken ct)
    {
        var e = await _dbContext.ErpSalesDocuments.FirstOrDefaultAsync(x => x.Id == id, ct)
            ?? throw new DomainException("Sales document not found.");
        e.UpdateStatus(status);
        await _dbContext.SaveChangesAsync(ct);
        return new ErpSalesDocumentViewModel(e.Id, e.DocType, e.DocNumber, e.CustomerName, e.IssueDate, e.TotalAmount, e.DepositAmount, e.Status, e.Notes);
    }

    public async Task<IReadOnlyList<ErpSalesTargetViewModel>> GetSalesTargetsAsync(CancellationToken ct)
    {
        var rows = await _dbContext.ErpSalesTargets.AsNoTracking().OrderByDescending(x => x.PeriodCode).ToListAsync(ct);
        return rows.Select(x => new ErpSalesTargetViewModel(
            x.Id, x.PeriodCode, x.RepName, x.TeamName, x.QuotaAmount, x.ActualAmount,
            x.QuotaAmount > 0 ? Math.Round((x.ActualAmount / x.QuotaAmount) * 100m, 1) : 0m)).ToList();
    }

    public async Task<ErpSalesTargetViewModel> CreateSalesTargetAsync(CreateErpSalesTargetRequest req, CancellationToken ct)
    {
        var e = ErpSalesTarget.Create(RequireTenantId(), req.PeriodCode, req.RepName, req.TeamName, req.QuotaAmount, req.ActualAmount);
        _dbContext.ErpSalesTargets.Add(e);
        await _dbContext.SaveChangesAsync(ct);
        return new ErpSalesTargetViewModel(e.Id, e.PeriodCode, e.RepName, e.TeamName, e.QuotaAmount, e.ActualAmount,
            e.QuotaAmount > 0 ? Math.Round((e.ActualAmount / e.QuotaAmount) * 100m, 1) : 0m);
    }

    public async Task<IReadOnlyList<ErpPurchaseDocumentViewModel>> GetPurchaseDocsAsync(string? docType, CancellationToken ct)
    {
        var q = _dbContext.ErpPurchaseDocuments.AsNoTracking();
        if (!string.IsNullOrWhiteSpace(docType) && docType != "ALL")
        {
            var norm = docType.Trim().ToUpperInvariant();
            q = q.Where(x => x.DocType == norm);
        }
        return await q.OrderByDescending(x => x.IssueDate)
            .Select(x => new ErpPurchaseDocumentViewModel(x.Id, x.DocType, x.DocNumber, x.VendorName, x.IssueDate, x.TotalAmount, x.ThreeWayMatchStatus, x.Status))
            .ToListAsync(ct);
    }

    public async Task<ErpPurchaseDocumentViewModel> CreatePurchaseDocAsync(CreateErpPurchaseDocumentRequest req, CancellationToken ct)
    {
        var e = ErpPurchaseDocument.Create(RequireTenantId(), req.DocType, req.DocNumber, req.VendorName, req.IssueDate, req.TotalAmount);
        _dbContext.ErpPurchaseDocuments.Add(e);
        await _dbContext.SaveChangesAsync(ct);
        return new ErpPurchaseDocumentViewModel(e.Id, e.DocType, e.DocNumber, e.VendorName, e.IssueDate, e.TotalAmount, e.ThreeWayMatchStatus, e.Status);
    }

    public async Task<ErpPurchaseDocumentViewModel> UpdatePurchaseDocStatusAsync(Guid id, string status, string? matchStatus, CancellationToken ct)
    {
        var e = await _dbContext.ErpPurchaseDocuments.FirstOrDefaultAsync(x => x.Id == id, ct)
            ?? throw new DomainException("Purchase document not found.");
        e.UpdateStatus(status, matchStatus);
        await _dbContext.SaveChangesAsync(ct);
        return new ErpPurchaseDocumentViewModel(e.Id, e.DocType, e.DocNumber, e.VendorName, e.IssueDate, e.TotalAmount, e.ThreeWayMatchStatus, e.Status);
    }

    public async Task<IReadOnlyList<ErpInventoryItemViewModel>> GetInventoryItemsAsync(CancellationToken ct)
        => await _dbContext.ErpInventoryItems.AsNoTracking()
            .OrderBy(x => x.SkuCode)
            .Select(x => new ErpInventoryItemViewModel(x.Id, x.SkuCode, x.Name, x.WarehouseCode, x.BinLocation, x.UnitOfMeasure, x.QuantityOnHand, x.ReorderPoint, x.UnitCostFifo, x.ExpiryDate, x.IsActive))
            .ToListAsync(ct);

    public async Task<ErpInventoryItemViewModel> CreateInventoryItemAsync(CreateErpInventoryItemRequest req, CancellationToken ct)
    {
        var e = ErpInventoryItem.Create(RequireTenantId(), req.SkuCode, req.Name, req.WarehouseCode, req.BinLocation, req.UnitOfMeasure, req.QuantityOnHand, req.ReorderPoint, req.UnitCostFifo, req.ExpiryDate);
        _dbContext.ErpInventoryItems.Add(e);
        await _dbContext.SaveChangesAsync(ct);
        return new ErpInventoryItemViewModel(e.Id, e.SkuCode, e.Name, e.WarehouseCode, e.BinLocation, e.UnitOfMeasure, e.QuantityOnHand, e.ReorderPoint, e.UnitCostFifo, e.ExpiryDate, e.IsActive);
    }

    public async Task<IReadOnlyList<ErpStockMovementViewModel>> GetStockMovementsAsync(CancellationToken ct)
        => await _dbContext.ErpStockMovements.AsNoTracking()
            .OrderByDescending(x => x.OccurredAt)
            .Select(x => new ErpStockMovementViewModel(x.Id, x.MovementNumber, x.MovementType, x.SkuCode, x.ItemName, x.WarehouseCode, x.Quantity, x.UnitCost, x.ReferenceDoc, x.OccurredAt))
            .ToListAsync(ct);

    public async Task<ErpStockMovementViewModel> CreateStockMovementAsync(CreateErpStockMovementRequest req, CancellationToken ct)
    {
        var tenantId = RequireTenantId();
        var e = ErpStockMovement.Create(tenantId, req.MovementNumber, req.MovementType, req.SkuCode, req.ItemName, req.WarehouseCode, req.Quantity, req.UnitCost, req.ReferenceDoc);
        _dbContext.ErpStockMovements.Add(e);

        var normSku = req.SkuCode.Trim().ToUpperInvariant();
        var item = await _dbContext.ErpInventoryItems.FirstOrDefaultAsync(x => x.SkuCode == normSku, ct);
        if (item is not null)
        {
            var delta = e.MovementType == "GR" ? e.Quantity : (e.MovementType is "GI" or "PICKING" ? -e.Quantity : 0m);
            if (delta != 0m) item.AdjustQuantity(delta);
        }

        await _dbContext.SaveChangesAsync(ct);
        return new ErpStockMovementViewModel(e.Id, e.MovementNumber, e.MovementType, e.SkuCode, e.ItemName, e.WarehouseCode, e.Quantity, e.UnitCost, e.ReferenceDoc, e.OccurredAt);
    }

    public async Task<IReadOnlyList<ErpCycleCountViewModel>> GetCycleCountsAsync(CancellationToken ct)
        => await _dbContext.ErpCycleCounts.AsNoTracking()
            .OrderByDescending(x => x.CountDate)
            .Select(x => new ErpCycleCountViewModel(x.Id, x.CountNumber, x.WarehouseCode, x.SkuCode, x.SystemQuantity, x.CountedQuantity, x.CountedQuantity - x.SystemQuantity, x.Status, x.CountDate))
            .ToListAsync(ct);

    public async Task<ErpCycleCountViewModel> CreateCycleCountAsync(CreateErpCycleCountRequest req, CancellationToken ct)
    {
        var e = ErpCycleCount.Create(RequireTenantId(), req.CountNumber, req.WarehouseCode, req.SkuCode, req.SystemQuantity, req.CountedQuantity, req.CountDate);
        _dbContext.ErpCycleCounts.Add(e);
        await _dbContext.SaveChangesAsync(ct);
        return new ErpCycleCountViewModel(e.Id, e.CountNumber, e.WarehouseCode, e.SkuCode, e.SystemQuantity, e.CountedQuantity, e.CountedQuantity - e.SystemQuantity, e.Status, e.CountDate);
    }

    public async Task<ErpCycleCountViewModel> VerifyCycleCountAsync(Guid id, decimal countedQuantity, CancellationToken ct)
    {
        var e = await _dbContext.ErpCycleCounts.FirstOrDefaultAsync(x => x.Id == id, ct)
            ?? throw new DomainException("Cycle count not found.");
        e.VerifyCount(countedQuantity);
        await _dbContext.SaveChangesAsync(ct);
        return new ErpCycleCountViewModel(e.Id, e.CountNumber, e.WarehouseCode, e.SkuCode, e.SystemQuantity, e.CountedQuantity, e.CountedQuantity - e.SystemQuantity, e.Status, e.CountDate);
    }

    public async Task<IReadOnlyList<ErpJournalEntryViewModel>> GetJournalEntriesAsync(CancellationToken ct)
        => await _dbContext.ErpJournalEntries.AsNoTracking()
            .OrderByDescending(x => x.EntryDate).ThenBy(x => x.EntryNumber)
            .Select(x => new ErpJournalEntryViewModel(x.Id, x.EntryNumber, x.EntryDate, x.PeriodCode, x.AccountCode, x.AccountName, x.Description, x.DebitAmount, x.CreditAmount, x.CostCenter, x.Status))
            .ToListAsync(ct);

    public async Task<ErpJournalEntryViewModel> CreateJournalEntryAsync(CreateErpJournalEntryRequest req, CancellationToken ct)
    {
        var e = ErpJournalEntry.Create(RequireTenantId(), req.EntryNumber, req.EntryDate, req.PeriodCode, req.AccountCode, req.AccountName, req.Description, req.DebitAmount, req.CreditAmount, req.CostCenter);
        _dbContext.ErpJournalEntries.Add(e);
        await _dbContext.SaveChangesAsync(ct);
        return new ErpJournalEntryViewModel(e.Id, e.EntryNumber, e.EntryDate, e.PeriodCode, e.AccountCode, e.AccountName, e.Description, e.DebitAmount, e.CreditAmount, e.CostCenter, e.Status);
    }

    public async Task<ErpJournalEntryViewModel> PostJournalEntryAsync(Guid id, CancellationToken ct)
    {
        var e = await _dbContext.ErpJournalEntries.FirstOrDefaultAsync(x => x.Id == id, ct)
            ?? throw new DomainException("Journal entry not found.");
        e.Post();
        await _dbContext.SaveChangesAsync(ct);
        return new ErpJournalEntryViewModel(e.Id, e.EntryNumber, e.EntryDate, e.PeriodCode, e.AccountCode, e.AccountName, e.Description, e.DebitAmount, e.CreditAmount, e.CostCenter, e.Status);
    }

    public async Task<IReadOnlyList<ErpLedgerInvoiceViewModel>> GetLedgerInvoicesAsync(string? ledgerType, CancellationToken ct)
    {
        var q = _dbContext.ErpLedgerInvoices.AsNoTracking();
        if (!string.IsNullOrWhiteSpace(ledgerType) && ledgerType != "ALL")
        {
            var norm = ledgerType.Trim().ToUpperInvariant();
            q = q.Where(x => x.LedgerType == norm);
        }
        return await q.OrderByDescending(x => x.IssueDate)
            .Select(x => new ErpLedgerInvoiceViewModel(x.Id, x.LedgerType, x.InvoiceNumber, x.PartnerName, x.IssueDate, x.DueDate, x.Amount, x.PaidAmount, x.Amount - x.PaidAmount, x.CurrencyCode, x.Status))
            .ToListAsync(ct);
    }

    public async Task<ErpLedgerInvoiceViewModel> CreateLedgerInvoiceAsync(CreateErpLedgerInvoiceRequest req, CancellationToken ct)
    {
        var e = ErpLedgerInvoice.Create(RequireTenantId(), req.LedgerType, req.InvoiceNumber, req.PartnerName, req.IssueDate, req.DueDate, req.Amount, 0m, req.CurrencyCode);
        _dbContext.ErpLedgerInvoices.Add(e);
        await _dbContext.SaveChangesAsync(ct);
        return new ErpLedgerInvoiceViewModel(e.Id, e.LedgerType, e.InvoiceNumber, e.PartnerName, e.IssueDate, e.DueDate, e.Amount, e.PaidAmount, e.Amount - e.PaidAmount, e.CurrencyCode, e.Status);
    }

    public async Task<ErpLedgerInvoiceViewModel> RecordInvoicePaymentAsync(Guid id, decimal amount, CancellationToken ct)
    {
        var e = await _dbContext.ErpLedgerInvoices.FirstOrDefaultAsync(x => x.Id == id, ct)
            ?? throw new DomainException("Ledger invoice not found.");
        e.RecordPayment(amount);
        await _dbContext.SaveChangesAsync(ct);
        return new ErpLedgerInvoiceViewModel(e.Id, e.LedgerType, e.InvoiceNumber, e.PartnerName, e.IssueDate, e.DueDate, e.Amount, e.PaidAmount, e.Amount - e.PaidAmount, e.CurrencyCode, e.Status);
    }

    public async Task<IReadOnlyList<ErpTaxAssetRecordViewModel>> GetTaxAssetRecordsAsync(string? recordType, CancellationToken ct)
    {
        var q = _dbContext.ErpTaxAssetRecords.AsNoTracking();
        if (!string.IsNullOrWhiteSpace(recordType) && recordType != "ALL")
        {
            var norm = recordType.Trim().ToUpperInvariant();
            q = q.Where(x => x.RecordType == norm);
        }
        return await q.OrderByDescending(x => x.PeriodCode)
            .Select(x => new ErpTaxAssetRecordViewModel(x.Id, x.RecordType, x.ReferenceCode, x.Title, x.PeriodCode, x.BaseAmount, x.TaxOrDepreciationAmount, x.Status))
            .ToListAsync(ct);
    }

    public async Task<ErpTaxAssetRecordViewModel> CreateTaxAssetRecordAsync(CreateErpTaxAssetRecordRequest req, decimal computedAmount, CancellationToken ct)
    {
        var e = ErpTaxAssetRecord.Create(RequireTenantId(), req.RecordType, req.ReferenceCode, req.Title, req.PeriodCode, req.BaseAmount, computedAmount);
        _dbContext.ErpTaxAssetRecords.Add(e);
        await _dbContext.SaveChangesAsync(ct);
        return new ErpTaxAssetRecordViewModel(e.Id, e.RecordType, e.ReferenceCode, e.Title, e.PeriodCode, e.BaseAmount, e.TaxOrDepreciationAmount, e.Status);
    }

    public async Task<IReadOnlyList<ErpBudgetControlViewModel>> GetBudgetControlsAsync(CancellationToken ct)
    {
        var rows = await _dbContext.ErpBudgetControls.AsNoTracking().OrderBy(x => x.BudgetCode).ToListAsync(ct);
        return rows.Select(x => new ErpBudgetControlViewModel(
            x.Id, x.BudgetCode, x.FiscalYear, x.DepartmentName, x.ProjectName,
            x.AllocatedAmount, x.SpentAmount,
            x.AllocatedAmount > 0 ? Math.Round((x.SpentAmount / x.AllocatedAmount) * 100m, 1) : 0m,
            x.ThresholdPercent, x.Status)).ToList();
    }

    public async Task<ErpBudgetControlViewModel> CreateBudgetControlAsync(CreateErpBudgetControlRequest req, string status, CancellationToken ct)
    {
        var e = ErpBudgetControl.Create(RequireTenantId(), req.BudgetCode, req.FiscalYear, req.DepartmentName, req.ProjectName, req.AllocatedAmount, req.SpentAmount, req.ThresholdPercent, status);
        _dbContext.ErpBudgetControls.Add(e);
        await _dbContext.SaveChangesAsync(ct);
        return new ErpBudgetControlViewModel(
            e.Id, e.BudgetCode, e.FiscalYear, e.DepartmentName, e.ProjectName,
            e.AllocatedAmount, e.SpentAmount,
            e.AllocatedAmount > 0 ? Math.Round((e.SpentAmount / e.AllocatedAmount) * 100m, 1) : 0m,
            e.ThresholdPercent, e.Status);
    }

    public async Task<ErpBusinessPartnerViewModel> UpdatePartnerAsync(Guid id, UpdateErpBusinessPartnerRequest req, CancellationToken ct)
    {
        var e = await _dbContext.ErpBusinessPartners.FirstOrDefaultAsync(x => x.Id == id, ct)
            ?? throw new DomainException("Business partner not found.");
        e.Update(req.Name, req.TaxId, req.IsCustomer, req.IsVendor, req.CreditLimit, req.ScorecardRating, req.PaymentTermsDays, req.Status);
        await _dbContext.SaveChangesAsync(ct);
        return new ErpBusinessPartnerViewModel(e.Id, e.PartnerCode, e.Name, e.TaxId, e.IsCustomer, e.IsVendor, e.CreditLimit, e.ScorecardRating, e.PaymentTermsDays, e.Status);
    }

    public async Task DeletePartnerAsync(Guid id, CancellationToken ct)
    {
        var e = await _dbContext.ErpBusinessPartners.FirstOrDefaultAsync(x => x.Id == id, ct)
            ?? throw new DomainException("Business partner not found.");
        e.SoftDelete();
        await _dbContext.SaveChangesAsync(ct);
    }

    public async Task<ErpDealLeadViewModel> UpdateDealAsync(Guid id, UpdateErpDealLeadRequest req, CancellationToken ct)
    {
        var e = await _dbContext.ErpDealLeads.FirstOrDefaultAsync(x => x.Id == id, ct)
            ?? throw new DomainException("Deal not found.");
        e.Update(req.Title, req.CustomerName, req.OwnerName, req.Stage, req.ExpectedValue, req.HealthScore, req.ExpectedCloseDate);
        await _dbContext.SaveChangesAsync(ct);
        return new ErpDealLeadViewModel(e.Id, e.DealCode, e.Title, e.CustomerName, e.OwnerName, e.Stage, e.ExpectedValue, e.HealthScore, e.ExpectedCloseDate);
    }

    public async Task DeleteDealAsync(Guid id, CancellationToken ct)
    {
        var e = await _dbContext.ErpDealLeads.FirstOrDefaultAsync(x => x.Id == id, ct)
            ?? throw new DomainException("Deal not found.");
        e.SoftDelete();
        await _dbContext.SaveChangesAsync(ct);
    }

    public async Task<ErpSalesDocumentViewModel> UpdateSalesDocAsync(Guid id, UpdateErpSalesDocumentRequest req, CancellationToken ct)
    {
        var e = await _dbContext.ErpSalesDocuments.FirstOrDefaultAsync(x => x.Id == id, ct)
            ?? throw new DomainException("Sales document not found.");
        e.Update(req.DocType, req.CustomerName, req.IssueDate, req.TotalAmount, req.DepositAmount, req.Status, req.Notes);
        await _dbContext.SaveChangesAsync(ct);
        return new ErpSalesDocumentViewModel(e.Id, e.DocType, e.DocNumber, e.CustomerName, e.IssueDate, e.TotalAmount, e.DepositAmount, e.Status, e.Notes);
    }

    public async Task DeleteSalesDocAsync(Guid id, CancellationToken ct)
    {
        var e = await _dbContext.ErpSalesDocuments.FirstOrDefaultAsync(x => x.Id == id, ct)
            ?? throw new DomainException("Sales document not found.");
        e.SoftDelete();
        await _dbContext.SaveChangesAsync(ct);
    }

    public async Task<ErpSalesTargetViewModel> UpdateSalesTargetAsync(Guid id, UpdateErpSalesTargetRequest req, CancellationToken ct)
    {
        var e = await _dbContext.ErpSalesTargets.FirstOrDefaultAsync(x => x.Id == id, ct)
            ?? throw new DomainException("Sales target not found.");
        e.Update(req.PeriodCode, req.RepName, req.TeamName, req.QuotaAmount, req.ActualAmount);
        await _dbContext.SaveChangesAsync(ct);
        return new ErpSalesTargetViewModel(e.Id, e.PeriodCode, e.RepName, e.TeamName, e.QuotaAmount, e.ActualAmount,
            e.QuotaAmount > 0 ? Math.Round((e.ActualAmount / e.QuotaAmount) * 100m, 1) : 0m);
    }

    public async Task DeleteSalesTargetAsync(Guid id, CancellationToken ct)
    {
        var e = await _dbContext.ErpSalesTargets.FirstOrDefaultAsync(x => x.Id == id, ct)
            ?? throw new DomainException("Sales target not found.");
        e.SoftDelete();
        await _dbContext.SaveChangesAsync(ct);
    }

    public async Task<ErpPurchaseDocumentViewModel> UpdatePurchaseDocAsync(Guid id, UpdateErpPurchaseDocumentRequest req, CancellationToken ct)
    {
        var e = await _dbContext.ErpPurchaseDocuments.FirstOrDefaultAsync(x => x.Id == id, ct)
            ?? throw new DomainException("Purchase document not found.");
        e.Update(req.DocType, req.VendorName, req.IssueDate, req.TotalAmount, req.ThreeWayMatchStatus, req.Status);
        await _dbContext.SaveChangesAsync(ct);
        return new ErpPurchaseDocumentViewModel(e.Id, e.DocType, e.DocNumber, e.VendorName, e.IssueDate, e.TotalAmount, e.ThreeWayMatchStatus, e.Status);
    }

    public async Task DeletePurchaseDocAsync(Guid id, CancellationToken ct)
    {
        var e = await _dbContext.ErpPurchaseDocuments.FirstOrDefaultAsync(x => x.Id == id, ct)
            ?? throw new DomainException("Purchase document not found.");
        e.SoftDelete();
        await _dbContext.SaveChangesAsync(ct);
    }

    public async Task<ErpInventoryItemViewModel> UpdateInventoryItemAsync(Guid id, UpdateErpInventoryItemRequest req, CancellationToken ct)
    {
        var e = await _dbContext.ErpInventoryItems.FirstOrDefaultAsync(x => x.Id == id, ct)
            ?? throw new DomainException("Inventory SKU not found.");
        e.Update(req.Name, req.WarehouseCode, req.BinLocation, req.UnitOfMeasure, req.QuantityOnHand, req.ReorderPoint, req.UnitCostFifo, req.ExpiryDate, req.IsActive);
        await _dbContext.SaveChangesAsync(ct);
        return new ErpInventoryItemViewModel(e.Id, e.SkuCode, e.Name, e.WarehouseCode, e.BinLocation, e.UnitOfMeasure, e.QuantityOnHand, e.ReorderPoint, e.UnitCostFifo, e.ExpiryDate, e.IsActive);
    }

    public async Task DeleteInventoryItemAsync(Guid id, CancellationToken ct)
    {
        var e = await _dbContext.ErpInventoryItems.FirstOrDefaultAsync(x => x.Id == id, ct)
            ?? throw new DomainException("Inventory SKU not found.");
        e.SoftDelete();
        await _dbContext.SaveChangesAsync(ct);
    }

    public async Task DeleteStockMovementAsync(Guid id, CancellationToken ct)
    {
        var e = await _dbContext.ErpStockMovements.FirstOrDefaultAsync(x => x.Id == id, ct)
            ?? throw new DomainException("Stock movement not found.");
        e.SoftDelete();
        await _dbContext.SaveChangesAsync(ct);
    }

    public async Task<ErpCycleCountViewModel> UpdateCycleCountAsync(Guid id, UpdateErpCycleCountRequest req, CancellationToken ct)
    {
        var e = await _dbContext.ErpCycleCounts.FirstOrDefaultAsync(x => x.Id == id, ct)
            ?? throw new DomainException("Cycle count not found.");
        e.Update(req.WarehouseCode, req.SkuCode, req.SystemQuantity, req.CountedQuantity, req.CountDate, req.Status);
        await _dbContext.SaveChangesAsync(ct);
        return new ErpCycleCountViewModel(e.Id, e.CountNumber, e.WarehouseCode, e.SkuCode, e.SystemQuantity, e.CountedQuantity, e.CountedQuantity - e.SystemQuantity, e.Status, e.CountDate);
    }

    public async Task DeleteCycleCountAsync(Guid id, CancellationToken ct)
    {
        var e = await _dbContext.ErpCycleCounts.FirstOrDefaultAsync(x => x.Id == id, ct)
            ?? throw new DomainException("Cycle count not found.");
        e.SoftDelete();
        await _dbContext.SaveChangesAsync(ct);
    }

    public async Task<ErpJournalEntryViewModel> UpdateJournalEntryAsync(Guid id, UpdateErpJournalEntryRequest req, CancellationToken ct)
    {
        var e = await _dbContext.ErpJournalEntries.FirstOrDefaultAsync(x => x.Id == id, ct)
            ?? throw new DomainException("Journal entry not found.");
        e.UpdateDraft(req.EntryDate, req.PeriodCode, req.AccountCode, req.AccountName, req.Description, req.DebitAmount, req.CreditAmount, req.CostCenter);
        await _dbContext.SaveChangesAsync(ct);
        return new ErpJournalEntryViewModel(e.Id, e.EntryNumber, e.EntryDate, e.PeriodCode, e.AccountCode, e.AccountName, e.Description, e.DebitAmount, e.CreditAmount, e.CostCenter, e.Status);
    }

    public async Task DeleteJournalEntryAsync(Guid id, CancellationToken ct)
    {
        var e = await _dbContext.ErpJournalEntries.FirstOrDefaultAsync(x => x.Id == id, ct)
            ?? throw new DomainException("Journal entry not found.");
        if (e.Status == "POSTED")
            throw new DomainException("Posted journal entries cannot be deleted.");
        e.SoftDelete();
        await _dbContext.SaveChangesAsync(ct);
    }

    public async Task<ErpLedgerInvoiceViewModel> UpdateLedgerInvoiceAsync(Guid id, UpdateErpLedgerInvoiceRequest req, CancellationToken ct)
    {
        var e = await _dbContext.ErpLedgerInvoices.FirstOrDefaultAsync(x => x.Id == id, ct)
            ?? throw new DomainException("Ledger invoice not found.");
        e.Update(req.LedgerType, req.PartnerName, req.IssueDate, req.DueDate, req.Amount, req.PaidAmount, req.CurrencyCode, req.Status);
        await _dbContext.SaveChangesAsync(ct);
        return new ErpLedgerInvoiceViewModel(e.Id, e.LedgerType, e.InvoiceNumber, e.PartnerName, e.IssueDate, e.DueDate, e.Amount, e.PaidAmount, e.Amount - e.PaidAmount, e.CurrencyCode, e.Status);
    }

    public async Task DeleteLedgerInvoiceAsync(Guid id, CancellationToken ct)
    {
        var e = await _dbContext.ErpLedgerInvoices.FirstOrDefaultAsync(x => x.Id == id, ct)
            ?? throw new DomainException("Ledger invoice not found.");
        e.SoftDelete();
        await _dbContext.SaveChangesAsync(ct);
    }

    public async Task<ErpTaxAssetRecordViewModel> UpdateTaxAssetRecordAsync(Guid id, UpdateErpTaxAssetRecordRequest req, decimal computedAmount, CancellationToken ct)
    {
        var e = await _dbContext.ErpTaxAssetRecords.FirstOrDefaultAsync(x => x.Id == id, ct)
            ?? throw new DomainException("Tax/asset record not found.");
        e.Update(req.RecordType, req.Title, req.PeriodCode, req.BaseAmount, computedAmount, req.Status);
        await _dbContext.SaveChangesAsync(ct);
        return new ErpTaxAssetRecordViewModel(e.Id, e.RecordType, e.ReferenceCode, e.Title, e.PeriodCode, e.BaseAmount, e.TaxOrDepreciationAmount, e.Status);
    }

    public async Task DeleteTaxAssetRecordAsync(Guid id, CancellationToken ct)
    {
        var e = await _dbContext.ErpTaxAssetRecords.FirstOrDefaultAsync(x => x.Id == id, ct)
            ?? throw new DomainException("Tax/asset record not found.");
        e.SoftDelete();
        await _dbContext.SaveChangesAsync(ct);
    }

    public async Task<ErpBudgetControlViewModel> UpdateBudgetControlAsync(Guid id, UpdateErpBudgetControlRequest req, string status, CancellationToken ct)
    {
        var e = await _dbContext.ErpBudgetControls.FirstOrDefaultAsync(x => x.Id == id, ct)
            ?? throw new DomainException("Budget control not found.");
        e.Update(req.FiscalYear, req.DepartmentName, req.ProjectName, req.AllocatedAmount, req.SpentAmount, req.ThresholdPercent, status);
        await _dbContext.SaveChangesAsync(ct);
        return new ErpBudgetControlViewModel(
            e.Id, e.BudgetCode, e.FiscalYear, e.DepartmentName, e.ProjectName,
            e.AllocatedAmount, e.SpentAmount,
            e.AllocatedAmount > 0 ? Math.Round((e.SpentAmount / e.AllocatedAmount) * 100m, 1) : 0m,
            e.ThresholdPercent, e.Status);
    }

    public async Task DeleteBudgetControlAsync(Guid id, CancellationToken ct)
    {
        var e = await _dbContext.ErpBudgetControls.FirstOrDefaultAsync(x => x.Id == id, ct)
            ?? throw new DomainException("Budget control not found.");
        e.SoftDelete();
        await _dbContext.SaveChangesAsync(ct);
    }
}
