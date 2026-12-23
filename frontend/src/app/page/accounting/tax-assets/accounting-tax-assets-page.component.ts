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
import { formatCurrencyThb, statusToneOf } from '../../../core/utils/core-format';
import { ErpTaxAssetRecordDto } from '../../../types/erp/erp.types';

@Component({
  selector: 'app-accounting-tax-assets-page',
  imports: [FormsModule, StatusIndicatorComponent, EmptyStateComponent, SlideOverDrawerComponent, ModalDialogComponent, SelectDropdownComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="sr-page">
      <header class="sr-page-header">
        <div class="sr-page-heading">
          <h1 class="sr-page-title">{{ isThai() ? 'ภาษี VAT / WHT & สินทรัพย์ถาวร' : 'VAT, WHT & Fixed Assets' }}</h1>
          <p class="sr-page-subtitle">{{ isThai() ? 'คำนวณ ภ.พ.30 (VAT 7%) หัก ณ ที่จ่าย ภ.ง.ด.3/53 และค่าเสื่อมราคาสินทรัพย์ถาวร' : 'Compute Thai VAT 7%, WHT filings, and fixed asset depreciation schedules' }}</p>
        </div>
        <div class="sr-header-actions">
          <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" [disabled]="filtered().length === 0" (click)="exportCsv()">{{ isThai() ? 'ส่งออก CSV' : 'Export CSV' }}</button>
          <button type="button" class="sr-btn sr-btn--primary sr-btn--sm" (click)="openCreate()">{{ isThai() ? 'เพิ่มรายการใหม่' : 'Add Record' }}</button>
        </div>
      </header>

      <div class="sr-toolbar">
        <input type="search" class="sr-toolbar__search" [ngModel]="searchQuery()" (ngModelChange)="searchQuery.set($event)" [placeholder]="isThai() ? 'ค้นหารหัสอ้างอิง หัวข้อ หรือรอบ...' : 'Search ref code, title, period...'" />
        <div class="sr-toolbar__actions">
          <app-select-dropdown style="min-width: 160px;" size="sm" [options]="typeFilterOptions()" [value]="filterType()" (valueChange)="filterType.set($event)" ariaLabel="Filter record type" />
        </div>
      </div>

      @if (toastMessage()) { <div class="sr-toast-inline" role="status">{{ toastMessage() }}</div> }

      @if (loading()) {
        <div class="sr-table-panel"><div class="sr-skeleton-stack"><div class="sr-skeleton-row"></div><div class="sr-skeleton-row"></div></div></div>
      } @else if (errorMessage()) {
        <div class="sr-error-banner" role="alert"><app-status-indicator tone="danger" [label]="isThai() ? 'โหลดข้อมูลไม่สำเร็จ' : 'Failed to load tax/assets'" /><p class="sr-error-banner__detail">{{ errorMessage() }}</p><div><button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="load()">{{ isThai() ? 'ลองใหม่' : 'Retry' }}</button></div></div>
      } @else if (filtered().length === 0) {
        <div class="sr-table-panel"><app-empty-state [title]="isThai() ? 'ยังไม่มีรายการภาษี/สินทรัพย์' : 'No tax or asset records'" [actionLabel]="isThai() ? 'เพิ่มรายการ' : 'Add Record'" (action)="openCreate()" /></div>
      } @else {
        <div class="sr-table-panel">
          <div class="sr-table-scroll">
            <table class="sr-table">
              <thead><tr><th>{{ isThai() ? 'ประเภท' : 'Type' }}</th><th>{{ isThai() ? 'รหัสอ้างอิง' : 'Ref' }}</th><th>{{ isThai() ? 'หัวข้อ' : 'Title' }}</th><th>{{ isThai() ? 'งวด' : 'Period' }}</th><th class="col-numeric">{{ isThai() ? 'ฐานคำนวณ' : 'Base Amount' }}</th><th class="col-numeric">{{ isThai() ? 'ภาษี/ค่าเสื่อม' : 'Computed' }}</th><th>{{ isThai() ? 'สถานะ' : 'Status' }}</th><th class="col-numeric">{{ isThai() ? 'จัดการ' : 'Actions' }}</th></tr></thead>
              <tbody>
                @for (r of filtered(); track r.id) {
                  <tr>
                    <td class="sr-mono-id">{{ r.recordType }}</td>
                    <td class="sr-mono-id">{{ r.referenceCode }}</td>
                    <td class="sr-cell-strong">{{ r.title }}</td>
                    <td class="sr-mono-id">{{ r.periodCode }}</td>
                    <td class="col-numeric">฿{{ fmtMoney(r.baseAmount) }}</td>
                    <td class="col-numeric sr-cell-strong">฿{{ fmtMoney(r.taxOrDepreciationAmount) }}</td>
                    <td><app-status-indicator [tone]="toneOf(r.status)" [label]="r.status" /></td>
                    <td class="col-numeric">
                      <div class="sr-row-actions">
                        <button type="button" class="sr-link-btn" (click)="openEdit(r)">{{ isThai() ? 'แก้ไข' : 'Edit' }}</button>
                        <button type="button" class="sr-link-btn sr-link-btn--danger" (click)="promptDelete(r)">{{ isThai() ? 'ลบ' : 'Delete' }}</button>
                      </div>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      }

      <app-slide-over-drawer [open]="drawerOpen()" [title]="editingItem() ? (isThai() ? 'แก้ไขรายการภาษี/สินทรัพย์' : 'Edit Record') : (isThai() ? 'เพิ่มรายการภาษี/สินทรัพย์' : 'Add Tax / Asset')" (close)="drawerOpen.set(false)">
        <form class="sr-form-stack" (ngSubmit)="save()">
          <div class="sr-form-grid-2">
            <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'ประเภท' : 'Type' }}</label><app-select-dropdown [options]="recordTypeOptions" [value]="form.recordType" (valueChange)="form.recordType = $event" ariaLabel="Record Type" /></div>
            @if (!editingItem()) { <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'รหัสอ้างอิง' : 'Ref Code' }}</label><input class="sr-field-input" [(ngModel)]="form.referenceCode" name="referenceCode" required placeholder="VAT-2026-12" /></div> }
          </div>
          <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'หัวข้อ' : 'Title' }}</label><input class="sr-field-input" [(ngModel)]="form.title" name="title" required /></div>
          <div class="sr-form-grid-2">
            <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'งวด' : 'Period' }}</label><input class="sr-field-input" [(ngModel)]="form.periodCode" name="periodCode" required placeholder="2026-12" /></div>
            <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'สถานะ' : 'Status' }}</label><app-select-dropdown [options]="taxStatusOptions" [value]="form.status" (valueChange)="form.status = $event" ariaLabel="Status" /></div>
          </div>
          <div class="sr-form-grid-2">
            <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'ฐานคำนวณ (บาท)' : 'Base Amount' }}</label><input class="sr-field-input" type="number" [(ngModel)]="form.baseAmount" name="baseAmount" required /></div>
            <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'อัตรา (%)' : 'Rate (%)' }}</label><input class="sr-field-input" type="number" step="0.1" [(ngModel)]="form.ratePercent" name="ratePercent" /></div>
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
            <p class="sr-page-subtitle">{{ isThai() ? 'พิมพ์ "' + t.referenceCode + '" เพื่อยืนยัน' : 'Type "' + t.referenceCode + '" to confirm.' }}</p>
            <input class="sr-field-input" [(ngModel)]="deleteConfirmText" [placeholder]="t.referenceCode" />
            <div class="sr-form-actions">
              <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="deleteTarget.set(null)">{{ isThai() ? 'ยกเลิก' : 'Cancel' }}</button>
              <button type="button" class="sr-btn sr-btn--primary sr-btn--sm" [disabled]="deleteConfirmText.trim().toUpperCase() !== t.referenceCode || saving()" (click)="confirmDelete()">{{ isThai() ? 'ยืนยันลบ' : 'Delete' }}</button>
            </div>
          </div>
        }
      </app-modal-dialog>
    </section>
  `,
})
export class AccountingTaxAssetsPageComponent implements OnInit {
  private readonly erp = inject(ErpApi);
  private readonly language = inject(LanguageService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly isThai = computed(() => this.language.language() === 'th');

  protected readonly recordTypeOptions: ComboOption[] = [
    { value: 'VAT', label: 'VAT (7%)' },
    { value: 'WHT', label: 'WHT' },
    { value: 'ASSET', label: 'ASSET' },
  ];

  protected readonly typeFilterOptions = computed<ComboOption[]>(() => [
    { value: 'ALL', label: this.isThai() ? 'ทุกประเภท' : 'All Types' },
    { value: 'VAT', label: 'VAT' },
    { value: 'WHT', label: 'WHT' },
    { value: 'ASSET', label: 'ASSET' },
  ]);

  protected readonly taxStatusOptions: ComboOption[] = [
    { value: 'DRAFT', label: 'DRAFT' },
    { value: 'FILED', label: 'FILED' },
    { value: 'POSTED', label: 'POSTED' },
  ];
  protected readonly loading = signal(false);
  protected readonly saving = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly toastMessage = signal<string | null>(null);
  protected readonly items = signal<ErpTaxAssetRecordDto[]>([]);
  protected readonly searchQuery = signal('');
  protected readonly filterType = signal('ALL');
  protected readonly drawerOpen = signal(false);
  protected readonly editingItem = signal<ErpTaxAssetRecordDto | null>(null);
  protected readonly deleteTarget = signal<ErpTaxAssetRecordDto | null>(null);
  protected deleteConfirmText = '';

  protected form = { recordType: 'VAT', referenceCode: '', title: '', periodCode: '2026-12', baseAmount: 0, ratePercent: 7, status: 'DRAFT' };

  protected readonly filtered = computed(() => {
    const q = this.searchQuery().trim().toLowerCase();
    const tp = this.filterType();
    return this.items().filter((r) => (tp === 'ALL' || r.recordType === tp) && (!q || r.referenceCode.toLowerCase().includes(q) || r.title.toLowerCase().includes(q) || r.periodCode.toLowerCase().includes(q)));
  });

  ngOnInit(): void { this.load(); }
  protected load(): void {
    this.loading.set(true); this.errorMessage.set(null);
    this.erp.getTaxAssets().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (r) => { this.items.set(r); this.loading.set(false); },
      error: () => { this.errorMessage.set(this.isThai() ? 'โหลดข้อมูลไม่สำเร็จ' : 'Unable to load records.'); this.loading.set(false); },
    });
  }
  protected openCreate(): void { this.editingItem.set(null); this.form = { recordType: 'VAT', referenceCode: '', title: '', periodCode: '2026-12', baseAmount: 0, ratePercent: 7, status: 'DRAFT' }; this.drawerOpen.set(true); }
  protected openEdit(r: ErpTaxAssetRecordDto): void {
    this.editingItem.set(r);
    const rate = r.baseAmount > 0 ? Math.round((r.taxOrDepreciationAmount / r.baseAmount) * 1000) / 10 : 7;
    this.form = { recordType: r.recordType, referenceCode: r.referenceCode, title: r.title, periodCode: r.periodCode, baseAmount: r.baseAmount, ratePercent: rate, status: r.status };
    this.drawerOpen.set(true);
  }
  protected save(): void {
    this.saving.set(true);
    const e = this.editingItem();
    const req = e
      ? this.erp.updateTaxAsset(e.id, { recordType: this.form.recordType, title: this.form.title, periodCode: this.form.periodCode, baseAmount: Number(this.form.baseAmount), ratePercent: Number(this.form.ratePercent), status: this.form.status })
      : this.erp.createTaxAsset({ recordType: this.form.recordType, referenceCode: this.form.referenceCode, title: this.form.title, periodCode: this.form.periodCode, baseAmount: Number(this.form.baseAmount), ratePercent: Number(this.form.ratePercent) });
    req.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => { this.saving.set(false); this.drawerOpen.set(false); this.showToast(this.isThai() ? 'บันทึกแล้ว' : 'Saved.'); this.load(); },
      error: () => { this.saving.set(false); this.errorMessage.set(this.isThai() ? 'บันทึกไม่สำเร็จ' : 'Failed to save.'); },
    });
  }
  protected promptDelete(r: ErpTaxAssetRecordDto): void { this.deleteConfirmText = ''; this.deleteTarget.set(r); }
  protected confirmDelete(): void {
    const t = this.deleteTarget(); if (!t) return;
    this.saving.set(true);
    this.erp.deleteTaxAsset(t.id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => { this.saving.set(false); this.deleteTarget.set(null); this.showToast(this.isThai() ? 'ลบแล้ว' : 'Deleted.'); this.load(); },
      error: () => { this.saving.set(false); this.errorMessage.set(this.isThai() ? 'ลบไม่สำเร็จ' : 'Failed to delete.'); },
    });
  }
  protected exportCsv(): void {
    const lines = this.filtered().map((r) => [r.recordType, r.referenceCode, r.title, r.periodCode, r.baseAmount, r.taxOrDepreciationAmount, r.status].join(','));
    const blob = new Blob([['Type,RefCode,Title,Period,BaseAmount,Computed,Status', ...lines].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'accounting-tax-assets.csv'; a.click(); URL.revokeObjectURL(a.href);
  }
  private showToast(m: string): void { this.toastMessage.set(m); setTimeout(() => this.toastMessage.set(null), 3000); }
  protected fmtMoney(v: number): string { return formatCurrencyThb(v); }
  protected toneOf(s: string) { return statusToneOf(s); }
}
