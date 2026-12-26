import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ErpApi } from '../../../api/erp.api';
import { ComboOption, SelectDropdownComponent } from '../../../component/select-dropdown/select-dropdown.component';
import { StatusIndicatorComponent } from '../../../component/status-indicator/status-indicator.component';
import { LanguageService } from '../../../core/i18n/language.service';
import { formatCurrencyThb, formatDateShort, statusToneOf } from '../../../core/utils/core-format';
import { ErpInventoryItemDto, ErpSalesDocumentDto, SalesDocItemInput } from '../../../types/erp/erp.types';

interface EditableLineItem {
  inventoryItemId: string | null;
  skuCode: string;
  description: string;
  quantity: number;
  unitPrice: number;
  discountPercent: number;
}

@Component({
  selector: 'app-crm-quotation-detail-page',
  imports: [FormsModule, RouterLink, StatusIndicatorComponent, SelectDropdownComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="sr-page">
      <div style="margin-bottom: var(--space-2);">
        <a routerLink="/crm/quotations" class="sr-link-btn">← {{ isThai() ? 'กลับไปใบเสนอราคา' : 'Back to Quotations' }}</a>
      </div>

      @if (toastMessage()) { <div class="sr-toast-inline" role="status">{{ toastMessage() }}</div> }

      @if (loading()) {
        <div class="sr-table-panel"><div class="sr-skeleton-stack"><div class="sr-skeleton-row"></div><div class="sr-skeleton-row"></div></div></div>
      } @else if (errorMessage()) {
        <div class="sr-error-banner" role="alert">
          <app-status-indicator tone="danger" [label]="isThai() ? 'โหลดใบเสนอราคาไม่สำเร็จ' : 'Failed to load quotation'" />
          <p class="sr-error-banner__detail">{{ errorMessage() }}</p>
        </div>
      } @else if (doc(); as d) {
        <header class="sr-page-header">
          <div class="sr-page-heading">
            <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
              <h1 class="sr-page-title sr-mono-id">{{ d.docNumber }}</h1>
              <app-status-indicator [tone]="toneOf(d.status)" [label]="d.status" />
            </div>
            <p class="sr-page-subtitle">{{ d.customerName }} · {{ fmtDate(d.issueDate) }}</p>
          </div>
          <div class="sr-header-actions">
            <a class="sr-btn sr-btn--secondary sr-btn--sm" [href]="printUrl()" target="_blank" rel="noopener">
              {{ isThai() ? 'พิมพ์ / PDF' : 'Print / PDF' }}
            </a>
            @if (d.status !== 'CONVERTED' && d.status !== 'INVOICED') {
              <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" [disabled]="saving()" (click)="convertToSo()">
                {{ isThai() ? 'แปลงเป็นใบสั่งขาย (SO)' : 'Convert to SO' }}
              </button>
            }
            <button type="button" class="sr-btn sr-btn--primary sr-btn--sm" [disabled]="saving()" (click)="saveItems()">
              {{ isThai() ? 'บันทึกรายการ' : 'Save Line Items' }}
            </button>
          </div>
        </header>

        <div class="sr-table-panel" style="padding: var(--space-3); margin-bottom: var(--space-4);">
          <div class="sr-detail-grid" style="grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));">
            <div><span class="sr-detail-label">{{ isThai() ? 'ลูกค้า' : 'Customer' }}</span>
              <div class="sr-detail-val">
                @if (d.partnerId) { <a class="sr-link-btn" [routerLink]="['/crm/customers', d.partnerId]">{{ d.customerName }}</a> }
                @else { {{ d.customerName }} }
              </div>
            </div>
            <div><span class="sr-detail-label">{{ isThai() ? 'ประเภทเอกสาร' : 'Type' }}</span><div class="sr-detail-val">{{ d.docType }}</div></div>
            <div><span class="sr-detail-label">{{ isThai() ? 'วันที่ออก' : 'Issue Date' }}</span><div class="sr-detail-val tabular-nums">{{ fmtDate(d.issueDate) }}</div></div>
            <div><span class="sr-detail-label">{{ isThai() ? 'มัดจำ' : 'Deposit' }}</span><div class="sr-detail-val tabular-nums">฿{{ fmtMoney(d.depositAmount) }}</div></div>
          </div>
        </div>

        <div class="sr-table-panel" style="overflow: visible; position: relative; z-index: 15;">
          <div class="sr-table-scroll" style="overflow: visible;">
            <table class="sr-table">
              <thead>
                <tr>
                  <th style="min-width: 170px;">SKU</th>
                  <th style="min-width: 220px;">{{ isThai() ? 'รายการ / รายละเอียด' : 'Description' }}</th>
                  <th class="col-numeric" style="width: 100px;">{{ isThai() ? 'จำนวน' : 'Qty' }}</th>
                  <th class="col-numeric" style="width: 140px;">{{ isThai() ? 'ราคา/หน่วย (ไม่รวม VAT)' : 'Unit Price (excl. VAT)' }}</th>
                  <th class="col-numeric" style="width: 100px;">{{ isThai() ? 'ส่วนลด %' : 'Disc %' }}</th>
                  <th class="col-numeric" style="width: 140px;">{{ isThai() ? 'รวม (ไม่รวม VAT)' : 'Line Total' }}</th>
                  <th style="width: 60px;"></th>
                </tr>
              </thead>
              <tbody>
                @for (row of items(); track $index; let i = $index) {
                  <tr>
                    <td>
                      <app-select-dropdown size="sm" [options]="skuOptions()" [value]="row.skuCode" (valueChange)="onSelectSku(i, $event)" ariaLabel="SKU" />
                    </td>
                    <td><input class="sr-field-input" [(ngModel)]="row.description" [name]="'desc_' + i" /></td>
                    <td><input class="sr-field-input col-numeric tabular-nums" type="number" min="0" step="1" [(ngModel)]="row.quantity" [name]="'qty_' + i" /></td>
                    <td><input class="sr-field-input col-numeric tabular-nums" type="number" min="0" step="0.01" [(ngModel)]="row.unitPrice" [name]="'price_' + i" /></td>
                    <td><input class="sr-field-input col-numeric tabular-nums" type="number" min="0" max="100" step="0.5" [(ngModel)]="row.discountPercent" [name]="'disc_' + i" /></td>
                    <td class="col-numeric tabular-nums sr-cell-strong">฿{{ fmtMoney(calcLineTotal(row)) }}</td>
                    <td class="col-numeric">
                      <button type="button" class="sr-link-btn sr-link-btn--danger" (click)="removeRow(i)">{{ isThai() ? 'ลบ' : 'Remove' }}</button>
                    </td>
                  </tr>
                } @empty {
                  <tr><td colspan="7" class="sr-cell-sub" style="padding: var(--space-4); text-align:center;">{{ isThai() ? 'ยังไม่มีรายการสินค้า กด "+ เพิ่มรายการ" เพื่อเริ่มต้น' : 'No line items yet. Click "+ Add Line Item" to begin.' }}</td></tr>
                }
              </tbody>
            </table>
          </div>
          <div style="padding: var(--space-3); border-top: 1px solid var(--border-subtle);">
            <button type="button" class="sr-link-btn" (click)="addRow()">+ {{ isThai() ? 'เพิ่มรายการสินค้า' : 'Add Line Item' }}</button>
          </div>
        </div>

        <div class="qt-footer">
          <div class="sr-table-panel" style="padding: var(--space-3);">
            <span class="sr-detail-label">{{ isThai() ? 'หมายเหตุ / เงื่อนไข' : 'Notes / Terms' }}</span>
            <p class="sr-page-subtitle" style="margin-top: 6px;">{{ d.notes || '—' }}</p>
            <p class="sr-cell-sub" style="margin-top: 10px;">
              {{ isThai() ? 'VAT 7% คำนวณจากยอดหลังหักส่วนลดท้ายบิล ปัดทศนิยม 2 ตำแหน่งฝั่ง Server' : 'VAT 7% is computed server-side on post-discount subtotal, rounded to 2 decimals.' }}
            </p>
          </div>

          <div class="sr-table-panel" style="padding: var(--space-4);">
            <div class="qt-sum-row"><span>{{ isThai() ? 'รวมก่อนหักส่วนลด' : 'Subtotal (excl. VAT)' }}</span><span class="tabular-nums">฿{{ fmtMoney(subtotal()) }}</span></div>
            <div class="qt-sum-row" style="align-items: center;">
              <span>{{ isThai() ? 'ส่วนลดท้ายบิล' : 'Quote Discount' }}</span>
              <input class="sr-field-input col-numeric tabular-nums" style="width: 130px;" type="number" min="0" [ngModel]="headerDiscount()" (ngModelChange)="headerDiscount.set(+$event || 0)" />
            </div>
            <label class="qt-sum-row" style="cursor: pointer;">
              <span style="display:flex;align-items:center;gap:6px;"><input type="checkbox" [ngModel]="applyVat()" (ngModelChange)="applyVat.set($event)" /> {{ isThai() ? 'คิดภาษีมูลค่าเพิ่ม 7%' : 'Apply VAT 7%' }}</span>
              <span class="tabular-nums">฿{{ fmtMoney(vatAmount()) }}</span>
            </label>
            <div class="qt-sum-row qt-grand">
              <span>{{ isThai() ? 'ยอดสุทธิ (THB)' : 'Total (incl. VAT)' }}</span>
              <span class="tabular-nums">฿{{ fmtMoney(grandTotal()) }}</span>
            </div>
          </div>
        </div>
      }
    </section>
  `,
  styles: `
    .qt-footer { display: grid; grid-template-columns: 1fr minmax(280px, 360px); gap: var(--space-4); margin-top: var(--space-4); }
    .qt-sum-row { display: flex; justify-content: space-between; align-items: center; padding: 6px 0; font-size: 0.875rem; }
    .qt-grand { border-top: 1px solid var(--border-subtle); margin-top: 6px; padding-top: 10px; font-weight: 700; font-size: 1rem; }
    @media (max-width: 900px) { .qt-footer { grid-template-columns: 1fr; } }
  `,
})
export class CrmQuotationDetailPageComponent implements OnInit {
  private readonly erp = inject(ErpApi);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly language = inject(LanguageService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly isThai = computed(() => this.language.language() === 'th');
  protected readonly loading = signal(false);
  protected readonly saving = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly toastMessage = signal<string | null>(null);
  protected readonly docId = signal('');
  protected readonly doc = signal<ErpSalesDocumentDto | null>(null);
  protected readonly skus = signal<ErpInventoryItemDto[]>([]);
  protected readonly items = signal<EditableLineItem[]>([]);
  protected readonly headerDiscount = signal(0);
  protected readonly applyVat = signal(true);

  protected readonly skuOptions = computed<ComboOption[]>(() => [
    { value: 'CUSTOM', label: this.isThai() ? '— รายการทั่วไป —' : '— Custom Item —' },
    ...this.skus().map((s) => ({ value: s.skuCode, label: `${s.skuCode} · ${s.name}` })),
  ]);

  protected readonly printUrl = computed(() => this.erp.getSalesDocPrintUrl(this.docId()));
  protected readonly subtotal = computed(() => this.items().reduce((s, r) => s + this.calcLineTotal(r), 0));
  protected readonly taxable = computed(() => Math.max(0, this.subtotal() - Math.max(0, this.headerDiscount())));
  protected readonly vatAmount = computed(() => (this.applyVat() ? Math.round(this.taxable() * 0.07 * 100) / 100 : 0));
  protected readonly grandTotal = computed(() => this.taxable() + this.vatAmount());

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id') ?? '';
    this.docId.set(id);
    this.load();
    this.erp.getSkus().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({ next: (s) => this.skus.set(s), error: () => {} });
  }

  private load(): void {
    this.loading.set(true);
    this.erp.getSalesDocDetail(this.docId()).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (res) => {
        this.doc.set(res.document);
        this.headerDiscount.set(res.document.discountAmount ?? 0);
        this.applyVat.set((res.document.vatAmount ?? 0) > 0 || res.items.length === 0);
        this.items.set(
          res.items.map((it) => ({
            inventoryItemId: it.inventoryItemId,
            skuCode: it.skuCode || 'CUSTOM',
            description: it.description,
            quantity: it.quantity,
            unitPrice: it.unitPrice,
            discountPercent: it.discountPercent,
          })),
        );
        this.loading.set(false);
      },
      error: () => { this.errorMessage.set(this.isThai() ? 'ไม่พบใบเสนอราคา' : 'Quotation not found.'); this.loading.set(false); },
    });
  }

  protected calcLineTotal(row: EditableLineItem): number {
    const gross = Math.max(0, Number(row.quantity) || 0) * Math.max(0, Number(row.unitPrice) || 0);
    const disc = Math.min(100, Math.max(0, Number(row.discountPercent) || 0));
    return Math.round(gross * (1 - disc / 100) * 100) / 100;
  }

  protected addRow(): void {
    this.items.update((list) => [...list, { inventoryItemId: null, skuCode: 'CUSTOM', description: '', quantity: 1, unitPrice: 0, discountPercent: 0 }]);
  }

  protected removeRow(index: number): void {
    this.items.update((list) => list.filter((_, i) => i !== index));
  }

  protected onSelectSku(index: number, skuCode: string): void {
    const found = this.skus().find((s) => s.skuCode === skuCode);
    this.items.update((list) =>
      list.map((row, i) =>
        i !== index
          ? row
          : found
            ? { ...row, inventoryItemId: found.id, skuCode: found.skuCode, description: found.name, unitPrice: row.unitPrice || found.unitCostFifo }
            : { ...row, inventoryItemId: null, skuCode: 'CUSTOM' },
      ),
    );
  }

  protected saveItems(): void {
    this.saving.set(true);
    const payload: SalesDocItemInput[] = this.items().map((r) => ({
      inventoryItemId: r.inventoryItemId,
      skuCode: r.skuCode || 'CUSTOM',
      description: r.description,
      quantity: Number(r.quantity) || 0,
      unitPrice: Number(r.unitPrice) || 0,
      discountPercent: Number(r.discountPercent) || 0,
    }));
    this.erp.replaceSalesDocItems(this.docId(), payload, Number(this.headerDiscount()) || 0, this.applyVat()).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (res) => {
        this.doc.set(res.document);
        this.saving.set(false);
        this.showToast(this.isThai() ? 'บันทึกรายการและคำนวณ VAT แล้ว' : 'Line items saved.');
      },
      error: () => { this.saving.set(false); this.errorMessage.set(this.isThai() ? 'บันทึกไม่สำเร็จ' : 'Failed to save line items.'); },
    });
  }

  protected convertToSo(): void {
    this.saving.set(true);
    this.erp.convertSalesDoc(this.docId(), 'SO').pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.saving.set(false);
        this.showToast(this.isThai() ? 'แปลงเป็นใบสั่งขาย (SO) แล้ว' : 'Converted to Sales Order.');
        void this.router.navigate(['/crm/orders']);
      },
      error: () => { this.saving.set(false); this.errorMessage.set(this.isThai() ? 'แปลงเอกสารไม่สำเร็จ' : 'Failed to convert to SO.'); },
    });
  }

  private showToast(m: string): void { this.toastMessage.set(m); setTimeout(() => this.toastMessage.set(null), 3000); }
  protected fmtMoney(v: number): string { return formatCurrencyThb(v); }
  protected fmtDate(v: string): string { return formatDateShort(v); }
  protected toneOf(s: string) { return statusToneOf(s); }
}
