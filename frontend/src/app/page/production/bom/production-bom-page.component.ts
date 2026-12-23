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
import { formatCurrencyThb, statusToneOf } from '../../../core/utils/core-format';
import { OpsBomRoutingDto } from '../../../types/ops/ops.types';

@Component({
  selector: 'app-production-bom-page',
  imports: [FormsModule, StatusIndicatorComponent, EmptyStateComponent, SlideOverDrawerComponent, ModalDialogComponent, SelectDropdownComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="sr-page">
      <header class="sr-page-header">
        <div class="sr-page-heading"><h1 class="sr-page-title">{{ isThai() ? 'สูตรการผลิต (BOM) & Routing' : 'BOM & Work Center Routing' }}</h1><p class="sr-page-subtitle">{{ isThai() ? 'จัดการสูตรการผลิต เวอร์ชัน ECO และต้นทุนมาตรฐาน' : 'Manage multi-version BOM recipes, work centers, and standard cost' }}</p></div>
        <div class="sr-header-actions"><button type="button" class="sr-btn sr-btn--primary sr-btn--sm" (click)="openCreate()">{{ isThai() ? 'เพิ่ม BOM' : 'New BOM' }}</button></div>
      </header>
      <div class="sr-toolbar"><input type="search" class="sr-toolbar__search" [ngModel]="searchQuery()" (ngModelChange)="searchQuery.set($event)" [placeholder]="isThai() ? 'ค้นหารหัส BOM ชื่อสินค้า...' : 'Search BOM code, product...'" /></div>
      @if (toast()) { <div class="sr-toast-inline" role="status">{{ toast() }}</div> }
      @if (loading()) { <div class="sr-table-panel"><div class="sr-skeleton-stack"><div class="sr-skeleton-row"></div><div class="sr-skeleton-row"></div></div></div> }
      @else if (error()) { <div class="sr-error-banner" role="alert"><app-status-indicator tone="danger" [label]="'Load failed'" /><p class="sr-error-banner__detail">{{ error() }}</p><button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="load()">Retry</button></div> }
      @else if (filtered().length === 0) { <div class="sr-table-panel"><app-empty-state [title]="isThai() ? 'ไม่มีสูตร BOM' : 'No BOM records'" [actionLabel]="isThai() ? 'เพิ่ม BOM' : 'New BOM'" (action)="openCreate()" /></div> }
      @else {
        <div class="sr-table-panel"><div class="sr-table-scroll"><table class="sr-table">
          <thead><tr><th>BOM</th><th>{{ isThai() ? 'สินค้า' : 'Product' }}</th><th>Ver</th><th>Work Center</th><th>{{ isThai() ? 'วัตถุดิบ' : 'Components' }}</th><th class="col-numeric">{{ isThai() ? 'ต้นทุนมาตรฐาน' : 'Std Cost' }}</th><th>Status</th><th class="col-numeric">{{ isThai() ? 'จัดการ' : 'Actions' }}</th></tr></thead>
          <tbody>
            @for (b of filtered(); track b.id) {
              <tr><td class="sr-mono-id">{{ b.bomCode }}</td><td class="sr-cell-strong">{{ b.productName }}</td><td class="sr-mono-id">{{ b.versionCode }}</td><td>{{ b.workCenter }}</td><td class="sr-cell-wrap">{{ b.componentsSummary }}</td><td class="col-numeric">฿{{ fmtMoney(b.standardCost) }}</td><td><app-status-indicator [tone]="toneOf(b.status)" [label]="b.status" /></td><td class="col-numeric"><div class="sr-row-actions"><button type="button" class="sr-link-btn" (click)="openEdit(b)">Edit</button><button type="button" class="sr-link-btn sr-link-btn--danger" (click)="promptDelete(b)">Delete</button></div></td></tr>
            }
          </tbody>
        </table></div></div>
      }
      <app-slide-over-drawer [open]="drawer()" [title]="editing() ? 'Edit BOM' : 'New BOM'" (close)="drawer.set(false)">
        <form class="sr-form-stack" (ngSubmit)="save()">
          @if (!editing()) { <div class="sr-field"><label class="sr-field-label">BOM Code</label><input class="sr-field-input" [(ngModel)]="form.bomCode" name="bomCode" required placeholder="BOM-002" /></div> }
          <div class="sr-field"><label class="sr-field-label">Product Name</label><input class="sr-field-input" [(ngModel)]="form.productName" name="productName" required /></div>
          <div class="sr-form-grid-2"><div class="sr-field"><label class="sr-field-label">Version</label><input class="sr-field-input" [(ngModel)]="form.versionCode" name="versionCode" required /></div><div class="sr-field"><label class="sr-field-label">Work Center</label><input class="sr-field-input" [(ngModel)]="form.workCenter" name="workCenter" required /></div></div>
          <div class="sr-field"><label class="sr-field-label">Components</label><textarea class="sr-field-textarea" rows="3" [(ngModel)]="form.componentsSummary" name="componentsSummary"></textarea></div>
          <div class="sr-form-grid-2"><div class="sr-field"><label class="sr-field-label">Std Cost</label><input class="sr-field-input" type="number" [(ngModel)]="form.standardCost" name="standardCost" /></div>@if (editing()) { <div class="sr-field"><label class="sr-field-label">Status</label><app-select-dropdown [options]="statusOptions" [value]="form.status" (valueChange)="form.status = $event" ariaLabel="Status" /></div> }</div>
          <div class="sr-form-actions"><button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="drawer.set(false)">Cancel</button><button type="submit" class="sr-btn sr-btn--primary sr-btn--sm" [disabled]="saving()">Save</button></div>
        </form>
      </app-slide-over-drawer>
      <app-modal-dialog [open]="del() !== null" [title]="'Confirm Delete'" (close)="del.set(null)">
        @if (del(); as t) { <div class="sr-form-stack"><p class="sr-page-subtitle">Type "{{ t.bomCode }}" to confirm.</p><input class="sr-field-input" [(ngModel)]="delText" [placeholder]="t.bomCode" /><div class="sr-form-actions"><button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="del.set(null)">Cancel</button><button type="button" class="sr-btn sr-btn--primary sr-btn--sm" [disabled]="delText.trim().toUpperCase() !== t.bomCode || saving()" (click)="confirmDelete()">Delete</button></div></div> }
      </app-modal-dialog>
    </section>
  `,
})
export class ProductionBomPageComponent implements OnInit {
  private readonly ops = inject(OpsApi); private readonly language = inject(LanguageService); private readonly destroyRef = inject(DestroyRef);
  protected readonly isThai = computed(() => this.language.language() === 'th');
  protected readonly statusOptions: ComboOption[] = [
    { value: 'ACTIVE', label: 'ACTIVE' },
    { value: 'DRAFT', label: 'DRAFT' },
    { value: 'ARCHIVED', label: 'ARCHIVED' },
  ];
  protected readonly items = signal<OpsBomRoutingDto[]>([]); protected readonly loading = signal(false); protected readonly saving = signal(false);
  protected readonly error = signal<string | null>(null); protected readonly toast = signal<string | null>(null);
  protected readonly searchQuery = signal(''); protected readonly drawer = signal(false); protected readonly editing = signal<OpsBomRoutingDto | null>(null); protected readonly del = signal<OpsBomRoutingDto | null>(null); protected delText = '';
  protected form = { bomCode: '', productName: '', versionCode: 'v1.0', workCenter: 'WC-ASSY', componentsSummary: '', standardCost: 0, status: 'ACTIVE' };
  protected readonly filtered = computed(() => { const q = this.searchQuery().trim().toLowerCase(); return this.items().filter((b) => !q || b.bomCode.toLowerCase().includes(q) || b.productName.toLowerCase().includes(q)); });
  ngOnInit(): void { this.load(); }
  protected load(): void { this.loading.set(true); this.error.set(null); this.ops.getBoms().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({ next: (r) => { this.items.set(r); this.loading.set(false); }, error: () => { this.error.set('Unable to load BOMs.'); this.loading.set(false); } }); }
  protected openCreate(): void { this.editing.set(null); this.form = { bomCode: '', productName: '', versionCode: 'v1.0', workCenter: 'WC-ASSY', componentsSummary: '', standardCost: 0, status: 'ACTIVE' }; this.drawer.set(true); }
  protected openEdit(b: OpsBomRoutingDto): void { this.editing.set(b); this.form = { bomCode: b.bomCode, productName: b.productName, versionCode: b.versionCode, workCenter: b.workCenter, componentsSummary: b.componentsSummary, standardCost: b.standardCost, status: b.status }; this.drawer.set(true); }
  protected save(): void {
    this.saving.set(true); const e = this.editing();
    const req = e ? this.ops.updateBom(e.id, { productName: this.form.productName, versionCode: this.form.versionCode, workCenter: this.form.workCenter, componentsSummary: this.form.componentsSummary, standardCost: Number(this.form.standardCost), status: this.form.status }) : this.ops.createBom({ ...this.form, standardCost: Number(this.form.standardCost) });
    req.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({ next: () => { this.saving.set(false); this.drawer.set(false); this.showToast('Saved.'); this.load(); }, error: () => { this.saving.set(false); this.error.set('Save failed.'); } });
  }
  protected promptDelete(b: OpsBomRoutingDto): void { this.delText = ''; this.del.set(b); }
  protected confirmDelete(): void { const t = this.del(); if (!t) return; this.saving.set(true); this.ops.deleteBom(t.id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({ next: () => { this.saving.set(false); this.del.set(null); this.showToast('Deleted.'); this.load(); }, error: () => { this.saving.set(false); this.error.set('Delete failed.'); } }); }
  private showToast(m: string): void { this.toast.set(m); setTimeout(() => this.toast.set(null), 2500); }
  protected fmtMoney(v: number): string { return formatCurrencyThb(v); }
  protected toneOf(s: string) { return statusToneOf(s); }
}
