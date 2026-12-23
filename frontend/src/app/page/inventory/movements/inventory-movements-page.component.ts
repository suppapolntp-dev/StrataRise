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
import { formatCurrencyThb, formatDateShort } from '../../../core/utils/core-format';
import { ErpStockMovementDto } from '../../../types/erp/erp.types';

@Component({
  selector: 'app-inventory-movements-page',
  imports: [FormsModule, StatusIndicatorComponent, EmptyStateComponent, SlideOverDrawerComponent, ModalDialogComponent, SelectDropdownComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="sr-page">
      <header class="sr-page-header">
        <div class="sr-page-heading">
          <h1 class="sr-page-title">{{ isThai() ? 'รับเข้า เบิกออก โอนย้าย (GR/GI/Picking)' : 'Stock Movements (GR / GI / Transfer)' }}</h1>
          <p class="sr-page-subtitle">{{ isThai() ? 'บันทึกความเคลื่อนไหวคลังแบบ FIFO/FEFO พร้อมอัปเดตยอดคงเหลืออัตโนมัติ' : 'Record FIFO/FEFO goods receipts, issues, and transfers with automatic balance updates' }}</p>
        </div>
        <div class="sr-header-actions">
          <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" [disabled]="filtered().length === 0" (click)="exportCsv()">{{ isThai() ? 'ส่งออก CSV' : 'Export CSV' }}</button>
          <button type="button" class="sr-btn sr-btn--primary sr-btn--sm" (click)="openCreate()">{{ isThai() ? 'บันทึกรับ-เบิก' : 'Record Movement' }}</button>
        </div>
      </header>

      <div class="sr-toolbar">
        <input type="search" class="sr-toolbar__search" [ngModel]="searchQuery()" (ngModelChange)="searchQuery.set($event)" [placeholder]="isThai() ? 'ค้นหาเลขที่เอกสาร SKU หรือคลัง...' : 'Search movement no., SKU, warehouse...'" />
        <div class="sr-toolbar__actions">
          <app-select-dropdown style="min-width: 160px;" size="sm" [options]="typeFilterOptions()" [value]="filterType()" (valueChange)="filterType.set($event)" ariaLabel="Filter movement type" />
        </div>
      </div>

      @if (toastMessage()) { <div class="sr-toast-inline" role="status">{{ toastMessage() }}</div> }

      @if (loading()) {
        <div class="sr-table-panel"><div class="sr-skeleton-stack"><div class="sr-skeleton-row"></div><div class="sr-skeleton-row"></div></div></div>
      } @else if (errorMessage()) {
        <div class="sr-error-banner" role="alert"><app-status-indicator tone="danger" [label]="isThai() ? 'โหลดข้อมูลไม่สำเร็จ' : 'Failed to load movements'" /><p class="sr-error-banner__detail">{{ errorMessage() }}</p><div><button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="load()">{{ isThai() ? 'ลองใหม่' : 'Retry' }}</button></div></div>
      } @else if (filtered().length === 0) {
        <div class="sr-table-panel"><app-empty-state [title]="isThai() ? 'ไม่มีรายการเคลื่อนไหวคลัง' : 'No stock movements'" [actionLabel]="isThai() ? 'บันทึกรับ-เบิก' : 'Record Movement'" (action)="openCreate()" /></div>
      } @else {
        <div class="sr-table-panel">
          <div class="sr-table-scroll">
            <table class="sr-table">
              <thead><tr><th>{{ isThai() ? 'เลขที่' : 'No.' }}</th><th>{{ isThai() ? 'ประเภท' : 'Type' }}</th><th>SKU</th><th>{{ isThai() ? 'สินค้า' : 'Item' }}</th><th>{{ isThai() ? 'คลัง' : 'WH' }}</th><th class="col-numeric">{{ isThai() ? 'จำนวน' : 'Qty' }}</th><th class="col-numeric">{{ isThai() ? 'ต้นทุน' : 'Unit Cost' }}</th><th>{{ isThai() ? 'อ้างอิง' : 'Ref' }}</th><th class="col-numeric">{{ isThai() ? 'วันที่' : 'Date' }}</th><th class="col-numeric">{{ isThai() ? 'จัดการ' : 'Actions' }}</th></tr></thead>
              <tbody>
                @for (m of filtered(); track m.id) {
                  <tr>
                    <td class="sr-mono-id">{{ m.movementNumber }}</td>
                    <td><app-status-indicator [tone]="m.movementType === 'GR' ? 'success' : 'neutral'" [label]="m.movementType" /></td>
                    <td class="sr-mono-id">{{ m.skuCode }}</td>
                    <td class="sr-cell-strong">{{ m.itemName }}</td>
                    <td class="sr-mono-id">{{ m.warehouseCode }}</td>
                    <td class="col-numeric">{{ m.movementType === 'GR' ? '+' : '-' }}{{ m.quantity }}</td>
                    <td class="col-numeric">฿{{ fmtMoney(m.unitCost) }}</td>
                    <td class="sr-mono-id">{{ m.referenceDoc || '—' }}</td>
                    <td class="col-numeric">{{ fmtDate(m.occurredAt) }}</td>
                    <td class="col-numeric"><button type="button" class="sr-link-btn sr-link-btn--danger" (click)="promptDelete(m)">{{ isThai() ? 'ยกเลิก' : 'Void' }}</button></td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      }

      <app-slide-over-drawer [open]="drawerOpen()" [title]="isThai() ? 'บันทึกรับเข้า-เบิกออก' : 'Record Stock Movement'" (close)="drawerOpen.set(false)">
        <form class="sr-form-stack" (ngSubmit)="save()">
          <div class="sr-form-grid-2">
            <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'เลขที่' : 'Movement No.' }}</label><input class="sr-field-input" [(ngModel)]="form.movementNumber" name="movementNumber" required placeholder="MOV-2026-005" /></div>
            <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'ประเภท' : 'Type' }}</label><app-select-dropdown [options]="movementTypeOptions" [value]="form.movementType" (valueChange)="form.movementType = $event" ariaLabel="Movement Type" /></div>
          </div>
          <div class="sr-form-grid-2">
            <div class="sr-field"><label class="sr-field-label">SKU</label><input class="sr-field-input" [(ngModel)]="form.skuCode" name="skuCode" required /></div>
            <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'คลัง' : 'Warehouse' }}</label><input class="sr-field-input" [(ngModel)]="form.warehouseCode" name="warehouseCode" required /></div>
          </div>
          <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'ชื่อสินค้า' : 'Item Name' }}</label><input class="sr-field-input" [(ngModel)]="form.itemName" name="itemName" required /></div>
          <div class="sr-form-grid-2">
            <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'จำนวน' : 'Qty' }}</label><input class="sr-field-input" type="number" [(ngModel)]="form.quantity" name="quantity" required /></div>
            <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'ต้นทุน/หน่วย' : 'Unit Cost' }}</label><input class="sr-field-input" type="number" [(ngModel)]="form.unitCost" name="unitCost" /></div>
          </div>
          <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'เอกสารอ้างอิง' : 'Ref Doc' }}</label><input class="sr-field-input" [(ngModel)]="form.referenceDoc" name="referenceDoc" placeholder="PO-2026-001" /></div>
          <div class="sr-form-actions">
            <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="drawerOpen.set(false)">{{ isThai() ? 'ยกเลิก' : 'Cancel' }}</button>
            <button type="submit" class="sr-btn sr-btn--primary sr-btn--sm" [disabled]="saving()">{{ isThai() ? 'บันทึก' : 'Save' }}</button>
          </div>
        </form>
      </app-slide-over-drawer>

      <app-modal-dialog [open]="deleteTarget() !== null" [title]="isThai() ? 'ยืนยันการยกเลิกรายการ' : 'Confirm Void Movement'" (close)="deleteTarget.set(null)">
        @if (deleteTarget(); as t) {
          <div class="sr-form-stack">
            <p class="sr-page-subtitle">{{ isThai() ? 'พิมพ์ "' + t.movementNumber + '" เพื่อยืนยัน' : 'Type "' + t.movementNumber + '" to confirm.' }}</p>
            <input class="sr-field-input" [(ngModel)]="deleteConfirmText" [placeholder]="t.movementNumber" />
            <div class="sr-form-actions">
              <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="deleteTarget.set(null)">{{ isThai() ? 'ยกเลิก' : 'Cancel' }}</button>
              <button type="button" class="sr-btn sr-btn--primary sr-btn--sm" [disabled]="deleteConfirmText.trim().toUpperCase() !== t.movementNumber || saving()" (click)="confirmDelete()">{{ isThai() ? 'ยืนยันยกเลิก' : 'Void' }}</button>
            </div>
          </div>
        }
      </app-modal-dialog>
    </section>
  `,
})
export class InventoryMovementsPageComponent implements OnInit {
  private readonly erp = inject(ErpApi);
  private readonly language = inject(LanguageService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly isThai = computed(() => this.language.language() === 'th');
  protected readonly movementTypeOptions: ComboOption[] = [
    { value: 'GR', label: 'GR (Receipt)' },
    { value: 'GI', label: 'GI (Issue)' },
    { value: 'PICKING', label: 'PICKING' },
    { value: 'TRANSFER', label: 'TRANSFER' },
  ];
  protected readonly typeFilterOptions = computed<ComboOption[]>(() => [
    { value: 'ALL', label: this.isThai() ? 'ทุกประเภท' : 'All Types' },
    { value: 'GR', label: 'GR' },
    { value: 'GI', label: 'GI' },
    { value: 'PICKING', label: 'PICKING' },
    { value: 'TRANSFER', label: 'TRANSFER' },
  ]);
  protected readonly loading = signal(false);
  protected readonly saving = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly toastMessage = signal<string | null>(null);
  protected readonly items = signal<ErpStockMovementDto[]>([]);
  protected readonly searchQuery = signal('');
  protected readonly filterType = signal('ALL');
  protected readonly drawerOpen = signal(false);
  protected readonly deleteTarget = signal<ErpStockMovementDto | null>(null);
  protected deleteConfirmText = '';

  protected form = { movementNumber: '', movementType: 'GR', skuCode: '', itemName: '', warehouseCode: 'WH-HQ', quantity: 1, unitCost: 0, referenceDoc: '' };

  protected readonly filtered = computed(() => {
    const q = this.searchQuery().trim().toLowerCase();
    const tp = this.filterType();
    return this.items().filter((m) => (tp === 'ALL' || m.movementType === tp) && (!q || m.movementNumber.toLowerCase().includes(q) || m.skuCode.toLowerCase().includes(q) || m.itemName.toLowerCase().includes(q)));
  });

  ngOnInit(): void { this.load(); }
  protected load(): void {
    this.loading.set(true); this.errorMessage.set(null);
    this.erp.getMovements().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (r) => { this.items.set(r); this.loading.set(false); },
      error: () => { this.errorMessage.set(this.isThai() ? 'โหลดข้อมูลไม่สำเร็จ' : 'Unable to load movements.'); this.loading.set(false); },
    });
  }
  protected openCreate(): void { this.form = { movementNumber: '', movementType: 'GR', skuCode: '', itemName: '', warehouseCode: 'WH-HQ', quantity: 1, unitCost: 0, referenceDoc: '' }; this.drawerOpen.set(true); }
  protected save(): void {
    this.saving.set(true);
    this.erp.createMovement({ ...this.form, quantity: Number(this.form.quantity), unitCost: Number(this.form.unitCost) }).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => { this.saving.set(false); this.drawerOpen.set(false); this.showToast(this.isThai() ? 'บันทึกแล้ว' : 'Recorded.'); this.load(); },
      error: () => { this.saving.set(false); this.errorMessage.set(this.isThai() ? 'บันทึกไม่สำเร็จ' : 'Failed to save.'); },
    });
  }
  protected promptDelete(m: ErpStockMovementDto): void { this.deleteConfirmText = ''; this.deleteTarget.set(m); }
  protected confirmDelete(): void {
    const t = this.deleteTarget(); if (!t) return;
    this.saving.set(true);
    this.erp.deleteMovement(t.id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => { this.saving.set(false); this.deleteTarget.set(null); this.showToast(this.isThai() ? 'ยกเลิกแล้ว' : 'Voided.'); this.load(); },
      error: () => { this.saving.set(false); this.errorMessage.set(this.isThai() ? 'ยกเลิกไม่สำเร็จ' : 'Failed to void.'); },
    });
  }
  protected exportCsv(): void {
    const lines = this.filtered().map((m) => [m.movementNumber, m.movementType, m.skuCode, m.itemName, m.warehouseCode, m.quantity, m.unitCost, m.referenceDoc, m.occurredAt].join(','));
    const blob = new Blob([['No,Type,SKU,Item,WH,Qty,UnitCost,Ref,OccurredAt', ...lines].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'inventory-movements.csv'; a.click(); URL.revokeObjectURL(a.href);
  }
  private showToast(m: string): void { this.toastMessage.set(m); setTimeout(() => this.toastMessage.set(null), 3000); }
  protected fmtMoney(v: number): string { return formatCurrencyThb(v); }
  protected fmtDate(v: string): string { return formatDateShort(v); }
}
