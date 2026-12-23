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
import { ErpJournalEntryDto } from '../../../types/erp/erp.types';

@Component({
  selector: 'app-accounting-gl-page',
  imports: [FormsModule, StatusIndicatorComponent, EmptyStateComponent, SlideOverDrawerComponent, ModalDialogComponent, SelectDropdownComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="sr-page">
      <header class="sr-page-header">
        <div class="sr-page-heading">
          <h1 class="sr-page-title">{{ isThai() ? 'สมุดรายวันทั่วไป (GL) & ผังบัญชี' : 'General Ledger & Journal Entries' }}</h1>
          <p class="sr-page-subtitle">{{ isThai() ? 'บันทึกใบสำคัญรายวัน (JV) ตรวจสอบสมดุล Debit = Credit และ Post รายการ (ห้ามลบรายการที่ Post แล้ว)' : 'Manage journal entries with live Debit/Credit balance checks and immutable posted records' }}</p>
        </div>
        <div class="sr-header-actions">
          <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" [disabled]="filtered().length === 0" (click)="exportCsv()">{{ isThai() ? 'ส่งออก CSV' : 'Export CSV' }}</button>
          <button type="button" class="sr-btn sr-btn--primary sr-btn--sm" (click)="openCreate()">{{ isThai() ? 'สร้าง JV ใหม่' : 'New Journal Entry' }}</button>
        </div>
      </header>

      <div class="sr-kpi-band">
        <article class="sr-kpi-card"><div class="sr-kpi-card__body"><span class="sr-kpi-card__label">{{ isThai() ? 'รวม Debit' : 'Total Debit' }}</span><span class="sr-kpi-card__value">฿{{ fmtMoney(totalDebit()) }}</span></div></article>
        <article class="sr-kpi-card"><div class="sr-kpi-card__body"><span class="sr-kpi-card__label">{{ isThai() ? 'รวม Credit' : 'Total Credit' }}</span><span class="sr-kpi-card__value">฿{{ fmtMoney(totalCredit()) }}</span></div></article>
        <article class="sr-kpi-card"><div class="sr-kpi-card__body"><span class="sr-kpi-card__label">{{ isThai() ? 'สมดุลบัญชี' : 'Balance Check' }}</span><span class="sr-kpi-card__value"><app-status-indicator [tone]="balanceDiff() === 0 ? 'success' : 'warning'" [label]="balanceDiff() === 0 ? (isThai() ? 'สมดุล (0.00)' : 'Balanced (0.00)') : ('Δ ' + fmtMoney(balanceDiff()))" /></span></div></article>
      </div>

      <div class="sr-toolbar">
        <input type="search" class="sr-toolbar__search" [ngModel]="searchQuery()" (ngModelChange)="searchQuery.set($event)" [placeholder]="isThai() ? 'ค้นหาเลขที่ JV รหัสบัญชี หรือคำอธิบาย...' : 'Search entry no., account, description...'" />
        <div class="sr-toolbar__actions">
          <app-select-dropdown style="min-width: 160px;" size="sm" [options]="statusFilterOptions()" [value]="filterStatus()" (valueChange)="filterStatus.set($event)" ariaLabel="Filter GL status" />
        </div>
      </div>

      @if (toastMessage()) { <div class="sr-toast-inline" role="status">{{ toastMessage() }}</div> }

      @if (loading()) {
        <div class="sr-table-panel"><div class="sr-skeleton-stack"><div class="sr-skeleton-row"></div><div class="sr-skeleton-row"></div></div></div>
      } @else if (errorMessage()) {
        <div class="sr-error-banner" role="alert"><app-status-indicator tone="danger" [label]="isThai() ? 'โหลดข้อมูลไม่สำเร็จ' : 'Failed to load GL'" /><p class="sr-error-banner__detail">{{ errorMessage() }}</p><div><button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="load()">{{ isThai() ? 'ลองใหม่' : 'Retry' }}</button></div></div>
      } @else if (filtered().length === 0) {
        <div class="sr-table-panel"><app-empty-state [title]="isThai() ? 'ยังไม่มีรายการ JV' : 'No journal entries'" [actionLabel]="isThai() ? 'สร้าง JV' : 'New Entry'" (action)="openCreate()" /></div>
      } @else {
        <div class="sr-table-panel">
          <div class="sr-table-scroll">
            <table class="sr-table">
              <thead><tr><th>{{ isThai() ? 'เลขที่ JV' : 'Entry No.' }}</th><th class="col-numeric">{{ isThai() ? 'วันที่' : 'Date' }}</th><th>{{ isThai() ? 'บัญชี' : 'Account' }}</th><th>{{ isThai() ? 'คำอธิบาย' : 'Description' }}</th><th class="col-numeric">Debit</th><th class="col-numeric">Credit</th><th>Cost Center</th><th>{{ isThai() ? 'สถานะ' : 'Status' }}</th><th class="col-numeric">{{ isThai() ? 'จัดการ' : 'Actions' }}</th></tr></thead>
              <tbody>
                @for (j of filtered(); track j.id) {
                  <tr>
                    <td class="sr-mono-id">{{ j.entryNumber }}</td>
                    <td class="col-numeric">{{ fmtDate(j.entryDate) }}</td>
                    <td><span class="sr-mono-id">{{ j.accountCode }}</span> · {{ j.accountName }}</td>
                    <td class="sr-cell-wrap">{{ j.description }}</td>
                    <td class="col-numeric">฿{{ fmtMoney(j.debitAmount) }}</td>
                    <td class="col-numeric">฿{{ fmtMoney(j.creditAmount) }}</td>
                    <td class="sr-mono-id">{{ j.costCenter }}</td>
                    <td><app-status-indicator [tone]="toneOf(j.status)" [label]="j.status" /></td>
                    <td class="col-numeric">
                      @if (j.status !== 'POSTED') {
                        <div class="sr-row-actions">
                          <button type="button" class="sr-link-btn" (click)="openEdit(j)">{{ isThai() ? 'แก้ไข' : 'Edit' }}</button>
                          <button type="button" class="sr-link-btn" (click)="post(j)">Post</button>
                          <button type="button" class="sr-link-btn sr-link-btn--danger" (click)="promptDelete(j)">{{ isThai() ? 'ลบ' : 'Delete' }}</button>
                        </div>
                      } @else { <span class="sr-cell-sub">—</span> }
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      }

      <app-slide-over-drawer [open]="drawerOpen()" [title]="editingItem() ? (isThai() ? 'แก้ไข JV (Draft)' : 'Edit Draft Journal') : (isThai() ? 'สร้าง JV ใหม่' : 'New Journal Entry')" (close)="drawerOpen.set(false)">
        <form class="sr-form-stack" (ngSubmit)="save()">
          @if (!editingItem()) { <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'เลขที่ JV' : 'Entry No.' }}</label><input class="sr-field-input" [(ngModel)]="form.entryNumber" name="entryNumber" required placeholder="JV-2026-003" /></div> }
          <div class="sr-form-grid-2">
            <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'วันที่' : 'Date' }}</label><input class="sr-field-input" type="date" [(ngModel)]="form.entryDate" name="entryDate" required /></div>
            <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'งวด' : 'Period' }}</label><input class="sr-field-input" [(ngModel)]="form.periodCode" name="periodCode" required placeholder="2026-12" /></div>
          </div>
          <div class="sr-form-grid-2">
            <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'รหัสบัญชี' : 'Account Code' }}</label><input class="sr-field-input" [(ngModel)]="form.accountCode" name="accountCode" required placeholder="1100" /></div>
            <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'ชื่อบัญชี' : 'Account Name' }}</label><input class="sr-field-input" [(ngModel)]="form.accountName" name="accountName" required /></div>
          </div>
          <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'คำอธิบาย' : 'Description' }}</label><input class="sr-field-input" [(ngModel)]="form.description" name="description" required /></div>
          <div class="sr-form-grid-2">
            <div class="sr-field"><label class="sr-field-label">Debit (THB)</label><input class="sr-field-input" type="number" [(ngModel)]="form.debitAmount" name="debitAmount" /></div>
            <div class="sr-field"><label class="sr-field-label">Credit (THB)</label><input class="sr-field-input" type="number" [(ngModel)]="form.creditAmount" name="creditAmount" /></div>
          </div>
          <div class="sr-field"><label class="sr-field-label">Cost Center</label><input class="sr-field-input" [(ngModel)]="form.costCenter" name="costCenter" /></div>
          <div class="sr-form-actions">
            <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="drawerOpen.set(false)">{{ isThai() ? 'ยกเลิก' : 'Cancel' }}</button>
            <button type="submit" class="sr-btn sr-btn--primary sr-btn--sm" [disabled]="saving()">{{ isThai() ? 'บันทึก' : 'Save' }}</button>
          </div>
        </form>
      </app-slide-over-drawer>

      <app-modal-dialog [open]="deleteTarget() !== null" [title]="isThai() ? 'ยืนยันการลบ JV (Draft)' : 'Confirm Delete Draft JV'" (close)="deleteTarget.set(null)">
        @if (deleteTarget(); as t) {
          <div class="sr-form-stack">
            <p class="sr-page-subtitle">{{ isThai() ? 'พิมพ์ "' + t.entryNumber + '" เพื่อยืนยัน' : 'Type "' + t.entryNumber + '" to confirm.' }}</p>
            <input class="sr-field-input" [(ngModel)]="deleteConfirmText" [placeholder]="t.entryNumber" />
            <div class="sr-form-actions">
              <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="deleteTarget.set(null)">{{ isThai() ? 'ยกเลิก' : 'Cancel' }}</button>
              <button type="button" class="sr-btn sr-btn--primary sr-btn--sm" [disabled]="deleteConfirmText.trim().toUpperCase() !== t.entryNumber || saving()" (click)="confirmDelete()">{{ isThai() ? 'ยืนยันลบ' : 'Delete' }}</button>
            </div>
          </div>
        }
      </app-modal-dialog>
    </section>
  `,
})
export class AccountingGlPageComponent implements OnInit {
  private readonly erp = inject(ErpApi);
  private readonly language = inject(LanguageService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly isThai = computed(() => this.language.language() === 'th');

  protected readonly statusFilterOptions = computed<ComboOption[]>(() => [
    { value: 'ALL', label: this.isThai() ? 'ทุกสถานะ' : 'All Statuses' },
    { value: 'DRAFT', label: 'DRAFT' },
    { value: 'POSTED', label: 'POSTED' },
  ]);
  protected readonly loading = signal(false);
  protected readonly saving = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly toastMessage = signal<string | null>(null);
  protected readonly items = signal<ErpJournalEntryDto[]>([]);
  protected readonly searchQuery = signal('');
  protected readonly filterStatus = signal('ALL');
  protected readonly drawerOpen = signal(false);
  protected readonly editingItem = signal<ErpJournalEntryDto | null>(null);
  protected readonly deleteTarget = signal<ErpJournalEntryDto | null>(null);
  protected deleteConfirmText = '';

  protected form = { entryNumber: '', entryDate: new Date().toISOString().slice(0, 10), periodCode: '2026-12', accountCode: '1100', accountName: '', description: '', debitAmount: 0, creditAmount: 0, costCenter: 'CORP' };

  protected readonly totalDebit = computed(() => this.filtered().reduce((s, j) => s + j.debitAmount, 0));
  protected readonly totalCredit = computed(() => this.filtered().reduce((s, j) => s + j.creditAmount, 0));
  protected readonly balanceDiff = computed(() => Math.round(Math.abs(this.totalDebit() - this.totalCredit()) * 100) / 100);
  protected readonly filtered = computed(() => {
    const q = this.searchQuery().trim().toLowerCase();
    const st = this.filterStatus();
    return this.items().filter((j) => (st === 'ALL' || j.status === st) && (!q || j.entryNumber.toLowerCase().includes(q) || j.accountCode.toLowerCase().includes(q) || j.description.toLowerCase().includes(q)));
  });

  ngOnInit(): void { this.load(); }
  protected load(): void {
    this.loading.set(true); this.errorMessage.set(null);
    this.erp.getJournals().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (r) => { this.items.set(r); this.loading.set(false); },
      error: () => { this.errorMessage.set(this.isThai() ? 'โหลดข้อมูล GL ไม่สำเร็จ' : 'Unable to load journal entries.'); this.loading.set(false); },
    });
  }
  protected openCreate(): void { this.editingItem.set(null); this.form = { entryNumber: '', entryDate: new Date().toISOString().slice(0, 10), periodCode: '2026-12', accountCode: '1100', accountName: '', description: '', debitAmount: 0, creditAmount: 0, costCenter: 'CORP' }; this.drawerOpen.set(true); }
  protected openEdit(j: ErpJournalEntryDto): void { this.editingItem.set(j); this.form = { entryNumber: j.entryNumber, entryDate: j.entryDate, periodCode: j.periodCode, accountCode: j.accountCode, accountName: j.accountName, description: j.description, debitAmount: j.debitAmount, creditAmount: j.creditAmount, costCenter: j.costCenter }; this.drawerOpen.set(true); }
  protected save(): void {
    this.saving.set(true);
    const e = this.editingItem();
    const payload = { entryDate: this.form.entryDate, periodCode: this.form.periodCode, accountCode: this.form.accountCode, accountName: this.form.accountName, description: this.form.description, debitAmount: Number(this.form.debitAmount), creditAmount: Number(this.form.creditAmount), costCenter: this.form.costCenter };
    const req = e ? this.erp.updateJournal(e.id, payload) : this.erp.createJournal({ entryNumber: this.form.entryNumber, ...payload });
    req.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => { this.saving.set(false); this.drawerOpen.set(false); this.showToast(this.isThai() ? 'บันทึกแล้ว' : 'Saved.'); this.load(); },
      error: () => { this.saving.set(false); this.errorMessage.set(this.isThai() ? 'บันทึกไม่สำเร็จ' : 'Failed to save.'); },
    });
  }
  protected post(j: ErpJournalEntryDto): void {
    this.erp.postJournal(j.id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => { this.showToast(this.isThai() ? 'Post รายการแล้ว' : 'Entry posted.'); this.load(); },
      error: () => this.errorMessage.set(this.isThai() ? 'Post ไม่สำเร็จ' : 'Failed to post entry.'),
    });
  }
  protected promptDelete(j: ErpJournalEntryDto): void { this.deleteConfirmText = ''; this.deleteTarget.set(j); }
  protected confirmDelete(): void {
    const t = this.deleteTarget(); if (!t) return;
    this.saving.set(true);
    this.erp.deleteJournal(t.id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => { this.saving.set(false); this.deleteTarget.set(null); this.showToast(this.isThai() ? 'ลบแล้ว' : 'Deleted.'); this.load(); },
      error: () => { this.saving.set(false); this.errorMessage.set(this.isThai() ? 'ลบไม่สำเร็จ' : 'Failed to delete.'); },
    });
  }
  protected exportCsv(): void {
    const lines = this.filtered().map((j) => [j.entryNumber, j.entryDate, j.periodCode, j.accountCode, j.accountName, j.description, j.debitAmount, j.creditAmount, j.costCenter, j.status].map((x) => `"${String(x).replaceAll('"', '""')}"`).join(','));
    const blob = new Blob([['EntryNo,Date,Period,AccountCode,AccountName,Description,Debit,Credit,CostCenter,Status', ...lines].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'accounting-gl.csv'; a.click(); URL.revokeObjectURL(a.href);
  }
  private showToast(m: string): void { this.toastMessage.set(m); setTimeout(() => this.toastMessage.set(null), 3000); }
  protected fmtMoney(v: number): string { return formatCurrencyThb(v); }
  protected fmtDate(v: string): string { return formatDateShort(v); }
  protected toneOf(s: string) { return statusToneOf(s); }
}
