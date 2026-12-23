using Microsoft.EntityFrameworkCore;
using StrataRise.Application.Common.Interfaces;
using StrataRise.Application.Features.Ops;
using StrataRise.Domain.Common;
using StrataRise.Domain.Entities.Ops;

namespace StrataRise.Infrastructure.Persistence.Repositories;

public sealed class OpsRepository : IOpsRepository
{
    private readonly AppDbContext _db;
    private readonly ITenantContext _tenant;
    public OpsRepository(AppDbContext db, ITenantContext tenant) { _db = db; _tenant = tenant; }

    private Guid RequireTenantId() => _tenant.CurrentTenantId ?? throw new DomainException("Active tenant context is required.");

    public async Task<IReadOnlyList<OpsSupportTicketViewModel>> GetTicketsAsync(string? kind, CancellationToken ct)
    {
        var q = _db.OpsSupportTickets.AsNoTracking();
        if (!string.IsNullOrWhiteSpace(kind) && kind != "ALL") { var k = kind.Trim().ToUpperInvariant(); q = q.Where(x => x.RecordKind == k); }
        return await q.OrderByDescending(x => x.CreatedAt).Select(x => new OpsSupportTicketViewModel(x.Id, x.TicketNumber, x.RecordKind, x.CustomerName, x.Subject, x.Priority, x.SlaHours, x.AssigneeName, x.SerialNumber, x.Status)).ToListAsync(ct);
    }
    public async Task<OpsSupportTicketViewModel> CreateTicketAsync(CreateOpsSupportTicketRequest req, CancellationToken ct)
    {
        var e = OpsSupportTicket.Create(RequireTenantId(), req.TicketNumber, req.RecordKind, req.CustomerName, req.Subject, req.Priority, req.SlaHours, req.AssigneeName, req.SerialNumber);
        _db.OpsSupportTickets.Add(e); await _db.SaveChangesAsync(ct);
        return new(e.Id, e.TicketNumber, e.RecordKind, e.CustomerName, e.Subject, e.Priority, e.SlaHours, e.AssigneeName, e.SerialNumber, e.Status);
    }
    public async Task<OpsSupportTicketViewModel> UpdateTicketStatusAsync(Guid id, string status, CancellationToken ct)
    {
        var e = await _db.OpsSupportTickets.FirstOrDefaultAsync(x => x.Id == id, ct) ?? throw new DomainException("Ticket not found.");
        e.UpdateStatus(status); await _db.SaveChangesAsync(ct);
        return new(e.Id, e.TicketNumber, e.RecordKind, e.CustomerName, e.Subject, e.Priority, e.SlaHours, e.AssigneeName, e.SerialNumber, e.Status);
    }

    public async Task<IReadOnlyList<OpsBomRoutingViewModel>> GetBomsAsync(CancellationToken ct)
        => await _db.OpsBomRoutings.AsNoTracking().OrderBy(x => x.BomCode).Select(x => new OpsBomRoutingViewModel(x.Id, x.BomCode, x.ProductName, x.VersionCode, x.WorkCenter, x.ComponentsSummary, x.StandardCost, x.Status)).ToListAsync(ct);
    public async Task<OpsBomRoutingViewModel> CreateBomAsync(CreateOpsBomRoutingRequest req, CancellationToken ct)
    {
        var e = OpsBomRouting.Create(RequireTenantId(), req.BomCode, req.ProductName, req.VersionCode, req.WorkCenter, req.ComponentsSummary, req.StandardCost);
        _db.OpsBomRoutings.Add(e); await _db.SaveChangesAsync(ct);
        return new(e.Id, e.BomCode, e.ProductName, e.VersionCode, e.WorkCenter, e.ComponentsSummary, e.StandardCost, e.Status);
    }

