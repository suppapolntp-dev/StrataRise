using Microsoft.EntityFrameworkCore;
using StrataRise.Application.Common.Interfaces;
using StrataRise.Domain.Entities.Erp;

namespace StrataRise.Infrastructure.Persistence.Seeders;

public static class Slice3ErpSeeder
{
    public static async Task SeedAsync(
        AppDbContext dbContext,
        ITenantContext tenantContext,
        CancellationToken cancellationToken = default)
    {
        var demoTenant = await dbContext.Tenants
            .FirstOrDefaultAsync(t => t.Slug == "stratarise-demo", cancellationToken);

        if (demoTenant is null)
        {
            return;
        }

        await using var transaction = await dbContext.Database.BeginTransactionAsync(cancellationToken);
        tenantContext.SetTenant(demoTenant.Id);
        var today = DateOnly.FromDateTime(DateTime.UtcNow);

        if (!await dbContext.ErpBusinessPartners.AnyAsync(cancellationToken))
        {
            dbContext.ErpBusinessPartners.AddRange(
                ErpBusinessPartner.Create(demoTenant.Id, "BP-CUS-001", "Siam Retail Group", "0105561001122", true, false, 1500000m, 4.6m, 30),
                ErpBusinessPartner.Create(demoTenant.Id, "BP-VND-001", "Thai Industrial Supply Co.", "0105559008877", false, true, 0m, 4.4m, 45),
                ErpBusinessPartner.Create(demoTenant.Id, "BP-BOTH-01", "Bangkok Logistics Partners", "0105562003344", true, true, 800000m, 4.8m, 30));
        }

        if (!await dbContext.ErpDealLeads.AnyAsync(cancellationToken))
        {
            dbContext.ErpDealLeads.AddRange(
                ErpDealLead.Create(demoTenant.Id, "DL-2026-001", "Enterprise ERP Rollout", "Siam Retail Group", "Narin S.", "PROPOSAL", 850000m, 82, today.AddDays(20)),
                ErpDealLead.Create(demoTenant.Id, "DL-2026-002", "WMS Branch Expansion", "Bangkok Logistics Partners", "Ploy K.", "NEGOTIATION", 420000m, 74, today.AddDays(12)));
        }

        if (!await dbContext.ErpSalesDocuments.AnyAsync(cancellationToken))
        {
            dbContext.ErpSalesDocuments.AddRange(
                ErpSalesDocument.Create(demoTenant.Id, "QUOTATION", "QT-202612-001", "Siam Retail Group", today, 850000m, 250000m, "SENT", "Annual enterprise license"),
                ErpSalesDocument.Create(demoTenant.Id, "SALES_ORDER", "SO-202612-001", "Bangkok Logistics Partners", today.AddDays(-3), 420000m, 120000m, "CONFIRMED", "Phase 1 delivery"),
                ErpSalesDocument.Create(demoTenant.Id, "SUBSCRIPTION", "SUB-202612-001", "Siam Retail Group", today.AddDays(-10), 45000m, 0m, "ACTIVE", "Monthly cloud support"));
        }

        if (!await dbContext.ErpSalesTargets.AnyAsync(cancellationToken))
        {
            dbContext.ErpSalesTargets.AddRange(
                ErpSalesTarget.Create(demoTenant.Id, "2026-Q4", "Narin S.", "Enterprise Sales", 1200000m, 980000m),
                ErpSalesTarget.Create(demoTenant.Id, "2026-Q4", "Ploy K.", "Mid-Market Sales", 750000m, 640000m));
        }

        if (!await dbContext.ErpPurchaseDocuments.AnyAsync(cancellationToken))
        {
            dbContext.ErpPurchaseDocuments.AddRange(
                ErpPurchaseDocument.Create(demoTenant.Id, "PR", "PR-202612-001", "Thai Industrial Supply Co.", today.AddDays(-2), 185000m, "PENDING", "APPROVED"),
                ErpPurchaseDocument.Create(demoTenant.Id, "RFQ", "RFQ-202612-001", "Thai Industrial Supply Co.", today.AddDays(-1), 182000m, "PENDING", "OPEN"),
                ErpPurchaseDocument.Create(demoTenant.Id, "PO", "PO-202612-001", "Bangkok Logistics Partners", today.AddDays(-5), 96000m, "MATCHED", "RECEIVED"));
        }

        if (!await dbContext.ErpInventoryItems.AnyAsync(cancellationToken))
        {
            dbContext.ErpInventoryItems.AddRange(
                ErpInventoryItem.Create(demoTenant.Id, "SKU-1001", "Thermal Barcode Printer", "WH-HQ", "A-01-02", "UNIT", 42m, 15m, 4200m),
                ErpInventoryItem.Create(demoTenant.Id, "SKU-1002", "Shipping Label Roll 4x6", "WH-HQ", "B-02-01", "ROLL", 12m, 25m, 180m, today.AddDays(180)),
                ErpInventoryItem.Create(demoTenant.Id, "SKU-2001", "Industrial Handheld Scanner", "WH-CNX", "C-01-04", "UNIT", 18m, 10m, 8900m));
        }

        if (!await dbContext.ErpStockMovements.AnyAsync(cancellationToken))
        {
            dbContext.ErpStockMovements.AddRange(
                ErpStockMovement.Create(demoTenant.Id, "MOV-202612-001", "GR", "SKU-1001", "Thermal Barcode Printer", "WH-HQ", 20m, 4200m, "PO-202612-001"),
                ErpStockMovement.Create(demoTenant.Id, "MOV-202612-002", "GI", "SKU-1002", "Shipping Label Roll 4x6", "WH-HQ", 8m, 180m, "SO-202612-001"));
        }

        if (!await dbContext.ErpCycleCounts.AnyAsync(cancellationToken))
        {
            dbContext.ErpCycleCounts.AddRange(
                ErpCycleCount.Create(demoTenant.Id, "CC-202612-001", "WH-HQ", "SKU-1001", 42m, 42m, today, "VERIFIED"),
                ErpCycleCount.Create(demoTenant.Id, "CC-202612-002", "WH-HQ", "SKU-1002", 12m, 0m, today, "PENDING"));
        }

        if (!await dbContext.ErpJournalEntries.AnyAsync(cancellationToken))
        {
            dbContext.ErpJournalEntries.AddRange(
                ErpJournalEntry.Create(demoTenant.Id, "JE-202612-001", today, "2026-12", "1100", "Cash & Bank", "Deposit received from SO-202612-001", 120000m, 0m, "SALES", "POSTED"),
                ErpJournalEntry.Create(demoTenant.Id, "JE-202612-002", today, "2026-12", "2100", "Unearned Revenue", "Deposit liability SO-202612-001", 0m, 120000m, "SALES", "POSTED"));
        }

        if (!await dbContext.ErpLedgerInvoices.AnyAsync(cancellationToken))
        {
            dbContext.ErpLedgerInvoices.AddRange(
                ErpLedgerInvoice.Create(demoTenant.Id, "AR", "INV-202612-001", "Siam Retail Group", today.AddDays(-10), today.AddDays(20), 420000m, 120000m, "THB", "PARTIAL"),
                ErpLedgerInvoice.Create(demoTenant.Id, "AP", "BILL-202612-001", "Thai Industrial Supply Co.", today.AddDays(-5), today.AddDays(25), 96000m, 0m, "THB", "OPEN"));
        }

        if (!await dbContext.ErpTaxAssetRecords.AnyAsync(cancellationToken))
        {
            dbContext.ErpTaxAssetRecords.AddRange(
                ErpTaxAssetRecord.Create(demoTenant.Id, "VAT", "PP30-2026-12", "Output VAT Filing (ภ.พ.30)", "2026-12", 420000m, 29400m, "DRAFT"),
                ErpTaxAssetRecord.Create(demoTenant.Id, "WHT", "PND53-2026-12", "Withholding Tax 3% (ภ.ง.ด.53)", "2026-12", 96000m, 2880m, "DRAFT"),
                ErpTaxAssetRecord.Create(demoTenant.Id, "FIXED_ASSET", "FA-2026-001", "HQ Server Rack Depreciation", "2026-12", 360000m, 6000m, "POSTED"));
        }

        if (!await dbContext.ErpBudgetControls.AnyAsync(cancellationToken))
        {
            dbContext.ErpBudgetControls.AddRange(
                ErpBudgetControl.Create(demoTenant.Id, "BDG-2026-IT", "2026", "IT & Security", "Cloud Infrastructure", 1200000m, 920000m, 85, "OK"),
                ErpBudgetControl.Create(demoTenant.Id, "BDG-2026-OPS", "2026", "Operations", "Warehouse Expansion", 800000m, 710000m, 85, "WARNING"));
        }

        await dbContext.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);
    }
}
