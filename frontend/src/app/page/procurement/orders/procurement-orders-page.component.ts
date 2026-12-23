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
import { ErpPurchaseDocumentDto } from '../../../types/erp/erp.types';

@Component({
  selector: 'app-procurement-orders-page',
  imports: [FormsModule, StatusIndicatorComponent, EmptyStateComponent, SlideOverDrawerComponent, ModalDialogComponent, SelectDropdownComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="sr-page">
      <header class="sr-page-header">
        <div class="sr-page-heading">
          <h1 class="sr-page-title">{{ isThai() ? 'ใบสั่งซื้อ (PO) & 3-Way Match' : 'Purchase Orders & 3-Way Match' }}</h1>
          <p class="sr-page-subtitle">{{ isThai() ? 'ตรวจสอบความสอดคล้อง PO · GR · Invoice แก้ไข ลบ และติดตามการรับของ' : 'Track PO vs GR vs Invoice 3-way matching, approvals, and vendor deliveries' }}</p>
        </div>
        <div class="sr-header-actions">
          <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" [disabled]="filtered().length === 0" (click)="exportCsv()">{{ isThai() ? 'ส่งออก CSV' : 'Export CSV' }}</button>
          <button type="button" class="sr-btn sr-btn--primary sr-btn--sm" (click)="openCreate()">{{ isThai() ? 'ออกใบสั่งซื้อ PO' : 'New PO' }}</button>
        </div>
      </header>

      <div class="sr-toolbar">
        <input type="search" class="sr-toolbar__search" [ngModel]="searchQuery()" (ngModelChange)="searchQuery.set($event)" [placeholder]="isThai() ? 'ค้นหาเลขที่ PO หรือคู่ค้า...' : 'Search PO number, vendor...'" />
        <div class="sr-toolbar__actions">
          <app-select-dropdown style="min-width: 170px;" size="sm" [options]="matchFilterOptions()" [value]="filterMatch()" (valueChange)="filterMatch.set($event)" ariaLabel="Filter match state" />
        </div>
      </div>

      @if (toastMessage()) { <div class="sr-toast-inline" role="status">{{ toastMessage() }}</div> }

      @if (loading()) {
        <div class="sr-table-panel"><div class="sr-skeleton-stack"><div class="sr-skeleton-row"></div><div class="sr-skeleton-row"></div></div></div>
      } @else if (errorMessage()) {
        <div class="sr-error-banner" role="alert"><app-status-indicator tone="danger" [label]="isThai() ? 'โหลดข้อมูลไม่สำเร็จ' : 'Failed to load POs'" /><p class="sr-error-banner__detail">{{ errorMessage() }}</p><div><button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="load()">{{ isThai() ? 'ลองใหม่' : 'Retry' }}</button></div></div>
      } @else if (filtered().length === 0) {
        <div class="sr-table-panel"><app-empty-state [title]="isThai() ? 'ไม่พบใบสั่งซื้อ PO' : 'No purchase orders'" [actionLabel]="isThai() ? 'ออกใบสั่งซื้อ' : 'New PO'" (action)="openCreate()" /></div>
      } @else {
        <div class="sr-table-panel">
          <div class="sr-table-scroll">
            <table class="sr-table">
              <thead><tr><th>{{ isThai() ? 'เลขที่ PO' : 'PO No.' }}</th><th>{{ isThai() ? 'คู่ค้า' : 'Vendor' }}</th><th class="col-numeric">{{ isThai() ? 'วันที่' : 'Issue Date' }}</th><th class="col-numeric">{{ isThai() ? 'มูลค่ารวม' : 'Total' }}</th><th>3-Way Match</th><th>{{ isThai() ? 'สถานะ' : 'Status' }}</th><th class="col-numeric">{{ isThai() ? 'จัดการ' : 'Actions' }}</th></tr></thead>
              <tbody>
                @for (d of filtered(); track d.id) {
                  <tr>
                    <td class="sr-mono-id">{{ d.docNumber }}</td>
                    <td class="sr-cell-strong">{{ d.vendorName }}</td>
                    <td class="col-numeric">{{ fmtDate(d.issueDate) }}</td>
                    <td class="col-numeric">฿{{ fmtMoney(d.totalAmount) }}</td>
                    <td><app-status-indicator [tone]="d.threeWayMatchStatus === 'MATCHED' ? 'success' : d.threeWayMatchStatus === 'MISMATCH' ? 'danger' : 'warning'" [label]="d.threeWayMatchStatus" /></td>
                    <td><app-status-indicator [tone]="toneOf(d.status)" [label]="d.status" /></td>
                    <td class="col-numeric">
                      <div class="sr-row-actions">
                        <button type="button" class="sr-link-btn" (click)="openEdit(d)">{{ isThai() ? 'แก้ไข' : 'Edit' }}</button>
                        @if (d.threeWayMatchStatus !== 'MATCHED') {
                          <button type="button" class="sr-link-btn" (click)="markMatched(d)">Match</button>
                        }
                        <button type="button" class="sr-link-btn sr-link-btn--danger" (click)="promptDelete(d)">{{ isThai() ? 'ลบ' : 'Delete' }}</button>
                      </div>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      }

      <app-slide-over-drawer [open]="drawerOpen()" [title]="editingItem() ? (isThai() ? 'แก้ไข PO' : 'Edit PO') : (isThai() ? 'ออกใบสั่งซื้อ PO' : 'New Purchase Order')" (close)="drawerOpen.set(false)">
        <form class="sr-form-stack" (ngSubmit)="save()">
          @if (!editingItem()) { <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'เลขที่ PO' : 'PO Number' }}</label><input class="sr-field-input" [(ngModel)]="form.docNumber" name="docNumber" required placeholder="PO-2026-005" /></div> }
          <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'คู่ค้า' : 'Vendor' }}</label><input class="sr-field-input" [(ngModel)]="form.vendorName" name="vendorName" required /></div>
          <div class="sr-form-grid-2">
            <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'วันที่' : 'Issue Date' }}</label><input class="sr-field-input" type="date" [(ngModel)]="form.issueDate" name="issueDate" required /></div>
            <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'มูลค่า (บาท)' : 'Amount' }}</label><input class="sr-field-input" type="number" [(ngModel)]="form.totalAmount" name="totalAmount" required /></div>
          </div>
          @if (editingItem()) {
            <div class="sr-form-grid-2">
              <div class="sr-field"><label class="sr-field-label">3-Way Match</label><app-select-dropdown [options]="matchOptions" [value]="form.threeWayMatchStatus" (valueChange)="form.threeWayMatchStatus = $event" ariaLabel="3-Way Match" /></div>
              <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'สถานะ' : 'Status' }}</label><app-select-dropdown [options]="poStatusOptions" [value]="form.status" (valueChange)="form.status = $event" ariaLabel="Status" /></div>
            </div>
          }
          <div class="sr-form-actions">
            <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="drawerOpen.set(false)">{{ isThai() ? 'ยกเลิก' : 'Cancel' }}</button>
            <button type="submit" class="sr-btn sr-btn--primary sr-btn--sm" [disabled]="saving()">{{ isThai() ? 'บันทึก' : 'Save' }}</button>
          </div>
        </form>
      </app-slide-over-drawer>

      <app-modal-dialog [open]="deleteTarget() !== null" [title]="isThai() ? 'ยืนยันการลบ PO' : 'Confirm Delete PO'" (close)="deleteTarget.set(null)">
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
export class ProcurementOrdersPageComponent implements OnInit {
  private readonly erp = inject(ErpApi);
  private readonly language = inject(LanguageService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly isThai = computed(() => this.language.language() === 'th');

  protected readonly matchOptions: ComboOption[] = [
    { value: 'PENDING', label: 'PENDING' },
    { value: 'MATCHED', label: 'MATCHED' },
    { value: 'MISMATCH', label: 'MISMATCH' },
  ];

  protected readonly matchFilterOptions = computed<ComboOption[]>(() => [
    { value: 'ALL', label: this.isThai() ? 'ทุกสถานะ Match' : 'All Match States' },
    ...this.matchOptions,
  ]);

  protected readonly poStatusOptions: ComboOption[] = [
    { value: 'DRAFT', label: 'DRAFT' },
    { value: 'ISSUED', label: 'ISSUED' },
    { value: 'RECEIVED', label: 'RECEIVED' },
    { value: 'CLOSED', label: 'CLOSED' },
  ];
  protected readonly loading = signal(false);
  protected readonly saving = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly toastMessage = signal<string | null>(null);
  protected readonly items = signal<ErpPurchaseDocumentDto[]>([]);
  protected readonly searchQuery = signal('');
  protected readonly filterMatch = signal('ALL');
  protected readonly drawerOpen = signal(false);
  protected readonly editingItem = signal<ErpPurchaseDocumentDto | null>(null);
  protected readonly deleteTarget = signal<ErpPurchaseDocumentDto | null>(null);
  protected deleteConfirmText = '';

  protected form = { docNumber: '', vendorName: '', issueDate: new Date().toISOString().slice(0, 10), totalAmount: 0, threeWayMatchStatus: 'PENDING', status: 'DRAFT' };

  protected readonly filtered = computed(() => {
    const q = this.searchQuery().trim().toLowerCase();
    const m = this.filterMatch();
    return this.items().filter((d) => (m === 'ALL' || d.threeWayMatchStatus === m) && (!q || d.docNumber.toLowerCase().includes(q) || d.vendorName.toLowerCase().includes(q)));
  });

  ngOnInit(): void { this.load(); }
  protected load(): void {
    this.loading.set(true); this.errorMessage.set(null);
    this.erp.getPurchaseDocs('PO').pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (r) => { this.items.set(r); this.loading.set(false); },
      error: () => { this.errorMessage.set(this.isThai() ? 'โหลดข้อมูล PO ไม่สำเร็จ' : 'Unable to load POs.'); this.loading.set(false); },
    });
  }
  protected openCreate(): void { this.editingItem.set(null); this.form = { docNumber: '', vendorName: '', issueDate: new Date().toISOString().slice(0, 10), totalAmount: 0, threeWayMatchStatus: 'PENDING', status: 'DRAFT' }; this.drawerOpen.set(true); }
  protected openEdit(d: ErpPurchaseDocumentDto): void { this.editingItem.set(d); this.form = { docNumber: d.docNumber, vendorName: d.vendorName, issueDate: d.issueDate, totalAmount: d.totalAmount, threeWayMatchStatus: d.threeWayMatchStatus, status: d.status }; this.drawerOpen.set(true); }
  protected save(): void {
    this.saving.set(true);
    const e = this.editingItem();
    const req = e
      ? this.erp.updatePurchaseDoc(e.id, { docType: 'PO', vendorName: this.form.vendorName, issueDate: this.form.issueDate, totalAmount: Number(this.form.totalAmount), threeWayMatchStatus: this.form.threeWayMatchStatus, status: this.form.status })
      : this.erp.createPurchaseDoc({ docType: 'PO', docNumber: this.form.docNumber, vendorName: this.form.vendorName, issueDate: this.form.issueDate, totalAmount: Number(this.form.totalAmount) });
    req.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => { this.saving.set(false); this.drawerOpen.set(false); this.showToast(this.isThai() ? 'บันทึกแล้ว' : 'Saved.'); this.load(); },
      error: () => { this.saving.set(false); this.errorMessage.set(this.isThai() ? 'บันทึกไม่สำเร็จ' : 'Failed to save.'); },
    });
  }
  protected markMatched(d: ErpPurchaseDocumentDto): void {
    this.erp.updatePurchaseDocStatus(d.id, 'RECEIVED', 'MATCHED').pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => { this.showToast(this.isThai() ? 'ยืนยัน 3-Way Match แล้ว' : 'Marked as matched.'); this.load(); },
      error: () => this.errorMessage.set(this.isThai() ? 'อัปเดตไม่สำเร็จ' : 'Failed to update.'),
    });
  }
  protected promptDelete(d: ErpPurchaseDocumentDto): void { this.deleteConfirmText = ''; this.deleteTarget.set(d); }
  protected confirmDelete(): void {
    const t = this.deleteTarget(); if (!t) return;
    this.saving.set(true);
    this.erp.deletePurchaseDoc(t.id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => { this.saving.set(false); this.deleteTarget.set(null); this.showToast(this.isThai() ? 'ลบแล้ว' : 'Deleted.'); this.load(); },
      error: () => { this.saving.set(false); this.errorMessage.set(this.isThai() ? 'ลบไม่สำเร็จ' : 'Failed to delete.'); },
    });
  }
  protected exportCsv(): void {
    const lines = this.filtered().map((d) => [d.docNumber, d.vendorName, d.issueDate, d.totalAmount, d.threeWayMatchStatus, d.status].join(','));
    const blob = new Blob([['DocNumber,Vendor,IssueDate,Total,ThreeWayMatch,Status', ...lines].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'procurement-orders.csv'; a.click(); URL.revokeObjectURL(a.href);
  }
  private showToast(m: string): void { this.toastMessage.set(m); setTimeout(() => this.toastMessage.set(null), 3000); }
  protected fmtMoney(v: number): string { return formatCurrencyThb(v); }
  protected fmtDate(v: string): string { return formatDateShort(v); }
  protected toneOf(s: string) { return statusToneOf(s); }
}
