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
import { formatDateShort, statusToneOf } from '../../../core/utils/core-format';
import { ErpCycleCountDto } from '../../../types/erp/erp.types';

@Component({
  selector: 'app-inventory-counts-page',
  imports: [FormsModule, StatusIndicatorComponent, EmptyStateComponent, SlideOverDrawerComponent, ModalDialogComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="sr-page">
      <header class="sr-page-header">
        <div class="sr-page-heading">
          <h1 class="sr-page-title">{{ isThai() ? 'ตรวจนับสต็อก (Blind Cycle Count)' : 'Blind Cycle Count' }}</h1>
          <p class="sr-page-subtitle">{{ isThai() ? 'สลับโหมดปิดยอดระบบเพื่อตรวจนับแบบ Blind และตรวจผลต่างก่อนยืนยัน' : 'Toggle blind mode to mask system quantities during counting and reconcile variances' }}</p>
        </div>
        <div class="sr-header-actions">
          <button type="button" class="sr-btn sr-btn--sm" [class.sr-btn--primary]="blindMode()" [class.sr-btn--secondary]="!blindMode()" (click)="blindMode.set(!blindMode())">{{ blindMode() ? (isThai() ? 'ปิดโหมด Blind' : 'Show System Qty') : (isThai() ? 'เปิดโหมด Blind' : 'Blind Mode') }}</button>
          <button type="button" class="sr-btn sr-btn--primary sr-btn--sm" (click)="openCreate()">{{ isThai() ? 'สร้างใบนับ' : 'New Count' }}</button>
        </div>
      </header>

      <div class="sr-toolbar">
        <input type="search" class="sr-toolbar__search" [ngModel]="searchQuery()" (ngModelChange)="searchQuery.set($event)" [placeholder]="isThai() ? 'ค้นหาเลขที่ใบนับ SKU หรือคลัง...' : 'Search count no., SKU, warehouse...'" />
      </div>

      @if (toastMessage()) { <div class="sr-toast-inline" role="status">{{ toastMessage() }}</div> }

      @if (loading()) {
        <div class="sr-table-panel"><div class="sr-skeleton-stack"><div class="sr-skeleton-row"></div><div class="sr-skeleton-row"></div></div></div>
      } @else if (errorMessage()) {
        <div class="sr-error-banner" role="alert"><app-status-indicator tone="danger" [label]="isThai() ? 'โหลดข้อมูลไม่สำเร็จ' : 'Failed to load cycle counts'" /><p class="sr-error-banner__detail">{{ errorMessage() }}</p><div><button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="load()">{{ isThai() ? 'ลองใหม่' : 'Retry' }}</button></div></div>
      } @else if (filtered().length === 0) {
        <div class="sr-table-panel"><app-empty-state [title]="isThai() ? 'ยังไม่มีใบนับสต็อก' : 'No cycle counts'" [actionLabel]="isThai() ? 'สร้างใบนับ' : 'New Count'" (action)="openCreate()" /></div>
      } @else {
        <div class="sr-table-panel">
          <div class="sr-table-scroll">
            <table class="sr-table">
              <thead><tr><th>{{ isThai() ? 'เลขที่ใบนับ' : 'Count No.' }}</th><th>{{ isThai() ? 'คลัง' : 'WH' }}</th><th>SKU</th><th class="col-numeric">{{ isThai() ? 'ยอดระบบ' : 'System Qty' }}</th><th class="col-numeric">{{ isThai() ? 'นับจริง' : 'Counted Qty' }}</th><th class="col-numeric">{{ isThai() ? 'ผลต่าง' : 'Variance' }}</th><th class="col-numeric">{{ isThai() ? 'วันที่' : 'Date' }}</th><th>{{ isThai() ? 'สถานะ' : 'Status' }}</th><th class="col-numeric">{{ isThai() ? 'จัดการ' : 'Actions' }}</th></tr></thead>
              <tbody>
                @for (c of filtered(); track c.id) {
                  <tr>
                    <td class="sr-mono-id">{{ c.countNumber }}</td>
                    <td class="sr-mono-id">{{ c.warehouseCode }}</td>
                    <td class="sr-mono-id">{{ c.skuCode }}</td>
                    <td class="col-numeric">{{ blindMode() ? '—' : c.systemQuantity }}</td>
                    <td class="col-numeric">{{ c.countedQuantity }}</td>
                    <td class="col-numeric" [class.sr-cell-strong]="!blindMode() && c.variance !== 0">{{ blindMode() ? '—' : (c.variance > 0 ? '+' + c.variance : c.variance) }}</td>
                    <td class="col-numeric">{{ fmtDate(c.countDate) }}</td>
                    <td><app-status-indicator [tone]="toneOf(c.status)" [label]="c.status" /></td>
                    <td class="col-numeric">
                      <div class="sr-row-actions">
                        <button type="button" class="sr-link-btn" (click)="openEdit(c)">{{ isThai() ? 'แก้ไข' : 'Edit' }}</button>
                        @if (c.status !== 'VERIFIED') { <button type="button" class="sr-link-btn" (click)="verify(c)">{{ isThai() ? 'ยืนยันยอด' : 'Verify' }}</button> }
                        <button type="button" class="sr-link-btn sr-link-btn--danger" (click)="promptDelete(c)">{{ isThai() ? 'ลบ' : 'Delete' }}</button>
                      </div>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      }

      <app-slide-over-drawer [open]="drawerOpen()" [title]="editingItem() ? (isThai() ? 'แก้ไขใบนับสต็อก' : 'Edit Cycle Count') : (isThai() ? 'สร้างใบนับสต็อก' : 'New Cycle Count')" (close)="drawerOpen.set(false)">
        <form class="sr-form-stack" (ngSubmit)="save()">
          @if (!editingItem()) { <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'เลขที่ใบนับ' : 'Count No.' }}</label><input class="sr-field-input" [(ngModel)]="form.countNumber" name="countNumber" required placeholder="CC-2026-003" /></div> }
          <div class="sr-form-grid-2">
            <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'คลัง' : 'Warehouse' }}</label><input class="sr-field-input" [(ngModel)]="form.warehouseCode" name="warehouseCode" required /></div>
            <div class="sr-field"><label class="sr-field-label">SKU</label><input class="sr-field-input" [(ngModel)]="form.skuCode" name="skuCode" required /></div>
          </div>
          <div class="sr-form-grid-2">
            <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'ยอดระบบ' : 'System Qty' }}</label><input class="sr-field-input" type="number" [(ngModel)]="form.systemQuantity" name="systemQuantity" /></div>
            <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'ยอดนับจริง' : 'Counted Qty' }}</label><input class="sr-field-input" type="number" [(ngModel)]="form.countedQuantity" name="countedQuantity" /></div>
          </div>
          <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'วันที่นับ' : 'Count Date' }}</label><input class="sr-field-input" type="date" [(ngModel)]="form.countDate" name="countDate" required /></div>
          <div class="sr-form-actions">
            <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="drawerOpen.set(false)">{{ isThai() ? 'ยกเลิก' : 'Cancel' }}</button>
            <button type="submit" class="sr-btn sr-btn--primary sr-btn--sm" [disabled]="saving()">{{ isThai() ? 'บันทึก' : 'Save' }}</button>
          </div>
        </form>
      </app-slide-over-drawer>

      <app-modal-dialog [open]="deleteTarget() !== null" [title]="isThai() ? 'ยืนยันการลบ' : 'Confirm Delete'" (close)="deleteTarget.set(null)">
        @if (deleteTarget(); as t) {
          <div class="sr-form-stack">
            <p class="sr-page-subtitle">{{ isThai() ? 'พิมพ์ "' + t.countNumber + '" เพื่อยืนยัน' : 'Type "' + t.countNumber + '" to confirm.' }}</p>
            <input class="sr-field-input" [(ngModel)]="deleteConfirmText" [placeholder]="t.countNumber" />
            <div class="sr-form-actions">
              <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="deleteTarget.set(null)">{{ isThai() ? 'ยกเลิก' : 'Cancel' }}</button>
              <button type="button" class="sr-btn sr-btn--primary sr-btn--sm" [disabled]="deleteConfirmText.trim().toUpperCase() !== t.countNumber || saving()" (click)="confirmDelete()">{{ isThai() ? 'ยืนยันลบ' : 'Delete' }}</button>
            </div>
          </div>
        }
      </app-modal-dialog>
    </section>
  `,
})
export class InventoryCountsPageComponent implements OnInit {
  private readonly erp = inject(ErpApi);
  private readonly language = inject(LanguageService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly isThai = computed(() => this.language.language() === 'th');
  protected readonly blindMode = signal(false);
  protected readonly loading = signal(false);
  protected readonly saving = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly toastMessage = signal<string | null>(null);
  protected readonly items = signal<ErpCycleCountDto[]>([]);
  protected readonly searchQuery = signal('');
  protected readonly drawerOpen = signal(false);
  protected readonly editingItem = signal<ErpCycleCountDto | null>(null);
  protected readonly deleteTarget = signal<ErpCycleCountDto | null>(null);
  protected deleteConfirmText = '';

  protected form = { countNumber: '', warehouseCode: 'WH-HQ', skuCode: '', systemQuantity: 0, countedQuantity: 0, countDate: new Date().toISOString().slice(0, 10), status: 'PENDING' };

  protected readonly filtered = computed(() => {
    const q = this.searchQuery().trim().toLowerCase();
    return !q ? this.items() : this.items().filter((c) => c.countNumber.toLowerCase().includes(q) || c.skuCode.toLowerCase().includes(q) || c.warehouseCode.toLowerCase().includes(q));
  });

  ngOnInit(): void { this.load(); }
  protected load(): void {
    this.loading.set(true); this.errorMessage.set(null);
    this.erp.getCycleCounts().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (r) => { this.items.set(r); this.loading.set(false); },
      error: () => { this.errorMessage.set(this.isThai() ? 'โหลดข้อมูลไม่สำเร็จ' : 'Unable to load cycle counts.'); this.loading.set(false); },
    });
  }
  protected openCreate(): void { this.editingItem.set(null); this.form = { countNumber: '', warehouseCode: 'WH-HQ', skuCode: '', systemQuantity: 0, countedQuantity: 0, countDate: new Date().toISOString().slice(0, 10), status: 'PENDING' }; this.drawerOpen.set(true); }
  protected openEdit(c: ErpCycleCountDto): void { this.editingItem.set(c); this.form = { countNumber: c.countNumber, warehouseCode: c.warehouseCode, skuCode: c.skuCode, systemQuantity: c.systemQuantity, countedQuantity: c.countedQuantity, countDate: c.countDate, status: c.status }; this.drawerOpen.set(true); }
  protected save(): void {
    this.saving.set(true);
    const e = this.editingItem();
    const req = e
      ? this.erp.updateCycleCount(e.id, { warehouseCode: this.form.warehouseCode, skuCode: this.form.skuCode, systemQuantity: Number(this.form.systemQuantity), countedQuantity: Number(this.form.countedQuantity), countDate: this.form.countDate, status: this.form.status })
      : this.erp.createCycleCount({ countNumber: this.form.countNumber, warehouseCode: this.form.warehouseCode, skuCode: this.form.skuCode, systemQuantity: Number(this.form.systemQuantity), countedQuantity: Number(this.form.countedQuantity), countDate: this.form.countDate });
    req.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => { this.saving.set(false); this.drawerOpen.set(false); this.showToast(this.isThai() ? 'บันทึกแล้ว' : 'Saved.'); this.load(); },
      error: () => { this.saving.set(false); this.errorMessage.set(this.isThai() ? 'บันทึกไม่สำเร็จ' : 'Failed to save.'); },
    });
  }
  protected verify(c: ErpCycleCountDto): void {
    this.erp.verifyCycleCount(c.id, c.countedQuantity).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => { this.showToast(this.isThai() ? 'ยืนยันยอดนับแล้ว' : 'Count verified.'); this.load(); },
      error: () => this.errorMessage.set(this.isThai() ? 'ยืนยันไม่สำเร็จ' : 'Failed to verify.'),
    });
  }
  protected promptDelete(c: ErpCycleCountDto): void { this.deleteConfirmText = ''; this.deleteTarget.set(c); }
  protected confirmDelete(): void {
    const t = this.deleteTarget(); if (!t) return;
    this.saving.set(true);
    this.erp.deleteCycleCount(t.id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => { this.saving.set(false); this.deleteTarget.set(null); this.showToast(this.isThai() ? 'ลบแล้ว' : 'Deleted.'); this.load(); },
      error: () => { this.saving.set(false); this.errorMessage.set(this.isThai() ? 'ลบไม่สำเร็จ' : 'Failed to delete.'); },
    });
  }
  private showToast(m: string): void { this.toastMessage.set(m); setTimeout(() => this.toastMessage.set(null), 3000); }
  protected fmtDate(v: string): string { return formatDateShort(v); }
  protected toneOf(s: string) { return statusToneOf(s); }
}
