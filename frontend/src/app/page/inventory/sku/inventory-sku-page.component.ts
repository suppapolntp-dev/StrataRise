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
import { StatusIndicatorComponent } from '../../../component/status-indicator/status-indicator.component';
import { LanguageService } from '../../../core/i18n/language.service';
import { formatCurrencyThb, formatDateShort } from '../../../core/utils/core-format';
import { ErpInventoryItemDto } from '../../../types/erp/erp.types';

@Component({
  selector: 'app-inventory-sku-page',
  imports: [FormsModule, StatusIndicatorComponent, EmptyStateComponent, SlideOverDrawerComponent, ModalDialogComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="sr-page">
      <header class="sr-page-header">
        <div class="sr-page-heading">
          <h1 class="sr-page-title">{{ isThai() ? 'ทะเบียนสินค้า SKU & คลังสินค้า' : 'SKU Catalog & Stock Levels' }}</h1>
          <p class="sr-page-subtitle">{{ isThai() ? 'ติดตามยอดคงเหลือ จุดสั่งซื้อใหม่ (Reorder Point) ต้นทุน FIFO และวันหมดอายุ' : 'Monitor on-hand stock, reorder point alerts, FIFO unit cost, and FEFO expiry' }}</p>
        </div>
        <div class="sr-header-actions">
          <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" [disabled]="filtered().length === 0" (click)="exportCsv()">{{ isThai() ? 'ส่งออก CSV' : 'Export CSV' }}</button>
          <button type="button" class="sr-btn sr-btn--primary sr-btn--sm" (click)="openCreate()">{{ isThai() ? 'เพิ่ม SKU ใหม่' : 'Add SKU' }}</button>
        </div>
      </header>

      <div class="sr-kpi-band">
        <article class="sr-kpi-card"><div class="sr-kpi-card__body"><span class="sr-kpi-card__label">{{ isThai() ? 'จำนวน SKU' : 'Total SKUs' }}</span><span class="sr-kpi-card__value">{{ items().length }}</span></div></article>
        <article class="sr-kpi-card"><div class="sr-kpi-card__body"><span class="sr-kpi-card__label">{{ isThai() ? 'ต่ำกว่าจุดสั่งซื้อ' : 'Below ROP' }}</span><span class="sr-kpi-card__value">{{ lowStockCount() }}</span></div></article>
        <article class="sr-kpi-card"><div class="sr-kpi-card__body"><span class="sr-kpi-card__label">{{ isThai() ? 'มูลค่าคงคลัง (FIFO)' : 'FIFO Value' }}</span><span class="sr-kpi-card__value">฿{{ fmtMoney(totalValue()) }}</span></div></article>
      </div>

      <div class="sr-toolbar">
        <input type="search" class="sr-toolbar__search" [ngModel]="searchQuery()" (ngModelChange)="searchQuery.set($event)" [placeholder]="isThai() ? 'ค้นหารหัส SKU ชื่อสินค้า หรือคลัง...' : 'Search SKU, name, warehouse...'" />
        <div class="sr-toolbar__actions">
          <button type="button" class="sr-btn sr-btn--sm" [class.sr-btn--primary]="onlyLowStock()" [class.sr-btn--secondary]="!onlyLowStock()" (click)="onlyLowStock.set(!onlyLowStock())">{{ isThai() ? 'เฉพาะต่ำกว่า ROP' : 'Below ROP Only' }}</button>
        </div>
      </div>

      @if (toastMessage()) { <div class="sr-toast-inline" role="status">{{ toastMessage() }}</div> }

      @if (loading()) {
        <div class="sr-table-panel"><div class="sr-skeleton-stack"><div class="sr-skeleton-row"></div><div class="sr-skeleton-row"></div></div></div>
      } @else if (errorMessage()) {
        <div class="sr-error-banner" role="alert"><app-status-indicator tone="danger" [label]="isThai() ? 'โหลดข้อมูลไม่สำเร็จ' : 'Failed to load SKUs'" /><p class="sr-error-banner__detail">{{ errorMessage() }}</p><div><button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="load()">{{ isThai() ? 'ลองใหม่' : 'Retry' }}</button></div></div>
      } @else if (filtered().length === 0) {
        <div class="sr-table-panel"><app-empty-state [title]="isThai() ? 'ไม่พบ SKU' : 'No SKUs found'" [actionLabel]="isThai() ? 'เพิ่ม SKU' : 'Add SKU'" (action)="openCreate()" /></div>
      } @else {
        <div class="sr-table-panel">
          <div class="sr-table-scroll">
            <table class="sr-table">
              <thead><tr><th>SKU</th><th>{{ isThai() ? 'ชื่อสินค้า' : 'Name' }}</th><th>{{ isThai() ? 'คลัง / Bin' : 'WH / Bin' }}</th><th class="col-numeric">{{ isThai() ? 'คงเหลือ' : 'On Hand' }}</th><th class="col-numeric">ROP</th><th class="col-numeric">{{ isThai() ? 'ต้นทุน FIFO' : 'Unit Cost' }}</th><th class="col-numeric">{{ isThai() ? 'หมดอายุ' : 'Expiry' }}</th><th class="col-numeric">{{ isThai() ? 'จัดการ' : 'Actions' }}</th></tr></thead>
              <tbody>
                @for (s of filtered(); track s.id) {
                  <tr>
                    <td class="sr-mono-id">{{ s.skuCode }}</td>
                    <td class="sr-cell-strong">{{ s.name }}</td>
                    <td class="sr-mono-id">{{ s.warehouseCode }} / {{ s.binLocation }}</td>
                    <td class="col-numeric">
                      <div style="display: inline-flex; align-items: center; gap: 6px; justify-content: flex-end;">
                        <app-status-indicator [tone]="s.quantityOnHand <= s.reorderPoint ? 'danger' : 'success'" [label]="s.quantityOnHand + ' ' + s.unitOfMeasure" />
                      </div>
                    </td>
                    <td class="col-numeric">{{ s.reorderPoint }}</td>
                    <td class="col-numeric">฿{{ fmtMoney(s.unitCostFifo) }}</td>
                    <td class="col-numeric">{{ s.expiryDate ? fmtDate(s.expiryDate) : '—' }}</td>
                    <td class="col-numeric">
                      <div class="sr-row-actions">
                        <button type="button" class="sr-link-btn" (click)="openEdit(s)">{{ isThai() ? 'แก้ไข' : 'Edit' }}</button>
                        <button type="button" class="sr-link-btn sr-link-btn--danger" (click)="promptDelete(s)">{{ isThai() ? 'ลบ' : 'Delete' }}</button>
                      </div>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      }

      <app-slide-over-drawer [open]="drawerOpen()" [title]="editingItem() ? (isThai() ? 'แก้ไข SKU' : 'Edit SKU') : (isThai() ? 'เพิ่ม SKU ใหม่' : 'Add SKU')" (close)="drawerOpen.set(false)">
        <form class="sr-form-stack" (ngSubmit)="save()">
          @if (!editingItem()) { <div class="sr-field"><label class="sr-field-label">SKU Code</label><input class="sr-field-input" [(ngModel)]="form.skuCode" name="skuCode" required placeholder="SKU-1004" /></div> }
          <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'ชื่อสินค้า' : 'Name' }}</label><input class="sr-field-input" [(ngModel)]="form.name" name="name" required /></div>
          <div class="sr-form-grid-2">
            <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'คลัง' : 'Warehouse' }}</label><input class="sr-field-input" [(ngModel)]="form.warehouseCode" name="warehouseCode" required /></div>
            <div class="sr-field"><label class="sr-field-label">Bin</label><input class="sr-field-input" [(ngModel)]="form.binLocation" name="binLocation" required /></div>
          </div>
          <div class="sr-form-grid-2">
            <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'หน่วยนับ' : 'UoM' }}</label><input class="sr-field-input" [(ngModel)]="form.unitOfMeasure" name="unitOfMeasure" required /></div>
            <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'คงเหลือ' : 'On Hand' }}</label><input class="sr-field-input" type="number" [(ngModel)]="form.quantityOnHand" name="quantityOnHand" /></div>
          </div>
          <div class="sr-form-grid-2">
            <div class="sr-field"><label class="sr-field-label">Reorder Point</label><input class="sr-field-input" type="number" [(ngModel)]="form.reorderPoint" name="reorderPoint" /></div>
            <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'ต้นทุน FIFO' : 'Unit Cost' }}</label><input class="sr-field-input" type="number" [(ngModel)]="form.unitCostFifo" name="unitCostFifo" /></div>
          </div>
          <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'วันหมดอายุ (ถ้ามี)' : 'Expiry Date' }}</label><input class="sr-field-input" type="date" [(ngModel)]="form.expiryDate" name="expiryDate" /></div>
          <div class="sr-form-actions">
            <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="drawerOpen.set(false)">{{ isThai() ? 'ยกเลิก' : 'Cancel' }}</button>
            <button type="submit" class="sr-btn sr-btn--primary sr-btn--sm" [disabled]="saving()">{{ isThai() ? 'บันทึก' : 'Save' }}</button>
          </div>
        </form>
      </app-slide-over-drawer>

      <app-modal-dialog [open]="deleteTarget() !== null" [title]="isThai() ? 'ยืนยันการลบ SKU' : 'Confirm Delete SKU'" (close)="deleteTarget.set(null)">
        @if (deleteTarget(); as t) {
          <div class="sr-form-stack">
            <p class="sr-page-subtitle">{{ isThai() ? 'พิมพ์ "' + t.skuCode + '" เพื่อยืนยัน' : 'Type "' + t.skuCode + '" to confirm.' }}</p>
            <input class="sr-field-input" [(ngModel)]="deleteConfirmText" [placeholder]="t.skuCode" />
            <div class="sr-form-actions">
              <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="deleteTarget.set(null)">{{ isThai() ? 'ยกเลิก' : 'Cancel' }}</button>
              <button type="button" class="sr-btn sr-btn--primary sr-btn--sm" [disabled]="deleteConfirmText.trim().toUpperCase() !== t.skuCode || saving()" (click)="confirmDelete()">{{ isThai() ? 'ยืนยันลบ' : 'Delete' }}</button>
            </div>
          </div>
        }
      </app-modal-dialog>
    </section>
  `,
})
export class InventorySkuPageComponent implements OnInit {
  private readonly erp = inject(ErpApi);
  private readonly language = inject(LanguageService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly isThai = computed(() => this.language.language() === 'th');
  protected readonly loading = signal(false);
  protected readonly saving = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly toastMessage = signal<string | null>(null);
  protected readonly items = signal<ErpInventoryItemDto[]>([]);
  protected readonly searchQuery = signal('');
  protected readonly onlyLowStock = signal(false);
  protected readonly drawerOpen = signal(false);
  protected readonly editingItem = signal<ErpInventoryItemDto | null>(null);
  protected readonly deleteTarget = signal<ErpInventoryItemDto | null>(null);
  protected deleteConfirmText = '';

  protected form = { skuCode: '', name: '', warehouseCode: 'WH-HQ', binLocation: 'A-01', unitOfMeasure: 'PCS', quantityOnHand: 0, reorderPoint: 10, unitCostFifo: 0, expiryDate: '', isActive: true };

  protected readonly lowStockCount = computed(() => this.items().filter((s) => s.quantityOnHand <= s.reorderPoint).length);
  protected readonly totalValue = computed(() => this.items().reduce((sum, s) => sum + s.quantityOnHand * s.unitCostFifo, 0));
  protected readonly filtered = computed(() => {
    const q = this.searchQuery().trim().toLowerCase();
    const low = this.onlyLowStock();
    return this.items().filter((s) => (!low || s.quantityOnHand <= s.reorderPoint) && (!q || s.skuCode.toLowerCase().includes(q) || s.name.toLowerCase().includes(q) || s.warehouseCode.toLowerCase().includes(q)));
  });

  ngOnInit(): void { this.load(); }
  protected load(): void {
    this.loading.set(true); this.errorMessage.set(null);
    this.erp.getSkus().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (r) => { this.items.set(r); this.loading.set(false); },
      error: () => { this.errorMessage.set(this.isThai() ? 'โหลดข้อมูลคลังไม่สำเร็จ' : 'Unable to load SKUs.'); this.loading.set(false); },
    });
  }
  protected openCreate(): void { this.editingItem.set(null); this.form = { skuCode: '', name: '', warehouseCode: 'WH-HQ', binLocation: 'A-01', unitOfMeasure: 'PCS', quantityOnHand: 0, reorderPoint: 10, unitCostFifo: 0, expiryDate: '', isActive: true }; this.drawerOpen.set(true); }
  protected openEdit(s: ErpInventoryItemDto): void { this.editingItem.set(s); this.form = { skuCode: s.skuCode, name: s.name, warehouseCode: s.warehouseCode, binLocation: s.binLocation, unitOfMeasure: s.unitOfMeasure, quantityOnHand: s.quantityOnHand, reorderPoint: s.reorderPoint, unitCostFifo: s.unitCostFifo, expiryDate: s.expiryDate ?? '', isActive: s.isActive }; this.drawerOpen.set(true); }
  protected save(): void {
    this.saving.set(true);
    const e = this.editingItem();
    const payload = { name: this.form.name, warehouseCode: this.form.warehouseCode, binLocation: this.form.binLocation, unitOfMeasure: this.form.unitOfMeasure, quantityOnHand: Number(this.form.quantityOnHand), reorderPoint: Number(this.form.reorderPoint), unitCostFifo: Number(this.form.unitCostFifo), expiryDate: this.form.expiryDate || null, isActive: this.form.isActive };
    const req = e ? this.erp.updateSku(e.id, payload) : this.erp.createSku({ skuCode: this.form.skuCode, ...payload });
    req.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => { this.saving.set(false); this.drawerOpen.set(false); this.showToast(this.isThai() ? 'บันทึกแล้ว' : 'Saved.'); this.load(); },
      error: () => { this.saving.set(false); this.errorMessage.set(this.isThai() ? 'บันทึกไม่สำเร็จ' : 'Failed to save.'); },
    });
  }
  protected promptDelete(s: ErpInventoryItemDto): void { this.deleteConfirmText = ''; this.deleteTarget.set(s); }
  protected confirmDelete(): void {
    const t = this.deleteTarget(); if (!t) return;
    this.saving.set(true);
    this.erp.deleteSku(t.id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => { this.saving.set(false); this.deleteTarget.set(null); this.showToast(this.isThai() ? 'ลบแล้ว' : 'Deleted.'); this.load(); },
      error: () => { this.saving.set(false); this.errorMessage.set(this.isThai() ? 'ลบไม่สำเร็จ' : 'Failed to delete.'); },
    });
  }
  protected exportCsv(): void {
    const lines = this.filtered().map((s) => [s.skuCode, s.name, s.warehouseCode, s.binLocation, s.quantityOnHand, s.reorderPoint, s.unitCostFifo, s.expiryDate ?? ''].map((x) => `"${String(x).replaceAll('"', '""')}"`).join(','));
    const blob = new Blob([['SKU,Name,Warehouse,Bin,OnHand,ROP,UnitCostFIFO,Expiry', ...lines].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'inventory-skus.csv'; a.click(); URL.revokeObjectURL(a.href);
  }
  private showToast(m: string): void { this.toastMessage.set(m); setTimeout(() => this.toastMessage.set(null), 3000); }
  protected fmtMoney(v: number): string { return formatCurrencyThb(v); }
  protected fmtDate(v: string): string { return formatDateShort(v); }
}