    public async Task<IReadOnlyList<OpsWorkOrderViewModel>> GetWorkOrdersAsync(string? orderType, CancellationToken ct)
    {
        var q = _db.OpsWorkOrders.AsNoTracking();
        if (!string.IsNullOrWhiteSpace(orderType) && orderType != "ALL") { var k = orderType.Trim().ToUpperInvariant(); q = q.Where(x => x.OrderType == k); }
        return await q.OrderByDescending(x => x.ScheduledDate).Select(x => new OpsWorkOrderViewModel(x.Id, x.OrderNumber, x.OrderType, x.ProductName, x.PlannedQty, x.CompletedQty, x.ScrapQty, x.ScheduledDate, x.Status)).ToListAsync(ct);
    }
    public async Task<OpsWorkOrderViewModel> CreateWorkOrderAsync(CreateOpsWorkOrderRequest req, CancellationToken ct)
    {
        var e = OpsWorkOrder.Create(RequireTenantId(), req.OrderNumber, req.OrderType, req.ProductName, req.PlannedQty, 0m, 0m, req.ScheduledDate);
        _db.OpsWorkOrders.Add(e); await _db.SaveChangesAsync(ct);
        return new(e.Id, e.OrderNumber, e.OrderType, e.ProductName, e.PlannedQty, e.CompletedQty, e.ScrapQty, e.ScheduledDate, e.Status);
    }
    public async Task<OpsWorkOrderViewModel> UpdateWorkOrderProgressAsync(Guid id, UpdateWorkOrderProgressRequest req, CancellationToken ct)
    {
        var e = await _db.OpsWorkOrders.FirstOrDefaultAsync(x => x.Id == id, ct) ?? throw new DomainException("Work order not found.");
        e.UpdateProgress(req.CompletedQty, req.ScrapQty, req.Status); await _db.SaveChangesAsync(ct);
        return new(e.Id, e.OrderNumber, e.OrderType, e.ProductName, e.PlannedQty, e.CompletedQty, e.ScrapQty, e.ScheduledDate, e.Status);
    }

    public async Task<IReadOnlyList<OpsQualityRecordViewModel>> GetQualityRecordsAsync(string? type, CancellationToken ct)
    {
        var q = _db.OpsQualityRecords.AsNoTracking();
        if (!string.IsNullOrWhiteSpace(type) && type != "ALL") { var k = type.Trim().ToUpperInvariant(); q = q.Where(x => x.RecordType == k); }
        return await q.OrderByDescending(x => x.OccurredDate).Select(x => new OpsQualityRecordViewModel(x.Id, x.RecordType, x.ReferenceCode, x.GateOrCategory, x.Title, x.InspectorOrOwner, x.Severity, x.Status, x.OccurredDate, x.Notes)).ToListAsync(ct);
    }
    public async Task<OpsQualityRecordViewModel> CreateQualityRecordAsync(CreateOpsQualityRecordRequest req, CancellationToken ct)
    {
        var e = OpsQualityRecord.Create(RequireTenantId(), req.RecordType, req.ReferenceCode, req.GateOrCategory, req.Title, req.InspectorOrOwner, req.Severity, "OPEN", req.OccurredDate, req.Notes);
        _db.OpsQualityRecords.Add(e); await _db.SaveChangesAsync(ct);
        return new(e.Id, e.RecordType, e.ReferenceCode, e.GateOrCategory, e.Title, e.InspectorOrOwner, e.Severity, e.Status, e.OccurredDate, e.Notes);
    }
    public async Task<OpsQualityRecordViewModel> UpdateQualityStatusAsync(Guid id, string status, CancellationToken ct)
    {
        var e = await _db.OpsQualityRecords.FirstOrDefaultAsync(x => x.Id == id, ct) ?? throw new DomainException("Quality record not found.");
        e.UpdateStatus(status); await _db.SaveChangesAsync(ct);
        return new(e.Id, e.RecordType, e.ReferenceCode, e.GateOrCategory, e.Title, e.InspectorOrOwner, e.Severity, e.Status, e.OccurredDate, e.Notes);
    }

