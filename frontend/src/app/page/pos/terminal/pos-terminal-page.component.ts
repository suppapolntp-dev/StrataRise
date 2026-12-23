import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { OpsApi } from '../../../api/ops.api';
import { EmptyStateComponent } from '../../../component/empty-state/empty-state.component';
import { ModalDialogComponent } from '../../../component/modal-dialog/modal-dialog.component';
import { ComboOption, SelectDropdownComponent } from '../../../component/select-dropdown/select-dropdown.component';
import { StatusIndicatorComponent } from '../../../component/status-indicator/status-indicator.component';
import { LanguageService } from '../../../core/i18n/language.service';
import { formatCurrencyThb, formatDateShort } from '../../../core/utils/core-format';
import { OpsPosTransactionDto } from '../../../types/ops/ops.types';

@Component({
  selector: 'app-pos-terminal-page',
  imports: [FormsModule, StatusIndicatorComponent, EmptyStateComponent, ModalDialogComponent, SelectDropdownComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="sr-page">
      <header class="sr-page-header">
        <div class="sr-page-heading"><h1 class="sr-page-title">{{ isThai() ? 'จุดขายหน้าร้าน (POS Terminal)' : 'POS Terminal & Checkout' }}</h1><p class="sr-page-subtitle">{{ isThai() ? 'หน้าจอขายหน้าร้านแบบ Split Pane พร้อมคำนวณเงินทอนและประวัติใบเสร็จ' : 'Split-pane checkout terminal with live change calculator and receipt ledger' }}</p></div>
      </header>

      <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); gap: var(--space-4); align-items: start;">
        <div class="sr-table-panel" style="padding: var(--space-4);">
          <h2 class="sr-section-title" style="margin-bottom: var(--space-3);">{{ isThai() ? 'ออกใบเสร็จขายหน้าร้าน' : 'New POS Sale' }}</h2>
          <form class="sr-form-stack" (ngSubmit)="checkout()">
            <div class="sr-form-grid-2">
              <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'เลขที่ใบเสร็จ' : 'Receipt No.' }}</label><input class="sr-field-input" [(ngModel)]="form.receiptNumber" name="receiptNumber" required placeholder="POS-2026-009" /></div>
              <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'ช่องทาง' : 'Channel' }}</label><app-select-dropdown [options]="channelOptions" [value]="form.channel" (valueChange)="form.channel = $event" ariaLabel="Channel" /></div>
            </div>
            <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'ลูกค้า' : 'Customer' }}</label><input class="sr-field-input" [(ngModel)]="form.customerName" name="customerName" /></div>
            <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'รายการสินค้า' : 'Item Summary' }}</label><input class="sr-field-input" [(ngModel)]="form.itemSummary" name="itemSummary" required placeholder="Coffee x2, Cake x1" /></div>
            <div class="sr-form-grid-2">
              <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'จำนวนชิ้น' : 'Qty' }}</label><input class="sr-field-input" type="number" min="1" [(ngModel)]="form.itemCount" name="itemCount" /></div>
              <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'ยอดรวม (บาท)' : 'Total (THB)' }}</label><input class="sr-field-input" type="number" min="0" [(ngModel)]="form.totalAmount" name="totalAmount" required /></div>
            </div>
            <div class="sr-form-grid-2">
              <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'วิธีชำระ' : 'Payment' }}</label><app-select-dropdown [options]="paymentOptions" [value]="form.paymentMethod" (valueChange)="form.paymentMethod = $event" ariaLabel="Payment" /></div>
              <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'รับเงินมา (บาท)' : 'Tendered (THB)' }}</label><input class="sr-field-input" type="number" min="0" [(ngModel)]="tendered" name="tendered" /></div>
            </div>
            @if (form.paymentMethod === 'CASH') {
              <div style="display: flex; justify-content: space-between; padding: var(--space-2) 0; border-top: 1px solid var(--border-subtle);">
                <span class="sr-cell-sub">{{ isThai() ? 'เงินทอน' : 'Change Due' }}</span>
                <span class="sr-cell-strong">฿{{ fmtMoney(changeDue()) }}</span>
              </div>
            }
            <button type="submit" class="sr-btn sr-btn--primary" [disabled]="saving()">{{ isThai() ? 'ชำระเงินและออกใบเสร็จ' : 'Complete Sale' }}</button>
          </form>
        </div>

        <div class="sr-table-panel">
          <div style="padding: var(--space-3) var(--space-4); border-bottom: 1px solid var(--border-subtle); display: flex; justify-content: space-between;">
            <span class="sr-cell-strong">{{ isThai() ? 'รายการขายล่าสุด' : 'Recent Receipts' }}</span>
            <span class="sr-mono-id">฿{{ fmtMoney(todayTotal()) }}</span>
          </div>
          @if (loading()) { <div class="sr-skeleton-stack"><div class="sr-skeleton-row"></div></div> }
          @else if (error()) { <div class="sr-error-banner" role="alert"><app-status-indicator tone="danger" [label]="'Load failed'" /><p class="sr-error-banner__detail">{{ error() }}</p><button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="load()">Retry</button></div> }
          @else if (items().length === 0) { <app-empty-state [title]="isThai() ? 'ยังไม่มีรายการขาย' : 'No receipts yet'" /> }
          @else {
            <div class="sr-table-scroll"><table class="sr-table">
              <thead><tr><th>Receipt</th><th>Items</th><th>Method</th><th class="col-numeric">Total</th><th class="col-numeric">Date</th><th class="col-numeric">Void</th></tr></thead>
              <tbody>
                @for (t of items(); track t.id) {
                  <tr><td class="sr-mono-id">{{ t.receiptNumber }}</td><td><div class="sr-cell-strong">{{ t.itemSummary }}</div><div class="sr-cell-sub">{{ t.customerName }}</div></td><td class="sr-mono-id">{{ t.paymentMethod }}</td><td class="col-numeric">฿{{ fmtMoney(t.totalAmount) }}</td><td class="col-numeric">{{ fmtDate(t.occurredAt) }}</td><td class="col-numeric"><button type="button" class="sr-link-btn sr-link-btn--danger" (click)="promptDelete(t)">Void</button></td></tr>
                }
              </tbody>
            </table></div>
          }
        </div>
      </div>

      <app-modal-dialog [open]="del() !== null" [title]="'Confirm Void Receipt'" (close)="del.set(null)">
        @if (del(); as t) { <div class="sr-form-stack"><p class="sr-page-subtitle">Type "{{ t.receiptNumber }}" to void.</p><input class="sr-field-input" [(ngModel)]="delText" [placeholder]="t.receiptNumber" /><div class="sr-form-actions"><button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="del.set(null)">Cancel</button><button type="button" class="sr-btn sr-btn--primary sr-btn--sm" [disabled]="delText.trim().toUpperCase() !== t.receiptNumber || saving()" (click)="confirmDelete()">Void</button></div></div> }
      </app-modal-dialog>
    </section>
  `,
})
export class PosTerminalPageComponent implements OnInit {
  private readonly ops = inject(OpsApi); private readonly language = inject(LanguageService); private readonly destroyRef = inject(DestroyRef);
  protected readonly isThai = computed(() => this.language.language() === 'th');
  protected readonly channelOptions: ComboOption[] = [
    { value: 'POS', label: 'POS' },
    { value: 'ONLINE', label: 'ONLINE' },
    { value: 'KIOSK', label: 'KIOSK' },
  ];
  protected readonly paymentOptions: ComboOption[] = [
    { value: 'QR_PROMPTPAY', label: 'QR_PROMPTPAY' },
    { value: 'CASH', label: 'CASH' },
    { value: 'CARD', label: 'CARD' },
  ];
  protected readonly items = signal<OpsPosTransactionDto[]>([]); protected readonly loading = signal(false); protected readonly saving = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly del = signal<OpsPosTransactionDto | null>(null); protected delText = '';
  protected tendered = 0;
  protected form = { receiptNumber: '', channel: 'POS', customerName: 'Walk-in Customer', itemSummary: '', itemCount: 1, totalAmount: 0, paymentMethod: 'QR_PROMPTPAY' };
  protected readonly todayTotal = computed(() => this.items().reduce((s, t) => s + t.totalAmount, 0));
  protected changeDue(): number { return Math.max(0, Number(this.tendered || 0) - Number(this.form.totalAmount || 0)); }
  ngOnInit(): void { this.load(); }
  protected load(): void { this.loading.set(true); this.error.set(null); this.ops.getPos().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({ next: (r) => { this.items.set(r); this.loading.set(false); }, error: () => { this.error.set('Load failed.'); this.loading.set(false); } }); }
  protected checkout(): void {
    this.saving.set(true);
    this.ops.createPos({ ...this.form, itemCount: Number(this.form.itemCount), totalAmount: Number(this.form.totalAmount) }).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => { this.saving.set(false); this.form = { ...this.form, receiptNumber: '', itemSummary: '', itemCount: 1, totalAmount: 0 }; this.tendered = 0; this.load(); },
      error: () => { this.saving.set(false); this.error.set('Checkout failed.'); },
    });
  }
  protected promptDelete(t: OpsPosTransactionDto): void { this.delText = ''; this.del.set(t); }
  protected confirmDelete(): void { const t = this.del(); if (!t) return; this.saving.set(true); this.ops.deletePos(t.id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({ next: () => { this.saving.set(false); this.del.set(null); this.load(); }, error: () => { this.saving.set(false); this.error.set('Void failed.'); } }); }
  protected fmtMoney(v: number): string { return formatCurrencyThb(v); }
  protected fmtDate(v: string): string { return formatDateShort(v); }
}
