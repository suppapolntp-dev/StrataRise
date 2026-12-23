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
import { ErpApi } from '../../../api/erp.api';
import { SlideOverDrawerComponent } from '../../../component/drawer/slide-over-drawer.component';
import { EmptyStateComponent } from '../../../component/empty-state/empty-state.component';
import { ModalDialogComponent } from '../../../component/modal-dialog/modal-dialog.component';
import { ComboOption, SelectDropdownComponent } from '../../../component/select-dropdown/select-dropdown.component';
import { StatusIndicatorComponent } from '../../../component/status-indicator/status-indicator.component';
import { LanguageService } from '../../../core/i18n/language.service';
import { formatCurrencyThb, formatDateShort, statusToneOf } from '../../../core/utils/core-format';
import { ErpLedgerInvoiceDto } from '../../../types/erp/erp.types';

@Component({
  selector: 'app-accounting-ar-ap-page',
  imports: [FormsModule, StatusIndicatorComponent, EmptyStateComponent, SlideOverDrawerComponent, ModalDialogComponent, SelectDropdownComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="sr-page">
      <header class="sr-page-header">
        <div class="sr-page-heading">
          <h1 class="sr-page-title">{{ isThai() ? 'ลูกหนี้-เจ้าหนี้ (AR/AP) & Aging' : 'AR / AP & Aging Ledger' }}</h1>
          <p class="sr-page-subtitle">{{ isThai() ? 'ติดตามยอดค้างชำระ บันทึกชำระบางส่วน/เต็มจำนวน แก้ไข ลบ และส่งออก Aging' : 'Track receivables/payables, record partial or full payments, and monitor balances' }}</p>
        </div>
        <div class="sr-header-actions">
          <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" [disabled]="filtered().length === 0" (click)="exportCsv()">{{ isThai() ? 'ส่งออก CSV' : 'Export CSV' }}</button>
          <button type="button" class="sr-btn sr-btn--primary sr-btn--sm" (click)="openCreate()">{{ isThai() ? 'เพิ่มใบแจ้งหนี้' : 'New Invoice' }}</button>
        </div>
      </header>

      <div class="sr-kpi-band">
        <article class="sr-kpi-card"><div class="sr-kpi-card__body"><span class="sr-kpi-card__label">{{ isThai() ? 'ลูกหนี้คงค้าง (AR)' : 'Open AR' }}</span><span class="sr-kpi-card__value">฿{{ fmtMoney(openAr()) }}</span></div></article>
        <article class="sr-kpi-card"><div class="sr-kpi-card__body"><span class="sr-kpi-card__label">{{ isThai() ? 'เจ้าหนี้คงค้าง (AP)' : 'Open AP' }}</span><span class="sr-kpi-card__value">฿{{ fmtMoney(openAp()) }}</span></div></article>
        <article class="sr-kpi-card"><div class="sr-kpi-card__body"><span class="sr-kpi-card__label">{{ isThai() ? 'สุทธิ AR − AP' : 'Net AR − AP' }}</span><span class="sr-kpi-card__value">฿{{ fmtMoney(openAr() - openAp()) }}</span></div></article>
      </div>

      <div class="sr-toolbar">
        <input type="search" class="sr-toolbar__search" [ngModel]="searchQuery()" (ngModelChange)="searchQuery.set($event)" [placeholder]="isThai() ? 'ค้นหาเลขที่ใบแจ้งหนี้ หรือคู่ค้า...' : 'Search invoice no., partner...'" />
        <div class="sr-toolbar__actions">
          <app-select-dropdown style="min-width: 140px;" size="sm" [options]="typeFilterOptions" [value]="filterType()" (valueChange)="filterType.set($event)" ariaLabel="Filter ledger type" />
        </div>
      </div>

      @if (toastMessage()) { <div class="sr-toast-inline" role="status">{{ toastMessage() }}</div> }

      @if (loading()) {
        <div class="sr-table-panel"><div class="sr-skeleton-stack"><div class="sr-skeleton-row"></div><div class="sr-skeleton-row"></div></div></div>
      } @else if (errorMessage()) {
        <div class="sr-error-banner" role="alert"><app-status-indicator tone="danger" [label]="isThai() ? 'โหลดข้อมูลไม่สำเร็จ' : 'Failed to load AR/AP'" /><p class="sr-error-banner__detail">{{ errorMessage() }}</p><div><button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="load()">{{ isThai() ? 'ลองใหม่' : 'Retry' }}</button></div></div>
      } @else if (filtered().length === 0) {
        <div class="sr-table-panel"><app-empty-state [title]="isThai() ? 'ไม่มีรายการ AR/AP' : 'No ledger invoices'" [actionLabel]="isThai() ? 'เพิ่มใบแจ้งหนี้' : 'New Invoice'" (action)="openCreate()" /></div>
      } @else {
        <div class="sr-table-panel">
          <div class="sr-table-scroll">
            <table class="sr-table">
              <thead><tr><th>{{ isThai() ? 'ประเภท' : 'Type' }}</th><th>{{ isThai() ? 'เลขที่เอกสาร' : 'Invoice No.' }}</th><th>{{ isThai() ? 'คู่ค้า' : 'Partner' }}</th><th class="col-numeric">{{ isThai() ? 'ครบกำหนด' : 'Due Date' }}</th><th class="col-numeric">{{ isThai() ? 'ยอดเต็ม' : 'Amount' }}</th><th class="col-numeric">{{ isThai() ? 'ชำระแล้ว' : 'Paid' }}</th><th class="col-numeric">{{ isThai() ? 'คงเหลือ' : 'Balance' }}</th><th>{{ isThai() ? 'สถานะ' : 'Status' }}</th><th class="col-numeric">{{ isThai() ? 'จัดการ' : 'Actions' }}</th></tr></thead>
              <tbody>
                @for (i of filtered(); track i.id) {
                  <tr>
                    <td class="sr-mono-id">{{ i.ledgerType }}</td>
                    <td class="sr-mono-id">{{ i.invoiceNumber }}</td>
                    <td class="sr-cell-strong">{{ i.partnerName }}</td>
                    <td class="col-numeric">{{ fmtDate(i.dueDate) }}</td>
                    <td class="col-numeric">฿{{ fmtMoney(i.amount) }}</td>
                    <td class="col-numeric">฿{{ fmtMoney(i.paidAmount) }}</td>
                    <td class="col-numeric sr-cell-strong">฿{{ fmtMoney(i.balance) }}</td>
                    <td><app-status-indicator [tone]="toneOf(i.status)" [label]="i.status" /></td>
                    <td class="col-numeric">
                      <div class="sr-row-actions">
                        <button type="button" class="sr-link-btn" (click)="openEdit(i)">{{ isThai() ? 'แก้ไข' : 'Edit' }}</button>
                        @if (i.balance > 0) { <button type="button" class="sr-link-btn" (click)="payFull(i)">{{ isThai() ? 'ปิดยอด' : 'Settle' }}</button> }
                        <button type="button" class="sr-link-btn sr-link-btn--danger" (click)="promptDelete(i)">{{ isThai() ? 'ลบ' : 'Delete' }}</button>
                      </div>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      }

      <app-slide-over-drawer [open]="drawerOpen()" [title]="editingItem() ? (isThai() ? 'แก้ไขใบแจ้งหนี้' : 'Edit Invoice') : (isThai() ? 'เพิ่มใบแจ้งหนี้ AR/AP' : 'New Ledger Invoice')" (close)="drawerOpen.set(false)">
        <form class="sr-form-stack" (ngSubmit)="save()">
          <div class="sr-form-grid-2">
            <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'ประเภท' : 'Type' }}</label><app-select-dropdown [options]="ledgerTypeOptions" [value]="form.ledgerType" (valueChange)="form.ledgerType = $event" ariaLabel="Ledger Type" /></div>
            @if (!editingItem()) { <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'เลขที่ใบแจ้งหนี้' : 'Invoice No.' }}</label><input class="sr-field-input" [(ngModel)]="form.invoiceNumber" name="invoiceNumber" required placeholder="INV-2026-009" /></div> }
          </div>
          <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'คู่ค้า / ลูกค้า' : 'Partner' }}</label><input class="sr-field-input" [(ngModel)]="form.partnerName" name="partnerName" required /></div>
          <div class="sr-form-grid-2">
            <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'วันที่ออก' : 'Issue Date' }}</label><input class="sr-field-input" type="date" [(ngModel)]="form.issueDate" name="issueDate" required /></div>
            <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'ครบกำหนด' : 'Due Date' }}</label><input class="sr-field-input" type="date" [(ngModel)]="form.dueDate" name="dueDate" required /></div>
          </div>
          <div class="sr-form-grid-2">
            <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'ยอดเต็ม' : 'Amount' }}</label><input class="sr-field-input" type="number" [(ngModel)]="form.amount" name="amount" required /></div>
            @if (editingItem()) { <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'ชำระแล้ว' : 'Paid Amount' }}</label><input class="sr-field-input" type="number" [(ngModel)]="form.paidAmount" name="paidAmount" /></div> }
          </div>
          <div class="sr-form-actions">
            <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="drawerOpen.set(false)">{{ isThai() ? 'ยกเลิก' : 'Cancel' }}</button>
            <button type="submit" class="sr-btn sr-btn--primary sr-btn--sm" [disabled]="saving()">{{ isThai() ? 'บันทึก' : 'Save' }}</button>
          </div>
        </form>
      </app-slide-over-drawer>

      <app-modal-dialog [open]="deleteTarget() !== null" [title]="isThai() ? 'ยืนยันการลบ' : 'Confirm Delete'" (close)="deleteTarget.set(null)">
        @if (deleteTarget(); as t) {
          <div class="sr-form-stack">
            <p class="sr-page-subtitle">{{ isThai() ? 'พิมพ์ "' + t.invoiceNumber + '" เพื่อยืนยัน' : 'Type "' + t.invoiceNumber + '" to confirm.' }}</p>
            <input class="sr-field-input" [(ngModel)]="deleteConfirmText" [placeholder]="t.invoiceNumber" />
            <div class="sr-form-actions">
              <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="deleteTarget.set(null)">{{ isThai() ? 'ยกเลิก' : 'Cancel' }}</button>
              <button type="button" class="sr-btn sr-btn--primary sr-btn--sm" [disabled]="deleteConfirmText.trim().toUpperCase() !== t.invoiceNumber || saving()" (click)="confirmDelete()">{{ isThai() ? 'ยืนยันลบ' : 'Delete' }}</button>
            </div>
          </div>
        }
      </app-modal-dialog>
    </section>
  `,
})
export class AccountingArApPageComponent implements OnInit {
  private readonly erp = inject(ErpApi);
  private readonly language = inject(LanguageService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly isThai = computed(() => this.language.language() === 'th');

  protected readonly ledgerTypeOptions: ComboOption[] = [
    { value: 'AR', label: 'AR' },
    { value: 'AP', label: 'AP' },
  ];

  protected readonly typeFilterOptions: ComboOption[] = [
    { value: 'ALL', label: 'AR + AP' },
    ...this.ledgerTypeOptions,
  ];
  protected readonly loading = signal(false);
  protected readonly saving = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly toastMessage = signal<string | null>(null);
  protected readonly items = signal<ErpLedgerInvoiceDto[]>([]);
  protected readonly searchQuery = signal('');
  protected readonly filterType = signal('ALL');
  protected readonly drawerOpen = signal(false);
  protected readonly editingItem = signal<ErpLedgerInvoiceDto | null>(null);
  protected readonly deleteTarget = signal<ErpLedgerInvoiceDto | null>(null);
  protected deleteConfirmText = '';

  protected form = { ledgerType: 'AR', invoiceNumber: '', partnerName: '', issueDate: new Date().toISOString().slice(0, 10), dueDate: new Date().toISOString().slice(0, 10), amount: 0, paidAmount: 0, currencyCode: 'THB', status: 'OPEN' };

  protected readonly openAr = computed(() => this.items().filter((i) => i.ledgerType === 'AR').reduce((s, i) => s + i.balance, 0));
  protected readonly openAp = computed(() => this.items().filter((i) => i.ledgerType === 'AP').reduce((s, i) => s + i.balance, 0));
  protected readonly filtered = computed(() => {
    const q = this.searchQuery().trim().toLowerCase();
    const tp = this.filterType();
    return this.items().filter((i) => (tp === 'ALL' || i.ledgerType === tp) && (!q || i.invoiceNumber.toLowerCase().includes(q) || i.partnerName.toLowerCase().includes(q)));
  });

  ngOnInit(): void { this.load(); }
  protected load(): void {
    this.loading.set(true); this.errorMessage.set(null);
    this.erp.getLedgerInvoices().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (r) => { this.items.set(r); this.loading.set(false); },
      error: () => { this.errorMessage.set(this.isThai() ? 'โหลดข้อมูลไม่สำเร็จ' : 'Unable to load invoices.'); this.loading.set(false); },
    });
  }
  protected openCreate(): void { this.editingItem.set(null); this.form = { ledgerType: 'AR', invoiceNumber: '', partnerName: '', issueDate: new Date().toISOString().slice(0, 10), dueDate: new Date().toISOString().slice(0, 10), amount: 0, paidAmount: 0, currencyCode: 'THB', status: 'OPEN' }; this.drawerOpen.set(true); }
  protected openEdit(i: ErpLedgerInvoiceDto): void { this.editingItem.set(i); this.form = { ledgerType: i.ledgerType, invoiceNumber: i.invoiceNumber, partnerName: i.partnerName, issueDate: i.issueDate, dueDate: i.dueDate, amount: i.amount, paidAmount: i.paidAmount, currencyCode: i.currencyCode, status: i.status }; this.drawerOpen.set(true); }
  protected save(): void {
    this.saving.set(true);
    const e = this.editingItem();
    const req = e
      ? this.erp.updateLedgerInvoice(e.id, { ledgerType: this.form.ledgerType, partnerName: this.form.partnerName, issueDate: this.form.issueDate, dueDate: this.form.dueDate, amount: Number(this.form.amount), paidAmount: Number(this.form.paidAmount), currencyCode: this.form.currencyCode, status: this.form.paidAmount >= this.form.amount ? 'PAID' : this.form.paidAmount > 0 ? 'PARTIAL' : 'OPEN' })
      : this.erp.createLedgerInvoice({ ledgerType: this.form.ledgerType, invoiceNumber: this.form.invoiceNumber, partnerName: this.form.partnerName, issueDate: this.form.issueDate, dueDate: this.form.dueDate, amount: Number(this.form.amount), currencyCode: this.form.currencyCode });
    req.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => { this.saving.set(false); this.drawerOpen.set(false); this.showToast(this.isThai() ? 'บันทึกแล้ว' : 'Saved.'); this.load(); },
      error: () => { this.saving.set(false); this.errorMessage.set(this.isThai() ? 'บันทึกไม่สำเร็จ' : 'Failed to save.'); },
    });
  }
  protected payFull(i: ErpLedgerInvoiceDto): void {
    this.erp.payLedgerInvoice(i.id, i.balance).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => { this.showToast(this.isThai() ? 'ปิดยอดชำระแล้ว' : 'Invoice settled.'); this.load(); },
      error: () => this.errorMessage.set(this.isThai() ? 'บันทึกชำระไม่สำเร็จ' : 'Failed to settle.'),
    });
  }
  protected promptDelete(i: ErpLedgerInvoiceDto): void { this.deleteConfirmText = ''; this.deleteTarget.set(i); }
  protected confirmDelete(): void {
    const t = this.deleteTarget(); if (!t) return;
    this.saving.set(true);
    this.erp.deleteLedgerInvoice(t.id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => { this.saving.set(false); this.deleteTarget.set(null); this.showToast(this.isThai() ? 'ลบแล้ว' : 'Deleted.'); this.load(); },
      error: () => { this.saving.set(false); this.errorMessage.set(this.isThai() ? 'ลบไม่สำเร็จ' : 'Failed to delete.'); },
    });
  }
  protected exportCsv(): void {
    const lines = this.filtered().map((i) => [i.ledgerType, i.invoiceNumber, i.partnerName, i.issueDate, i.dueDate, i.amount, i.paidAmount, i.balance, i.status].join(','));
    const blob = new Blob([['Type,InvoiceNo,Partner,IssueDate,DueDate,Amount,Paid,Balance,Status', ...lines].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'accounting-ar-ap.csv'; a.click(); URL.revokeObjectURL(a.href);
  }
  private showToast(m: string): void { this.toastMessage.set(m); setTimeout(() => this.toastMessage.set(null), 3000); }
  protected fmtMoney(v: number): string { return formatCurrencyThb(v); }
  protected fmtDate(v: string): string { return formatDateShort(v); }
  protected toneOf(s: string) { return statusToneOf(s); }
}