    public async Task<IReadOnlyList<OpsLegalRecordViewModel>> GetLegalRecordsAsync(string? type, CancellationToken ct)
    {
        var q = _db.OpsLegalRecords.AsNoTracking();
        if (!string.IsNullOrWhiteSpace(type) && type != "ALL") { var k = type.Trim().ToUpperInvariant(); q = q.Where(x => x.RecordType == k); }
        return await q.OrderBy(x => x.ExpiryDate).Select(x => new OpsLegalRecordViewModel(x.Id, x.RecordType, x.ReferenceCode, x.Title, x.Counterparty, x.ExpiryDate, x.Status, x.Notes)).ToListAsync(ct);
    }
    public async Task<OpsLegalRecordViewModel> CreateLegalRecordAsync(CreateOpsLegalRecordRequest req, CancellationToken ct)
    {
        var e = OpsLegalRecord.Create(RequireTenantId(), req.RecordType, req.ReferenceCode, req.Title, req.Counterparty, req.ExpiryDate, "ACTIVE", req.Notes);
        _db.OpsLegalRecords.Add(e); await _db.SaveChangesAsync(ct);
        return new(e.Id, e.RecordType, e.ReferenceCode, e.Title, e.Counterparty, e.ExpiryDate, e.Status, e.Notes);
    }
    public async Task<OpsLegalRecordViewModel> UpdateLegalStatusAsync(Guid id, string status, CancellationToken ct)
    {
        var e = await _db.OpsLegalRecords.FirstOrDefaultAsync(x => x.Id == id, ct) ?? throw new DomainException("Legal record not found.");
        e.UpdateStatus(status); await _db.SaveChangesAsync(ct);
        return new(e.Id, e.RecordType, e.ReferenceCode, e.Title, e.Counterparty, e.ExpiryDate, e.Status, e.Notes);
    }

    public async Task<IReadOnlyList<OpsFacilityRecordViewModel>> GetFacilityRecordsAsync(string? type, CancellationToken ct)
    {
        var q = _db.OpsFacilityRecords.AsNoTracking();
        if (!string.IsNullOrWhiteSpace(type) && type != "ALL") { var k = type.Trim().ToUpperInvariant(); q = q.Where(x => x.RecordType == k); }
        return await q.OrderByDescending(x => x.ScheduledDate).Select(x => new OpsFacilityRecordViewModel(x.Id, x.RecordType, x.ReferenceCode, x.AssetOrRoom, x.Title, x.RequestedBy, x.ScheduledDate, x.CostAmount, x.Status)).ToListAsync(ct);
    }
    public async Task<OpsFacilityRecordViewModel> CreateFacilityRecordAsync(CreateOpsFacilityRecordRequest req, CancellationToken ct)
    {
        var e = OpsFacilityRecord.Create(RequireTenantId(), req.RecordType, req.ReferenceCode, req.AssetOrRoom, req.Title, req.RequestedBy, req.ScheduledDate, req.CostAmount);
        _db.OpsFacilityRecords.Add(e); await _db.SaveChangesAsync(ct);
        return new(e.Id, e.RecordType, e.ReferenceCode, e.AssetOrRoom, e.Title, e.RequestedBy, e.ScheduledDate, e.CostAmount, e.Status);
    }
    public async Task<OpsFacilityRecordViewModel> UpdateFacilityStatusAsync(Guid id, string status, CancellationToken ct)
    {
        var e = await _db.OpsFacilityRecords.FirstOrDefaultAsync(x => x.Id == id, ct) ?? throw new DomainException("Facility record not found.");
        e.UpdateStatus(status); await _db.SaveChangesAsync(ct);
        return new(e.Id, e.RecordType, e.ReferenceCode, e.AssetOrRoom, e.Title, e.RequestedBy, e.ScheduledDate, e.CostAmount, e.Status);
    }

    public async Task<IReadOnlyList<OpsMarketingItemViewModel>> GetMarketingItemsAsync(string? type, CancellationToken ct)
    {
        var q = _db.OpsMarketingItems.AsNoTracking();
        if (!string.IsNullOrWhiteSpace(type) && type != "ALL") { var k = type.Trim().ToUpperInvariant(); q = q.Where(x => x.ItemType == k); }
        var rows = await q.OrderByDescending(x => x.CreatedAt).ToListAsync(ct);
        return rows.Select(x => new OpsMarketingItemViewModel(x.Id, x.ItemType, x.Code, x.Title, x.ChannelOrRule, x.BudgetOrDiscount, x.RevenueGenerated, OpsService.CalculateMarketingRoiPercent(x.RevenueGenerated, x.BudgetOrDiscount), x.Status)).ToList();
    }
    public async Task<OpsMarketingItemViewModel> CreateMarketingItemAsync(CreateOpsMarketingItemRequest req, CancellationToken ct)
    {
        var e = OpsMarketingItem.Create(RequireTenantId(), req.ItemType, req.Code, req.Title, req.ChannelOrRule, req.BudgetOrDiscount, req.RevenueGenerated);
        _db.OpsMarketingItems.Add(e); await _db.SaveChangesAsync(ct);
        return new(e.Id, e.ItemType, e.Code, e.Title, e.ChannelOrRule, e.BudgetOrDiscount, e.RevenueGenerated, OpsService.CalculateMarketingRoiPercent(e.RevenueGenerated, e.BudgetOrDiscount), e.Status);
    }

