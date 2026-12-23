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
import { OpsProjectItemDto } from '../../../types/ops/ops.types';

@Component({
  selector: 'app-pmo-projects-page',
  imports: [FormsModule, StatusIndicatorComponent, EmptyStateComponent, SlideOverDrawerComponent, ModalDialogComponent, SelectDropdownComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="sr-page">
      <header class="sr-page-header">
        <div class="sr-page-heading"><h1 class="sr-page-title">{{ isThai() ? 'บริหารโครงการ (WBS & P&L)' : 'PMO Projects & P&L' }}</h1><p class="sr-page-subtitle">{{ isThai() ? 'ติดตามงบโครงการ ต้นทุนจริง ความคืบหน้า และกำไรขาดทุน' : 'Track project budgets, actual cost, progress bars, and margin' }}</p></div>
        <div class="sr-header-actions"><button type="button" class="sr-btn sr-btn--primary sr-btn--sm" (click)="openCreate()">{{ isThai() ? 'สร้างโครงการ' : 'New Project' }}</button></div>
      </header>
      <div class="sr-toolbar"><input type="search" class="sr-toolbar__search" [ngModel]="searchQuery()" (ngModelChange)="searchQuery.set($event)" [placeholder]="isThai() ? 'ค้นหารหัสโครงการ ชื่อ หรือผู้ดูแล...' : 'Search code, project, owner...'" /></div>
      @if (toast()) { <div class="sr-toast-inline" role="status">{{ toast() }}</div> }
      @if (loading()) { <div class="sr-table-panel"><div class="sr-skeleton-stack"><div class="sr-skeleton-row"></div></div></div> }
      @else if (error()) { <div class="sr-error-banner" role="alert"><app-status-indicator tone="danger" [label]="'Load failed'" /><p class="sr-error-banner__detail">{{ error() }}</p><button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="load()">Retry</button></div> }
      @else if (filtered().length === 0) { <div class="sr-table-panel"><app-empty-state [title]="'No projects'" [actionLabel]="'New Project'" (action)="openCreate()" /></div> }
      @else {
        <div class="sr-table-panel"><div class="sr-table-scroll"><table class="sr-table">
          <thead><tr><th>Code</th><th>Project</th><th>Owner</th><th class="col-numeric">Budget</th><th class="col-numeric">Actual</th><th class="col-numeric">Progress</th><th>Status</th><th class="col-numeric">Actions</th></tr></thead>
          <tbody>
            @for (p of filtered(); track p.id) {
              <tr><td class="sr-mono-id">{{ p.code }}</td><td class="sr-cell-strong">{{ p.projectName }}</td><td>{{ p.ownerName }}</td><td class="col-numeric">฿{{ fmtMoney(p.budgetOrHours) }}</td><td class="col-numeric">฿{{ fmtMoney(p.actualCostOrBillable) }}</td><td class="col-numeric"><div style="display: inline-flex; align-items: center; gap: 6px;"><div style="width: 56px; height: 4px; background: var(--surface-hover); border-radius: 2px; overflow: hidden;"><div [style.width.%]="p.progressPercent" style="height: 100%; background: var(--text-primary);"></div></div><span>{{ p.progressPercent }}%</span></div></td><td><app-status-indicator [tone]="toneOf(p.status)" [label]="p.status" /></td><td class="col-numeric"><div class="sr-row-actions"><button type="button" class="sr-link-btn" (click)="openEdit(p)">Edit</button><button type="button" class="sr-link-btn sr-link-btn--danger" (click)="promptDelete(p)">Delete</button></div></td></tr>
            }
          </tbody>
        </table></div></div>
      }
      <app-slide-over-drawer [open]="drawer()" [title]="editing() ? 'Edit Project' : 'New Project'" (close)="drawer.set(false)">
        <form class="sr-form-stack" (ngSubmit)="save()">
          @if (!editing()) { <div class="sr-field"><label class="sr-field-label">Code</label><input class="sr-field-input" [(ngModel)]="form.code" name="code" required placeholder="PRJ-002" /></div> }
          <div class="sr-field"><label class="sr-field-label">Project Name</label><input class="sr-field-input" [(ngModel)]="form.projectName" name="projectName" required /></div>
          <div class="sr-form-grid-2"><div class="sr-field"><label class="sr-field-label">Owner</label><input class="sr-field-input" [(ngModel)]="form.ownerName" name="ownerName" required /></div><div class="sr-field"><label class="sr-field-label">Progress %</label><input class="sr-field-input" type="number" min="0" max="100" [(ngModel)]="form.progressPercent" name="progressPercent" /></div></div>
          <div class="sr-form-grid-2"><div class="sr-field"><label class="sr-field-label">Budget</label><input class="sr-field-input" type="number" [(ngModel)]="form.budgetOrHours" name="budgetOrHours" /></div><div class="sr-field"><label class="sr-field-label">Actual Cost</label><input class="sr-field-input" type="number" [(ngModel)]="form.actualCostOrBillable" name="actualCostOrBillable" /></div></div>
          @if (editing()) { <div class="sr-field"><label class="sr-field-label">Status</label><app-select-dropdown [options]="statusOptions" [value]="form.status" (valueChange)="form.status = $event" ariaLabel="Status" /></div> }
          <div class="sr-form-actions"><button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="drawer.set(false)">Cancel</button><button type="submit" class="sr-btn sr-btn--primary sr-btn--sm" [disabled]="saving()">Save</button></div>
        </form>
      </app-slide-over-drawer>
      <app-modal-dialog [open]="del() !== null" [title]="'Confirm Delete'" (close)="del.set(null)">
        @if (del(); as t) { <div class="sr-form-stack"><p class="sr-page-subtitle">Type "{{ t.code }}" to confirm.</p><input class="sr-field-input" [(ngModel)]="delText" [placeholder]="t.code" /><div class="sr-form-actions"><button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="del.set(null)">Cancel</button><button type="button" class="sr-btn sr-btn--primary sr-btn--sm" [disabled]="delText.trim().toUpperCase() !== t.code || saving()" (click)="confirmDelete()">Delete</button></div></div> }
      </app-modal-dialog>
    </section>
  `,
})
export class PmoProjectsPageComponent implements OnInit {
  private readonly ops = inject(OpsApi); private readonly language = inject(LanguageService); private readonly destroyRef = inject(DestroyRef);
  protected readonly isThai = computed(() => this.language.language() === 'th');
  protected readonly statusOptions: ComboOption[] = [
    { value: 'ACTIVE', label: 'ACTIVE' },
    { value: 'ON_HOLD', label: 'ON_HOLD' },
    { value: 'COMPLETED', label: 'COMPLETED' },
  ];
  protected readonly items = signal<OpsProjectItemDto[]>([]); protected readonly loading = signal(false); protected readonly saving = signal(false);
  protected readonly error = signal<string | null>(null); protected readonly toast = signal<string | null>(null);
  protected readonly searchQuery = signal(''); protected readonly drawer = signal(false); protected readonly editing = signal<OpsProjectItemDto | null>(null); protected readonly del = signal<OpsProjectItemDto | null>(null); protected delText = '';
  protected form = { itemType: 'PROJECT', code: '', projectName: '', ownerName: '', budgetOrHours: 0, actualCostOrBillable: 0, progressPercent: 0, status: 'ACTIVE' };
  protected readonly filtered = computed(() => { const q = this.searchQuery().trim().toLowerCase(); return this.items().filter((x) => !q || x.code.toLowerCase().includes(q) || x.projectName.toLowerCase().includes(q) || x.ownerName.toLowerCase().includes(q)); });
  ngOnInit(): void { this.load(); }
  protected load(): void { this.loading.set(true); this.error.set(null); this.ops.getProjects('PROJECT').pipe(takeUntilDestroyed(this.destroyRef)).subscribe({ next: (r) => { this.items.set(r); this.loading.set(false); }, error: () => { this.error.set('Load failed.'); this.loading.set(false); } }); }
  protected openCreate(): void { this.editing.set(null); this.form = { itemType: 'PROJECT', code: '', projectName: '', ownerName: '', budgetOrHours: 0, actualCostOrBillable: 0, progressPercent: 0, status: 'ACTIVE' }; this.drawer.set(true); }
  protected openEdit(p: OpsProjectItemDto): void { this.editing.set(p); this.form = { itemType: 'PROJECT', code: p.code, projectName: p.projectName, ownerName: p.ownerName, budgetOrHours: p.budgetOrHours, actualCostOrBillable: p.actualCostOrBillable, progressPercent: p.progressPercent, status: p.status }; this.drawer.set(true); }
  protected save(): void {
    this.saving.set(true); const e = this.editing();
    const req = e ? this.ops.updateProject(e.id, { itemType: 'PROJECT', projectName: this.form.projectName, ownerName: this.form.ownerName, budgetOrHours: Number(this.form.budgetOrHours), actualCostOrBillable: Number(this.form.actualCostOrBillable), progressPercent: Number(this.form.progressPercent), status: this.form.status }) : this.ops.createProject({ ...this.form, budgetOrHours: Number(this.form.budgetOrHours), actualCostOrBillable: Number(this.form.actualCostOrBillable), progressPercent: Number(this.form.progressPercent) });
    req.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({ next: () => { this.saving.set(false); this.drawer.set(false); this.showToast('Saved.'); this.load(); }, error: () => { this.saving.set(false); this.error.set('Save failed.'); } });
  }
  protected promptDelete(p: OpsProjectItemDto): void { this.delText = ''; this.del.set(p); }
  protected confirmDelete(): void { const t = this.del(); if (!t) return; this.saving.set(true); this.ops.deleteProject(t.id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({ next: () => { this.saving.set(false); this.del.set(null); this.showToast('Deleted.'); this.load(); }, error: () => { this.saving.set(false); this.error.set('Delete failed.'); } }); }
  private showToast(m: string): void { this.toast.set(m); setTimeout(() => this.toast.set(null), 2500); }
  protected fmtMoney(v: number): string { return formatCurrencyThb(v); }
  protected toneOf(s: string) { return statusToneOf(s); }
}
