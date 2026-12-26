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
import { ActivatedRoute, Router } from '@angular/router';
import { ErpApi } from '../../../api/erp.api';
import { SlideOverDrawerComponent } from '../../../component/drawer/slide-over-drawer.component';
import { EmptyStateComponent } from '../../../component/empty-state/empty-state.component';
import { ModalDialogComponent } from '../../../component/modal-dialog/modal-dialog.component';
import { ComboOption, SelectDropdownComponent } from '../../../component/select-dropdown/select-dropdown.component';
import { StatusIndicatorComponent } from '../../../component/status-indicator/status-indicator.component';
import { LanguageService } from '../../../core/i18n/language.service';
import { formatCurrencyThb, formatDateShort, statusToneOf } from '../../../core/utils/core-format';
import { ErpSalesDocumentDto } from '../../../types/erp/erp.types';

@Component({
  selector: 'app-sales-orders-page',
  imports: [FormsModule, StatusIndicatorComponent, EmptyStateComponent, SlideOverDrawerComponent, ModalDialogComponent, SelectDropdownComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="sr-page">
      <header class="sr-page-header">
        <div class="sr-page-heading">
          <h1 class="sr-page-title">{{ isThai() ? 'คำสั่งขาย & Subscriptions' : 'Sales Orders & Subscriptions' }}</h1>
          <p class="sr-page-subtitle">{{ isThai() ? 'บริหารใบสั่งขาย (SO) แก้ไข ยกเลิก ลบ และติดตามสถานะการส่งมอบ' : 'Manage sales orders, recurring subscriptions, confirmations, and fulfillment status' }}</p>
        </div>
        <div class="sr-header-actions">
          <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" [disabled]="filtered().length === 0" (click)="exportCsv()">{{ isThai() ? 'ส่งออก CSV' : 'Export CSV' }}</button>
          <button type="button" class="sr-btn sr-btn--primary sr-btn--sm" (click)="openCreate()">{{ isThai() ? 'สร้างใบสั่งขาย' : 'New Order' }}</button>
        </div>
      </header>

      <div class="sr-toolbar">
        <input type="search" class="sr-toolbar__search" [ngModel]="searchQuery()" (ngModelChange)="onSearch($event)" [placeholder]="isThai() ? 'ค้นหาเลขที่ SO หรือลูกค้า...' : 'Search order number, customer...'" />
        <div class="sr-toolbar__actions">
          <app-select-dropdown style="min-width: 165px;" size="sm" [options]="statusFilterOptions()" [value]="filterStatus()" (valueChange)="setStatus($event)" ariaLabel="Filter status" />
        </div>
      </div>

      @if (toastMessage()) { <div class="sr-toast-inline" role="status">{{ toastMessage() }}</div> }

      @if (loading()) {
        <div class="sr-table-panel"><div class="sr-skeleton-stack"><div class="sr-skeleton-row"></div><div class="sr-skeleton-row"></div></div></div>
      } @else if (errorMessage()) {
        <div class="sr-error-banner" role="alert"><app-status-indicator tone="danger" [label]="isThai() ? 'โหลดข้อมูลไม่สำเร็จ' : 'Failed to load orders'" /><p class="sr-error-banner__detail">{{ errorMessage() }}</p><div><button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="load()">{{ isThai() ? 'ลองใหม่' : 'Retry' }}</button></div></div>
      } @else if (filtered().length === 0) {
        <div class="sr-table-panel"><app-empty-state [title]="isThai() ? 'ไม่พบใบสั่งขาย' : 'No sales orders found'" [actionLabel]="isThai() ? 'สร้างใบสั่งขาย' : 'New Order'" (action)="openCreate()" /></div>
      } @else {
        <div class="sr-table-panel">
          <div class="sr-table-scroll">
            <table class="sr-table">
              <thead><tr><th>{{ isThai() ? 'เลขที่ SO' : 'Order No.' }}</th><th>{{ isThai() ? 'ลูกค้า' : 'Customer' }}</th><th class="col-numeric">{{ isThai() ? 'วันที่' : 'Issue Date' }}</th><th class="col-numeric">{{ isThai() ? 'มูลค่ารวม' : 'Total' }}</th><th>{{ isThai() ? 'สถานะ' : 'Status' }}</th><th class="col-numeric">{{ isThai() ? 'จัดการ' : 'Actions' }}</th></tr></thead>
              <tbody>
                @for (o of paged(); track o.id) {
                  <tr>
                    <td class="sr-mono-id"><button type="button" class="sr-link-btn" (click)="detailItem.set(o)">{{ o.docNumber }}</button></td>
                    <td class="sr-cell-strong">{{ o.customerName }}</td>
                    <td class="col-numeric">{{ fmtDate(o.issueDate) }}</td>
                    <td class="col-numeric">฿{{ fmtMoney(o.totalAmount) }}</td>
                    <td><app-status-indicator [tone]="toneOf(o.status)" [label]="o.status" /></td>
                    <td class="col-numeric">
                      <div class="sr-row-actions">
                        <button type="button" class="sr-link-btn" (click)="openEdit(o)">{{ isThai() ? 'แก้ไข' : 'Edit' }}</button>
                        @if (o.status === 'DRAFT') { <button type="button" class="sr-link-btn" (click)="setDocStatus(o, 'CONFIRMED')">{{ isThai() ? 'ยืนยัน' : 'Confirm' }}</button> }
                        @if (o.status === 'CONFIRMED') { <button type="button" class="sr-link-btn" (click)="setDocStatus(o, 'FULFILLED')">{{ isThai() ? 'ส่งมอบแล้ว' : 'Fulfill' }}</button> }
                        @if (o.status === 'CONFIRMED' || o.status === 'FULFILLED') { <button type="button" class="sr-link-btn" (click)="convertToAr(o)">{{ isThai() ? 'สร้าง AR' : 'To AR' }}</button> }
                        <button type="button" class="sr-link-btn sr-link-btn--danger" (click)="promptDelete(o)">{{ isThai() ? 'ลบ' : 'Delete' }}</button>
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

      <app-slide-over-drawer [open]="detailItem() !== null" [title]="isThai() ? 'รายละเอียดใบสั่งขาย' : 'Sales Order Detail'" (close)="detailItem.set(null)">
        @if (detailItem(); as o) {
          <div class="sr-form-stack">
            <div class="sr-detail-grid">
              <div><span class="sr-detail-label">SO</span><div class="sr-detail-val sr-mono-id">{{ o.docNumber }}</div></div>
              <div><span class="sr-detail-label">{{ isThai() ? 'สถานะ' : 'Status' }}</span><app-status-indicator [tone]="toneOf(o.status)" [label]="o.status" /></div>
              <div><span class="sr-detail-label">{{ isThai() ? 'ลูกค้า' : 'Customer' }}</span><div class="sr-detail-val">{{ o.customerName }}</div></div>
              <div><span class="sr-detail-label">{{ isThai() ? 'วันที่' : 'Issue Date' }}</span><div class="sr-detail-val">{{ fmtDate(o.issueDate) }}</div></div>
              <div><span class="sr-detail-label">{{ isThai() ? 'มูลค่า' : 'Total' }}</span><div class="sr-detail-val sr-cell-strong">฿{{ fmtMoney(o.totalAmount) }}</div></div>
              <div><span class="sr-detail-label">{{ isThai() ? 'มัดจำ' : 'Deposit' }}</span><div class="sr-detail-val">฿{{ fmtMoney(o.depositAmount) }}</div></div>
            </div>
            <div class="sr-field"><span class="sr-detail-label">{{ isThai() ? 'หมายเหตุ' : 'Notes' }}</span><p class="sr-page-subtitle">{{ o.notes || '—' }}</p></div>
          </div>
        }
      </app-slide-over-drawer>

      <app-slide-over-drawer [open]="drawerOpen()" [title]="editingItem() ? (isThai() ? 'แก้ไขใบสั่งขาย' : 'Edit Sales Order') : (isThai() ? 'สร้างใบสั่งขาย' : 'New Sales Order')" (close)="drawerOpen.set(false)">
        <form class="sr-form-stack" (ngSubmit)="save()">
          @if (!editingItem()) { <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'เลขที่ SO' : 'Order No.' }}</label><input class="sr-field-input" [(ngModel)]="form.docNumber" name="docNumber" required placeholder="SO-2026-003" /></div> }
          <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'ลูกค้า' : 'Customer' }}</label><input class="sr-field-input" [(ngModel)]="form.customerName" name="customerName" required /></div>
          <div class="sr-form-grid-2">
            <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'วันที่' : 'Issue Date' }}</label><input class="sr-field-input" type="date" [(ngModel)]="form.issueDate" name="issueDate" required /></div>
            <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'สถานะ' : 'Status' }}</label><app-select-dropdown [options]="orderStatusOptions" [value]="form.status" (valueChange)="form.status = $event" ariaLabel="Status" /></div>
          </div>
          <div class="sr-form-grid-2">
            <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'มูลค่า (บาท)' : 'Total' }}</label><input class="sr-field-input" type="number" [(ngModel)]="form.totalAmount" name="totalAmount" required /></div>
            <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'มัดจำ' : 'Deposit' }}</label><input class="sr-field-input" type="number" [(ngModel)]="form.depositAmount" name="depositAmount" /></div>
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
            <p class="sr-page-subtitle">{{ isThai() ? 'พิมพ์ "' + t.docNumber + '" เพื่อยืนยัน' : 'Type "' + t.docNumber + '" to confirm.' }}</p>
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
export class SalesOrdersPageComponent implements OnInit {
  private readonly erp = inject(ErpApi);
  private readonly language = inject(LanguageService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly isThai = computed(() => this.language.language() === 'th');

  protected readonly orderStatusOptions: ComboOption[] = [
    { value: 'DRAFT', label: 'DRAFT' },
    { value: 'CONFIRMED', label: 'CONFIRMED' },
    { value: 'FULFILLED', label: 'FULFILLED' },
    { value: 'INVOICED', label: 'INVOICED' },
    { value: 'CANCELLED', label: 'CANCELLED' },
  ];

  protected readonly statusFilterOptions = computed<ComboOption[]>(() => [
    { value: 'ALL', label: this.isThai() ? 'ทุกสถานะ' : 'All Statuses' },
    ...this.orderStatusOptions,
  ]);
  protected readonly loading = signal(false);
  protected readonly saving = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly toastMessage = signal<string | null>(null);
  protected readonly docs = signal<ErpSalesDocumentDto[]>([]);
  protected readonly searchQuery = signal('');
  protected readonly filterStatus = signal('ALL');
  protected readonly page = signal(1);
  protected readonly pageSize = 10;
  protected readonly detailItem = signal<ErpSalesDocumentDto | null>(null);
  protected readonly drawerOpen = signal(false);
  protected readonly editingItem = signal<ErpSalesDocumentDto | null>(null);
  protected readonly deleteTarget = signal<ErpSalesDocumentDto | null>(null);
  protected deleteConfirmText = '';

  protected form = { docNumber: '', customerName: '', issueDate: new Date().toISOString().slice(0, 10), totalAmount: 0, depositAmount: 0, status: 'DRAFT', notes: '' };

  protected readonly filtered = computed(() => {
    const q = this.searchQuery().trim().toLowerCase();
    const st = this.filterStatus();
    return this.docs().filter((d) => (st === 'ALL' || d.status === st) && (!q || d.docNumber.toLowerCase().includes(q) || d.customerName.toLowerCase().includes(q)));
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
    this.erp.getSalesDocs().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (r) => {
        this.docs.set(r.filter((d) => d.docType === 'SALES_ORDER' || d.docType === 'SO'));
        this.loading.set(false);
      },
      error: () => { this.errorMessage.set(this.isThai() ? 'โหลดข้อมูลใบสั่งขายไม่สำเร็จ' : 'Unable to load sales orders.'); this.loading.set(false); },
    });
  }
  protected convertToAr(o: ErpSalesDocumentDto): void {
    this.erp.convertSalesDoc(o.id, 'AR_INVOICE').pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (res) => {
        this.showToast(this.isThai() ? `สร้างใบแจ้งหนี้ AR (${res.ledgerInvoice?.invoiceNumber ?? ''}) แล้ว` : `Created AR Invoice ${res.ledgerInvoice?.invoiceNumber ?? ''}`);
        this.load();
      },
      error: () => this.errorMessage.set(this.isThai() ? 'สร้าง AR Invoice ไม่สำเร็จ' : 'Failed to convert to AR Invoice.'),
    });
  }
  protected onSearch(v: string): void { this.searchQuery.set(v); this.page.set(1); this.syncUrl(); }
  protected setStatus(v: string): void { this.filterStatus.set(v); this.page.set(1); this.syncUrl(); }
  protected setPage(p: number): void { this.page.set(Math.max(1, Math.min(this.totalPages(), p))); this.syncUrl(); }
  protected openCreate(): void { this.editingItem.set(null); this.form = { docNumber: '', customerName: '', issueDate: new Date().toISOString().slice(0, 10), totalAmount: 0, depositAmount: 0, status: 'DRAFT', notes: '' }; this.drawerOpen.set(true); }
  protected openEdit(o: ErpSalesDocumentDto): void { this.editingItem.set(o); this.form = { docNumber: o.docNumber, customerName: o.customerName, issueDate: o.issueDate, totalAmount: o.totalAmount, depositAmount: o.depositAmount, status: o.status, notes: o.notes }; this.drawerOpen.set(true); }
  protected save(): void {
    this.saving.set(true);
    const e = this.editingItem();
    const req = e
      ? this.erp.updateSalesDoc(e.id, { docType: 'SALES_ORDER', customerName: this.form.customerName, issueDate: this.form.issueDate, totalAmount: Number(this.form.totalAmount), depositAmount: Number(this.form.depositAmount), status: this.form.status, notes: this.form.notes })
      : this.erp.createSalesDoc({ docType: 'SALES_ORDER', docNumber: this.form.docNumber, customerName: this.form.customerName, issueDate: this.form.issueDate, totalAmount: Number(this.form.totalAmount), depositAmount: Number(this.form.depositAmount), notes: this.form.notes });
    req.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => { this.saving.set(false); this.drawerOpen.set(false); this.showToast(this.isThai() ? 'บันทึกใบสั่งขายแล้ว' : 'Sales order saved.'); this.load(); },
      error: () => { this.saving.set(false); this.errorMessage.set(this.isThai() ? 'บันทึกไม่สำเร็จ' : 'Failed to save.'); },
    });
  }
  protected setDocStatus(o: ErpSalesDocumentDto, status: string): void {
    this.erp.updateSalesDocStatus(o.id, status).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => { this.showToast(this.isThai() ? 'อัปเดตสถานะแล้ว' : 'Status updated.'); this.load(); },
      error: () => this.errorMessage.set(this.isThai() ? 'อัปเดตไม่สำเร็จ' : 'Failed to update status.'),
    });
  }
  protected promptDelete(o: ErpSalesDocumentDto): void { this.deleteConfirmText = ''; this.deleteTarget.set(o); }
  protected confirmDelete(): void {
    const t = this.deleteTarget(); if (!t) return;
    this.saving.set(true);
    this.erp.deleteSalesDoc(t.id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => { this.saving.set(false); this.deleteTarget.set(null); this.showToast(this.isThai() ? 'ลบแล้ว' : 'Deleted.'); this.load(); },
      error: () => { this.saving.set(false); this.errorMessage.set(this.isThai() ? 'ลบไม่สำเร็จ' : 'Failed to delete.'); },
    });
  }
  protected exportCsv(): void {
    const lines = this.filtered().map((o) => [o.docNumber, o.customerName, o.issueDate, o.totalAmount, o.depositAmount, o.status].map((v) => `"${String(v).replaceAll('"', '""')}"`).join(','));
    const blob = new Blob([['DocNumber,Customer,IssueDate,Total,Deposit,Status', ...lines].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'sales-orders.csv'; a.click(); URL.revokeObjectURL(a.href);
  }
  private syncUrl(): void {
    void this.router.navigate([], { relativeTo: this.route, queryParams: { search: this.searchQuery() || null, status: this.filterStatus() !== 'ALL' ? this.filterStatus() : null, page: this.page() > 1 ? this.page() : null }, queryParamsHandling: 'merge', replaceUrl: true });
  }
  private showToast(m: string): void { this.toastMessage.set(m); setTimeout(() => this.toastMessage.set(null), 3000); }
  protected fmtMoney(v: number): string { return formatCurrencyThb(v); }
  protected fmtDate(v: string): string { return formatDateShort(v); }
  protected toneOf(s: string) { return statusToneOf(s); }
}
