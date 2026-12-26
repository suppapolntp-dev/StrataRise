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

    // Sales & CRM
    [HttpGet("deals")]
    [RequirePermission("sales.manage")]
    public Task<IReadOnlyList<ErpDealLeadViewModel>> GetDeals(CancellationToken ct) => _erp.GetDealsAsync(ct);

    [HttpGet("deals/{id:guid}")]
    [RequirePermission("sales.manage")]
    public Task<ErpDealLeadViewModel> GetDealById(Guid id, CancellationToken ct) => _erp.GetDealByIdAsync(id, ct);

    [HttpPost("deals")]
    [RequirePermission("sales.manage")]
    public Task<ErpDealLeadViewModel> CreateDeal([FromBody] CreateErpDealLeadRequest req, CancellationToken ct) => _erp.CreateDealAsync(req, ct);

    [HttpPut("deals/{id:guid}/stage")]
    [RequirePermission("sales.manage")]
    public Task<ErpDealLeadViewModel> UpdateDealStage(Guid id, [FromBody] UpdateStageRequest req, CancellationToken ct) => _erp.UpdateDealStageAsync(id, req.Stage, req.LossReason, req.LossNote, ct);

    [HttpPost("deals/{id:guid}/convert-to-quote")]
    [RequirePermission("sales.manage")]
    public Task<ErpSalesDocumentViewModel> ConvertDealToQuote(Guid id, CancellationToken ct) => _erp.ConvertDealToQuoteAsync(id, ct);

    [HttpGet("sales-docs")]
    [RequirePermission("sales.manage")]
    public Task<IReadOnlyList<ErpSalesDocumentViewModel>> GetSalesDocs([FromQuery] string? docType, CancellationToken ct) => _erp.GetSalesDocsAsync(docType, ct);

    [HttpGet("sales-docs/{id:guid}")]
    [RequirePermission("sales.manage")]
    public Task<ErpSalesDocDetailViewModel> GetSalesDocDetail(Guid id, CancellationToken ct) => _erp.GetSalesDocDetailAsync(id, ct);

    [HttpPost("sales-docs")]
    [RequirePermission("sales.manage")]
    public Task<ErpSalesDocumentViewModel> CreateSalesDoc([FromBody] CreateErpSalesDocumentRequest req, CancellationToken ct) => _erp.CreateSalesDocAsync(req, ct);

    [HttpPut("sales-docs/{id:guid}/status")]
    [RequirePermission("sales.manage")]
    public Task<ErpSalesDocumentViewModel> UpdateSalesDocStatus(Guid id, [FromBody] UpdateDocStatusRequest req, CancellationToken ct) => _erp.UpdateSalesDocStatusAsync(id, req.Status, ct);

    [HttpPut("sales-docs/{id:guid}/items")]
    [RequirePermission("sales.manage")]
    public Task<ErpSalesDocDetailViewModel> ReplaceSalesDocItems(Guid id, [FromBody] ReplaceSalesDocItemsRequest req, CancellationToken ct) => _erp.ReplaceSalesDocItemsAsync(id, req, ct);

    [HttpPost("sales-docs/{id:guid}/convert")]
    [RequirePermission("sales.manage")]
    public Task<ConvertSalesDocResultViewModel> ConvertSalesDoc(Guid id, [FromBody] ConvertSalesDocRequest req, CancellationToken ct) => _erp.ConvertSalesDocAsync(id, req.TargetDocType, ct);

    [HttpGet("sales-docs/{id:guid}/print")]
    [RequirePermission("sales.manage")]
    public async Task<IActionResult> PrintSalesDoc(Guid id, CancellationToken ct)
    {
        var detail = await _erp.GetSalesDocDetailAsync(id, ct);
        var d = detail.Document;
        Func<string?, string> enc = s => System.Net.WebUtility.HtmlEncode(s ?? string.Empty);

        ErpBusinessPartnerViewModel? partner = null;
        CrmPartnerContactViewModel? primaryContact = null;
        if (d.PartnerId.HasValue)
        {
            try
            {
                partner = await _erp.GetPartnerByIdAsync(d.PartnerId.Value, ct);
                var contacts = await _erp.GetPartnerContactsAsync(d.PartnerId.Value, ct);
                primaryContact = contacts.FirstOrDefault(c => c.IsPrimary) ?? contacts.FirstOrDefault();
            }
            catch { /* keep document printable even if partner removed */ }
        }

        var isQuote = d.DocType.Equals("QUOTATION", StringComparison.OrdinalIgnoreCase);
        var titleTh = isQuote ? "ใบเสนอราคา" : "ใบสั่งขาย";
        var titleEn = isQuote ? "QUOTATION" : "SALES ORDER";
        var validUntil = d.IssueDate.AddDays(30);
        var hasItems = detail.Items.Count > 0;

        decimal subtotal;
        decimal discount = d.DiscountAmount;
        decimal vat = d.VatAmount;
        decimal total = d.TotalAmount;
        if (hasItems)
        {
            subtotal = d.SubtotalAmount > 0 ? d.SubtotalAmount : detail.Items.Sum(x => x.LineTotal);
        }
        else if (d.VatAmount == 0 && d.TotalAmount > 0 && d.SubtotalAmount <= d.TotalAmount)
        {
            subtotal = Math.Round(d.TotalAmount / 1.07m, 2);
            vat = d.TotalAmount - subtotal;
            discount = 0m;
        }
        else
        {
            subtotal = d.SubtotalAmount;
        }

        var taxable = Math.Max(0m, subtotal - discount);
        var balanceDue = Math.Max(0m, total - d.DepositAmount);

        var rows = hasItems
            ? string.Join("\n", detail.Items.Select((it, i) =>
                $"<tr><td class=\"c\">{i + 1}</td><td class=\"mono\">{enc(it.SkuCode)}</td><td>{enc(it.Description)}</td><td class=\"r\">{it.Quantity:N2}</td><td class=\"r\">{it.UnitPrice:N2}</td><td class=\"r\">{it.DiscountPercent:N2}%</td><td class=\"r strong\">{it.LineTotal:N2}</td></tr>"))
            : $"<tr><td class=\"c\">1</td><td class=\"mono\">SERVICE</td><td>{enc(string.IsNullOrWhiteSpace(d.Notes) ? titleTh : d.Notes)}</td><td class=\"r\">1.00</td><td class=\"r\">{subtotal:N2}</td><td class=\"r\">0.00%</td><td class=\"r strong\">{subtotal:N2}</td></tr>";

        var partnerMeta = partner is not null
            ? $"<div class=\"kv\"><span>รหัสลูกค้า</span><span>{enc(partner.PartnerCode)}</span></div><div class=\"kv\"><span>เลขประจำตัวผู้เสียภาษี</span><span>{enc(string.IsNullOrWhiteSpace(partner.TaxId) ? "-" : partner.TaxId)}</span></div><div class=\"kv\"><span>เงื่อนไขการชำระ</span><span>เครดิต {partner.PaymentTermsDays} วัน</span></div>"
            : "<div class=\"kv\"><span>เลขประจำตัวผู้เสียภาษี</span><span>-</span></div><div class=\"kv\"><span>เงื่อนไขการชำระ</span><span>ตามข้อตกลงในใบเสนอราคา</span></div>";

        var contactLine = primaryContact is not null
            ? $"<div class=\"kv\"><span>ผู้ติดต่อ</span><span>{enc(primaryContact.FullName)} ({enc(primaryContact.Phone)})</span></div>"
            : "";

        var html = $$"""
<!doctype html>
<html lang="th"><head><meta charset="utf-8"><title>{{enc(d.DocNumber)}} - {{titleTh}}</title>
<style>
  @page { size: A4; margin: 14mm; }
  * { box-sizing: border-box; }
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "Noto Sans Thai", "Sarabun", sans-serif; color:#111827; background:#f3f4f6; margin:0; padding:24px 16px; font-size:12.5px; line-height:1.5; }
  .sheet { background:#fff; max-width:210mm; margin:0 auto; padding:28px 32px; border:1px solid #e5e7eb; border-radius:6px; }
  .top-bar { display:flex; justify-content:space-between; align-items:flex-start; gap:16px; border-bottom:2px solid #111827; padding-bottom:16px; }
  .brand { font-size:20px; font-weight:700; letter-spacing:-0.02em; }
  .brand-sub { font-size:11.5px; color:#6b7280; margin-top:2px; }
  .doc-title { text-align:right; }
  .doc-title h1 { margin:0; font-size:22px; font-weight:700; }
  .doc-title .en { font-size:11px; letter-spacing:0.12em; color:#6b7280; font-weight:600; }
  .cards { display:grid; grid-template-columns:1.2fr 1fr; gap:16px; margin-top:18px; }
  .card { border:1px solid #e5e7eb; border-radius:6px; padding:12px 14px; }
  .card-title { font-size:11px; font-weight:700; text-transform:uppercase; letter-spacing:0.06em; color:#6b7280; margin-bottom:6px; }
  .cust-name { font-size:14px; font-weight:700; margin-bottom:4px; }
  .kv { display:flex; justify-content:space-between; gap:12px; padding:2px 0; font-size:12px; }
  .kv span:first-child { color:#6b7280; }
  table { width:100%; border-collapse:collapse; margin-top:20px; font-size:12.5px; }
  thead th { background:#f9fafb; border-top:1px solid #d1d5db; border-bottom:1px solid #d1d5db; padding:9px 8px; text-align:left; font-size:11.5px; font-weight:600; color:#374151; }
  tbody td { border-bottom:1px solid #e5e7eb; padding:10px 8px; vertical-align:top; }
  .c { text-align:center; width:36px; }
  .r { text-align:right; font-variant-numeric:tabular-nums; white-space:nowrap; }
  .mono { font-family:ui-monospace, SFMono-Regular, Menlo, monospace; font-size:11.5px; color:#374151; }
  .strong { font-weight:600; }
  .footer-grid { display:grid; grid-template-columns:1.2fr 1fr; gap:20px; margin-top:20px; align-items:start; }
  .notes-box { border:1px solid #e5e7eb; border-radius:6px; padding:12px 14px; font-size:12px; color:#374151; }
  .notes-box ul { margin:6px 0 0; padding-left:18px; }
  .totals { border:1px solid #e5e7eb; border-radius:6px; padding:12px 14px; }
  .t-row { display:flex; justify-content:space-between; padding:4px 0; font-variant-numeric:tabular-nums; }
  .t-row.grand { border-top:2px solid #111827; margin-top:6px; padding-top:8px; font-size:15px; font-weight:700; }
  .t-row.muted { color:#6b7280; font-size:11.5px; }
  .sigs { display:grid; grid-template-columns:repeat(3, 1fr); gap:24px; margin-top:44px; text-align:center; font-size:12px; color:#4b5563; }
  .sig-line { border-top:1px solid #9ca3af; padding-top:6px; margin-top:42px; }
  .toolbar { max-width:210mm; margin:0 auto 12px; display:flex; justify-content:space-between; align-items:center; }
  .btn { background:#111827; color:#fff; border:none; border-radius:6px; padding:8px 16px; font-size:13px; cursor:pointer; font-family:inherit; }
  @media print { body { background:#fff; padding:0; } .sheet { border:none; border-radius:0; padding:0; max-width:none; } .no-print { display:none !important; } }
</style></head><body>
  <div class="toolbar no-print">
    <span style="font-size:13px;color:#4b5563;">ตัวอย่างเอกสารสำหรับพิมพ์ / บันทึก PDF (ขนาด A4)</span>
    <button class="btn" onclick="window.print()">พิมพ์ / บันทึก PDF</button>
  </div>
  <main class="sheet">
    <div class="top-bar">
      <div>
        <div class="brand">StrataRise ERP</div>
        <div class="brand-sub">เอกสารขายอย่างเป็นทางการ · Official Sales Document</div>
      </div>
      <div class="doc-title">
        <div class="en">{{titleEn}}</div>
        <h1>{{titleTh}}</h1>
      </div>
    </div>

    <div class="cards">
      <div class="card">
        <div class="card-title">ข้อมูลลูกค้า / Customer</div>
        <div class="cust-name">{{enc(d.CustomerName)}}</div>
        {{partnerMeta}}
        {{contactLine}}
      </div>
      <div class="card">
        <div class="card-title">รายละเอียดเอกสาร / Document Info</div>
        <div class="kv"><span>เลขที่เอกสาร</span><span class="mono strong">{{enc(d.DocNumber)}}</span></div>
        <div class="kv"><span>วันที่ออกเอกสาร</span><span class="r">{{d.IssueDate:yyyy-MM-dd}}</span></div>
        <div class="kv"><span>{{(isQuote ? "ยืนราคาถึงวันที่" : "กำหนดส่งมอบ")}}</span><span class="r">{{validUntil:yyyy-MM-dd}}</span></div>
        <div class="kv"><span>สถานะ</span><span class="strong">{{enc(d.Status)}}</span></div>
      </div>
    </div>

    <table>
      <thead>
        <tr>
          <th class="c">#</th>
          <th style="width:110px;">รหัส SKU</th>
          <th>รายการสินค้า / บริการ</th>
          <th class="r" style="width:72px;">จำนวน</th>
          <th class="r" style="width:105px;">ราคา/หน่วย</th>
          <th class="r" style="width:76px;">ส่วนลด</th>
          <th class="r" style="width:115px;">จำนวนเงิน (ไม่รวม VAT)</th>
        </tr>
      </thead>
      <tbody>
        {{rows}}
      </tbody>
    </table>

    <div class="footer-grid">
      <div class="notes-box">
        <div class="card-title">หมายเหตุ & เงื่อนไข / Notes & Terms</div>
        <div>{{enc(string.IsNullOrWhiteSpace(d.Notes) ? "-" : d.Notes)}}</div>
        <ul>
          <li>ราคารวมภาษีมูลค่าเพิ่ม 7% คำนวณจากยอดหลังหักส่วนลด</li>
          <li>{{(isQuote ? "ใบเสนอราคามีผลบังคับใช้ 30 วันนับจากวันที่ออกเอกสาร" : "กรุณาตรวจสอบรายการและยืนยันกำหนดรับสินค้ากับเจ้าหน้าที่")}}</li>
          {{(!hasItems ? "<li>หมายเหตุ: เอกสารนี้ยังไม่มีรายการสินค้าย่อย ระบบแสดงยอดประมาณการก่อน VAT 7% จากยอดสุทธิ</li>" : "")}}
        </ul>
      </div>

      <div class="totals">
        <div class="t-row"><span>รวมก่อนหักส่วนลด (excl. VAT)</span><span>{{subtotal:N2}}</span></div>
        <div class="t-row"><span>ส่วนลดท้ายบิล</span><span>-{{discount:N2}}</span></div>
        <div class="t-row"><span>มูลค่าที่คิดภาษี</span><span>{{taxable:N2}}</span></div>
        <div class="t-row"><span>ภาษีมูลค่าเพิ่ม 7% (VAT)</span><span>{{vat:N2}}</span></div>
        <div class="t-row grand"><span>ยอดสุทธิทั้งสิ้น (THB)</span><span>{{total:N2}}</span></div>
        {{(d.DepositAmount > 0 ? $"<div class=\"t-row muted\"><span>หักเงินมัดจำล่วงหน้า</span><span>-{d.DepositAmount:N2}</span></div><div class=\"t-row strong\"><span>ยอดคงเหลือชำระ (THB)</span><span>{balanceDue:N2}</span></div>" : "")}}
      </div>
    </div>

    <div class="sigs">
      <div><div class="sig-line">ผู้เสนอราคา / Sales Rep<br><span style="font-size:11px;color:#9ca3af;">วันที่ ......./......./.......</span></div></div>
      <div><div class="sig-line">ผู้อนุมัติ / Authorized Signatory<br><span style="font-size:11px;color:#9ca3af;">วันที่ ......./......./.......</span></div></div>
      <div><div class="sig-line">ผู้รับใบเสนอราคา / Customer<br><span style="font-size:11px;color:#9ca3af;">วันที่ ......./......./.......</span></div></div>
    </div>
  </main>
</body></html>
""";
        return Content(html, "text/html; charset=utf-8");
    }

    [HttpGet("sales-targets")]
    [RequirePermission("sales.manage")]
    public Task<IReadOnlyList<ErpSalesTargetViewModel>> GetSalesTargets(CancellationToken ct) => _erp.GetSalesTargetsAsync(ct);

    [HttpPost("sales-targets")]
    [RequirePermission("sales.manage")]
    public Task<ErpSalesTargetViewModel> CreateSalesTarget([FromBody] CreateErpSalesTargetRequest req, CancellationToken ct) => _erp.CreateSalesTargetAsync(req, ct);

    // Business Partners (shared between Sales/CRM & Procurement)
    [HttpGet("partners")]
    [RequirePermission("sales.manage|procurement.manage")]
    public Task<IReadOnlyList<ErpBusinessPartnerViewModel>> GetPartners([FromQuery] bool? isCustomer, [FromQuery] bool? isVendor, CancellationToken ct) => _erp.GetPartnersAsync(isCustomer, isVendor, ct);

    [HttpGet("partners/{id:guid}")]
    [RequirePermission("sales.manage|procurement.manage")]
    public Task<ErpBusinessPartnerViewModel> GetPartnerById(Guid id, CancellationToken ct) => _erp.GetPartnerByIdAsync(id, ct);

    [HttpPost("partners")]
    [RequirePermission("sales.manage|procurement.manage")]
    public Task<ErpBusinessPartnerViewModel> CreatePartner([FromBody] CreateErpBusinessPartnerRequest req, CancellationToken ct) => _erp.CreatePartnerAsync(req, ct);

    // Partner Contacts (CRM)
    [HttpGet("partners/{partnerId:guid}/contacts")]
    [RequirePermission("sales.manage|procurement.manage")]
    public Task<IReadOnlyList<CrmPartnerContactViewModel>> GetPartnerContacts(Guid partnerId, CancellationToken ct) => _erp.GetPartnerContactsAsync(partnerId, ct);

    [HttpPost("partners/{partnerId:guid}/contacts")]
    [RequirePermission("sales.manage|procurement.manage")]
    public Task<CrmPartnerContactViewModel> CreatePartnerContact(Guid partnerId, [FromBody] CreateCrmPartnerContactRequest req, CancellationToken ct) => _erp.CreatePartnerContactAsync(partnerId, req, ct);

    [HttpPut("partners/{partnerId:guid}/contacts/{contactId:guid}")]
    [RequirePermission("sales.manage|procurement.manage")]
    public Task<CrmPartnerContactViewModel> UpdatePartnerContact(Guid partnerId, Guid contactId, [FromBody] UpdateCrmPartnerContactRequest req, CancellationToken ct) => _erp.UpdatePartnerContactAsync(partnerId, contactId, req, ct);

    [HttpDelete("partners/{partnerId:guid}/contacts/{contactId:guid}")]
    [RequirePermission("sales.manage|procurement.manage")]
    public async Task<IActionResult> DeletePartnerContact(Guid partnerId, Guid contactId, CancellationToken ct) { await _erp.DeletePartnerContactAsync(partnerId, contactId, ct); return NoContent(); }

    // Activity Timeline (CRM)
    [HttpGet("activities")]
    [RequirePermission("sales.manage|procurement.manage")]
    public Task<IReadOnlyList<CrmActivityViewModel>> GetActivities([FromQuery] Guid? partnerId, [FromQuery] Guid? dealId, [FromQuery] Guid? ticketId, [FromQuery] string? activityType, [FromQuery] string? status, CancellationToken ct)
        => _erp.GetActivitiesAsync(partnerId, dealId, ticketId, activityType, status, ct);

    [HttpPost("activities")]
    [RequirePermission("sales.manage")]
    public Task<CrmActivityViewModel> CreateActivity([FromBody] CreateCrmActivityRequest req, CancellationToken ct) => _erp.CreateActivityAsync(req, ct);

    [HttpPut("activities/{id:guid}")]
    [RequirePermission("sales.manage")]
    public Task<CrmActivityViewModel> UpdateActivity(Guid id, [FromBody] UpdateCrmActivityRequest req, CancellationToken ct) => _erp.UpdateActivityAsync(id, req, ct);

    [HttpPost("activities/{id:guid}/complete")]
    [RequirePermission("sales.manage")]
    public Task<CrmActivityViewModel> CompleteActivity(Guid id, [FromBody] CompleteCrmActivityRequest req, CancellationToken ct) => _erp.CompleteActivityAsync(id, req.Outcome, ct);

    [HttpDelete("activities/{id:guid}")]
    [RequirePermission("sales.manage")]
    public async Task<IActionResult> DeleteActivity(Guid id, CancellationToken ct) { await _erp.DeleteActivityAsync(id, ct); return NoContent(); }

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
    [RequirePermission("sales.manage|procurement.manage")]
    public Task<ErpBusinessPartnerViewModel> UpdatePartner(Guid id, [FromBody] UpdateErpBusinessPartnerRequest req, CancellationToken ct) => _erp.UpdatePartnerAsync(id, req, ct);

    [HttpDelete("partners/{id:guid}")]
    [RequirePermission("sales.manage|procurement.manage")]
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
