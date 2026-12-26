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
import { SlideOverDrawerComponent } from '../../../component/drawer/slide-over-drawer.component';
import { EmptyStateComponent } from '../../../component/empty-state/empty-state.component';
import { ModalDialogComponent } from '../../../component/modal-dialog/modal-dialog.component';
import { ComboOption, SelectDropdownComponent } from '../../../component/select-dropdown/select-dropdown.component';
import { StatusIndicatorComponent } from '../../../component/status-indicator/status-indicator.component';
import { LanguageService } from '../../../core/i18n/language.service';
import { formatCurrencyThb, formatDateShort, statusToneOf } from '../../../core/utils/core-format';
import { ErpBusinessPartnerDto, ErpSalesDocumentDto } from '../../../types/erp/erp.types';

@Component({
  selector: 'app-sales-quotations-page',
  imports: [FormsModule, RouterLink, StatusIndicatorComponent, EmptyStateComponent, SlideOverDrawerComponent, ModalDialogComponent, SelectDropdownComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="sr-page">
      <header class="sr-page-header">
        <div class="sr-page-heading">
          <h1 class="sr-page-title">{{ isThai() ? 'ใบเสนอราคา (Quotations)' : 'Sales Quotations' }}</h1>
          <p class="sr-page-subtitle">{{ isThai() ? 'ออก แก้ไข ลบ ติดตามสถานะและเงินมัดจำ พร้อมคำนวณ VAT 7%' : 'Create, edit, approve, and track quotations with deposit and VAT 7% summary' }}</p>
        </div>
        <div class="sr-header-actions">
          <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" [disabled]="filtered().length === 0" (click)="exportCsv()">{{ isThai() ? 'ส่งออก CSV' : 'Export CSV' }}</button>
          <button type="button" class="sr-btn sr-btn--primary sr-btn--sm" (click)="openCreate()">{{ isThai() ? 'สร้างใบเสนอราคา' : 'New Quotation' }}</button>
        </div>
      </header>

      <div class="sr-kpi-band">
        <article class="sr-kpi-card"><div class="sr-kpi-card__body"><span class="sr-kpi-card__label">{{ isThai() ? 'ยอดเสนอราคารวม' : 'Total Quoted' }}</span><span class="sr-kpi-card__value">฿{{ fmtMoney(totalAmount()) }}</span><span class="sr-kpi-card__meta">{{ docs().length }} {{ isThai() ? 'ฉบับ' : 'quotes' }}</span></div></article>
        <article class="sr-kpi-card"><div class="sr-kpi-card__body"><span class="sr-kpi-card__label">{{ isThai() ? 'ยอดมัดจำรวม' : 'Total Deposit' }}</span><span class="sr-kpi-card__value">฿{{ fmtMoney(totalDeposit()) }}</span><span class="sr-kpi-card__meta">{{ isThai() ? 'รับล่วงหน้า' : 'deposits' }}</span></div></article>
        <article class="sr-kpi-card"><div class="sr-kpi-card__body"><span class="sr-kpi-card__label">{{ isThai() ? 'อนุมัติแล้ว' : 'Approved' }}</span><span class="sr-kpi-card__value">{{ approvedCount() }}</span><span class="sr-kpi-card__meta">{{ isThai() ? 'ฉบับ' : 'quotes' }}</span></div></article>
      </div>

      <div class="sr-toolbar">
        <input type="search" class="sr-toolbar__search" [ngModel]="searchQuery()" (ngModelChange)="onSearch($event)" [placeholder]="isThai() ? 'ค้นหาเลขที่เอกสาร หรือลูกค้า...' : 'Search doc number, customer...'" />
        <div class="sr-toolbar__actions">
          <app-select-dropdown style="min-width: 165px;" size="sm" [options]="statusFilterOptions()" [value]="filterStatus()" (valueChange)="setStatus($event)" ariaLabel="Filter status" />
        </div>
      </div>

      @if (toastMessage()) { <div class="sr-toast-inline" role="status">{{ toastMessage() }}</div> }

      @if (loading()) {
        <div class="sr-table-panel"><div class="sr-skeleton-stack"><div class="sr-skeleton-row"></div><div class="sr-skeleton-row"></div><div class="sr-skeleton-row"></div></div></div>
      } @else if (errorMessage()) {
        <div class="sr-error-banner" role="alert"><app-status-indicator tone="danger" [label]="isThai() ? 'โหลดข้อมูลไม่สำเร็จ' : 'Failed to load quotations'" /><p class="sr-error-banner__detail">{{ errorMessage() }}</p><div><button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="load()">{{ isThai() ? 'ลองใหม่' : 'Retry' }}</button></div></div>
      } @else if (filtered().length === 0) {
        <div class="sr-table-panel"><app-empty-state [title]="isThai() ? 'ไม่พบใบเสนอราคา' : 'No quotations found'" [actionLabel]="isThai() ? 'สร้างใบเสนอราคา' : 'New Quotation'" (action)="openCreate()" /></div>
      } @else {
        <div class="sr-table-panel">
          <div class="sr-table-scroll">
            <table class="sr-table">
              <thead><tr><th>{{ isThai() ? 'เลขที่เอกสาร' : 'Quote No.' }}</th><th>{{ isThai() ? 'ลูกค้า' : 'Customer' }}</th><th class="col-numeric">{{ isThai() ? 'วันที่' : 'Issue Date' }}</th><th class="col-numeric">{{ isThai() ? 'มูลค่ารวม' : 'Total' }}</th><th class="col-numeric">{{ isThai() ? 'มัดจำ' : 'Deposit' }}</th><th>{{ isThai() ? 'สถานะ' : 'Status' }}</th><th class="col-numeric">{{ isThai() ? 'จัดการ' : 'Actions' }}</th></tr></thead>
              <tbody>
                @for (q of paged(); track q.id) {
                  <tr>
                    <td class="sr-mono-id"><a class="sr-link-btn" [routerLink]="['/crm/quotations', q.id]">{{ q.docNumber }}</a></td>
                    <td class="sr-cell-strong">{{ q.customerName }}</td>
                    <td class="col-numeric">{{ fmtDate(q.issueDate) }}</td>
                    <td class="col-numeric">฿{{ fmtMoney(q.totalAmount) }}</td>
                    <td class="col-numeric">฿{{ fmtMoney(q.depositAmount) }}</td>
                    <td><app-status-indicator [tone]="toneOf(q.status)" [label]="q.status" /></td>
                    <td class="col-numeric">
                      <div class="sr-row-actions">
                        <a class="sr-link-btn" [routerLink]="['/crm/quotations', q.id]">{{ isThai() ? 'รายการสินค้า' : 'Line Items' }}</a>
                        <a class="sr-link-btn" [href]="printUrl(q.id)" target="_blank" rel="noopener">PDF</a>
                        <button type="button" class="sr-link-btn" (click)="openEdit(q)">{{ isThai() ? 'แก้ไข' : 'Edit' }}</button>
                        @if (q.status === 'DRAFT' || q.status === 'SENT') {
                          <button type="button" class="sr-link-btn" (click)="updateStatus(q, 'APPROVED')">{{ isThai() ? 'อนุมัติ' : 'Approve' }}</button>
                        }
                        @if (q.status === 'APPROVED') {
                          <button type="button" class="sr-link-btn" (click)="convertToSo(q)">{{ isThai() ? 'แปลงเป็น SO' : 'To SO' }}</button>
                        }
                        <button type="button" class="sr-link-btn sr-link-btn--danger" (click)="promptDelete(q)">{{ isThai() ? 'ลบ' : 'Delete' }}</button>
                      </div>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
          <div class="sr-pagination">
            <span class="sr-pagination__info">{{ isThai() ? 'หน้า' : 'Page' }} {{ page() }} / {{ totalPages() }} · {{ filtered().length }} {{ isThai() ? 'รายการ' : 'items' }}</span>
            <div class="sr-pagination__controls">
              <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" [disabled]="page() <= 1" (click)="setPage(page() - 1)">{{ isThai() ? 'ก่อนหน้า' : 'Prev' }}</button>
              <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" [disabled]="page() >= totalPages()" (click)="setPage(page() + 1)">{{ isThai() ? 'ถัดไป' : 'Next' }}</button>
            </div>
          </div>
        </div>
      }

      <app-slide-over-drawer [open]="detailItem() !== null" [title]="isThai() ? 'รายละเอียดใบเสนอราคา' : 'Quotation Detail'" (close)="detailItem.set(null)">
        @if (detailItem(); as q) {
          <div class="sr-form-stack">
            <div class="sr-detail-grid">
              <div><span class="sr-detail-label">{{ isThai() ? 'เลขที่' : 'Quote No.' }}</span><div class="sr-detail-val sr-mono-id">{{ q.docNumber }}</div></div>
              <div><span class="sr-detail-label">{{ isThai() ? 'สถานะ' : 'Status' }}</span><app-status-indicator [tone]="toneOf(q.status)" [label]="q.status" /></div>
              <div><span class="sr-detail-label">{{ isThai() ? 'ลูกค้า' : 'Customer' }}</span><div class="sr-detail-val">{{ q.customerName }}</div></div>
              <div><span class="sr-detail-label">{{ isThai() ? 'วันที่ออก' : 'Issue Date' }}</span><div class="sr-detail-val">{{ fmtDate(q.issueDate) }}</div></div>
              <div><span class="sr-detail-label">{{ isThai() ? 'ยอดก่อน VAT' : 'Subtotal' }}</span><div class="sr-detail-val">฿{{ fmtMoney(q.totalAmount / 1.07) }}</div></div>
              <div><span class="sr-detail-label">VAT 7%</span><div class="sr-detail-val">฿{{ fmtMoney(q.totalAmount - q.totalAmount / 1.07) }}</div></div>
              <div><span class="sr-detail-label">{{ isThai() ? 'ยอดสุทธิรวม VAT' : 'Grand Total' }}</span><div class="sr-detail-val sr-cell-strong">฿{{ fmtMoney(q.totalAmount) }}</div></div>
              <div><span class="sr-detail-label">{{ isThai() ? 'มัดจำ' : 'Deposit' }}</span><div class="sr-detail-val">฿{{ fmtMoney(q.depositAmount) }}</div></div>
            </div>
            <div class="sr-field"><span class="sr-detail-label">{{ isThai() ? 'หมายเหตุ' : 'Notes' }}</span><p class="sr-page-subtitle">{{ q.notes || '—' }}</p></div>
            <div class="sr-form-actions">
              <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="openEdit(q); detailItem.set(null)">{{ isThai() ? 'แก้ไข' : 'Edit' }}</button>
            </div>
          </div>
        }
      </app-slide-over-drawer>

      <app-slide-over-drawer [open]="drawerOpen()" [title]="editingItem() ? (isThai() ? 'แก้ไขใบเสนอราคา' : 'Edit Quotation') : (isThai() ? 'สร้างใบเสนอราคาใหม่' : 'New Quotation')" (close)="drawerOpen.set(false)">
        <form class="sr-form-stack" (ngSubmit)="save()">
          @if (!editingItem()) { <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'เลขที่เอกสาร' : 'Doc Number' }}</label><input class="sr-field-input" [(ngModel)]="form.docNumber" name="docNumber" required placeholder="QT-2026-003" /></div> }
          <div class="sr-form-grid-2">
            <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'เลือกลูกค้าจากทะเบียน' : 'Customer Account' }}</label><app-select-dropdown [options]="customerOptions()" [value]="form.partnerId || 'CUSTOM'" (valueChange)="onCustomerPick($event)" ariaLabel="Customer" /></div>
            <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'ชื่อลูกค้า' : 'Customer Name' }}</label><input class="sr-field-input" [(ngModel)]="form.customerName" name="customerName" required /></div>
          </div>
          <div class="sr-form-grid-2">
            <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'วันที่ออก' : 'Issue Date' }}</label><input class="sr-field-input" type="date" [(ngModel)]="form.issueDate" name="issueDate" required /></div>
            <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'สถานะ' : 'Status' }}</label><app-select-dropdown [options]="quotationStatusOptions" [value]="form.status" (valueChange)="form.status = $event" ariaLabel="Status" /></div>
          </div>
          <div class="sr-form-grid-2">
            <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'ยอดรวม (บาท)' : 'Total Amount' }}</label><input class="sr-field-input" type="number" [(ngModel)]="form.totalAmount" name="totalAmount" required /></div>
            <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'มัดจำ (บาท)' : 'Deposit' }}</label><input class="sr-field-input" type="number" [(ngModel)]="form.depositAmount" name="depositAmount" /></div>
          </div>
          <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'หมายเหตุ' : 'Notes' }}</label><textarea class="sr-field-textarea" rows="3" [(ngModel)]="form.notes" name="notes"></textarea></div>
          <div class="sr-form-actions">
            <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="drawerOpen.set(false)">{{ isThai() ? 'ยกเลิก' : 'Cancel' }}</button>
            <button type="submit" class="sr-btn sr-btn--primary sr-btn--sm" [disabled]="saving()">{{ isThai() ? 'บันทึก' : 'Save' }}</button>
          </div>
        </form>
      </app-slide-over-drawer>

      <app-modal-dialog [open]="deleteTarget() !== null" [title]="isThai() ? 'ยืนยันการลบ' : 'Confirm Delete'" (close)="deleteTarget.set(null)">
        @if (deleteTarget(); as t) {
          <div class="sr-form-stack">
            <p class="sr-page-subtitle">{{ isThai() ? 'พิมพ์ "' + t.docNumber + '" เพื่อยืนยันการลบ' : 'Type "' + t.docNumber + '" to confirm.' }}</p>
            <input class="sr-field-input" [(ngModel)]="deleteConfirmText" [placeholder]="t.docNumber" />
            <div class="sr-form-actions">
              <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="deleteTarget.set(null)">{{ isThai() ? 'ยกเลิก' : 'Cancel' }}</button>
              <button type="button" class="sr-btn sr-btn--primary sr-btn--sm" [disabled]="deleteConfirmText.trim().toUpperCase() !== t.docNumber || saving()" (click)="confirmDelete()">{{ isThai() ? 'ยืนยันลบ' : 'Delete' }}</button>
            </div>
          </div>
        }
      </app-modal-dialog>
    </section>
  `,
})
export class SalesQuotationsPageComponent implements OnInit {
  private readonly erp = inject(ErpApi);
  private readonly language = inject(LanguageService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly isThai = computed(() => this.language.language() === 'th');

  protected readonly quotationStatusOptions: ComboOption[] = [
    { value: 'DRAFT', label: 'DRAFT' },
    { value: 'SENT', label: 'SENT' },
    { value: 'APPROVED', label: 'APPROVED' },
    { value: 'CONVERTED', label: 'CONVERTED' },
    { value: 'VOID', label: 'VOID' },
  ];

  protected readonly statusFilterOptions = computed<ComboOption[]>(() => [
    { value: 'ALL', label: this.isThai() ? 'ทุกสถานะ' : 'All Statuses' },
    ...this.quotationStatusOptions,
  ]);
  protected readonly loading = signal(false);
  protected readonly saving = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly toastMessage = signal<string | null>(null);
  protected readonly docs = signal<ErpSalesDocumentDto[]>([]);
  protected readonly customers = signal<ErpBusinessPartnerDto[]>([]);
  protected readonly customerOptions = computed<ComboOption[]>(() => [
    { value: 'CUSTOM', label: this.isThai() ? '— ระบุชื่อเอง —' : '— Manual Name —' },
    ...this.customers().map((c) => ({ value: c.id, label: `${c.partnerCode} · ${c.name}` })),
  ]);
  protected readonly searchQuery = signal('');
  protected readonly filterStatus = signal('ALL');
  protected readonly page = signal(1);
  protected readonly pageSize = 10;
  protected readonly detailItem = signal<ErpSalesDocumentDto | null>(null);
  protected readonly drawerOpen = signal(false);
  protected readonly editingItem = signal<ErpSalesDocumentDto | null>(null);
  protected readonly deleteTarget = signal<ErpSalesDocumentDto | null>(null);
  protected deleteConfirmText = '';

  protected form = { docNumber: '', partnerId: null as string | null, customerName: '', issueDate: new Date().toISOString().slice(0, 10), totalAmount: 0, depositAmount: 0, status: 'DRAFT', notes: '' };

  protected readonly totalAmount = computed(() => this.docs().reduce((s, q) => s + q.totalAmount, 0));
  protected readonly totalDeposit = computed(() => this.docs().reduce((s, q) => s + q.depositAmount, 0));
  protected readonly approvedCount = computed(() => this.docs().filter((q) => q.status === 'APPROVED').length);

  protected readonly filtered = computed(() => {
    const q = this.searchQuery().trim().toLowerCase();
    const st = this.filterStatus();
    return this.docs().filter((d) => {
      if (st !== 'ALL' && d.status !== st) return false;
      if (!q) return true;
      return d.docNumber.toLowerCase().includes(q) || d.customerName.toLowerCase().includes(q) || d.notes.toLowerCase().includes(q);
    });
  });

  protected readonly totalPages = computed(() => Math.max(1, Math.ceil(this.filtered().length / this.pageSize)));
  protected readonly paged = computed(() => this.filtered().slice((this.page() - 1) * this.pageSize, this.page() * this.pageSize));

  ngOnInit(): void {
    const qp = this.route.snapshot.queryParamMap;
    if (qp.get('search')) this.searchQuery.set(qp.get('search') ?? '');
    if (qp.get('status')) this.filterStatus.set(qp.get('status') ?? 'ALL');
    const p = Number(qp.get('page')); if (Number.isFinite(p) && p >= 1) this.page.set(p);
    this.load();
  }
  protected load(): void {
    this.loading.set(true); this.errorMessage.set(null);
    this.erp.getSalesDocs('QUOTATION').pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (r) => { this.docs.set(r); this.loading.set(false); },
      error: () => { this.errorMessage.set(this.isThai() ? 'โหลดข้อมูลใบเสนอราคาไม่สำเร็จ' : 'Unable to load quotations.'); this.loading.set(false); },
    });
    this.erp.getPartners({ isCustomer: true }).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (c) => this.customers.set(c),
      error: () => {},
    });
  }
  protected onSearch(v: string): void { this.searchQuery.set(v); this.page.set(1); this.syncUrl(); }
  protected setStatus(v: string): void { this.filterStatus.set(v); this.page.set(1); this.syncUrl(); }
  protected setPage(p: number): void { this.page.set(Math.max(1, Math.min(this.totalPages(), p))); this.syncUrl(); }
  protected openCreate(): void { this.editingItem.set(null); this.form = { docNumber: '', partnerId: null, customerName: '', issueDate: new Date().toISOString().slice(0, 10), totalAmount: 0, depositAmount: 0, status: 'DRAFT', notes: '' }; this.drawerOpen.set(true); }
  protected openEdit(q: ErpSalesDocumentDto): void { this.editingItem.set(q); this.form = { docNumber: q.docNumber, partnerId: q.partnerId ?? null, customerName: q.customerName, issueDate: q.issueDate, totalAmount: q.totalAmount, depositAmount: q.depositAmount, status: q.status, notes: q.notes }; this.drawerOpen.set(true); }
  protected onCustomerPick(val: string): void {
    if (val === 'CUSTOM') { this.form.partnerId = null; return; }
    const found = this.customers().find((c) => c.id === val);
    this.form.partnerId = found?.id ?? null;
    if (found) this.form.customerName = found.name;
  }
  protected printUrl(id: string): string { return this.erp.getSalesDocPrintUrl(id); }
  protected convertToSo(q: ErpSalesDocumentDto): void {
    this.erp.convertSalesDoc(q.id, 'SO').pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => { this.showToast(this.isThai() ? 'แปลงเป็นใบสั่งขายแล้ว' : 'Converted to SO.'); this.load(); },
      error: () => this.errorMessage.set(this.isThai() ? 'แปลงเอกสารไม่สำเร็จ' : 'Failed to convert to SO.'),
    });
  }
  protected save(): void {
    this.saving.set(true);
    const e = this.editingItem();
    const req = e
      ? this.erp.updateSalesDoc(e.id, { docType: 'QUOTATION', partnerId: this.form.partnerId, customerName: this.form.customerName, issueDate: this.form.issueDate, totalAmount: Number(this.form.totalAmount), depositAmount: Number(this.form.depositAmount), status: this.form.status, notes: this.form.notes })
      : this.erp.createSalesDoc({ docType: 'QUOTATION', docNumber: this.form.docNumber, partnerId: this.form.partnerId, customerName: this.form.customerName, issueDate: this.form.issueDate, totalAmount: Number(this.form.totalAmount), depositAmount: Number(this.form.depositAmount), notes: this.form.notes });
    req.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (saved) => {
        this.saving.set(false);
        this.drawerOpen.set(false);
        if (!e && saved?.id) {
          void this.router.navigate(['/crm/quotations', saved.id]);
          return;
        }
        this.showToast(this.isThai() ? 'บันทึกใบเสนอราคาแล้ว' : 'Quotation saved.');
        this.load();
      },
      error: () => { this.saving.set(false); this.errorMessage.set(this.isThai() ? 'บันทึกไม่สำเร็จ' : 'Failed to save.'); },
    });
  }
  protected updateStatus(q: ErpSalesDocumentDto, status: string): void {
    this.erp.updateSalesDocStatus(q.id, status).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => { this.showToast(this.isThai() ? 'อัปเดตสถานะแล้ว' : 'Status updated.'); this.load(); },
      error: () => this.errorMessage.set(this.isThai() ? 'อัปเดตไม่สำเร็จ' : 'Failed to update status.'),
    });
  }
  protected promptDelete(q: ErpSalesDocumentDto): void { this.deleteConfirmText = ''; this.deleteTarget.set(q); }
  protected confirmDelete(): void {
    const t = this.deleteTarget(); if (!t) return;
    this.saving.set(true);
    this.erp.deleteSalesDoc(t.id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => { this.saving.set(false); this.deleteTarget.set(null); this.showToast(this.isThai() ? 'ลบแล้ว' : 'Deleted.'); this.load(); },
      error: () => { this.saving.set(false); this.errorMessage.set(this.isThai() ? 'ลบไม่สำเร็จ' : 'Failed to delete.'); },
    });
  }
  protected exportCsv(): void {
    const lines = this.filtered().map((q) => [q.docNumber, q.customerName, q.issueDate, q.totalAmount, q.depositAmount, q.status, q.notes].map((v) => `"${String(v).replaceAll('"', '""')}"`).join(','));
    const blob = new Blob([['DocNumber,Customer,IssueDate,Total,Deposit,Status,Notes', ...lines].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'sales-quotations.csv'; a.click(); URL.revokeObjectURL(a.href);
  }
  private syncUrl(): void {
    void this.router.navigate([], { relativeTo: this.route, queryParams: { search: this.searchQuery() || null, status: this.filterStatus() !== 'ALL' ? this.filterStatus() : null, page: this.page() > 1 ? this.page() : null }, queryParamsHandling: 'merge', replaceUrl: true });
  }
  private showToast(m: string): void { this.toastMessage.set(m); setTimeout(() => this.toastMessage.set(null), 3000); }
  protected fmtMoney(v: number): string { return formatCurrencyThb(v); }
  protected fmtDate(v: string): string { return formatDateShort(v); }
  protected toneOf(s: string) { return statusToneOf(s); }
}