    public async Task<IReadOnlyList<OpsCreativeItemViewModel>> GetCreativeItemsAsync(string? type, CancellationToken ct)
    {
        var q = _db.OpsCreativeItems.AsNoTracking();
        if (!string.IsNullOrWhiteSpace(type) && type != "ALL") { var k = type.Trim().ToUpperInvariant(); q = q.Where(x => x.ItemType == k); }
        return await q.OrderByDescending(x => x.CreatedAt).Select(x => new OpsCreativeItemViewModel(x.Id, x.ItemType, x.Code, x.Title, x.AssigneeOrCreator, x.StageOrCategory, x.Amount, x.Status)).ToListAsync(ct);
    }
    public async Task<OpsCreativeItemViewModel> CreateCreativeItemAsync(CreateOpsCreativeItemRequest req, CancellationToken ct)
    {
        var e = OpsCreativeItem.Create(RequireTenantId(), req.ItemType, req.Code, req.Title, req.AssigneeOrCreator, req.StageOrCategory, req.Amount);
        _db.OpsCreativeItems.Add(e); await _db.SaveChangesAsync(ct);
        return new(e.Id, e.ItemType, e.Code, e.Title, e.AssigneeOrCreator, e.StageOrCategory, e.Amount, e.Status);
    }
    public async Task<OpsCreativeItemViewModel> UpdateCreativeStageAsync(Guid id, string stage, CancellationToken ct)
    {
        var e = await _db.OpsCreativeItems.FirstOrDefaultAsync(x => x.Id == id, ct) ?? throw new DomainException("Creative item not found.");
        e.UpdateStage(stage); await _db.SaveChangesAsync(ct);
        return new(e.Id, e.ItemType, e.Code, e.Title, e.AssigneeOrCreator, e.StageOrCategory, e.Amount, e.Status);
    }

    public async Task<IReadOnlyList<OpsProjectItemViewModel>> GetProjectItemsAsync(string? type, CancellationToken ct)
    {
        var q = _db.OpsProjectItems.AsNoTracking();
        if (!string.IsNullOrWhiteSpace(type) && type != "ALL") { var k = type.Trim().ToUpperInvariant(); q = q.Where(x => x.ItemType == k); }
        return await q.OrderByDescending(x => x.CreatedAt).Select(x => new OpsProjectItemViewModel(x.Id, x.ItemType, x.Code, x.ProjectName, x.OwnerName, x.BudgetOrHours, x.ActualCostOrBillable, x.ProgressPercent, x.Status)).ToListAsync(ct);
    }
    public async Task<OpsProjectItemViewModel> CreateProjectItemAsync(CreateOpsProjectItemRequest req, CancellationToken ct)
    {
        var e = OpsProjectItem.Create(RequireTenantId(), req.ItemType, req.Code, req.ProjectName, req.OwnerName, req.BudgetOrHours, req.ActualCostOrBillable, req.ProgressPercent);
        _db.OpsProjectItems.Add(e); await _db.SaveChangesAsync(ct);
        return new(e.Id, e.ItemType, e.Code, e.ProjectName, e.OwnerName, e.BudgetOrHours, e.ActualCostOrBillable, e.ProgressPercent, e.Status);
    }

