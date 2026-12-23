import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { OpsApi } from '../../../api/ops.api';
import { SlideOverDrawerComponent } from '../../../component/drawer/slide-over-drawer.component';
import { EmptyStateComponent } from '../../../component/empty-state/empty-state.component';
import { ModalDialogComponent } from '../../../component/modal-dialog/modal-dialog.component';
import { StatusIndicatorComponent } from '../../../component/status-indicator/status-indicator.component';
import { LanguageService } from '../../../core/i18n/language.service';
import { statusToneOf } from '../../../core/utils/core-format';
import { OpsProjectItemDto } from '../../../types/ops/ops.types';

@Component({
  selector: 'app-pmo-resources-page',
  imports: [FormsModule, StatusIndicatorComponent, EmptyStateComponent, SlideOverDrawerComponent, ModalDialogComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="sr-page">
      <header class="sr-page-header">
        <div class="sr-page-heading"><h1 class="sr-page-title">{{ isThai() ? 'Timesheets & ภาระงานทีม (Capacity)' : 'Timesheets & Resource Capacity' }}</h1><p class="sr-page-subtitle">{{ isThai() ? 'บันทึกชั่วโมงทำงาน Billable และติดตามอัตราการใช้กำลังคน' : 'Log billable hours and monitor team utilization %' }}</p></div>
        <div class="sr-header-actions"><button type="button" class="sr-btn sr-btn--primary sr-btn--sm" (click)="openCreate()">{{ isThai() ? 'บันทึกชั่วโมง' : 'Log Hours' }}</button></div>
      </header>
      <div class="sr-toolbar"><input type="search" class="sr-toolbar__search" [ngModel]="searchQuery()" (ngModelChange)="searchQuery.set($event)" [placeholder]="isThai() ? 'ค้นหาโครงการ สมาชิก...' : 'Search project, member...'" /></div>
      @if (toast()) { <div class="sr-toast-inline" role="status">{{ toast() }}</div> }
      @if (loading()) { <div class="sr-table-panel"><div class="sr-skeleton-stack"><div class="sr-skeleton-row"></div></div></div> }
      @else if (error()) { <div class="sr-error-banner" role="alert"><app-status-indicator tone="danger" [label]="'Load failed'" /><p class="sr-error-banner__detail">{{ error() }}</p><button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="load()">Retry</button></div> }
      @else if (filtered().length === 0) { <div class="sr-table-panel"><app-empty-state [title]="'No timesheet records'" [actionLabel]="'Log Hours'" (action)="openCreate()" /></div> }
      @else {
        <div class="sr-table-panel"><div class="sr-table-scroll"><table class="sr-table">
          <thead><tr><th>Code</th><th>Project</th><th>Member</th><th class="col-numeric">Capacity (h)</th><th class="col-numeric">Billable (h)</th><th class="col-numeric">Util %</th><th>Status</th><th class="col-numeric">Actions</th></tr></thead>
          <tbody>
            @for (p of filtered(); track p.id) {
              <tr><td class="sr-mono-id">{{ p.code }}</td><td class="sr-cell-strong">{{ p.projectName }}</td><td>{{ p.ownerName }}</td><td class="col-numeric">{{ p.budgetOrHours }}</td><td class="col-numeric">{{ p.actualCostOrBillable }}</td><td class="col-numeric">{{ p.progressPercent }}%</td><td><app-status-indicator [tone]="toneOf(p.status)" [label]="p.status" /></td><td class="col-numeric"><div class="sr-row-actions"><button type="button" class="sr-link-btn" (click)="openEdit(p)">Edit</button><button type="button" class="sr-link-btn sr-link-btn--danger" (click)="promptDelete(p)">Delete</button></div></td></tr>
            }
          </tbody>
        </table></div></div>
      }
      <app-slide-over-drawer [open]="drawer()" [title]="editing() ? 'Edit Timesheet' : 'Log Hours'" (close)="drawer.set(false)">
        <form class="sr-form-stack" (ngSubmit)="save()">
          @if (!editing()) { <div class="sr-field"><label class="sr-field-label">Code</label><input class="sr-field-input" [(ngModel)]="form.code" name="code" required placeholder="TS-2026-002" /></div> }
          <div class="sr-form-grid-2"><div class="sr-field"><label class="sr-field-label">Project</label><input class="sr-field-input" [(ngModel)]="form.projectName" name="projectName" required /></div><div class="sr-field"><label class="sr-field-label">Member</label><input class="sr-field-input" [(ngModel)]="form.ownerName" name="ownerName" required /></div></div>
          <div class="sr-form-grid-2"><div class="sr-field"><label class="sr-field-label">Planned Hours</label><input class="sr-field-input" type="number" [(ngModel)]="form.budgetOrHours" name="budgetOrHours" /></div><div class="sr-field"><label class="sr-field-label">Billable Hours</label><input class="sr-field-input" type="number" [(ngModel)]="form.actualCostOrBillable" name="actualCostOrBillable" /></div></div>
          <div class="sr-field"><label class="sr-field-label">Utilization %</label><input class="sr-field-input" type="number" min="0" max="100" [(ngModel)]="form.progressPercent" name="progressPercent" /></div>
          <div class="sr-form-actions"><button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="drawer.set(false)">Cancel</button><button type="submit" class="sr-btn sr-btn--primary sr-btn--sm" [disabled]="saving()">Save</button></div>
        </form>
      </app-slide-over-drawer>
      <app-modal-dialog [open]="del() !== null" [title]="'Confirm Delete'" (close)="del.set(null)">
        @if (del(); as t) { <div class="sr-form-stack"><p class="sr-page-subtitle">Type "{{ t.code }}" to confirm.</p><input class="sr-field-input" [(ngModel)]="delText" [placeholder]="t.code" /><div class="sr-form-actions"><button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="del.set(null)">Cancel</button><button type="button" class="sr-btn sr-btn--primary sr-btn--sm" [disabled]="delText.trim().toUpperCase() !== t.code || saving()" (click)="confirmDelete()">Delete</button></div></div> }
      </app-modal-dialog>
    </section>
  `,
})
export class PmoResourcesPageComponent implements OnInit {
  private readonly ops = inject(OpsApi); private readonly language = inject(LanguageService); private readonly destroyRef = inject(DestroyRef);
  protected readonly isThai = computed(() => this.language.language() === 'th');
  protected readonly items = signal<OpsProjectItemDto[]>([]); protected readonly loading = signal(false); protected readonly saving = signal(false);
  protected readonly error = signal<string | null>(null); protected readonly toast = signal<string | null>(null);
  protected readonly searchQuery = signal(''); protected readonly drawer = signal(false); protected readonly editing = signal<OpsProjectItemDto | null>(null); protected readonly del = signal<OpsProjectItemDto | null>(null); protected delText = '';
  protected form = { itemType: 'RESOURCE', code: '', projectName: '', ownerName: '', budgetOrHours: 40, actualCostOrBillable: 32, progressPercent: 80, status: 'ACTIVE' };
  protected readonly filtered = computed(() => { const q = this.searchQuery().trim().toLowerCase(); return this.items().filter((x) => !q || x.code.toLowerCase().includes(q) || x.projectName.toLowerCase().includes(q) || x.ownerName.toLowerCase().includes(q)); });
  ngOnInit(): void { this.load(); }
  protected load(): void { this.loading.set(true); this.error.set(null); this.ops.getProjects('RESOURCE').pipe(takeUntilDestroyed(this.destroyRef)).subscribe({ next: (r) => { this.items.set(r); this.loading.set(false); }, error: () => { this.error.set('Load failed.'); this.loading.set(false); } }); }
  protected openCreate(): void { this.editing.set(null); this.form = { itemType: 'RESOURCE', code: '', projectName: '', ownerName: '', budgetOrHours: 40, actualCostOrBillable: 32, progressPercent: 80, status: 'ACTIVE' }; this.drawer.set(true); }
  protected openEdit(p: OpsProjectItemDto): void { this.editing.set(p); this.form = { itemType: 'RESOURCE', code: p.code, projectName: p.projectName, ownerName: p.ownerName, budgetOrHours: p.budgetOrHours, actualCostOrBillable: p.actualCostOrBillable, progressPercent: p.progressPercent, status: p.status }; this.drawer.set(true); }
  protected save(): void {
    this.saving.set(true); const e = this.editing();
    const req = e ? this.ops.updateProject(e.id, { itemType: 'RESOURCE', projectName: this.form.projectName, ownerName: this.form.ownerName, budgetOrHours: Number(this.form.budgetOrHours), actualCostOrBillable: Number(this.form.actualCostOrBillable), progressPercent: Number(this.form.progressPercent), status: this.form.status }) : this.ops.createProject({ ...this.form, budgetOrHours: Number(this.form.budgetOrHours), actualCostOrBillable: Number(this.form.actualCostOrBillable), progressPercent: Number(this.form.progressPercent) });
    req.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({ next: () => { this.saving.set(false); this.drawer.set(false); this.showToast('Saved.'); this.load(); }, error: () => { this.saving.set(false); this.error.set('Save failed.'); } });
  }
  protected promptDelete(p: OpsProjectItemDto): void { this.delText = ''; this.del.set(p); }
  protected confirmDelete(): void { const t = this.del(); if (!t) return; this.saving.set(true); this.ops.deleteProject(t.id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({ next: () => { this.saving.set(false); this.del.set(null); this.showToast('Deleted.'); this.load(); }, error: () => { this.saving.set(false); this.error.set('Delete failed.'); } }); }
  private showToast(m: string): void { this.toast.set(m); setTimeout(() => this.toast.set(null), 2500); }
  protected toneOf(s: string) { return statusToneOf(s); }
}
