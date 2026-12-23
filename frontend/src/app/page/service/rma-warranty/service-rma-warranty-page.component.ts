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
import { statusToneOf } from '../../../core/utils/core-format';
import { OpsSupportTicketDto } from '../../../types/ops/ops.types';

@Component({
  selector: 'app-service-rma-warranty-page',
  imports: [FormsModule, StatusIndicatorComponent, EmptyStateComponent, SlideOverDrawerComponent, ModalDialogComponent, SelectDropdownComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="sr-page">
      <header class="sr-page-header">
        <div class="sr-page-heading">
          <h1 class="sr-page-title">{{ isThai() ? 'เคลมสินค้า (RMA) & ประกัน' : 'RMA Claims & Warranty' }}</h1>
          <p class="sr-page-subtitle">{{ isThai() ? 'ค้นหา Serial Number สร้างใบเคลม แก้ไข ลบ และอัปเดตสถานะซ่อมเปลี่ยน' : 'Lookup serial numbers and manage RMA warranty claims' }}</p>
        </div>
        <div class="sr-header-actions"><button type="button" class="sr-btn sr-btn--primary sr-btn--sm" (click)="openCreate()">{{ isThai() ? 'สร้างใบเคลม RMA' : 'New RMA' }}</button></div>
      </header>
      <div class="sr-toolbar"><input type="search" class="sr-toolbar__search" [ngModel]="searchQuery()" (ngModelChange)="searchQuery.set($event)" [placeholder]="isThai() ? 'ค้นหา Serial Number, เลขที่เคลม, ลูกค้า...' : 'Search serial, RMA no., customer...'" /></div>
      @if (toast()) { <div class="sr-toast-inline" role="status">{{ toast() }}</div> }
      @if (loading()) { <div class="sr-table-panel"><div class="sr-skeleton-stack"><div class="sr-skeleton-row"></div><div class="sr-skeleton-row"></div></div></div> }
      @else if (error()) { <div class="sr-error-banner" role="alert"><app-status-indicator tone="danger" [label]="'Load failed'" /><p class="sr-error-banner__detail">{{ error() }}</p><button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="load()">Retry</button></div> }
      @else if (filtered().length === 0) { <div class="sr-table-panel"><app-empty-state [title]="isThai() ? 'ไม่มีใบเคลม RMA' : 'No RMA claims'" [actionLabel]="isThai() ? 'สร้างใบเคลม' : 'New RMA'" (action)="openCreate()" /></div> }
      @else {
        <div class="sr-table-panel"><div class="sr-table-scroll"><table class="sr-table">
          <thead><tr><th>RMA</th><th>Serial</th><th>{{ isThai() ? 'ลูกค้า / อาการ' : 'Customer / Issue' }}</th><th>{{ isThai() ? 'ผู้รับผิดชอบ' : 'Owner' }}</th><th>{{ isThai() ? 'สถานะ' : 'Status' }}</th><th class="col-numeric">{{ isThai() ? 'จัดการ' : 'Actions' }}</th></tr></thead>
          <tbody>
            @for (t of filtered(); track t.id) {
              <tr><td class="sr-mono-id">{{ t.ticketNumber }}</td><td class="sr-mono-id">{{ t.serialNumber || '—' }}</td><td><div class="sr-cell-strong">{{ t.subject }}</div><div class="sr-cell-sub">{{ t.customerName }}</div></td><td>{{ t.assigneeName }}</td><td><app-status-indicator [tone]="toneOf(t.status)" [label]="t.status" /></td><td class="col-numeric"><div class="sr-row-actions"><button type="button" class="sr-link-btn" (click)="openEdit(t)">{{ isThai() ? 'แก้ไข' : 'Edit' }}</button><button type="button" class="sr-link-btn sr-link-btn--danger" (click)="promptDelete(t)">{{ isThai() ? 'ลบ' : 'Delete' }}</button></div></td></tr>
            }
          </tbody>
        </table></div></div>
      }
      <app-slide-over-drawer [open]="drawer()" [title]="editing() ? (isThai() ? 'แก้ไขใบเคลม RMA' : 'Edit RMA') : (isThai() ? 'สร้างใบเคลม RMA' : 'New RMA')" (close)="drawer.set(false)">
        <form class="sr-form-stack" (ngSubmit)="save()">
          @if (!editing()) { <div class="sr-field"><label class="sr-field-label">RMA No.</label><input class="sr-field-input" [(ngModel)]="form.ticketNumber" name="ticketNumber" required placeholder="RMA-2026-002" /></div> }
          <div class="sr-field"><label class="sr-field-label">Serial Number</label><input class="sr-field-input" [(ngModel)]="form.serialNumber" name="serialNumber" placeholder="SN-9001" /></div>
          <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'อาการเสีย / รายละเอียด' : 'Issue' }}</label><input class="sr-field-input" [(ngModel)]="form.subject" name="subject" required /></div>
          <div class="sr-form-grid-2"><div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'ลูกค้า' : 'Customer' }}</label><input class="sr-field-input" [(ngModel)]="form.customerName" name="customerName" required /></div><div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'ผู้ดูแล' : 'Owner' }}</label><input class="sr-field-input" [(ngModel)]="form.assigneeName" name="assigneeName" required /></div></div>
          @if (editing()) { <div class="sr-field"><label class="sr-field-label">Status</label><app-select-dropdown [options]="statusOptions" [value]="form.status" (valueChange)="form.status = $event" ariaLabel="Status" /></div> }
          <div class="sr-form-actions"><button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="drawer.set(false)">Cancel</button><button type="submit" class="sr-btn sr-btn--primary sr-btn--sm" [disabled]="saving()">Save</button></div>
        </form>
      </app-slide-over-drawer>
      <app-modal-dialog [open]="del() !== null" [title]="'Confirm Delete'" (close)="del.set(null)">
        @if (del(); as t) { <div class="sr-form-stack"><p class="sr-page-subtitle">Type "{{ t.ticketNumber }}" to confirm.</p><input class="sr-field-input" [(ngModel)]="delText" [placeholder]="t.ticketNumber" /><div class="sr-form-actions"><button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="del.set(null)">Cancel</button><button type="button" class="sr-btn sr-btn--primary sr-btn--sm" [disabled]="delText.trim().toUpperCase() !== t.ticketNumber || saving()" (click)="confirmDelete()">Delete</button></div></div> }
      </app-modal-dialog>
    </section>
  `,
})
export class ServiceRmaWarrantyPageComponent implements OnInit {
  private readonly ops = inject(OpsApi); private readonly language = inject(LanguageService); private readonly destroyRef = inject(DestroyRef);
  protected readonly isThai = computed(() => this.language.language() === 'th');
  protected readonly statusOptions: ComboOption[] = [
    { value: 'OPEN', label: 'OPEN' },
    { value: 'INSPECTING', label: 'INSPECTING' },
    { value: 'REPLACED', label: 'REPLACED' },
    { value: 'CLOSED', label: 'CLOSED' },
  ];
  protected readonly items = signal<OpsSupportTicketDto[]>([]); protected readonly loading = signal(false); protected readonly saving = signal(false);
  protected readonly error = signal<string | null>(null); protected readonly toast = signal<string | null>(null);
  protected readonly searchQuery = signal(''); protected readonly drawer = signal(false); protected readonly editing = signal<OpsSupportTicketDto | null>(null); protected readonly del = signal<OpsSupportTicketDto | null>(null); protected delText = '';
  protected form = { ticketNumber: '', recordKind: 'RMA', customerName: '', subject: '', priority: 'MEDIUM', slaHours: 48, assigneeName: '', serialNumber: '', status: 'OPEN' };
  protected readonly filtered = computed(() => { const q = this.searchQuery().trim().toLowerCase(); return this.items().filter((t) => !q || t.ticketNumber.toLowerCase().includes(q) || t.serialNumber.toLowerCase().includes(q) || t.customerName.toLowerCase().includes(q)); });
  ngOnInit(): void { this.load(); }
  protected load(): void { this.loading.set(true); this.error.set(null); this.ops.getTickets('RMA').pipe(takeUntilDestroyed(this.destroyRef)).subscribe({ next: (r) => { this.items.set(r); this.loading.set(false); }, error: () => { this.error.set('Unable to load RMAs.'); this.loading.set(false); } }); }
  protected openCreate(): void { this.editing.set(null); this.form = { ticketNumber: '', recordKind: 'RMA', customerName: '', subject: '', priority: 'MEDIUM', slaHours: 48, assigneeName: '', serialNumber: '', status: 'OPEN' }; this.drawer.set(true); }
  protected openEdit(t: OpsSupportTicketDto): void { this.editing.set(t); this.form = { ticketNumber: t.ticketNumber, recordKind: 'RMA', customerName: t.customerName, subject: t.subject, priority: t.priority, slaHours: t.slaHours, assigneeName: t.assigneeName, serialNumber: t.serialNumber, status: t.status }; this.drawer.set(true); }
  protected save(): void {
    this.saving.set(true); const e = this.editing();
    const req = e ? this.ops.updateTicket(e.id, { recordKind: 'RMA', customerName: this.form.customerName, subject: this.form.subject, priority: this.form.priority, slaHours: Number(this.form.slaHours), assigneeName: this.form.assigneeName, serialNumber: this.form.serialNumber, status: this.form.status }) : this.ops.createTicket({ ...this.form, slaHours: Number(this.form.slaHours) });
    req.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({ next: () => { this.saving.set(false); this.drawer.set(false); this.showToast('Saved.'); this.load(); }, error: () => { this.saving.set(false); this.error.set('Save failed.'); } });
  }
  protected promptDelete(t: OpsSupportTicketDto): void { this.delText = ''; this.del.set(t); }
  protected confirmDelete(): void { const t = this.del(); if (!t) return; this.saving.set(true); this.ops.deleteTicket(t.id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({ next: () => { this.saving.set(false); this.del.set(null); this.showToast('Deleted.'); this.load(); }, error: () => { this.saving.set(false); this.error.set('Delete failed.'); } }); }
  private showToast(m: string): void { this.toast.set(m); setTimeout(() => this.toast.set(null), 2500); }
  protected toneOf(s: string) { return statusToneOf(s); }
}