    public async Task<IReadOnlyList<OpsPosTransactionViewModel>> GetPosTransactionsAsync(CancellationToken ct)
        => await _db.OpsPosTransactions.AsNoTracking().OrderByDescending(x => x.OccurredAt).Select(x => new OpsPosTransactionViewModel(x.Id, x.ReceiptNumber, x.Channel, x.CustomerName, x.ItemSummary, x.ItemCount, x.TotalAmount, x.PaymentMethod, x.Status, x.OccurredAt)).ToListAsync(ct);
    public async Task<OpsPosTransactionViewModel> CreatePosTransactionAsync(CreateOpsPosTransactionRequest req, CancellationToken ct)
    {
        var e = OpsPosTransaction.Create(RequireTenantId(), req.ReceiptNumber, req.Channel, req.CustomerName, req.ItemSummary, req.ItemCount, req.TotalAmount, req.PaymentMethod);
        _db.OpsPosTransactions.Add(e); await _db.SaveChangesAsync(ct);
        return new(e.Id, e.ReceiptNumber, e.Channel, e.CustomerName, e.ItemSummary, e.ItemCount, e.TotalAmount, e.PaymentMethod, e.Status, e.OccurredAt);
    }

    public async Task<ExecutiveBiSummaryViewModel> GetExecutiveBiSummaryAsync(CancellationToken ct)
    {
        var salesRev = await _db.ErpSalesDocuments.AsNoTracking().SumAsync(x => (decimal?)x.TotalAmount, ct) ?? 0m;
        var posRev = await _db.OpsPosTransactions.AsNoTracking().SumAsync(x => (decimal?)x.TotalAmount, ct) ?? 0m;
        var ar = await _db.ErpLedgerInvoices.AsNoTracking().Where(x => x.LedgerType == "AR").SumAsync(x => (decimal?)(x.Amount - x.PaidAmount), ct) ?? 0m;
        var ap = await _db.ErpLedgerInvoices.AsNoTracking().Where(x => x.LedgerType == "AP").SumAsync(x => (decimal?)(x.Amount - x.PaidAmount), ct) ?? 0m;
        var invVal = await _db.ErpInventoryItems.AsNoTracking().SumAsync(x => (decimal?)(x.QuantityOnHand * x.UnitCostFifo), ct) ?? 0m;
        var payroll = await _db.HrmPayrollRuns.AsNoTracking().OrderByDescending(x => x.PeriodCode).Select(x => (decimal?)x.GrossTotal).FirstOrDefaultAsync(ct) ?? 0m;
        var lowStock = await _db.ErpInventoryItems.AsNoTracking().CountAsync(x => x.QuantityOnHand <= x.ReorderPoint, ct);
        var qcAlerts = await _db.OpsQualityRecords.AsNoTracking().CountAsync(x => x.Status == "OPEN", ct);

        var totalRev = salesRev + posRev;
        var payrollPct = OpsService.CalculatePayrollToRevenuePercent(payroll, totalRev);
        var cashEst = Math.Max(0m, totalRev - ap);
        var runway = OpsService.CalculateCashRunwayMonths(cashEst, payroll > 0 ? payroll : 100000m);

        return new ExecutiveBiSummaryViewModel(salesRev, posRev, ar, ap, invVal, payroll, payrollPct, runway, lowStock, qcAlerts);
    }

    public async Task<OpsSupportTicketViewModel> UpdateTicketAsync(Guid id, UpdateOpsSupportTicketRequest req, CancellationToken ct)
    { var e = await _db.OpsSupportTickets.FirstOrDefaultAsync(x => x.Id == id, ct) ?? throw new DomainException("Ticket not found."); e.Update(req.RecordKind, req.CustomerName, req.Subject, req.Priority, req.SlaHours, req.AssigneeName, req.SerialNumber, req.Status); await _db.SaveChangesAsync(ct); return new(e.Id, e.TicketNumber, e.RecordKind, e.CustomerName, e.Subject, e.Priority, e.SlaHours, e.AssigneeName, e.SerialNumber, e.Status); }
    public async Task DeleteTicketAsync(Guid id, CancellationToken ct)
    { var e = await _db.OpsSupportTickets.FirstOrDefaultAsync(x => x.Id == id, ct) ?? throw new DomainException("Ticket not found."); e.SoftDelete(); await _db.SaveChangesAsync(ct); }

