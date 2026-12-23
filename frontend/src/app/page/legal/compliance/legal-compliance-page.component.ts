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
import { OpsLegalRecordDto } from '../../../types/ops/ops.types';

@Component({
  selector: 'app-legal-compliance-page',
  imports: [FormsModule, StatusIndicatorComponent, EmptyStateComponent, SlideOverDrawerComponent, ModalDialogComponent, SelectDropdownComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="sr-page">
      <header class="sr-page-header">
        <div class="sr-page-heading"><h1 class="sr-page-title">{{ isThai() ? 'ใบอนุญาตบริษัท & PDPA / DSR' : 'Licenses & PDPA Compliance' }}</h1><p class="sr-page-subtitle">{{ isThai() ? 'ติดตามวันหมดอายุใบอนุญาต คำขอ DSR และ Consent Log' : 'Track corporate licenses, permits, and PDPA data-subject requests' }}</p></div>
        <div class="sr-header-actions"><button type="button" class="sr-btn sr-btn--primary sr-btn--sm" (click)="openCreate()">{{ isThai() ? 'เพิ่มรายการ' : 'New Record' }}</button></div>
      </header>
      <div class="sr-toolbar"><input type="search" class="sr-toolbar__search" [ngModel]="searchQuery()" (ngModelChange)="searchQuery.set($event)" [placeholder]="isThai() ? 'ค้นหารหัส หัวข้อ...' : 'Search ref, title...'" /></div>
      @if (toast()) { <div class="sr-toast-inline" role="status">{{ toast() }}</div> }
      @if (loading()) { <div class="sr-table-panel"><div class="sr-skeleton-stack"><div class="sr-skeleton-row"></div></div></div> }
      @else if (error()) { <div class="sr-error-banner" role="alert"><app-status-indicator tone="danger" [label]="'Load failed'" /><p class="sr-error-banner__detail">{{ error() }}</p><button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="load()">Retry</button></div> }
      @else if (filtered().length === 0) { <div class="sr-table-panel"><app-empty-state [title]="'No compliance records'" [actionLabel]="'New Record'" (action)="openCreate()" /></div> }
      @else {
        <div class="sr-table-panel"><div class="sr-table-scroll"><table class="sr-table">
          <thead><tr><th>Ref</th><th>Title / Authority</th><th class="col-numeric">Expiry / SLA</th><th>Status</th><th class="col-numeric">Actions</th></tr></thead>
          <tbody>
            @for (c of filtered(); track c.id) {
              <tr><td class="sr-mono-id">{{ c.referenceCode }}</td><td><div class="sr-cell-strong">{{ c.title }}</div><div class="sr-cell-sub">{{ c.counterparty }}</div></td><td class="col-numeric">{{ fmtDate(c.expiryDate) }}</td><td><app-status-indicator [tone]="toneOf(c.status)" [label]="c.status" /></td><td class="col-numeric"><div class="sr-row-actions"><button type="button" class="sr-link-btn" (click)="openEdit(c)">Edit</button><button type="button" class="sr-link-btn sr-link-btn--danger" (click)="promptDelete(c)">Delete</button></div></td></tr>
            }
          </tbody>
        </table></div></div>
      }
      <app-slide-over-drawer [open]="drawer()" [title]="editing() ? 'Edit Record' : 'New Compliance Record'" (close)="drawer.set(false)">
        <form class="sr-form-stack" (ngSubmit)="save()">
          @if (!editing()) { <div class="sr-field"><label class="sr-field-label">Ref Code</label><input class="sr-field-input" [(ngModel)]="form.referenceCode" name="referenceCode" required placeholder="PDPA-2026-002" /></div> }
          <div class="sr-field"><label class="sr-field-label">Title</label><input class="sr-field-input" [(ngModel)]="form.title" name="title" required /></div>
          <div class="sr-form-grid-2"><div class="sr-field"><label class="sr-field-label">Authority / Requester</label><input class="sr-field-input" [(ngModel)]="form.counterparty" name="counterparty" required /></div><div class="sr-field"><label class="sr-field-label">Due / Expiry Date</label><input class="sr-field-input" type="date" [(ngModel)]="form.expiryDate" name="expiryDate" required /></div></div>
          @if (editing()) { <div class="sr-field"><label class="sr-field-label">Status</label><app-select-dropdown [options]="statusOptions" [value]="form.status" (valueChange)="form.status = $event" ariaLabel="Status" /></div> }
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
export class LegalCompliancePageComponent implements OnInit {
  private readonly ops = inject(OpsApi); private readonly language = inject(LanguageService); private readonly destroyRef = inject(DestroyRef);
  protected readonly isThai = computed(() => this.language.language() === 'th');
  protected readonly statusOptions: ComboOption[] = [
    { value: 'ACTIVE', label: 'ACTIVE' },
    { value: 'PENDING', label: 'PENDING' },
    { value: 'CLOSED', label: 'CLOSED' },
  ];
  protected readonly items = signal<OpsLegalRecordDto[]>([]); protected readonly loading = signal(false); protected readonly saving = signal(false);
  protected readonly error = signal<string | null>(null); protected readonly toast = signal<string | null>(null);
  protected readonly searchQuery = signal(''); protected readonly drawer = signal(false); protected readonly editing = signal<OpsLegalRecordDto | null>(null); protected readonly del = signal<OpsLegalRecordDto | null>(null); protected delText = '';
  protected form = { recordType: 'COMPLIANCE', referenceCode: '', title: '', counterparty: '', expiryDate: new Date().toISOString().slice(0, 10), status: 'ACTIVE', notes: '' };
  protected readonly filtered = computed(() => { const q = this.searchQuery().trim().toLowerCase(); return this.items().filter((x) => !q || x.referenceCode.toLowerCase().includes(q) || x.title.toLowerCase().includes(q)); });
  ngOnInit(): void { this.load(); }
  protected load(): void { this.loading.set(true); this.error.set(null); this.ops.getLegal('COMPLIANCE').pipe(takeUntilDestroyed(this.destroyRef)).subscribe({ next: (r) => { this.items.set(r); this.loading.set(false); }, error: () => { this.error.set('Load failed.'); this.loading.set(false); } }); }
  protected openCreate(): void { this.editing.set(null); this.form = { recordType: 'COMPLIANCE', referenceCode: '', title: '', counterparty: '', expiryDate: new Date().toISOString().slice(0, 10), status: 'ACTIVE', notes: '' }; this.drawer.set(true); }
  protected openEdit(c: OpsLegalRecordDto): void { this.editing.set(c); this.form = { recordType: 'COMPLIANCE', referenceCode: c.referenceCode, title: c.title, counterparty: c.counterparty, expiryDate: c.expiryDate, status: c.status, notes: c.notes }; this.drawer.set(true); }
  protected save(): void {
    this.saving.set(true); const e = this.editing();
    const req = e ? this.ops.updateLegal(e.id, { recordType: 'COMPLIANCE', title: this.form.title, counterparty: this.form.counterparty, expiryDate: this.form.expiryDate, status: this.form.status, notes: this.form.notes }) : this.ops.createLegal(this.form);
    req.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({ next: () => { this.saving.set(false); this.drawer.set(false); this.showToast('Saved.'); this.load(); }, error: () => { this.saving.set(false); this.error.set('Save failed.'); } });
  }
  protected promptDelete(c: OpsLegalRecordDto): void { this.delText = ''; this.del.set(c); }
  protected confirmDelete(): void { const t = this.del(); if (!t) return; this.saving.set(true); this.ops.deleteLegal(t.id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({ next: () => { this.saving.set(false); this.del.set(null); this.showToast('Deleted.'); this.load(); }, error: () => { this.saving.set(false); this.error.set('Delete failed.'); } }); }
  private showToast(m: string): void { this.toast.set(m); setTimeout(() => this.toast.set(null), 2500); }
  protected fmtDate(v: string): string { return formatDateShort(v); }
  protected toneOf(s: string) { return statusToneOf(s); }
}
