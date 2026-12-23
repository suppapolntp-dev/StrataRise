import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { OpsApi } from '../../../api/ops.api';
import { SlideOverDrawerComponent } from '../../../component/drawer/slide-over-drawer.component';
import { EmptyStateComponent } from '../../../component/empty-state/empty-state.component';
import { ModalDialogComponent } from '../../../component/modal-dialog/modal-dialog.component';
import { ComboOption, SelectDropdownComponent } from '../../../component/select-dropdown/select-dropdown.component';
import { StatusIndicatorComponent } from '../../../component/status-indicator/status-indicator.component';
import { LanguageService } from '../../../core/i18n/language.service';
import { formatDateShort, statusToneOf } from '../../../core/utils/core-format';
import { OpsWorkOrderDto } from '../../../types/ops/ops.types';

@Component({
  selector: 'app-production-work-orders-page',
  imports: [FormsModule, StatusIndicatorComponent, EmptyStateComponent, SlideOverDrawerComponent, ModalDialogComponent, SelectDropdownComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="sr-page">
      <header class="sr-page-header">
        <div class="sr-page-heading"><h1 class="sr-page-title">{{ isThai() ? 'ใบสั่งผลิต (Work Orders) & ของเสีย (Scrap)' : 'Work Orders & Scrap/Yield' }}</h1><p class="sr-page-subtitle">{{ isThai() ? 'ติดตามยอดผลิตเสร็จ ของเสีย และอัตรา Yield %' : 'Track work order execution, completed output, scrap, and yield %' }}</p></div>
        <div class="sr-header-actions"><button type="button" class="sr-btn sr-btn--primary sr-btn--sm" (click)="openCreate()">{{ isThai() ? 'เปิดใบสั่งผลิต' : 'New Work Order' }}</button></div>
      </header>
      <div class="sr-toolbar"><input type="search" class="sr-toolbar__search" [ngModel]="searchQuery()" (ngModelChange)="searchQuery.set($event)" [placeholder]="isThai() ? 'ค้นหาเลขที่ WO หรือสินค้า...' : 'Search WO, product...'" /></div>
      @if (toast()) { <div class="sr-toast-inline" role="status">{{ toast() }}</div> }
      @if (loading()) { <div class="sr-table-panel"><div class="sr-skeleton-stack"><div class="sr-skeleton-row"></div></div></div> }
      @else if (error()) { <div class="sr-error-banner" role="alert"><app-status-indicator tone="danger" [label]="'Load failed'" /><p class="sr-error-banner__detail">{{ error() }}</p><button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="load()">Retry</button></div> }
      @else if (filtered().length === 0) { <div class="sr-table-panel"><app-empty-state [title]="isThai() ? 'ไม่มีใบสั่งผลิต' : 'No work orders'" [actionLabel]="isThai() ? 'เปิดใบสั่งผลิต' : 'New Work Order'" (action)="openCreate()" /></div> }
      @else {
        <div class="sr-table-panel"><div class="sr-table-scroll"><table class="sr-table">
          <thead><tr><th>WO</th><th>{{ isThai() ? 'สินค้า' : 'Product' }}</th><th class="col-numeric">Planned</th><th class="col-numeric">Done</th><th class="col-numeric">Scrap</th><th class="col-numeric">Yield %</th><th class="col-numeric">Date</th><th>Status</th><th class="col-numeric">Actions</th></tr></thead>
          <tbody>
            @for (w of filtered(); track w.id) {
              <tr><td class="sr-mono-id">{{ w.orderNumber }}</td><td class="sr-cell-strong">{{ w.productName }}</td><td class="col-numeric">{{ w.plannedQty }}</td><td class="col-numeric">{{ w.completedQty }}</td><td class="col-numeric">{{ w.scrapQty }}</td><td class="col-numeric">{{ yieldPct(w) }}%</td><td class="col-numeric">{{ fmtDate(w.scheduledDate) }}</td><td><app-status-indicator [tone]="toneOf(w.status)" [label]="w.status" /></td><td class="col-numeric"><div class="sr-row-actions"><button type="button" class="sr-link-btn" (click)="openEdit(w)">Edit</button><button type="button" class="sr-link-btn sr-link-btn--danger" (click)="promptDelete(w)">Delete</button></div></td></tr>
            }
          </tbody>
        </table></div></div>
      }
      <app-slide-over-drawer [open]="drawer()" [title]="editing() ? 'Edit Work Order' : 'New Work Order'" (close)="drawer.set(false)">
        <form class="sr-form-stack" (ngSubmit)="save()">
          @if (!editing()) { <div class="sr-field"><label class="sr-field-label">WO No.</label><input class="sr-field-input" [(ngModel)]="form.orderNumber" name="orderNumber" required placeholder="WO-2026-003" /></div> }
          <div class="sr-field"><label class="sr-field-label">Product</label><input class="sr-field-input" [(ngModel)]="form.productName" name="productName" required /></div>
          <div class="sr-form-grid-2"><div class="sr-field"><label class="sr-field-label">Planned Qty</label><input class="sr-field-input" type="number" [(ngModel)]="form.plannedQty" name="plannedQty" /></div><div class="sr-field"><label class="sr-field-label">Scheduled Date</label><input class="sr-field-input" type="date" [(ngModel)]="form.scheduledDate" name="scheduledDate" required /></div></div>
          @if (editing()) {
            <div class="sr-form-grid-2"><div class="sr-field"><label class="sr-field-label">Completed Qty</label><input class="sr-field-input" type="number" [(ngModel)]="form.completedQty" name="completedQty" /></div><div class="sr-field"><label class="sr-field-label">Scrap Qty</label><input class="sr-field-input" type="number" [(ngModel)]="form.scrapQty" name="scrapQty" /></div></div>
            <div class="sr-field"><label class="sr-field-label">Status</label><app-select-dropdown [options]="statusOptions" [value]="form.status" (valueChange)="form.status = $event" ariaLabel="Status" /></div>
          }
          <div class="sr-form-actions"><button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="drawer.set(false)">Cancel</button><button type="submit" class="sr-btn sr-btn--primary sr-btn--sm" [disabled]="saving()">Save</button></div>
        </form>
      </app-slide-over-drawer>
      <app-modal-dialog [open]="del() !== null" [title]="'Confirm Delete'" (close)="del.set(null)">
        @if (del(); as t) { <div class="sr-form-stack"><p class="sr-page-subtitle">Type "{{ t.orderNumber }}" to confirm.</p><input class="sr-field-input" [(ngModel)]="delText" [placeholder]="t.orderNumber" /><div class="sr-form-actions"><button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="del.set(null)">Cancel</button><button type="button" class="sr-btn sr-btn--primary sr-btn--sm" [disabled]="delText.trim().toUpperCase() !== t.orderNumber || saving()" (click)="confirmDelete()">Delete</button></div></div> }
      </app-modal-dialog>
    </section>
  `,
})
export class ProductionWorkOrdersPageComponent implements OnInit {
  private readonly ops = inject(OpsApi); private readonly language = inject(LanguageService); private readonly destroyRef = inject(DestroyRef);
  protected readonly isThai = computed(() => this.language.language() === 'th');
  protected readonly statusOptions: ComboOption[] = [
    { value: 'PLANNED', label: 'PLANNED' },
    { value: 'IN_PROGRESS', label: 'IN_PROGRESS' },
    { value: 'COMPLETED', label: 'COMPLETED' },
  ];
  protected readonly items = signal<OpsWorkOrderDto[]>([]); protected readonly loading = signal(false); protected readonly saving = signal(false);
  protected readonly error = signal<string | null>(null); protected readonly toast = signal<string | null>(null);
  protected readonly searchQuery = signal(''); protected readonly drawer = signal(false); protected readonly editing = signal<OpsWorkOrderDto | null>(null); protected readonly del = signal<OpsWorkOrderDto | null>(null); protected delText = '';
  protected form = { orderNumber: '', orderType: 'WORK_ORDER', productName: '', plannedQty: 50, completedQty: 0, scrapQty: 0, scheduledDate: new Date().toISOString().slice(0, 10), status: 'PLANNED' };
  protected readonly filtered = computed(() => { const q = this.searchQuery().trim().toLowerCase(); return this.items().filter((w) => !q || w.orderNumber.toLowerCase().includes(q) || w.productName.toLowerCase().includes(q)); });
  ngOnInit(): void { this.load(); }
  protected load(): void { this.loading.set(true); this.error.set(null); this.ops.getWorkOrders('WORK_ORDER').pipe(takeUntilDestroyed(this.destroyRef)).subscribe({ next: (r) => { this.items.set(r); this.loading.set(false); }, error: () => { this.error.set('Unable to load work orders.'); this.loading.set(false); } }); }
  protected yieldPct(w: OpsWorkOrderDto): string { const total = w.completedQty + w.scrapQty; return total <= 0 ? '0.0' : ((w.completedQty / total) * 100).toFixed(1); }
  protected openCreate(): void { this.editing.set(null); this.form = { orderNumber: '', orderType: 'WORK_ORDER', productName: '', plannedQty: 50, completedQty: 0, scrapQty: 0, scheduledDate: new Date().toISOString().slice(0, 10), status: 'PLANNED' }; this.drawer.set(true); }
  protected openEdit(w: OpsWorkOrderDto): void { this.editing.set(w); this.form = { orderNumber: w.orderNumber, orderType: w.orderType, productName: w.productName, plannedQty: w.plannedQty, completedQty: w.completedQty, scrapQty: w.scrapQty, scheduledDate: w.scheduledDate, status: w.status }; this.drawer.set(true); }
  protected save(): void {
    this.saving.set(true); const e = this.editing();
    const req = e ? this.ops.updateWorkOrder(e.id, { orderType: this.form.orderType, productName: this.form.productName, plannedQty: Number(this.form.plannedQty), completedQty: Number(this.form.completedQty), scrapQty: Number(this.form.scrapQty), scheduledDate: this.form.scheduledDate, status: this.form.status }) : this.ops.createWorkOrder({ orderNumber: this.form.orderNumber, orderType: 'WORK_ORDER', productName: this.form.productName, plannedQty: Number(this.form.plannedQty), scheduledDate: this.form.scheduledDate });
    req.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({ next: () => { this.saving.set(false); this.drawer.set(false); this.showToast('Saved.'); this.load(); }, error: () => { this.saving.set(false); this.error.set('Save failed.'); } });
  }
  protected promptDelete(w: OpsWorkOrderDto): void { this.delText = ''; this.del.set(w); }
  protected confirmDelete(): void { const t = this.del(); if (!t) return; this.saving.set(true); this.ops.deleteWorkOrder(t.id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({ next: () => { this.saving.set(false); this.del.set(null); this.showToast('Deleted.'); this.load(); }, error: () => { this.saving.set(false); this.error.set('Delete failed.'); } }); }
  private showToast(m: string): void { this.toast.set(m); setTimeout(() => this.toast.set(null), 2500); }
  protected fmtDate(v: string): string { return formatDateShort(v); }
  protected toneOf(s: string) { return statusToneOf(s); }
}