    public async Task<OpsBomRoutingViewModel> UpdateBomAsync(Guid id, UpdateOpsBomRoutingRequest req, CancellationToken ct)
    { var e = await _db.OpsBomRoutings.FirstOrDefaultAsync(x => x.Id == id, ct) ?? throw new DomainException("BOM not found."); e.Update(req.ProductName, req.VersionCode, req.WorkCenter, req.ComponentsSummary, req.StandardCost, req.Status); await _db.SaveChangesAsync(ct); return new(e.Id, e.BomCode, e.ProductName, e.VersionCode, e.WorkCenter, e.ComponentsSummary, e.StandardCost, e.Status); }
    public async Task DeleteBomAsync(Guid id, CancellationToken ct)
    { var e = await _db.OpsBomRoutings.FirstOrDefaultAsync(x => x.Id == id, ct) ?? throw new DomainException("BOM not found."); e.SoftDelete(); await _db.SaveChangesAsync(ct); }

    public async Task<OpsWorkOrderViewModel> UpdateWorkOrderAsync(Guid id, UpdateOpsWorkOrderRequest req, CancellationToken ct)
    { var e = await _db.OpsWorkOrders.FirstOrDefaultAsync(x => x.Id == id, ct) ?? throw new DomainException("Work order not found."); e.Update(req.OrderType, req.ProductName, req.PlannedQty, req.CompletedQty, req.ScrapQty, req.ScheduledDate, req.Status); await _db.SaveChangesAsync(ct); return new(e.Id, e.OrderNumber, e.OrderType, e.ProductName, e.PlannedQty, e.CompletedQty, e.ScrapQty, e.ScheduledDate, e.Status); }
    public async Task DeleteWorkOrderAsync(Guid id, CancellationToken ct)
    { var e = await _db.OpsWorkOrders.FirstOrDefaultAsync(x => x.Id == id, ct) ?? throw new DomainException("Work order not found."); e.SoftDelete(); await _db.SaveChangesAsync(ct); }

    public async Task<OpsQualityRecordViewModel> UpdateQualityRecordAsync(Guid id, UpdateOpsQualityRecordRequest req, CancellationToken ct)
    { var e = await _db.OpsQualityRecords.FirstOrDefaultAsync(x => x.Id == id, ct) ?? throw new DomainException("Quality record not found."); e.Update(req.RecordType, req.GateOrCategory, req.Title, req.InspectorOrOwner, req.Severity, req.Status, req.OccurredDate, req.Notes); await _db.SaveChangesAsync(ct); return new(e.Id, e.RecordType, e.ReferenceCode, e.GateOrCategory, e.Title, e.InspectorOrOwner, e.Severity, e.Status, e.OccurredDate, e.Notes); }
    public async Task DeleteQualityRecordAsync(Guid id, CancellationToken ct)
    { var e = await _db.OpsQualityRecords.FirstOrDefaultAsync(x => x.Id == id, ct) ?? throw new DomainException("Quality record not found."); e.SoftDelete(); await _db.SaveChangesAsync(ct); }

    public async Task<OpsLegalRecordViewModel> UpdateLegalRecordAsync(Guid id, UpdateOpsLegalRecordRequest req, CancellationToken ct)
    { var e = await _db.OpsLegalRecords.FirstOrDefaultAsync(x => x.Id == id, ct) ?? throw new DomainException("Legal record not found."); e.Update(req.RecordType, req.Title, req.Counterparty, req.ExpiryDate, req.Status, req.Notes); await _db.SaveChangesAsync(ct); return new(e.Id, e.RecordType, e.ReferenceCode, e.Title, e.Counterparty, e.ExpiryDate, e.Status, e.Notes); }
    public async Task DeleteLegalRecordAsync(Guid id, CancellationToken ct)
    { var e = await _db.OpsLegalRecords.FirstOrDefaultAsync(x => x.Id == id, ct) ?? throw new DomainException("Legal record not found."); e.SoftDelete(); await _db.SaveChangesAsync(ct); }

