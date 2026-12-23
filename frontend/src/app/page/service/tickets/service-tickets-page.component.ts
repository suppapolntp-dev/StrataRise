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
import { statusToneOf } from '../../../core/utils/core-format';
import { OpsSupportTicketDto } from '../../../types/ops/ops.types';

@Component({
  selector: 'app-service-tickets-page',
  imports: [FormsModule, StatusIndicatorComponent, EmptyStateComponent, SlideOverDrawerComponent, ModalDialogComponent, AttachmentPanelComponent, SelectDropdownComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="sr-page">
      <header class="sr-page-header">
        <div class="sr-page-heading">
          <h1 class="sr-page-title">{{ isThai() ? 'คิวตั๋วบริการ & SLA (Helpdesk)' : 'Service Tickets & SLA' }}</h1>
          <p class="sr-page-subtitle">{{ isThai() ? 'ติดตามตั๋วลูกค้า SLA ชั่วโมง ผู้รับผิดชอบ พร้อมแนบหลักฐานการแก้ไขจริง' : 'Track support tickets, SLA hours, assignees, and evidence attachments' }}</p>
        </div>
        <div class="sr-header-actions">
          <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" [disabled]="filtered().length === 0" (click)="exportCsv()">CSV</button>
          <button type="button" class="sr-btn sr-btn--primary sr-btn--sm" (click)="openCreate()">{{ isThai() ? 'เปิดตั๋วใหม่' : 'New Ticket' }}</button>
        </div>
      </header>
      <div class="sr-toolbar">
        <input type="search" class="sr-toolbar__search" [ngModel]="searchQuery()" (ngModelChange)="searchQuery.set($event)" [placeholder]="isThai() ? 'ค้นหาเลขตั๋ว ลูกค้า หัวข้อ...' : 'Search ticket, customer, subject...'" />
        <div class="sr-toolbar__actions">
          <app-select-dropdown style="min-width: 165px;" size="sm" [options]="statusFilterOptions()" [value]="filterStatus()" (valueChange)="filterStatus.set($event)" ariaLabel="Filter status" />
        </div>
      </div>
      @if (toast()) { <div class="sr-toast-inline" role="status">{{ toast() }}</div> }
      @if (loading()) { <div class="sr-table-panel"><div class="sr-skeleton-stack"><div class="sr-skeleton-row"></div><div class="sr-skeleton-row"></div></div></div> }
      @else if (error()) { <div class="sr-error-banner" role="alert"><app-status-indicator tone="danger" [label]="isThai() ? 'โหลดไม่สำเร็จ' : 'Load failed'" /><p class="sr-error-banner__detail">{{ error() }}</p><button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="load()">{{ isThai() ? 'ลองใหม่' : 'Retry' }}</button></div> }
      @else if (filtered().length === 0) { <div class="sr-table-panel"><app-empty-state [title]="isThai() ? 'ไม่มีตั๋วบริการ' : 'No tickets found'" [actionLabel]="isThai() ? 'เปิดตั๋วใหม่' : 'New Ticket'" (action)="openCreate()" /></div> }
      @else {
        <div class="sr-table-panel"><div class="sr-table-scroll"><table class="sr-table">
          <thead><tr><th>{{ isThai() ? 'เลขตั๋ว' : 'Ticket' }}</th><th>{{ isThai() ? 'ลูกค้า / หัวข้อ' : 'Customer / Subject' }}</th><th>{{ isThai() ? 'ความสำคัญ' : 'Priority' }}</th><th class="col-numeric">SLA</th><th>{{ isThai() ? 'ผู้ดูแล' : 'Assignee' }}</th><th>{{ isThai() ? 'สถานะ' : 'Status' }}</th><th class="col-numeric">{{ isThai() ? 'จัดการ' : 'Actions' }}</th></tr></thead>
          <tbody>
            @for (t of filtered(); track t.id) {
              <tr>
                <td class="sr-mono-id"><button type="button" class="sr-link-btn" (click)="detail.set(t)">{{ t.ticketNumber }}</button></td>
                <td><div class="sr-cell-strong">{{ t.subject }}</div><div class="sr-cell-sub">{{ t.customerName }}</div></td>
                <td><app-status-indicator [tone]="t.priority === 'HIGH' ? 'danger' : t.priority === 'MEDIUM' ? 'warning' : 'neutral'" [label]="t.priority" /></td>
                <td class="col-numeric">{{ t.slaHours }}h</td>
                <td>{{ t.assigneeName }}</td>
                <td><app-status-indicator [tone]="toneOf(t.status)" [label]="t.status" /></td>
                <td class="col-numeric"><div class="sr-row-actions"><button type="button" class="sr-link-btn" (click)="openEdit(t)">{{ isThai() ? 'แก้ไข' : 'Edit' }}</button><button type="button" class="sr-link-btn sr-link-btn--danger" (click)="promptDelete(t)">{{ isThai() ? 'ลบ' : 'Delete' }}</button></div></td>
              </tr>
            }
          </tbody>
        </table></div></div>
      }
      <app-slide-over-drawer [open]="detail() !== null" [title]="isThai() ? 'รายละเอียดตั๋วและไฟล์แนบ' : 'Ticket Detail & Evidence'" (close)="detail.set(null)">
        @if (detail(); as t) {
          <div class="sr-form-stack">
            <div class="sr-detail-grid">
              <div><span class="sr-detail-label">Ticket</span><div class="sr-detail-val sr-mono-id">{{ t.ticketNumber }}</div></div>
              <div><span class="sr-detail-label">Status</span><app-status-indicator [tone]="toneOf(t.status)" [label]="t.status" /></div>
              <div><span class="sr-detail-label">Customer</span><div class="sr-detail-val">{{ t.customerName }}</div></div>
              <div><span class="sr-detail-label">Assignee</span><div class="sr-detail-val">{{ t.assigneeName }}</div></div>
              <div><span class="sr-detail-label">Priority</span><div class="sr-detail-val">{{ t.priority }}</div></div>
              <div><span class="sr-detail-label">SLA</span><div class="sr-detail-val">{{ t.slaHours }}h</div></div>
            </div>
            <div class="sr-field"><span class="sr-detail-label">Subject</span><div class="sr-cell-strong">{{ t.subject }}</div></div>
            <app-attachment-panel entityType="OPS_TICKET" [entityId]="t.id" defaultKind="EVIDENCE" />
          </div>
        }
      </app-slide-over-drawer>
      <app-slide-over-drawer [open]="drawer()" [title]="editing() ? (isThai() ? 'แก้ไขตั๋ว' : 'Edit Ticket') : (isThai() ? 'เปิดตั๋วใหม่' : 'New Ticket')" (close)="drawer.set(false)">
        <form class="sr-form-stack" (ngSubmit)="save()">
          @if (!editing()) { <div class="sr-field"><label class="sr-field-label">Ticket No.</label><input class="sr-field-input" [(ngModel)]="form.ticketNumber" name="ticketNumber" required placeholder="TK-2026-009" /></div> }
          <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'หัวข้อ' : 'Subject' }}</label><input class="sr-field-input" [(ngModel)]="form.subject" name="subject" required /></div>
          <div class="sr-form-grid-2">
            <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'ลูกค้า' : 'Customer' }}</label><input class="sr-field-input" [(ngModel)]="form.customerName" name="customerName" required /></div>
            <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'ผู้ดูแล' : 'Assignee' }}</label><input class="sr-field-input" [(ngModel)]="form.assigneeName" name="assigneeName" required /></div>
          </div>
          <div class="sr-form-grid-2">
            <div class="sr-field"><label class="sr-field-label">Priority</label><app-select-dropdown [options]="priorityOptions" [value]="form.priority" (valueChange)="form.priority = $event" ariaLabel="Priority" /></div>
            <div class="sr-field"><label class="sr-field-label">SLA (Hours)</label><input class="sr-field-input" type="number" [(ngModel)]="form.slaHours" name="slaHours" /></div>
          </div>
          @if (editing()) { <div class="sr-field"><label class="sr-field-label">Status</label><app-select-dropdown [options]="statusOptions" [value]="form.status" (valueChange)="form.status = $event" ariaLabel="Status" /></div> }
          <div class="sr-form-actions"><button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="drawer.set(false)">{{ isThai() ? 'ยกเลิก' : 'Cancel' }}</button><button type="submit" class="sr-btn sr-btn--primary sr-btn--sm" [disabled]="saving()">{{ isThai() ? 'บันทึก' : 'Save' }}</button></div>
        </form>
      </app-slide-over-drawer>
      <app-modal-dialog [open]="del() !== null" [title]="isThai() ? 'ยืนยันการลบ' : 'Confirm Delete'" (close)="del.set(null)">
        @if (del(); as t) { <div class="sr-form-stack"><p class="sr-page-subtitle">{{ isThai() ? 'พิมพ์ "' + t.ticketNumber + '" เพื่อยืนยัน' : 'Type "' + t.ticketNumber + '" to confirm.' }}</p><input class="sr-field-input" [(ngModel)]="delText" [placeholder]="t.ticketNumber" /><div class="sr-form-actions"><button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="del.set(null)">{{ isThai() ? 'ยกเลิก' : 'Cancel' }}</button><button type="button" class="sr-btn sr-btn--primary sr-btn--sm" [disabled]="delText.trim().toUpperCase() !== t.ticketNumber || saving()" (click)="confirmDelete()">{{ isThai() ? 'ยืนยันลบ' : 'Delete' }}</button></div></div> }
      </app-modal-dialog>
    </section>
  `,
})
export class ServiceTicketsPageComponent implements OnInit {
  private readonly ops = inject(OpsApi); private readonly language = inject(LanguageService); private readonly destroyRef = inject(DestroyRef);
  protected readonly isThai = computed(() => this.language.language() === 'th');
  protected readonly priorityOptions: ComboOption[] = [
    { value: 'LOW', label: 'LOW' },
    { value: 'MEDIUM', label: 'MEDIUM' },
    { value: 'HIGH', label: 'HIGH' },
  ];
  protected readonly statusOptions: ComboOption[] = [
    { value: 'OPEN', label: 'OPEN' },
    { value: 'IN_PROGRESS', label: 'IN_PROGRESS' },
    { value: 'RESOLVED', label: 'RESOLVED' },
    { value: 'CLOSED', label: 'CLOSED' },
  ];
  protected readonly statusFilterOptions = computed<ComboOption[]>(() => [
    { value: 'ALL', label: this.isThai() ? 'ทุกสถานะ' : 'All Statuses' },
    ...this.statusOptions,
  ]);
  protected readonly items = signal<OpsSupportTicketDto[]>([]); protected readonly loading = signal(false); protected readonly saving = signal(false);
  protected readonly error = signal<string | null>(null); protected readonly toast = signal<string | null>(null);
  protected readonly searchQuery = signal(''); protected readonly filterStatus = signal('ALL');
  protected readonly detail = signal<OpsSupportTicketDto | null>(null); protected readonly drawer = signal(false);
  protected readonly editing = signal<OpsSupportTicketDto | null>(null); protected readonly del = signal<OpsSupportTicketDto | null>(null); protected delText = '';
  protected form = { ticketNumber: '', recordKind: 'TICKET', customerName: '', subject: '', priority: 'MEDIUM', slaHours: 24, assigneeName: '', serialNumber: '', status: 'OPEN' };
  protected readonly filtered = computed(() => { const q = this.searchQuery().trim().toLowerCase(); const st = this.filterStatus(); return this.items().filter((t) => (st === 'ALL' || t.status === st) && (!q || t.ticketNumber.toLowerCase().includes(q) || t.subject.toLowerCase().includes(q) || t.customerName.toLowerCase().includes(q))); });
  ngOnInit(): void { this.load(); }
  protected load(): void { this.loading.set(true); this.error.set(null); this.ops.getTickets('TICKET').pipe(takeUntilDestroyed(this.destroyRef)).subscribe({ next: (r) => { this.items.set(r); this.loading.set(false); }, error: () => { this.error.set('Unable to load tickets.'); this.loading.set(false); } }); }
  protected openCreate(): void { this.editing.set(null); this.form = { ticketNumber: '', recordKind: 'TICKET', customerName: '', subject: '', priority: 'MEDIUM', slaHours: 24, assigneeName: '', serialNumber: '', status: 'OPEN' }; this.drawer.set(true); }
  protected openEdit(t: OpsSupportTicketDto): void { this.editing.set(t); this.form = { ticketNumber: t.ticketNumber, recordKind: t.recordKind, customerName: t.customerName, subject: t.subject, priority: t.priority, slaHours: t.slaHours, assigneeName: t.assigneeName, serialNumber: t.serialNumber, status: t.status }; this.drawer.set(true); }
  protected save(): void {
    this.saving.set(true); const e = this.editing();
    const req = e ? this.ops.updateTicket(e.id, { recordKind: this.form.recordKind, customerName: this.form.customerName, subject: this.form.subject, priority: this.form.priority, slaHours: Number(this.form.slaHours), assigneeName: this.form.assigneeName, serialNumber: this.form.serialNumber, status: this.form.status }) : this.ops.createTicket({ ...this.form, slaHours: Number(this.form.slaHours) });
    req.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({ next: () => { this.saving.set(false); this.drawer.set(false); this.showToast('Saved.'); this.load(); }, error: () => { this.saving.set(false); this.error.set('Save failed.'); } });
  }
  protected promptDelete(t: OpsSupportTicketDto): void { this.delText = ''; this.del.set(t); }
  protected confirmDelete(): void { const t = this.del(); if (!t) return; this.saving.set(true); this.ops.deleteTicket(t.id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({ next: () => { this.saving.set(false); this.del.set(null); this.showToast('Deleted.'); this.load(); }, error: () => { this.saving.set(false); this.error.set('Delete failed.'); } }); }
  protected exportCsv(): void { const blob = new Blob([['Ticket,Customer,Subject,Priority,SLA,Assignee,Status', ...this.filtered().map((t) => [t.ticketNumber, t.customerName, t.subject, t.priority, t.slaHours, t.assigneeName, t.status].map((x) => `"${String(x).replaceAll('"', '""')}"`).join(','))].join('\n')], { type: 'text/csv;charset=utf-8;' }); const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'service-tickets.csv'; a.click(); URL.revokeObjectURL(a.href); }
  private showToast(m: string): void { this.toast.set(m); setTimeout(() => this.toast.set(null), 2500); }
  protected toneOf(s: string) { return statusToneOf(s); }
}
