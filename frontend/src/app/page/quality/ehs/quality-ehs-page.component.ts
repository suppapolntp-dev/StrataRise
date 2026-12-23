import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { OpsApi } from '../../../api/ops.api';
import { AttachmentPanelComponent } from '../../../component/attachment-panel/attachment-panel.component';
import { SlideOverDrawerComponent } from '../../../component/drawer/slide-over-drawer.component';
import { EmptyStateComponent } from '../../../component/empty-state/empty-state.component';
import { ModalDialogComponent } from '../../../component/modal-dialog/modal-dialog.component';
import { ComboOption, SelectDropdownComponent } from '../../../component/select-dropdown/select-dropdown.component';
import { StatusIndicatorComponent } from '../../../component/status-indicator/status-indicator.component';
import { LanguageService } from '../../../core/i18n/language.service';
import { formatDateShort, statusToneOf } from '../../../core/utils/core-format';
import { OpsQualityRecordDto } from '../../../types/ops/ops.types';

@Component({
  selector: 'app-quality-ehs-page',
  imports: [FormsModule, StatusIndicatorComponent, EmptyStateComponent, SlideOverDrawerComponent, ModalDialogComponent, AttachmentPanelComponent, SelectDropdownComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="sr-page">
      <header class="sr-page-header">
        <div class="sr-page-heading"><h1 class="sr-page-title">{{ isThai() ? 'ความปลอดภัยอาชีวอนามัย (EHS)' : 'EHS Safety & Incidents' }}</h1><p class="sr-page-subtitle">{{ isThai() ? 'บันทึกอุบัติเหตุ Near-Miss พร้อมหลักฐานภาพถ่ายจริงผ่านระบบแนบไฟล์กลาง' : 'Report EHS incidents and attach photographic or PDF investigation evidence' }}</p></div>
        <div class="sr-header-actions"><button type="button" class="sr-btn sr-btn--primary sr-btn--sm" (click)="openCreate()">{{ isThai() ? 'แจ้งเหตุ EHS' : 'Report Incident' }}</button></div>
      </header>
      <div class="sr-toolbar"><input type="search" class="sr-toolbar__search" [ngModel]="searchQuery()" (ngModelChange)="searchQuery.set($event)" [placeholder]="isThai() ? 'ค้นหารหัส หัวข้อ...' : 'Search ref, title...'" /></div>
      @if (toast()) { <div class="sr-toast-inline" role="status">{{ toast() }}</div> }
      @if (loading()) { <div class="sr-table-panel"><div class="sr-skeleton-stack"><div class="sr-skeleton-row"></div></div></div> }
      @else if (error()) { <div class="sr-error-banner" role="alert"><app-status-indicator tone="danger" [label]="'Load failed'" /><p class="sr-error-banner__detail">{{ error() }}</p><button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="load()">Retry</button></div> }
      @else if (filtered().length === 0) { <div class="sr-table-panel"><app-empty-state [title]="isThai() ? 'ไม่มีรายงานเหตุ EHS' : 'No EHS incidents'" [actionLabel]="'Report Incident'" (action)="openCreate()" /></div> }
      @else {
        <div class="sr-table-panel"><div class="sr-table-scroll"><table class="sr-table">
          <thead><tr><th>Ref</th><th>Title</th><th>Owner</th><th>Severity</th><th class="col-numeric">Date</th><th>Status</th><th class="col-numeric">Actions</th></tr></thead>
          <tbody>
            @for (q of filtered(); track q.id) {
              <tr><td class="sr-mono-id"><button type="button" class="sr-link-btn" (click)="detail.set(q)">{{ q.referenceCode }}</button></td><td><div class="sr-cell-strong">{{ q.title }}</div><div class="sr-cell-sub">{{ q.notes || '—' }}</div></td><td>{{ q.inspectorOrOwner }}</td><td><app-status-indicator [tone]="q.severity === 'HIGH' ? 'danger' : q.severity === 'MEDIUM' ? 'warning' : 'neutral'" [label]="q.severity" /></td><td class="col-numeric">{{ fmtDate(q.occurredDate) }}</td><td><app-status-indicator [tone]="toneOf(q.status)" [label]="q.status" /></td><td class="col-numeric"><div class="sr-row-actions"><button type="button" class="sr-link-btn" (click)="detail.set(q)">Evidence</button><button type="button" class="sr-link-btn" (click)="openEdit(q)">Edit</button><button type="button" class="sr-link-btn sr-link-btn--danger" (click)="promptDelete(q)">Delete</button></div></td></tr>
            }
          </tbody>
        </table></div></div>
      }
      <app-slide-over-drawer [open]="detail() !== null" [title]="'EHS Incident & Evidence'" (close)="detail.set(null)">
        @if (detail(); as q) { <div class="sr-form-stack"><div class="sr-detail-grid"><div><span class="sr-detail-label">Ref</span><div class="sr-detail-val sr-mono-id">{{ q.referenceCode }}</div></div><div><span class="sr-detail-label">Severity</span><app-status-indicator [tone]="q.severity === 'HIGH' ? 'danger' : 'warning'" [label]="q.severity" /></div></div><p class="sr-page-subtitle">{{ q.notes || '—' }}</p><app-attachment-panel entityType="OPS_EHS" [entityId]="q.id" defaultKind="EVIDENCE" /></div> }
      </app-slide-over-drawer>
      <app-slide-over-drawer [open]="drawer()" [title]="editing() ? 'Edit EHS Incident' : 'Report EHS Incident'" (close)="drawer.set(false)">
        <form class="sr-form-stack" (ngSubmit)="save()">
          @if (!editing()) { <div class="sr-field"><label class="sr-field-label">Ref Code</label><input class="sr-field-input" [(ngModel)]="form.referenceCode" name="referenceCode" required placeholder="EHS-2026-002" /></div> }
          <div class="sr-field"><label class="sr-field-label">Title</label><input class="sr-field-input" [(ngModel)]="form.title" name="title" required /></div>
          <div class="sr-form-grid-2"><div class="sr-field"><label class="sr-field-label">Owner</label><input class="sr-field-input" [(ngModel)]="form.inspectorOrOwner" name="inspectorOrOwner" required /></div><div class="sr-field"><label class="sr-field-label">Severity</label><app-select-dropdown [options]="severityOptions" [value]="form.severity" (valueChange)="form.severity = $event" ariaLabel="Severity" /></div></div>
          <div class="sr-field"><label class="sr-field-label">Date</label><input class="sr-field-input" type="date" [(ngModel)]="form.occurredDate" name="occurredDate" required /></div>
          <div class="sr-field"><label class="sr-field-label">Notes</label><textarea class="sr-field-textarea" rows="3" [(ngModel)]="form.notes" name="notes"></textarea></div>
          <div class="sr-form-actions"><button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="drawer.set(false)">Cancel</button><button type="submit" class="sr-btn sr-btn--primary sr-btn--sm" [disabled]="saving()">Save</button></div>
        </form>
      </app-slide-over-drawer>
      <app-modal-dialog [open]="del() !== null" [title]="'Confirm Delete'" (close)="del.set(null)">
        @if (del(); as t) { <div class="sr-form-stack"><p class="sr-page-subtitle">Type "{{ t.referenceCode }}" to confirm.</p><input class="sr-field-input" [(ngModel)]="delText" [placeholder]="t.referenceCode" /><div class="sr-form-actions"><button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="del.set(null)">Cancel</button><button type="button" class="sr-btn sr-btn--primary sr-btn--sm" [disabled]="delText.trim().toUpperCase() !== t.referenceCode || saving()" (click)="confirmDelete()">Delete</button></div></div> }
      </app-modal-dialog>
    </section>
  `,
})
export class QualityEhsPageComponent implements OnInit {
  private readonly ops = inject(OpsApi); private readonly language = inject(LanguageService); private readonly destroyRef = inject(DestroyRef);
  protected readonly isThai = computed(() => this.language.language() === 'th');
  protected readonly severityOptions: ComboOption[] = [
    { value: 'LOW', label: 'LOW' },
    { value: 'MEDIUM', label: 'MEDIUM' },
    { value: 'HIGH', label: 'HIGH' },
  ];
  protected readonly items = signal<OpsQualityRecordDto[]>([]); protected readonly loading = signal(false); protected readonly saving = signal(false);
  protected readonly error = signal<string | null>(null); protected readonly toast = signal<string | null>(null);
  protected readonly searchQuery = signal(''); protected readonly detail = signal<OpsQualityRecordDto | null>(null); protected readonly drawer = signal(false); protected readonly editing = signal<OpsQualityRecordDto | null>(null); protected readonly del = signal<OpsQualityRecordDto | null>(null); protected delText = '';
  protected form = { recordType: 'EHS', referenceCode: '', gateOrCategory: 'SAFETY', title: '', inspectorOrOwner: '', severity: 'MEDIUM', status: 'OPEN', occurredDate: new Date().toISOString().slice(0, 10), notes: '' };
  protected readonly filtered = computed(() => { const q = this.searchQuery().trim().toLowerCase(); return this.items().filter((x) => !q || x.referenceCode.toLowerCase().includes(q) || x.title.toLowerCase().includes(q)); });
  ngOnInit(): void { this.load(); }
  protected load(): void { this.loading.set(true); this.error.set(null); this.ops.getQuality('EHS').pipe(takeUntilDestroyed(this.destroyRef)).subscribe({ next: (r) => { this.items.set(r); this.loading.set(false); }, error: () => { this.error.set('Load failed.'); this.loading.set(false); } }); }
  protected openCreate(): void { this.editing.set(null); this.form = { recordType: 'EHS', referenceCode: '', gateOrCategory: 'SAFETY', title: '', inspectorOrOwner: '', severity: 'MEDIUM', status: 'OPEN', occurredDate: new Date().toISOString().slice(0, 10), notes: '' }; this.drawer.set(true); }
  protected openEdit(q: OpsQualityRecordDto): void { this.editing.set(q); this.form = { recordType: 'EHS', referenceCode: q.referenceCode, gateOrCategory: q.gateOrCategory, title: q.title, inspectorOrOwner: q.inspectorOrOwner, severity: q.severity, status: q.status, occurredDate: q.occurredDate, notes: q.notes }; this.drawer.set(true); }
  protected save(): void {
    this.saving.set(true); const e = this.editing();
    const req = e ? this.ops.updateQuality(e.id, { recordType: 'EHS', gateOrCategory: this.form.gateOrCategory, title: this.form.title, inspectorOrOwner: this.form.inspectorOrOwner, severity: this.form.severity, status: this.form.status, occurredDate: this.form.occurredDate, notes: this.form.notes }) : this.ops.createQuality(this.form);
    req.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({ next: () => { this.saving.set(false); this.drawer.set(false); this.showToast('Saved.'); this.load(); }, error: () => { this.saving.set(false); this.error.set('Save failed.'); } });
  }
  protected promptDelete(q: OpsQualityRecordDto): void { this.delText = ''; this.del.set(q); }
  protected confirmDelete(): void { const t = this.del(); if (!t) return; this.saving.set(true); this.ops.deleteQuality(t.id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({ next: () => { this.saving.set(false); this.del.set(null); this.showToast('Deleted.'); this.load(); }, error: () => { this.saving.set(false); this.error.set('Delete failed.'); } }); }
  private showToast(m: string): void { this.toast.set(m); setTimeout(() => this.toast.set(null), 2500); }
  protected fmtDate(v: string): string { return formatDateShort(v); }
  protected toneOf(s: string) { return statusToneOf(s); }
}
