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

    private static ErpBusinessPartnerViewModel MapPartner(ErpBusinessPartner x) => new(
        x.Id, x.PartnerCode, x.Name, x.TaxId, x.IsCustomer, x.IsVendor,
        x.CreditLimit, x.ScorecardRating, x.PaymentTermsDays, x.Status,
        x.EntityType, x.Phone, x.Email, x.Website, x.Address, x.Province,
        x.Industry, x.Source, x.OwnerName, x.Tags, x.Notes);

    private static ErpDealLeadViewModel MapDeal(ErpDealLead x) => new(
        x.Id, x.DealCode, x.Title, x.CustomerName, x.OwnerName, x.Stage,
        x.ExpectedValue, x.HealthScore, x.ExpectedCloseDate,
        x.PartnerId, x.LossReason, x.LossNote,
        x.EntityType, x.ContactPhone, x.ContactEmail, x.ContactChannel,
        x.InterestedProduct, x.Source, x.Notes);

    private static ErpSalesDocumentViewModel MapSalesDoc(ErpSalesDocument x) => new(
        x.Id, x.DocType, x.DocNumber, x.CustomerName, x.IssueDate,
        x.TotalAmount, x.DepositAmount, x.Status, x.Notes,
        x.PartnerId, x.SourceDealId, x.SourceDocId,
        x.SubtotalAmount, x.DiscountAmount, x.VatAmount);

    private static CrmPartnerContactViewModel MapContact(CrmPartnerContact x) => new(
        x.Id, x.PartnerId, x.FullName, x.Title, x.Department,
        x.Email, x.Phone, x.DecisionRole, x.IsPrimary, x.Notes, x.CreatedAt);

    private static CrmActivityViewModel MapActivity(CrmActivity x) => new(
        x.Id, x.ActivityType, x.Subject, x.Description,
        x.PartnerId, x.DealId, x.TicketId, x.OwnerName,
        x.Status, x.DueAt, x.CompletedAt, x.Outcome, x.CreatedAt);

    private static ErpSalesDocItemViewModel MapSalesDocItem(ErpSalesDocItem x) => new(
        x.Id, x.SalesDocumentId, x.InventoryItemId, x.SkuCode, x.Description,
        x.Quantity, x.UnitPrice, x.DiscountPercent, x.LineTotal, x.SortOrder);

    private static string GenerateDocNumber(string prefix)
        => $"{prefix}-{DateTime.UtcNow:yyyyMM}-{Guid.NewGuid().ToString("N")[..6].ToUpperInvariant()}";

    public async Task<IReadOnlyList<ErpBusinessPartnerViewModel>> GetPartnersAsync(bool? isCustomer, bool? isVendor, CancellationToken ct)
    {
        var q = _dbContext.ErpBusinessPartners.AsNoTracking();
        if (isCustomer.HasValue) q = q.Where(x => x.IsCustomer == isCustomer.Value);
        if (isVendor.HasValue) q = q.Where(x => x.IsVendor == isVendor.Value);
        var rows = await q.OrderBy(x => x.PartnerCode).ToListAsync(ct);
        return rows.Select(MapPartner).ToList();
    }

    public async Task<ErpBusinessPartnerViewModel> GetPartnerByIdAsync(Guid id, CancellationToken ct)
    {
        var x = await _dbContext.ErpBusinessPartners.AsNoTracking().FirstOrDefaultAsync(p => p.Id == id, ct)
            ?? throw new DomainException("Business partner not found.");
        return MapPartner(x);
    }

    public async Task<ErpBusinessPartnerViewModel> CreatePartnerAsync(CreateErpBusinessPartnerRequest req, CancellationToken ct)
    {
        var e = ErpBusinessPartner.Create(
            RequireTenantId(), req.PartnerCode, req.Name, req.TaxId,
            req.IsCustomer, req.IsVendor, req.CreditLimit, req.ScorecardRating, req.PaymentTermsDays,
            entityType: req.EntityType, phone: req.Phone, email: req.Email, website: req.Website,
            address: req.Address, province: req.Province, industry: req.Industry, source: req.Source,
            ownerName: req.OwnerName, tags: req.Tags, notes: req.Notes);
        _dbContext.ErpBusinessPartners.Add(e);
        await _dbContext.SaveChangesAsync(ct);
        return MapPartner(e);
    }

    public async Task<IReadOnlyList<CrmPartnerContactViewModel>> GetPartnerContactsAsync(Guid partnerId, CancellationToken ct)
    {
        var rows = await _dbContext.CrmPartnerContacts.AsNoTracking()
            .Where(x => x.PartnerId == partnerId)
            .OrderByDescending(x => x.IsPrimary).ThenBy(x => x.FullName)
            .ToListAsync(ct);
        return rows.Select(MapContact).ToList();
    }

    public async Task<CrmPartnerContactViewModel> CreatePartnerContactAsync(Guid partnerId, CreateCrmPartnerContactRequest req, CancellationToken ct)
    {
        var tenantId = RequireTenantId();
        var exists = await _dbContext.ErpBusinessPartners.AnyAsync(p => p.Id == partnerId, ct);
        if (!exists) throw new DomainException("Business partner not found.");

        if (req.IsPrimary)
        {
            var primaries = await _dbContext.CrmPartnerContacts.Where(c => c.PartnerId == partnerId && c.IsPrimary).ToListAsync(ct);
            foreach (var p in primaries) p.SetPrimary(false);
        }

        var e = CrmPartnerContact.Create(tenantId, partnerId, req.FullName, req.Title, req.Department, req.Email, req.Phone, req.DecisionRole, req.IsPrimary, req.Notes);
        _dbContext.CrmPartnerContacts.Add(e);
        await _dbContext.SaveChangesAsync(ct);
        return MapContact(e);
    }

    public async Task<CrmPartnerContactViewModel> UpdatePartnerContactAsync(Guid partnerId, Guid contactId, UpdateCrmPartnerContactRequest req, CancellationToken ct)
    {
        var e = await _dbContext.CrmPartnerContacts.FirstOrDefaultAsync(x => x.Id == contactId && x.PartnerId == partnerId, ct)
            ?? throw new DomainException("Contact not found.");

        if (req.IsPrimary && !e.IsPrimary)
        {
            var primaries = await _dbContext.CrmPartnerContacts.Where(c => c.PartnerId == partnerId && c.IsPrimary && c.Id != contactId).ToListAsync(ct);
            foreach (var p in primaries) p.SetPrimary(false);
        }

        e.Update(req.FullName, req.Title, req.Department, req.Email, req.Phone, req.DecisionRole, req.IsPrimary, req.Notes);
        await _dbContext.SaveChangesAsync(ct);
        return MapContact(e);
    }

    public async Task DeletePartnerContactAsync(Guid partnerId, Guid contactId, CancellationToken ct)
    {
        var e = await _dbContext.CrmPartnerContacts.FirstOrDefaultAsync(x => x.Id == contactId && x.PartnerId == partnerId, ct)
            ?? throw new DomainException("Contact not found.");
        e.SoftDelete();
        await _dbContext.SaveChangesAsync(ct);
    }

    public async Task<IReadOnlyList<CrmActivityViewModel>> GetActivitiesAsync(Guid? partnerId, Guid? dealId, Guid? ticketId, string? activityType, string? status, CancellationToken ct)
    {
        var q = _dbContext.CrmActivities.AsNoTracking();
        if (partnerId.HasValue) q = q.Where(x => x.PartnerId == partnerId.Value);
        if (dealId.HasValue) q = q.Where(x => x.DealId == dealId.Value);
        if (ticketId.HasValue) q = q.Where(x => x.TicketId == ticketId.Value);
        if (!string.IsNullOrWhiteSpace(activityType) && activityType != "ALL")
        {
            var t = activityType.Trim().ToUpperInvariant();
            q = q.Where(x => x.ActivityType == t);
        }
        if (!string.IsNullOrWhiteSpace(status) && status != "ALL")
        {
            var s = status.Trim().ToUpperInvariant();
            q = q.Where(x => x.Status == s);
        }
        var rows = await q.OrderByDescending(x => x.CreatedAt).ToListAsync(ct);
        return rows.Select(MapActivity).ToList();
    }

    public async Task<CrmActivityViewModel> CreateActivityAsync(CreateCrmActivityRequest req, CancellationToken ct)
    {
        var e = CrmActivity.Create(RequireTenantId(), req.ActivityType, req.Subject, req.Description, req.PartnerId, req.DealId, req.TicketId, req.OwnerName, req.DueAt, req.Status, req.Outcome);
        _dbContext.CrmActivities.Add(e);
        await _dbContext.SaveChangesAsync(ct);
        return MapActivity(e);
    }

    public async Task<CrmActivityViewModel> UpdateActivityAsync(Guid id, UpdateCrmActivityRequest req, CancellationToken ct)
    {
        var e = await _dbContext.CrmActivities.FirstOrDefaultAsync(x => x.Id == id, ct)
            ?? throw new DomainException("Activity not found.");
        e.Update(req.ActivityType, req.Subject, req.Description, req.PartnerId, req.DealId, req.TicketId, req.OwnerName, req.DueAt, req.Status, req.Outcome);
        await _dbContext.SaveChangesAsync(ct);
        return MapActivity(e);
    }

    public async Task<CrmActivityViewModel> CompleteActivityAsync(Guid id, string outcome, CancellationToken ct)
    {
        var e = await _dbContext.CrmActivities.FirstOrDefaultAsync(x => x.Id == id, ct)
            ?? throw new DomainException("Activity not found.");
        e.MarkCompleted(outcome);
        await _dbContext.SaveChangesAsync(ct);
        return MapActivity(e);
    }

    public async Task DeleteActivityAsync(Guid id, CancellationToken ct)
    {
        var e = await _dbContext.CrmActivities.FirstOrDefaultAsync(x => x.Id == id, ct)
            ?? throw new DomainException("Activity not found.");
        e.SoftDelete();
        await _dbContext.SaveChangesAsync(ct);
    }

    public async Task<IReadOnlyList<ErpDealLeadViewModel>> GetDealsAsync(CancellationToken ct)
    {
        var rows = await _dbContext.ErpDealLeads.AsNoTracking()
            .OrderByDescending(x => x.ExpectedValue)
            .ToListAsync(ct);
        return rows.Select(MapDeal).ToList();
    }

    public async Task<ErpDealLeadViewModel> GetDealByIdAsync(Guid id, CancellationToken ct)
    {
        var e = await _dbContext.ErpDealLeads.AsNoTracking().FirstOrDefaultAsync(x => x.Id == id, ct)
            ?? throw new DomainException("Deal not found.");
        return MapDeal(e);
    }

    public async Task<ErpDealLeadViewModel> CreateDealAsync(CreateErpDealLeadRequest req, CancellationToken ct)
    {
        var e = ErpDealLead.Create(
            RequireTenantId(), req.DealCode, req.Title, req.CustomerName, req.OwnerName,
            req.Stage, req.ExpectedValue, req.HealthScore, req.ExpectedCloseDate,
            req.PartnerId, req.LossReason, req.LossNote,
            req.EntityType, req.ContactPhone, req.ContactEmail, req.ContactChannel,
            req.InterestedProduct, req.Source, req.Notes);
        _dbContext.ErpDealLeads.Add(e);
        await _dbContext.SaveChangesAsync(ct);
        return MapDeal(e);
    }

    public async Task<ErpDealLeadViewModel> UpdateDealStageAsync(Guid id, string stage, string? lossReason, string? lossNote, CancellationToken ct)
    {
        var e = await _dbContext.ErpDealLeads.FirstOrDefaultAsync(x => x.Id == id, ct)
            ?? throw new DomainException("Deal not found.");
        e.UpdateStage(stage, lossReason, lossNote);
        await _dbContext.SaveChangesAsync(ct);
        return MapDeal(e);
    }

    public async Task<ErpSalesDocumentViewModel> ConvertDealToQuoteAsync(Guid dealId, CancellationToken ct)
    {
        var tenantId = RequireTenantId();
        var deal = await _dbContext.ErpDealLeads.FirstOrDefaultAsync(x => x.Id == dealId, ct)
            ?? throw new DomainException("Deal not found.");

        var docNumber = GenerateDocNumber("QT");
        var quote = ErpSalesDocument.Create(
            tenantId, "QUOTATION", docNumber, deal.CustomerName,
            DateOnly.FromDateTime(DateTime.UtcNow), deal.ExpectedValue, 0m,
            "DRAFT", $"Converted from deal {deal.DealCode}: {deal.Title}",
            deal.PartnerId, deal.Id, null, deal.ExpectedValue, 0m, 0m);

        _dbContext.ErpSalesDocuments.Add(quote);
        await _dbContext.SaveChangesAsync(ct);
        return MapSalesDoc(quote);
    }

    public async Task<IReadOnlyList<ErpSalesDocumentViewModel>> GetSalesDocsAsync(string? docType, CancellationToken ct)
    {
        var q = _dbContext.ErpSalesDocuments.AsNoTracking();
        if (!string.IsNullOrWhiteSpace(docType) && docType != "ALL")
        {
            var norm = docType.Trim().ToUpperInvariant();
            q = q.Where(x => x.DocType == norm);
        }
        var rows = await q.OrderByDescending(x => x.IssueDate).ToListAsync(ct);
        return rows.Select(MapSalesDoc).ToList();
    }

    public async Task<ErpSalesDocDetailViewModel> GetSalesDocDetailAsync(Guid id, CancellationToken ct)
    {
        var doc = await _dbContext.ErpSalesDocuments.AsNoTracking().FirstOrDefaultAsync(x => x.Id == id, ct)
            ?? throw new DomainException("Sales document not found.");
        var items = await _dbContext.ErpSalesDocItems.AsNoTracking()
            .Where(x => x.SalesDocumentId == id)
            .OrderBy(x => x.SortOrder)
            .ToListAsync(ct);
        return new ErpSalesDocDetailViewModel(MapSalesDoc(doc), items.Select(MapSalesDocItem).ToList());
    }

    public async Task<ErpSalesDocumentViewModel> CreateSalesDocAsync(CreateErpSalesDocumentRequest req, CancellationToken ct)
    {
        var e = ErpSalesDocument.Create(RequireTenantId(), req.DocType, req.DocNumber, req.CustomerName, req.IssueDate, req.TotalAmount, req.DepositAmount, "DRAFT", req.Notes, req.PartnerId, req.SourceDealId);
        _dbContext.ErpSalesDocuments.Add(e);
        await _dbContext.SaveChangesAsync(ct);
        return MapSalesDoc(e);
    }

    public async Task<ErpSalesDocumentViewModel> UpdateSalesDocStatusAsync(Guid id, string status, CancellationToken ct)
    {
        var e = await _dbContext.ErpSalesDocuments.FirstOrDefaultAsync(x => x.Id == id, ct)
            ?? throw new DomainException("Sales document not found.");
        e.UpdateStatus(status);
        await _dbContext.SaveChangesAsync(ct);
        return MapSalesDoc(e);
    }

    public async Task<ErpSalesDocDetailViewModel> ReplaceSalesDocItemsAsync(Guid salesDocId, ReplaceSalesDocItemsRequest req, CancellationToken ct)
    {
        var tenantId = RequireTenantId();
        var doc = await _dbContext.ErpSalesDocuments.FirstOrDefaultAsync(x => x.Id == salesDocId, ct)
            ?? throw new DomainException("Sales document not found.");

        var existing = await _dbContext.ErpSalesDocItems.Where(x => x.SalesDocumentId == salesDocId).ToListAsync(ct);
        foreach (var old in existing) old.SoftDelete();

        var createdItems = new List<ErpSalesDocItem>();
        decimal subtotal = 0m;
        var idx = 0;
        foreach (var item in req.Items)
        {
            var line = ErpSalesDocItem.Create(tenantId, salesDocId, item.InventoryItemId, item.SkuCode, item.Description, item.Quantity, item.UnitPrice, item.DiscountPercent, idx++);
            createdItems.Add(line);
            subtotal += line.LineTotal;
            _dbContext.ErpSalesDocItems.Add(line);
        }

        var headerDiscount = Math.Clamp(req.HeaderDiscountAmount, 0m, subtotal);
        var taxable = subtotal - headerDiscount;
        var vat = req.ApplyVat ? ErpService.CalculateThaiVat(taxable) : 0m;
        var total = taxable + vat;
        doc.UpdateTotals(subtotal, headerDiscount, vat, total);

        await _dbContext.SaveChangesAsync(ct);
        return new ErpSalesDocDetailViewModel(MapSalesDoc(doc), createdItems.Select(MapSalesDocItem).ToList());
    }

    public async Task<ConvertSalesDocResultViewModel> ConvertSalesDocAsync(Guid salesDocId, string targetDocType, CancellationToken ct)
    {
        var tenantId = RequireTenantId();
        var src = await _dbContext.ErpSalesDocuments.FirstOrDefaultAsync(x => x.Id == salesDocId, ct)
            ?? throw new DomainException("Sales document not found.");

        var target = targetDocType.Trim().ToUpperInvariant();
        if (target is "SO" or "SALES_ORDER")
        {
            var soNumber = GenerateDocNumber("SO");
            var so = ErpSalesDocument.Create(
                tenantId, "SO", soNumber, src.CustomerName,
                DateOnly.FromDateTime(DateTime.UtcNow), src.TotalAmount, src.DepositAmount,
                "CONFIRMED", $"Converted from {src.DocNumber}",
                src.PartnerId, src.SourceDealId, src.Id,
                src.SubtotalAmount, src.DiscountAmount, src.VatAmount);
            _dbContext.ErpSalesDocuments.Add(so);

            var srcItems = await _dbContext.ErpSalesDocItems.AsNoTracking()
                .Where(x => x.SalesDocumentId == src.Id)
                .OrderBy(x => x.SortOrder)
                .ToListAsync(ct);
            foreach (var it in srcItems)
            {
                _dbContext.ErpSalesDocItems.Add(ErpSalesDocItem.Create(
                    tenantId, so.Id, it.InventoryItemId, it.SkuCode, it.Description,
                    it.Quantity, it.UnitPrice, it.DiscountPercent, it.SortOrder));
            }

            src.UpdateStatus("CONVERTED");
            await _dbContext.SaveChangesAsync(ct);
            return new ConvertSalesDocResultViewModel("SO", MapSalesDoc(so), null);
        }

        if (target is "AR" or "AR_INVOICE" or "INVOICE")
        {
            var invNumber = GenerateDocNumber("AR");
            var today = DateOnly.FromDateTime(DateTime.UtcNow);
            var termDays = 30;
            if (src.PartnerId.HasValue)
            {
                var partner = await _dbContext.ErpBusinessPartners.AsNoTracking().FirstOrDefaultAsync(p => p.Id == src.PartnerId.Value, ct);
                if (partner is not null && partner.PaymentTermsDays > 0) termDays = partner.PaymentTermsDays;
            }

            var inv = ErpLedgerInvoice.Create(
                tenantId, "AR", invNumber, src.CustomerName,
                today, today.AddDays(termDays), src.TotalAmount, 0m, "THB");
            _dbContext.ErpLedgerInvoices.Add(inv);
            src.UpdateStatus("INVOICED");
            await _dbContext.SaveChangesAsync(ct);

            var invVm = new ErpLedgerInvoiceViewModel(inv.Id, inv.LedgerType, inv.InvoiceNumber, inv.PartnerName, inv.IssueDate, inv.DueDate, inv.Amount, inv.PaidAmount, inv.Amount - inv.PaidAmount, inv.CurrencyCode, inv.Status);
            return new ConvertSalesDocResultViewModel("AR_INVOICE", null, invVm);
        }

        throw new DomainException($"Unsupported target document type: {targetDocType}");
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
        e.Update(
            req.Name, req.TaxId, req.IsCustomer, req.IsVendor, req.CreditLimit, req.ScorecardRating, req.PaymentTermsDays, req.Status,
            req.EntityType, req.Phone, req.Email, req.Website, req.Address, req.Province,
            req.Industry, req.Source, req.OwnerName, req.Tags, req.Notes);
        await _dbContext.SaveChangesAsync(ct);
        return MapPartner(e);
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
        e.Update(
            req.Title, req.CustomerName, req.OwnerName, req.Stage, req.ExpectedValue, req.HealthScore, req.ExpectedCloseDate,
            req.PartnerId, req.LossReason, req.LossNote,
            req.EntityType, req.ContactPhone, req.ContactEmail, req.ContactChannel,
            req.InterestedProduct, req.Source, req.Notes);
        await _dbContext.SaveChangesAsync(ct);
        return MapDeal(e);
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
        e.Update(req.DocType, req.CustomerName, req.IssueDate, req.TotalAmount, req.DepositAmount, req.Status, req.Notes, req.PartnerId);
        await _dbContext.SaveChangesAsync(ct);
        return MapSalesDoc(e);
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
