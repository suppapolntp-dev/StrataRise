using Microsoft.EntityFrameworkCore;
using StrataRise.Application.Common.Interfaces;
using StrataRise.Domain.Entities.Ops;

namespace StrataRise.Infrastructure.Persistence.Seeders;

public static class Slice4OpsSeeder
{
    public static async Task SeedAsync(AppDbContext dbContext, ITenantContext tenantContext, CancellationToken cancellationToken = default)
    {
        var demoTenant = await dbContext.Tenants.FirstOrDefaultAsync(t => t.Slug == "stratarise-demo", cancellationToken);
        if (demoTenant is null) return;

        await using var tx = await dbContext.Database.BeginTransactionAsync(cancellationToken);
        tenantContext.SetTenant(demoTenant.Id);
        var today = DateOnly.FromDateTime(DateTime.UtcNow);

        if (!await dbContext.OpsSupportTickets.AnyAsync(cancellationToken))
            dbContext.OpsSupportTickets.AddRange(
                OpsSupportTicket.Create(demoTenant.Id, "SUP-2026-001", "TICKET", "Siam Retail Group", "Barcode scanner sync timeout", "HIGH", 8, "Chaiwat T."),
                OpsSupportTicket.Create(demoTenant.Id, "RMA-2026-001", "RMA", "Bangkok Logistics", "Printer feed roller warranty claim", "MEDIUM", 48, "Suda R.", "SN-PRN-88412"),
                OpsSupportTicket.Create(demoTenant.Id, "DSP-2026-001", "DISPATCH", "Siam Retail Group", "On-site POS firmware upgrade", "LOW", 24, "Korn W.", "", "SCHEDULED"));

        if (!await dbContext.OpsBomRoutings.AnyAsync(cancellationToken))
            dbContext.OpsBomRoutings.AddRange(
                OpsBomRouting.Create(demoTenant.Id, "BOM-KIT-01", "Smart POS Counter Kit", "v1.2", "Assembly Line A", "Scanner + Printer + Stand + Cable", 11800m));

        if (!await dbContext.OpsWorkOrders.AnyAsync(cancellationToken))
            dbContext.OpsWorkOrders.AddRange(
                OpsWorkOrder.Create(demoTenant.Id, "WO-202612-001", "WORK_ORDER", "Smart POS Counter Kit", 50m, 32m, 1m, today, "IN_PROGRESS"),
                OpsWorkOrder.Create(demoTenant.Id, "MRP-202612-001", "MRP", "Thermal Printer Roll Pack", 200m, 0m, 0m, today.AddDays(7), "PLANNED"));

        if (!await dbContext.OpsQualityRecords.AnyAsync(cancellationToken))
            dbContext.OpsQualityRecords.AddRange(
                OpsQualityRecord.Create(demoTenant.Id, "QC_GATE", "QC-IN-001", "INCOMING", "Incoming batch inspection #104", "Somying P.", "LOW", "PASSED", today),
                OpsQualityRecord.Create(demoTenant.Id, "EHS", "EHS-2026-001", "SAFETY", "Forklift aisle marking review", "Safety Officer", "MEDIUM", "OPEN", today.AddDays(-2)));

        if (!await dbContext.OpsLegalRecords.AnyAsync(cancellationToken))
            dbContext.OpsLegalRecords.AddRange(
                OpsLegalRecord.Create(demoTenant.Id, "CONTRACT", "CTR-2026-001", "Siam Retail Master SLA", "Siam Retail Group", today.AddDays(90)),
                OpsLegalRecord.Create(demoTenant.Id, "PERMIT", "PRM-2026-001", "Annual Warehouse License", "Local Authority", today.AddDays(180)),
                OpsLegalRecord.Create(demoTenant.Id, "PDPA", "DSR-2026-001", "Customer data access request", "External Subject", today.AddDays(15), "OPEN"));

        if (!await dbContext.OpsFacilityRecords.AnyAsync(cancellationToken))
            dbContext.OpsFacilityRecords.AddRange(
                OpsFacilityRecord.Create(demoTenant.Id, "BOOKING", "BKG-2026-001", "Boardroom A", "Q4 Executive Review", "CEO Office", today.AddDays(1), 0m, "CONFIRMED"),
                OpsFacilityRecord.Create(demoTenant.Id, "CMMS", "PM-2026-001", "HVAC Unit #2", "Quarterly filter replacement", "Facility Team", today.AddDays(4), 4500m, "SCHEDULED"));

        if (!await dbContext.OpsMarketingItems.AnyAsync(cancellationToken))
            dbContext.OpsMarketingItems.AddRange(
                OpsMarketingItem.Create(demoTenant.Id, "CAMPAIGN", "CMP-2026-Q4", "Year-End ERP Promo", "Paid Search", 120000m, 480000m),
                OpsMarketingItem.Create(demoTenant.Id, "PRICING", "PRC-B1G1", "Annual Bundle 10% Off", "COUPON", 10m, 250000m));

        if (!await dbContext.OpsCreativeItems.AnyAsync(cancellationToken))
            dbContext.OpsCreativeItems.AddRange(
                OpsCreativeItem.Create(demoTenant.Id, "KANBAN", "CR-001", "Product Launch Deck", "Nida M.", "REVIEW", 0m),
                OpsCreativeItem.Create(demoTenant.Id, "DAM", "DAM-001", "StrataRise Brand Guidelines PDF", "Design Team", "APPROVED", 0m),
                OpsCreativeItem.Create(demoTenant.Id, "PAYOUT", "PAY-001", "Video Edit Retainer", "Creator Studio", "PENDING", 18000m));

        if (!await dbContext.OpsProjectItems.AnyAsync(cancellationToken))
            dbContext.OpsProjectItems.AddRange(
                OpsProjectItem.Create(demoTenant.Id, "PROJECT", "PRJ-2026-01", "Siam Retail Rollout", "PMO Lead", 1500000m, 920000m, 64m),
                OpsProjectItem.Create(demoTenant.Id, "TIMESHEET", "TS-2026-W51", "Siam Retail Rollout", "Engineering Team", 160m, 142m, 88.8m));

        if (!await dbContext.OpsPosTransactions.AnyAsync(cancellationToken))
            dbContext.OpsPosTransactions.AddRange(
                OpsPosTransaction.Create(demoTenant.Id, "POS-202612-001", "POS", "Walk-in Customer", "Scanner x1, Label Roll x2", 3, 9260m, "QR_PROMPTPAY"),
                OpsPosTransaction.Create(demoTenant.Id, "SHP-202612-001", "SHOPEE", "Online Buyer", "Thermal Printer x1", 1, 4200m, "ONLINE"));

        await dbContext.SaveChangesAsync(cancellationToken);
        await tx.CommitAsync(cancellationToken);
    }
}