    public async Task<OpsFacilityRecordViewModel> UpdateFacilityRecordAsync(Guid id, UpdateOpsFacilityRecordRequest req, CancellationToken ct)
    { var e = await _db.OpsFacilityRecords.FirstOrDefaultAsync(x => x.Id == id, ct) ?? throw new DomainException("Facility record not found."); e.Update(req.RecordType, req.AssetOrRoom, req.Title, req.RequestedBy, req.ScheduledDate, req.CostAmount, req.Status); await _db.SaveChangesAsync(ct); return new(e.Id, e.RecordType, e.ReferenceCode, e.AssetOrRoom, e.Title, e.RequestedBy, e.ScheduledDate, e.CostAmount, e.Status); }
    public async Task DeleteFacilityRecordAsync(Guid id, CancellationToken ct)
    { var e = await _db.OpsFacilityRecords.FirstOrDefaultAsync(x => x.Id == id, ct) ?? throw new DomainException("Facility record not found."); e.SoftDelete(); await _db.SaveChangesAsync(ct); }

    public async Task<OpsMarketingItemViewModel> UpdateMarketingItemAsync(Guid id, UpdateOpsMarketingItemRequest req, CancellationToken ct)
    { var e = await _db.OpsMarketingItems.FirstOrDefaultAsync(x => x.Id == id, ct) ?? throw new DomainException("Marketing item not found."); e.Update(req.ItemType, req.Title, req.ChannelOrRule, req.BudgetOrDiscount, req.RevenueGenerated, req.Status); await _db.SaveChangesAsync(ct); return new(e.Id, e.ItemType, e.Code, e.Title, e.ChannelOrRule, e.BudgetOrDiscount, e.RevenueGenerated, OpsService.CalculateMarketingRoiPercent(e.RevenueGenerated, e.BudgetOrDiscount), e.Status); }
    public async Task DeleteMarketingItemAsync(Guid id, CancellationToken ct)
    { var e = await _db.OpsMarketingItems.FirstOrDefaultAsync(x => x.Id == id, ct) ?? throw new DomainException("Marketing item not found."); e.SoftDelete(); await _db.SaveChangesAsync(ct); }

    public async Task<OpsCreativeItemViewModel> UpdateCreativeItemAsync(Guid id, UpdateOpsCreativeItemRequest req, CancellationToken ct)
    { var e = await _db.OpsCreativeItems.FirstOrDefaultAsync(x => x.Id == id, ct) ?? throw new DomainException("Creative item not found."); e.Update(req.ItemType, req.Title, req.AssigneeOrCreator, req.StageOrCategory, req.Amount, req.Status); await _db.SaveChangesAsync(ct); return new(e.Id, e.ItemType, e.Code, e.Title, e.AssigneeOrCreator, e.StageOrCategory, e.Amount, e.Status); }
    public async Task DeleteCreativeItemAsync(Guid id, CancellationToken ct)
    { var e = await _db.OpsCreativeItems.FirstOrDefaultAsync(x => x.Id == id, ct) ?? throw new DomainException("Creative item not found."); e.SoftDelete(); await _db.SaveChangesAsync(ct); }

    public async Task<OpsProjectItemViewModel> UpdateProjectItemAsync(Guid id, UpdateOpsProjectItemRequest req, CancellationToken ct)
    { var e = await _db.OpsProjectItems.FirstOrDefaultAsync(x => x.Id == id, ct) ?? throw new DomainException("Project item not found."); e.Update(req.ItemType, req.ProjectName, req.OwnerName, req.BudgetOrHours, req.ActualCostOrBillable, req.ProgressPercent, req.Status); await _db.SaveChangesAsync(ct); return new(e.Id, e.ItemType, e.Code, e.ProjectName, e.OwnerName, e.BudgetOrHours, e.ActualCostOrBillable, e.ProgressPercent, e.Status); }
    public async Task DeleteProjectItemAsync(Guid id, CancellationToken ct)
    { var e = await _db.OpsProjectItems.FirstOrDefaultAsync(x => x.Id == id, ct) ?? throw new DomainException("Project item not found."); e.SoftDelete(); await _db.SaveChangesAsync(ct); }

    public async Task DeletePosTransactionAsync(Guid id, CancellationToken ct)
    { var e = await _db.OpsPosTransactions.FirstOrDefaultAsync(x => x.Id == id, ct) ?? throw new DomainException("POS transaction not found."); e.SoftDelete(); await _db.SaveChangesAsync(ct); }
}
