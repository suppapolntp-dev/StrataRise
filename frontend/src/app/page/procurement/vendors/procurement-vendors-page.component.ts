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
import { AttachmentPanelComponent } from '../../../component/attachment-panel/attachment-panel.component';
import { SlideOverDrawerComponent } from '../../../component/drawer/slide-over-drawer.component';
import { EmptyStateComponent } from '../../../component/empty-state/empty-state.component';
import { ModalDialogComponent } from '../../../component/modal-dialog/modal-dialog.component';
import { ComboOption, SelectDropdownComponent } from '../../../component/select-dropdown/select-dropdown.component';
import { StatusIndicatorComponent } from '../../../component/status-indicator/status-indicator.component';
import { LanguageService } from '../../../core/i18n/language.service';
import { formatCurrencyThb, statusToneOf } from '../../../core/utils/core-format';
import { ErpBusinessPartnerDto } from '../../../types/erp/erp.types';

@Component({
  selector: 'app-procurement-vendors-page',
  imports: [FormsModule, StatusIndicatorComponent, EmptyStateComponent, SlideOverDrawerComponent, ModalDialogComponent, AttachmentPanelComponent, SelectDropdownComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="sr-page">
      <header class="sr-page-header">
        <div class="sr-page-heading">
          <h1 class="sr-page-title">{{ isThai() ? 'ทะเบียนคู่ค้า & KYC Scorecard' : 'Vendors & KYC Scorecard' }}</h1>
          <p class="sr-page-subtitle">{{ isThai() ? 'จัดการข้อมูลคู่ค้า เครดิตเทอม คะแนนประเมิน และแนบเอกสาร ภ.พ.20 / KYC จริง' : 'Manage vendor profiles, credit limits, scorecard ratings, and KYC document attachments' }}</p>
        </div>
        <div class="sr-header-actions">
          <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" [disabled]="filtered().length === 0" (click)="exportCsv()">{{ isThai() ? 'ส่งออก CSV' : 'Export CSV' }}</button>
          <button type="button" class="sr-btn sr-btn--primary sr-btn--sm" (click)="openCreate()">{{ isThai() ? 'เพิ่มคู่ค้า' : 'Add Vendor' }}</button>
        </div>
      </header>

      <div class="sr-toolbar">
        <input type="search" class="sr-toolbar__search" [ngModel]="searchQuery()" (ngModelChange)="searchQuery.set($event)" [placeholder]="isThai() ? 'ค้นหารหัสคู่ค้า ชื่อ หรือเลขภาษี...' : 'Search partner code, name, tax ID...'" />
        <div class="sr-toolbar__actions">
          <app-select-dropdown style="min-width: 160px;" size="sm" [options]="statusFilterOptions()" [value]="filterStatus()" (valueChange)="filterStatus.set($event)" ariaLabel="Filter status" />
        </div>
      </div>

      @if (toastMessage()) { <div class="sr-toast-inline" role="status">{{ toastMessage() }}</div> }

      @if (loading()) {
        <div class="sr-table-panel"><div class="sr-skeleton-stack"><div class="sr-skeleton-row"></div><div class="sr-skeleton-row"></div></div></div>
      } @else if (errorMessage()) {
        <div class="sr-error-banner" role="alert"><app-status-indicator tone="danger" [label]="isThai() ? 'โหลดข้อมูลไม่สำเร็จ' : 'Failed to load vendors'" /><p class="sr-error-banner__detail">{{ errorMessage() }}</p><div><button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="load()">{{ isThai() ? 'ลองใหม่' : 'Retry' }}</button></div></div>
      } @else if (filtered().length === 0) {
        <div class="sr-table-panel"><app-empty-state [title]="isThai() ? 'ยังไม่มีข้อมูลคู่ค้า' : 'No vendors found'" [actionLabel]="isThai() ? 'เพิ่มคู่ค้า' : 'Add Vendor'" (action)="openCreate()" /></div>
      } @else {
        <div class="sr-table-panel">
          <div class="sr-table-scroll">
            <table class="sr-table">
              <thead><tr><th>{{ isThai() ? 'รหัส' : 'Code' }}</th><th>{{ isThai() ? 'ชื่อคู่ค้า / เลขภาษี' : 'Vendor / Tax ID' }}</th><th class="col-numeric">{{ isThai() ? 'วงเงินเครดิต' : 'Credit Limit' }}</th><th class="col-numeric">{{ isThai() ? 'คะแนน' : 'Score' }}</th><th class="col-numeric">{{ isThai() ? 'เทอม (วัน)' : 'Terms' }}</th><th>{{ isThai() ? 'สถานะ' : 'Status' }}</th><th class="col-numeric">{{ isThai() ? 'จัดการ' : 'Actions' }}</th></tr></thead>
              <tbody>
                @for (v of filtered(); track v.id) {
                  <tr>
                    <td class="sr-mono-id"><button type="button" class="sr-link-btn" (click)="detailItem.set(v)">{{ v.partnerCode }}</button></td>
                    <td><div class="sr-cell-strong">{{ v.name }}</div><div class="sr-mono-id">{{ v.taxId || '—' }}</div></td>
                    <td class="col-numeric">฿{{ fmtMoney(v.creditLimit) }}</td>
                    <td class="col-numeric">{{ v.scorecardRating }} / 5</td>
                    <td class="col-numeric">{{ v.paymentTermsDays }}d</td>
                    <td><app-status-indicator [tone]="toneOf(v.status)" [label]="v.status" /></td>
                    <td class="col-numeric">
                      <div class="sr-row-actions">
                        <button type="button" class="sr-link-btn" (click)="detailItem.set(v)">KYC</button>
                        <button type="button" class="sr-link-btn" (click)="openEdit(v)">{{ isThai() ? 'แก้ไข' : 'Edit' }}</button>
                        <button type="button" class="sr-link-btn sr-link-btn--danger" (click)="promptDelete(v)">{{ isThai() ? 'ลบ' : 'Delete' }}</button>
                      </div>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      }

      <app-slide-over-drawer [open]="detailItem() !== null" [title]="isThai() ? 'รายละเอียดคู่ค้าและเอกสาร KYC' : 'Vendor Scorecard & KYC'" (close)="detailItem.set(null)">
        @if (detailItem(); as v) {
          <div class="sr-form-stack">
            <div class="sr-detail-grid">
              <div><span class="sr-detail-label">{{ isThai() ? 'รหัส' : 'Code' }}</span><div class="sr-detail-val sr-mono-id">{{ v.partnerCode }}</div></div>
              <div><span class="sr-detail-label">{{ isThai() ? 'สถานะ' : 'Status' }}</span><app-status-indicator [tone]="toneOf(v.status)" [label]="v.status" /></div>
              <div><span class="sr-detail-label">{{ isThai() ? 'ชื่อ' : 'Name' }}</span><div class="sr-detail-val">{{ v.name }}</div></div>
              <div><span class="sr-detail-label">{{ isThai() ? 'เลขผู้เสียภาษี' : 'Tax ID' }}</span><div class="sr-detail-val sr-mono-id">{{ v.taxId || '—' }}</div></div>
              <div><span class="sr-detail-label">{{ isThai() ? 'วงเงินเครดิต' : 'Credit Limit' }}</span><div class="sr-detail-val">฿{{ fmtMoney(v.creditLimit) }}</div></div>
              <div><span class="sr-detail-label">{{ isThai() ? 'คะแนนประเมิน' : 'Scorecard' }}</span><div class="sr-detail-val">{{ v.scorecardRating }} / 5.0</div></div>
            </div>
            <app-attachment-panel entityType="ERP_VENDOR" [entityId]="v.id" defaultKind="KYC" />
          </div>
        }
      </app-slide-over-drawer>

      <app-slide-over-drawer [open]="drawerOpen()" [title]="editingItem() ? (isThai() ? 'แก้ไขคู่ค้า' : 'Edit Vendor') : (isThai() ? 'เพิ่มคู่ค้าใหม่' : 'Add Vendor')" (close)="drawerOpen.set(false)">
        <form class="sr-form-stack" (ngSubmit)="save()">
          @if (!editingItem()) { <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'รหัสคู่ค้า' : 'Partner Code' }}</label><input class="sr-field-input" [(ngModel)]="form.partnerCode" name="partnerCode" required placeholder="VND-004" /></div> }
          <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'ชื่อบริษัท / คู่ค้า' : 'Name' }}</label><input class="sr-field-input" [(ngModel)]="form.name" name="name" required /></div>
          <div class="sr-form-grid-2">
            <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'เลขผู้เสียภาษี' : 'Tax ID' }}</label><input class="sr-field-input" [(ngModel)]="form.taxId" name="taxId" /></div>
            <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'สถานะ' : 'Status' }}</label><app-select-dropdown [options]="vendorStatusOptions" [value]="form.status" (valueChange)="form.status = $event" ariaLabel="Status" /></div>
          </div>
          <div class="sr-form-grid-2">
            <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'วงเงินเครดิต' : 'Credit Limit' }}</label><input class="sr-field-input" type="number" [(ngModel)]="form.creditLimit" name="creditLimit" /></div>
            <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'เครดิตเทอม (วัน)' : 'Payment Terms (d)' }}</label><input class="sr-field-input" type="number" [(ngModel)]="form.paymentTermsDays" name="paymentTermsDays" /></div>
          </div>
          <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'คะแนนประเมิน (0-5)' : 'Scorecard (0-5)' }}</label><input class="sr-field-input" type="number" step="0.1" min="0" max="5" [(ngModel)]="form.scorecardRating" name="scorecardRating" /></div>
          <div class="sr-form-actions">
            <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="drawerOpen.set(false)">{{ isThai() ? 'ยกเลิก' : 'Cancel' }}</button>
            <button type="submit" class="sr-btn sr-btn--primary sr-btn--sm" [disabled]="saving()">{{ isThai() ? 'บันทึก' : 'Save' }}</button>
          </div>
        </form>
      </app-slide-over-drawer>

      <app-modal-dialog [open]="deleteTarget() !== null" [title]="isThai() ? 'ยืนยันการลบคู่ค้า' : 'Confirm Delete Vendor'" (close)="deleteTarget.set(null)">
        @if (deleteTarget(); as t) {
          <div class="sr-form-stack">
            <p class="sr-page-subtitle">{{ isThai() ? 'พิมพ์ "' + t.partnerCode + '" เพื่อยืนยัน' : 'Type "' + t.partnerCode + '" to confirm.' }}</p>
            <input class="sr-field-input" [(ngModel)]="deleteConfirmText" [placeholder]="t.partnerCode" />
            <div class="sr-form-actions">
              <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="deleteTarget.set(null)">{{ isThai() ? 'ยกเลิก' : 'Cancel' }}</button>
              <button type="button" class="sr-btn sr-btn--primary sr-btn--sm" [disabled]="deleteConfirmText.trim().toUpperCase() !== t.partnerCode || saving()" (click)="confirmDelete()">{{ isThai() ? 'ยืนยันลบ' : 'Delete' }}</button>
            </div>
          </div>
        }
      </app-modal-dialog>
    </section>
  `,
})
export class ProcurementVendorsPageComponent implements OnInit {
  private readonly erp = inject(ErpApi);
  private readonly language = inject(LanguageService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly isThai = computed(() => this.language.language() === 'th');

  protected readonly vendorStatusOptions: ComboOption[] = [
    { value: 'ACTIVE', label: 'ACTIVE' },
    { value: 'PENDING', label: 'PENDING' },
    { value: 'BLACKLISTED', label: 'BLACKLISTED' },
  ];

  protected readonly statusFilterOptions = computed<ComboOption[]>(() => [
    { value: 'ALL', label: this.isThai() ? 'ทุกสถานะ' : 'All Statuses' },
    ...this.vendorStatusOptions,
  ]);
  protected readonly loading = signal(false);
  protected readonly saving = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly toastMessage = signal<string | null>(null);
  protected readonly items = signal<ErpBusinessPartnerDto[]>([]);
  protected readonly searchQuery = signal('');
  protected readonly filterStatus = signal('ALL');
  protected readonly detailItem = signal<ErpBusinessPartnerDto | null>(null);
  protected readonly drawerOpen = signal(false);
  protected readonly editingItem = signal<ErpBusinessPartnerDto | null>(null);
  protected readonly deleteTarget = signal<ErpBusinessPartnerDto | null>(null);
  protected deleteConfirmText = '';

  protected form = { partnerCode: '', name: '', taxId: '', isCustomer: false, isVendor: true, creditLimit: 0, scorecardRating: 4.5, paymentTermsDays: 30, status: 'ACTIVE' };

  protected readonly filtered = computed(() => {
    const q = this.searchQuery().trim().toLowerCase();
    const st = this.filterStatus();
    return this.items().filter((v) => (st === 'ALL' || v.status === st) && (!q || v.partnerCode.toLowerCase().includes(q) || v.name.toLowerCase().includes(q) || v.taxId.toLowerCase().includes(q)));
  });

  ngOnInit(): void { this.load(); }
  protected load(): void {
    this.loading.set(true); this.errorMessage.set(null);
    this.erp.getPartners().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (r) => { this.items.set(r); this.loading.set(false); },
      error: () => { this.errorMessage.set(this.isThai() ? 'โหลดข้อมูลคู่ค้าไม่สำเร็จ' : 'Unable to load vendors.'); this.loading.set(false); },
    });
  }
  protected openCreate(): void { this.editingItem.set(null); this.form = { partnerCode: '', name: '', taxId: '', isCustomer: false, isVendor: true, creditLimit: 0, scorecardRating: 4.5, paymentTermsDays: 30, status: 'ACTIVE' }; this.drawerOpen.set(true); }
  protected openEdit(v: ErpBusinessPartnerDto): void { this.editingItem.set(v); this.form = { partnerCode: v.partnerCode, name: v.name, taxId: v.taxId, isCustomer: v.isCustomer, isVendor: v.isVendor, creditLimit: v.creditLimit, scorecardRating: v.scorecardRating, paymentTermsDays: v.paymentTermsDays, status: v.status }; this.drawerOpen.set(true); }
  protected save(): void {
    this.saving.set(true);
    const e = this.editingItem();
    const payload = { name: this.form.name, taxId: this.form.taxId, isCustomer: this.form.isCustomer, isVendor: this.form.isVendor, creditLimit: Number(this.form.creditLimit), scorecardRating: Number(this.form.scorecardRating), paymentTermsDays: Number(this.form.paymentTermsDays), status: this.form.status };
    const req = e ? this.erp.updatePartner(e.id, payload) : this.erp.createPartner({ partnerCode: this.form.partnerCode, ...payload });
    req.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => { this.saving.set(false); this.drawerOpen.set(false); this.showToast(this.isThai() ? 'บันทึกแล้ว' : 'Saved.'); this.load(); },
      error: () => { this.saving.set(false); this.errorMessage.set(this.isThai() ? 'บันทึกไม่สำเร็จ' : 'Failed to save.'); },
    });
  }
  protected promptDelete(v: ErpBusinessPartnerDto): void { this.deleteConfirmText = ''; this.deleteTarget.set(v); }
  protected confirmDelete(): void {
    const t = this.deleteTarget(); if (!t) return;
    this.saving.set(true);
    this.erp.deletePartner(t.id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => { this.saving.set(false); this.deleteTarget.set(null); this.showToast(this.isThai() ? 'ลบแล้ว' : 'Deleted.'); this.load(); },
      error: () => { this.saving.set(false); this.errorMessage.set(this.isThai() ? 'ลบไม่สำเร็จ' : 'Failed to delete.'); },
    });
  }
  protected exportCsv(): void {
    const lines = this.filtered().map((v) => [v.partnerCode, v.name, v.taxId, v.creditLimit, v.scorecardRating, v.paymentTermsDays, v.status].map((x) => `"${String(x).replaceAll('"', '""')}"`).join(','));
    const blob = new Blob([['Code,Name,TaxId,CreditLimit,Score,TermsDays,Status', ...lines].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'procurement-vendors.csv'; a.click(); URL.revokeObjectURL(a.href);
  }
  private showToast(m: string): void { this.toastMessage.set(m); setTimeout(() => this.toastMessage.set(null), 3000); }
  protected fmtMoney(v: number): string { return formatCurrencyThb(v); }
  protected toneOf(s: string) { return statusToneOf(s); }
}
