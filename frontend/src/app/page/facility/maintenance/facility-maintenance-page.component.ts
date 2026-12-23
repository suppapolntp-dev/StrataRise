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
import { formatCurrencyThb, formatDateShort, statusToneOf } from '../../../core/utils/core-format';
import { OpsFacilityRecordDto } from '../../../types/ops/ops.types';

@Component({
  selector: 'app-facility-maintenance-page',
  imports: [FormsModule, StatusIndicatorComponent, EmptyStateComponent, SlideOverDrawerComponent, ModalDialogComponent, SelectDropdownComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="sr-page">
      <header class="sr-page-header">
        <div class="sr-page-heading"><h1 class="sr-page-title">{{ isThai() ? 'ซ่อมบำรุง (CMMS) & ค่าน้ำมันรถ' : 'CMMS Maintenance & Fleet' }}</h1><p class="sr-page-subtitle">{{ isThai() ? 'ตารางซ่อมบำรุงเชิงป้องกันและค่าใช้จ่ายบำรุงรักษา' : 'Manage preventive maintenance schedules and fleet expenses' }}</p></div>
        <div class="sr-header-actions"><button type="button" class="sr-btn sr-btn--primary sr-btn--sm" (click)="openCreate()">{{ isThai() ? 'เพิ่มงานซ่อมบำรุง' : 'New Maintenance' }}</button></div>
      </header>
      <div class="sr-toolbar"><input type="search" class="sr-toolbar__search" [ngModel]="searchQuery()" (ngModelChange)="searchQuery.set($event)" [placeholder]="isThai() ? 'ค้นหาอุปกรณ์ รายการ...' : 'Search asset, title...'" /></div>
      @if (toast()) { <div class="sr-toast-inline" role="status">{{ toast() }}</div> }
      @if (loading()) { <div class="sr-table-panel"><div class="sr-skeleton-stack"><div class="sr-skeleton-row"></div></div></div> }
      @else if (error()) { <div class="sr-error-banner" role="alert"><app-status-indicator tone="danger" [label]="'Load failed'" /><p class="sr-error-banner__detail">{{ error() }}</p><button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="load()">Retry</button></div> }
      @else if (filtered().length === 0) { <div class="sr-table-panel"><app-empty-state [title]="'No maintenance logs'" [actionLabel]="'New Maintenance'" (action)="openCreate()" /></div> }
      @else {
        <div class="sr-table-panel"><div class="sr-table-scroll"><table class="sr-table">
          <thead><tr><th>Ref</th><th>Asset / Vehicle</th><th>Task</th><th>Owner</th><th class="col-numeric">Cost</th><th class="col-numeric">Date</th><th>Status</th><th class="col-numeric">Actions</th></tr></thead>
          <tbody>
            @for (f of filtered(); track f.id) {
              <tr><td class="sr-mono-id">{{ f.referenceCode }}</td><td class="sr-cell-strong">{{ f.assetOrRoom }}</td><td>{{ f.title }}</td><td>{{ f.requestedBy }}</td><td class="col-numeric">฿{{ fmtMoney(f.costAmount) }}</td><td class="col-numeric">{{ fmtDate(f.scheduledDate) }}</td><td><app-status-indicator [tone]="toneOf(f.status)" [label]="f.status" /></td><td class="col-numeric"><div class="sr-row-actions"><button type="button" class="sr-link-btn" (click)="openEdit(f)">Edit</button><button type="button" class="sr-link-btn sr-link-btn--danger" (click)="promptDelete(f)">Delete</button></div></td></tr>
            }
          </tbody>
        </table></div></div>
      }
      <app-slide-over-drawer [open]="drawer()" [title]="editing() ? 'Edit Maintenance' : 'New Maintenance'" (close)="drawer.set(false)">
        <form class="sr-form-stack" (ngSubmit)="save()">
          @if (!editing()) { <div class="sr-field"><label class="sr-field-label">Ref Code</label><input class="sr-field-input" [(ngModel)]="form.referenceCode" name="referenceCode" required placeholder="MT-2026-002" /></div> }
          <div class="sr-form-grid-2"><div class="sr-field"><label class="sr-field-label">Asset / Vehicle</label><input class="sr-field-input" [(ngModel)]="form.assetOrRoom" name="assetOrRoom" required /></div><div class="sr-field"><label class="sr-field-label">Date</label><input class="sr-field-input" type="date" [(ngModel)]="form.scheduledDate" name="scheduledDate" required /></div></div>
          <div class="sr-field"><label class="sr-field-label">Task</label><input class="sr-field-input" [(ngModel)]="form.title" name="title" required /></div>
          <div class="sr-form-grid-2"><div class="sr-field"><label class="sr-field-label">Owner</label><input class="sr-field-input" [(ngModel)]="form.requestedBy" name="requestedBy" required /></div><div class="sr-field"><label class="sr-field-label">Cost (THB)</label><input class="sr-field-input" type="number" [(ngModel)]="form.costAmount" name="costAmount" /></div></div>
          @if (editing()) { <div class="sr-field"><label class="sr-field-label">Status</label><app-select-dropdown [options]="statusOptions" [value]="form.status" (valueChange)="form.status = $event" ariaLabel="Status" /></div> }
          <div class="sr-form-actions"><button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="drawer.set(false)">Cancel</button><button type="submit" class="sr-btn sr-btn--primary sr-btn--sm" [disabled]="saving()">Save</button></div>
        </form>
      </app-slide-over-drawer>
      <app-modal-dialog [open]="del() !== null" [title]="'Confirm Delete'" (close)="del.set(null)">
        @if (del(); as t) { <div class="sr-form-stack"><p class="sr-page-subtitle">Type "{{ t.referenceCode }}" to confirm.</p><input class="sr-field-input" [(ngModel)]="delText" [placeholder]="t.referenceCode" /><div class="sr-form-actions"><button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="del.set(null)">Cancel</button><button type="button" class="sr-btn sr-btn--primary sr-btn--sm" [disabled]="delText.trim().toUpperCase() !== t.referenceCode || saving()" (click)="confirmDelete()">Delete</button></div></div> }
      </app-modal-dialog>
    </section>
  `,
})
export class FacilityMaintenancePageComponent implements OnInit {
  private readonly ops = inject(OpsApi); private readonly language = inject(LanguageService); private readonly destroyRef = inject(DestroyRef);
  protected readonly isThai = computed(() => this.language.language() === 'th');
  protected readonly statusOptions: ComboOption[] = [
    { value: 'SCHEDULED', label: 'SCHEDULED' },
    { value: 'COMPLETED', label: 'COMPLETED' },
  ];
  protected readonly items = signal<OpsFacilityRecordDto[]>([]); protected readonly loading = signal(false); protected readonly saving = signal(false);
  protected readonly error = signal<string | null>(null); protected readonly toast = signal<string | null>(null);
  protected readonly searchQuery = signal(''); protected readonly drawer = signal(false); protected readonly editing = signal<OpsFacilityRecordDto | null>(null); protected readonly del = signal<OpsFacilityRecordDto | null>(null); protected delText = '';
  protected form = { recordType: 'MAINTENANCE', referenceCode: '', assetOrRoom: '', title: '', requestedBy: '', scheduledDate: new Date().toISOString().slice(0, 10), costAmount: 0, status: 'SCHEDULED' };
  protected readonly filtered = computed(() => { const q = this.searchQuery().trim().toLowerCase(); return this.items().filter((x) => !q || x.referenceCode.toLowerCase().includes(q) || x.assetOrRoom.toLowerCase().includes(q) || x.title.toLowerCase().includes(q)); });
  ngOnInit(): void { this.load(); }
  protected load(): void { this.loading.set(true); this.error.set(null); this.ops.getFacility('MAINTENANCE').pipe(takeUntilDestroyed(this.destroyRef)).subscribe({ next: (r) => { this.items.set(r); this.loading.set(false); }, error: () => { this.error.set('Load failed.'); this.loading.set(false); } }); }
  protected openCreate(): void { this.editing.set(null); this.form = { recordType: 'MAINTENANCE', referenceCode: '', assetOrRoom: '', title: '', requestedBy: '', scheduledDate: new Date().toISOString().slice(0, 10), costAmount: 0, status: 'SCHEDULED' }; this.drawer.set(true); }
  protected openEdit(f: OpsFacilityRecordDto): void { this.editing.set(f); this.form = { recordType: 'MAINTENANCE', referenceCode: f.referenceCode, assetOrRoom: f.assetOrRoom, title: f.title, requestedBy: f.requestedBy, scheduledDate: f.scheduledDate, costAmount: f.costAmount, status: f.status }; this.drawer.set(true); }
  protected save(): void {
    this.saving.set(true); const e = this.editing();
    const req = e ? this.ops.updateFacility(e.id, { recordType: 'MAINTENANCE', assetOrRoom: this.form.assetOrRoom, title: this.form.title, requestedBy: this.form.requestedBy, scheduledDate: this.form.scheduledDate, costAmount: Number(this.form.costAmount), status: this.form.status }) : this.ops.createFacility({ ...this.form, costAmount: Number(this.form.costAmount) });
    req.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({ next: () => { this.saving.set(false); this.drawer.set(false); this.showToast('Saved.'); this.load(); }, error: () => { this.saving.set(false); this.error.set('Save failed.'); } });
  }
  protected promptDelete(f: OpsFacilityRecordDto): void { this.delText = ''; this.del.set(f); }
  protected confirmDelete(): void { const t = this.del(); if (!t) return; this.saving.set(true); this.ops.deleteFacility(t.id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({ next: () => { this.saving.set(false); this.del.set(null); this.showToast('Deleted.'); this.load(); }, error: () => { this.saving.set(false); this.error.set('Delete failed.'); } }); }
  private showToast(m: string): void { this.toast.set(m); setTimeout(() => this.toast.set(null), 2500); }
  protected fmtMoney(v: number): string { return formatCurrencyThb(v); }
  protected fmtDate(v: string): string { return formatDateShort(v); }
  protected toneOf(s: string) { return statusToneOf(s); }
}
