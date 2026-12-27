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
                ErpBusinessPartner.Create(demoTenant.Id, "BP-CUS-001", "Siam Retail Group", "0105561001122", true, false, 1500000m, 4.6m, 30,
                    entityType: "COMPANY", phone: "02-555-1100", email: "procurement@siamretail.co.th", website: "https://siamretail.co.th",
                    address: "188 ถนนสุขุมวิท แขวงคลองเตย เขตคลองเตย", province: "กรุงเทพมหานคร", industry: "ค้าปลีก (Retail)",
                    source: "REFERRAL", ownerName: "Narin S.", tags: "VIP,Enterprise,ต่อสัญญา", notes: "ลูกค้าองค์กรขนาดใหญ่ ต้องการระบบเชื่อมต่อหลายสาขาและรายงานเรียลไทม์"),
                ErpBusinessPartner.Create(demoTenant.Id, "BP-VND-001", "Thai Industrial Supply Co.", "0105559008877", false, true, 0m, 4.4m, 45,
                    entityType: "COMPANY", phone: "02-555-8877", email: "sales@thaiindustrial.co.th",
                    address: "99/1 นิคมอุตสาหกรรมบางปู", province: "สมุทรปราการ", industry: "จัดหาอุปกรณ์อุตสาหกรรม"),
                ErpBusinessPartner.Create(demoTenant.Id, "BP-BOTH-01", "Bangkok Logistics Partners", "0105562003344", true, true, 800000m, 4.8m, 30,
                    entityType: "COMPANY", phone: "02-555-3344", email: "ops@bkklogistics.co.th", website: "https://bkklogistics.co.th",
                    address: "55 ถนนบางนา-ตราด กม.12", province: "สมุทรปราการ", industry: "โลจิสติกส์และคลังสินค้า",
                    source: "EVENT", ownerName: "Ploy K.", tags: "Strategic,WMS,Partner", notes: "พึงพอใจทีม Support มาก กำลังพิจารณาขยายสาขาเพิ่มในไตรมาสหน้า"));
        }
        else
        {
            var existingPartners = await dbContext.ErpBusinessPartners.ToListAsync(cancellationToken);
            foreach (var p in existingPartners)
            {
                if (p.PartnerCode == "BP-CUS-001")
                    p.EnrichIfEmpty("COMPANY", "02-555-1100", "procurement@siamretail.co.th", "https://siamretail.co.th",
                        "188 ถนนสุขุมวิท แขวงคลองเตย เขตคลองเตย", "กรุงเทพมหานคร", "ค้าปลีก (Retail)", "REFERRAL", "Narin S.",
                        "VIP,Enterprise,ต่อสัญญา", "ลูกค้าองค์กรขนาดใหญ่ ต้องการระบบเชื่อมต่อหลายสาขาและรายงานเรียลไทม์");
                else if (p.PartnerCode == "BP-BOTH-01")
                    p.EnrichIfEmpty("COMPANY", "02-555-3344", "ops@bkklogistics.co.th", "https://bkklogistics.co.th",
                        "55 ถนนบางนา-ตราด กม.12", "สมุทรปราการ", "โลจิสติกส์และคลังสินค้า", "EVENT", "Ploy K.",
                        "Strategic,WMS,Partner", "พึงพอใจทีม Support มาก กำลังพิจารณาขยายสาขาเพิ่มในไตรมาสหน้า");
                else if (p.PartnerCode == "BP-VND-001")
                    p.EnrichIfEmpty("COMPANY", "02-555-8877", "sales@thaiindustrial.co.th", null,
                        "99/1 นิคมอุตสาหกรรมบางปู", "สมุทรปราการ", "จัดหาอุปกรณ์อุตสาหกรรม", null, null, null, null);
            }
        }

        if (!await dbContext.ErpDealLeads.AnyAsync(cancellationToken))
        {
            dbContext.ErpDealLeads.AddRange(
                ErpDealLead.Create(demoTenant.Id, "DL-2026-001", "Enterprise ERP Rollout", "Siam Retail Group", "Narin S.", "PROPOSAL", 850000m, 82, today.AddDays(20),
                    entityType: "COMPANY", contactPhone: "081-234-5678", contactEmail: "it@siamretail.co.th", contactChannel: "MEETING",
                    interestedProduct: "StrataRise ERP Enterprise + Multi-Branch POS", source: "REFERRAL", notes: "ส่งใบเสนอราคาแล้ว รอนัดรีวิวร่วมกับ CFO สัปดาห์หน้า"),
                ErpDealLead.Create(demoTenant.Id, "DL-2026-002", "WMS Branch Expansion", "Bangkok Logistics Partners", "Ploy K.", "NEGOTIATION", 420000m, 74, today.AddDays(12),
                    entityType: "COMPANY", contactPhone: "089-876-5432", contactEmail: "wms@bkklogistics.co.th", contactChannel: "CALL",
                    interestedProduct: "StrataRise WMS + Barcode Scanner Pack", source: "EVENT", notes: "กำลังต่อรองเงื่อนไขการผ่อนชำระงวดที่ 2 และ SLA"));
        }
        else
        {
            var existingDeals = await dbContext.ErpDealLeads.ToListAsync(cancellationToken);
            foreach (var d in existingDeals)
            {
                if (d.DealCode == "DL-2026-001")
                    d.EnrichIfEmpty("COMPANY", "081-234-5678", "it@siamretail.co.th", "MEETING", "StrataRise ERP Enterprise + Multi-Branch POS", "REFERRAL", "ส่งใบเสนอราคาแล้ว รอนัดรีวิวร่วมกับ CFO สัปดาห์หน้า");
                else if (d.DealCode == "DL-2026-002")
                    d.EnrichIfEmpty("COMPANY", "089-876-5432", "wms@bkklogistics.co.th", "CALL", "StrataRise WMS + Barcode Scanner Pack", "EVENT", "กำลังต่อรองเงื่อนไขการผ่อนชำระงวดที่ 2 และ SLA");
            }
        }

        // Seed additional rich prospects idempotently
        var existingCodes = await dbContext.ErpDealLeads.Select(d => d.DealCode).ToListAsync(cancellationToken);
        var extraProspects = new[]
        {
            ("DL-2026-003", "ระบบ HRM + Payroll 80 คน", "บริษัท เชียงใหม่เฮลท์แคร์ จำกัด", "Ploy K.", "LEAD", 180000m, 65, 30, "COMPANY", "053-441-220", "hr@cmhealthcare.co.th", "LINE", "StrataRise HRM + Payroll", "FACEBOOK", "ทักมาจากโฆษณา Facebook ขอเดโมผ่าน Zoom"),
            ("DL-2026-004", "แพ็กเกจ CRM สำหรับทีมขาย 12 คน", "คุณธนากร วัฒนา", "Narin S.", "QUALIFIED", 96000m, 78, 18, "INDIVIDUAL", "086-552-9011", "thanakorn.w@gmail.com", "PHONE", "StrataRise CRM Starter", "WEBSITE", "สนใจระบบติดตามลูกค้าและออกใบเสนอราคาด่วน"),
            ("DL-2026-005", "ระบบบัญชี e-Tax + คลังสินค้า", "บริษัท นครปฐมฟู้ดเทค จำกัด", "Narin S.", "PROPOSAL", 540000m, 71, 25, "COMPANY", "034-210-889", "acc@npfoodtech.co.th", "EMAIL", "StrataRise Accounting + Inventory", "WEBSITE", "เปรียบเทียบราคากับเจ้าเดิม ต้องการปิดจบภายในเดือนนี้"),
            ("DL-2026-006", "โซลูชัน POS + จัดการสต็อกหน้าร้าน", "คุณพิมพ์ลดา ศรีสุข", "Ploy K.", "NEGOTIATION", 145000m, 88, 9, "INDIVIDUAL", "092-311-4450", "pimlada.shop@gmail.com", "VISIT", "StrataRise POS + Satisfaction QR", "WALK_IN", "มีร้าน 3 สาขา นัดเซ็นสัญญาต้นสัปดาห์หน้า")
        };
        foreach (var ep in extraProspects)
        {
            if (!existingCodes.Contains(ep.Item1))
            {
                dbContext.ErpDealLeads.Add(ErpDealLead.Create(
                    demoTenant.Id, ep.Item1, ep.Item2, ep.Item3, ep.Item4, ep.Item5, ep.Item6, ep.Item7,
                    today.AddDays(ep.Item8), entityType: ep.Item9, contactPhone: ep.Item10, contactEmail: ep.Item11,
                    contactChannel: ep.Item12, interestedProduct: ep.Item13, source: ep.Item14, notes: ep.Item15));
            }
        }

        // Flush partners & deals so we can link contacts and activities by real Guid IDs
        await dbContext.SaveChangesAsync(cancellationToken);

        var partnersByCode = await dbContext.ErpBusinessPartners.ToDictionaryAsync(p => p.PartnerCode, p => p.Id, cancellationToken);
        var dealsByCode = await dbContext.ErpDealLeads.ToDictionaryAsync(d => d.DealCode, d => d.Id, cancellationToken);

        if (!await dbContext.CrmPartnerContacts.AnyAsync(cancellationToken))
        {
            if (partnersByCode.TryGetValue("BP-CUS-001", out var cus1Id))
            {
                dbContext.CrmPartnerContacts.AddRange(
                    CrmPartnerContact.Create(demoTenant.Id, cus1Id, "คุณสุรชัย วัฒนากูล", "IT Director", "IT", "surachai@siamretail.co.th", "081-234-5678", "DECISION_MAKER", true, "ผู้ตัดสินใจหลักด้านระบบ ERP"),
                    CrmPartnerContact.Create(demoTenant.Id, cus1Id, "คุณกัญญา พงษ์พิสุทธิ์", "Procurement Manager", "Procurement", "kanya@siamretail.co.th", "081-234-5699", "BUYER", false, "ดูแลใบเสนอราคาและการต่อสัญญา"));
            }
            if (partnersByCode.TryGetValue("BP-BOTH-01", out var both1Id))
            {
                dbContext.CrmPartnerContacts.Add(
                    CrmPartnerContact.Create(demoTenant.Id, both1Id, "คุณวิชญ์ อนันตชัย", "Operations Head", "Operations", "wit@bkklogistics.co.th", "089-876-5432", "DECISION_MAKER", true, "ดูแลคลังสินค้าทุกสาขา"));
            }
        }

        var existingSubjects = await dbContext.CrmActivities.Select(a => a.Subject).ToListAsync(cancellationToken);
        var now = DateTimeOffset.UtcNow;
        var seedActivities = new (string Type, string Subject, string Desc, string? PartnerCode, string? DealCode, string Owner, int DueDaysOffset, string Status, string Outcome)[]
        {
            ("MEETING", "นำเสนอเดโม Enterprise ERP กับทีม IT", "สาธิตการเชื่อม POS หลายสาขาและรายงาน P&L เรียลไทม์", "BP-CUS-001", "DL-2026-001", "Narin S.", -2, "COMPLETED", "ลูกค้าพอใจฟีเจอร์และขอใบเสนอราคา"),
            ("TASK", "ส่งใบเสนอราคาฉบับแก้ไข (ส่วนลดปีแรก)", "ปรับเงื่อนไขชำระเป็น 3 งวดตามที่ CFO ขอ", "BP-CUS-001", "DL-2026-001", "Narin S.", 2, "OPEN", ""),
            ("CALL", "โทรติดตามผลพิจารณาข้อเสนอกับคุณสุรชัย", "เช็กกำหนดการประชุมคณะกรรมการอนุมัติงบ", "BP-CUS-001", "DL-2026-001", "Narin S.", 1, "OPEN", ""),
            ("CALL", "เจรจาเงื่อนไขชำระงวดที่ 2 และ SLA", "ลูกค้าขอยืดเครดิตเป็น 30 วันสำหรับค่าติดตั้ง", "BP-BOTH-01", "DL-2026-002", "Ploy K.", -1, "COMPLETED", "ตกลงใช้เครดิต 30 วัน รอตรวจร่างสัญญา"),
            ("VISIT", "เข้าพบทีมคลังสินค้าบางนาตรวจหน้างาน", "เก็บความต้องการการวางตำแหน่ง Barcode Scanner", "BP-BOTH-01", "DL-2026-002", "Ploy K.", 3, "OPEN", ""),
            ("NOTE", "ทักเข้ามาทาง LINE จากโฆษณา Facebook", "ต้องการระบบ HRM + Payroll รองรับ 80 คน", null, "DL-2026-003", "Ploy K.", 0, "OPEN", ""),
            ("CALL", "โทรคัดกรองความต้องการเบื้องต้น", "คุณธนากรมีทีมขาย 12 คน ต้องการใช้ภายในเดือนหน้า", null, "DL-2026-004", "Narin S.", 1, "OPEN", ""),
            ("TASK", "ส่งตารางเปรียบเทียบแพ็กเกจบัญชี e-Tax", "แนบตัวอย่างไฟล์ XML ภ.พ.30 และเคสอ้างอิง", null, "DL-2026-005", "Narin S.", 2, "OPEN", ""),
            ("VISIT", "นัดเซ็นสัญญาแพ็กเกจ POS 3 สาขา", "เตรียมเอกสารสัญญาและใบแจ้งหนี้มัดจำงวดแรก", null, "DL-2026-006", "Ploy K.", 4, "OPEN", ""),
        };

        foreach (var act in seedActivities)
        {
            if (existingSubjects.Contains(act.Subject)) continue;
            Guid? pid = act.PartnerCode is not null && partnersByCode.TryGetValue(act.PartnerCode, out var p) ? p : null;
            Guid? did = act.DealCode is not null && dealsByCode.TryGetValue(act.DealCode, out var d) ? d : null;
            dbContext.CrmActivities.Add(CrmActivity.Create(
                demoTenant.Id, act.Type, act.Subject, act.Desc, pid, did, null,
                act.Owner, now.AddDays(act.DueDaysOffset), act.Status, act.Outcome));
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
