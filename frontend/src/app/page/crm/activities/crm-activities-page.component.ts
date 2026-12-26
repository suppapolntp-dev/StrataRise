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
import { RouterLink } from '@angular/router';
import { ErpApi } from '../../../api/erp.api';
import { EmptyStateComponent } from '../../../component/empty-state/empty-state.component';
import { KpiCardComponent } from '../../../component/kpi-card/kpi-card.component';
import { ComboOption, SelectDropdownComponent } from '../../../component/select-dropdown/select-dropdown.component';
import { StatusIndicatorComponent } from '../../../component/status-indicator/status-indicator.component';
import { UnderlineTabItem, UnderlineTabsComponent } from '../../../component/underline-tabs/underline-tabs.component';
import { LanguageService } from '../../../core/i18n/language.service';
import { formatDateShort, statusToneOf } from '../../../core/utils/core-format';
import { CrmActivityDto, ErpBusinessPartnerDto, ErpDealLeadDto } from '../../../types/erp/erp.types';

const TYPES = ['CALL', 'MEETING', 'VISIT', 'NOTE', 'TASK', 'EMAIL'] as const;

@Component({
  selector: 'app-crm-activities-page',
  imports: [
    FormsModule,
    RouterLink,
    KpiCardComponent,
    StatusIndicatorComponent,
    EmptyStateComponent,
    SelectDropdownComponent,
    UnderlineTabsComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="sr-page">
      <header class="sr-page-header">
        <div class="sr-page-heading">
          <h1 class="sr-page-title">{{ isThai() ? 'กิจกรรม & นัดติดตาม' : 'Activities & Follow-ups' }}</h1>
          <p class="sr-page-subtitle">{{ isThai() ? 'ศูนย์รวมการโทร นัดประชุม เข้าพบลูกค้า บันทึก และงานค้างทั้งหมดของทีมขาย' : 'Centralize calls, meetings, client visits, notes, and follow-up tasks across the sales team' }}</p>
        </div>
      </header>

      <div class="sr-kpi-band sr-kpi-band--4">
        <app-kpi-card [label]="isThai() ? 'งานค้างทั้งหมด' : 'Open'" [value]="openCount().toString()" [meta]="'OPEN'" />
        <app-kpi-card [label]="isThai() ? 'เกินกำหนด' : 'Overdue'" [value]="overdueCount().toString()" [meta]="isThai() ? 'ต้องรีบติดตาม' : 'past due'" />
        <app-kpi-card [label]="isThai() ? 'เสร็จสิ้นแล้ว' : 'Completed'" [value]="completedCount().toString()" [meta]="'COMPLETED'" />
        <app-kpi-card [label]="isThai() ? 'ทั้งหมด' : 'Total Logged'" [value]="activities().length.toString()" [meta]="isThai() ? 'รายการ' : 'entries'" />
      </div>

      <app-underline-tabs [tabs]="tabs()" [activeId]="activeTab()" (tabSelect)="activeTab.set($event)" />

      <div class="sr-table-panel" style="padding: var(--space-3); margin-bottom: var(--space-4); overflow: visible; position: relative; z-index: 20;">
        <form class="act-quick-bar" (ngSubmit)="quickCreate()">
          <app-select-dropdown size="sm" style="min-width: 120px;" [options]="typeOptions" [value]="form.activityType" (valueChange)="form.activityType = $event" ariaLabel="Type" />
          <input class="sr-field-input" style="flex: 1; min-width: 200px;" [(ngModel)]="form.subject" name="subject" required [placeholder]="isThai() ? 'บันทึกด่วน เช่น โทรติดตามใบเสนอราคา / นัดเข้าพบลูกค้า...' : 'Quick log call, visit, meeting, or follow-up...'" />
          <app-select-dropdown size="sm" style="min-width: 170px;" [options]="partnerOptions()" [value]="form.partnerId || 'NONE'" (valueChange)="form.partnerId = $event === 'NONE' ? null : $event" ariaLabel="Customer" />
          <input class="sr-field-input" style="width: 170px;" type="date" [(ngModel)]="form.dueDate" name="dueDate" />
          <button type="submit" class="sr-btn sr-btn--primary sr-btn--sm" [disabled]="saving() || !form.subject.trim()">{{ isThai() ? 'บันทึก' : 'Log' }}</button>
        </form>
      </div>

      <div class="sr-toolbar">
        <input type="search" class="sr-toolbar__search" [ngModel]="searchQuery()" (ngModelChange)="searchQuery.set($event)" [placeholder]="isThai() ? 'ค้นหาหัวข้อกิจกรรมหรือผู้ดูแล...' : 'Search subject, owner...'" />
        <div class="sr-toolbar__actions">
          <app-select-dropdown size="sm" style="min-width: 150px;" [options]="typeFilterOptions()" [value]="filterType()" (valueChange)="filterType.set($event)" ariaLabel="Filter type" />
        </div>
      </div>

      @if (toastMessage()) { <div class="sr-toast-inline" role="status">{{ toastMessage() }}</div> }

      @if (loading()) {
        <div class="sr-table-panel"><div class="sr-skeleton-stack"><div class="sr-skeleton-row"></div><div class="sr-skeleton-row"></div></div></div>
      } @else if (errorMessage()) {
        <div class="sr-error-banner" role="alert">
          <app-status-indicator tone="danger" [label]="isThai() ? 'โหลดข้อมูลไม่สำเร็จ' : 'Failed to load activities'" />
          <p class="sr-error-banner__detail">{{ errorMessage() }}</p>
          <div><button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="load()">{{ isThai() ? 'ลองใหม่' : 'Retry' }}</button></div>
        </div>
      } @else if (filtered().length === 0) {
        <div class="sr-table-panel"><app-empty-state [title]="isThai() ? 'ไม่มีรายการกิจกรรมตามเงื่อนไข' : 'No activities found'" /></div>
      } @else {
        <div class="sr-table-panel">
          <div class="sr-table-scroll">
            <table class="sr-table">
              <thead>
                <tr>
                  <th>{{ isThai() ? 'ประเภท' : 'Type' }}</th>
                  <th>{{ isThai() ? 'หัวข้อ / อ้างอิง' : 'Subject / Link' }}</th>
                  <th>{{ isThai() ? 'ผู้ดูแล' : 'Owner' }}</th>
                  <th class="col-numeric">{{ isThai() ? 'วันนัด' : 'Due Date' }}</th>
                  <th>{{ isThai() ? 'สถานะ' : 'Status' }}</th>
                  <th class="col-numeric">{{ isThai() ? 'จัดการ' : 'Actions' }}</th>
                </tr>
              </thead>
              <tbody>
                @for (a of filtered(); track a.id) {
                  <tr>
                    <td class="sr-mono-id">{{ a.activityType }}</td>
                    <td>
                      <div class="sr-cell-strong">{{ a.subject }}</div>
                      <div class="sr-cell-sub">
                        @if (a.partnerId) { <a class="sr-link-btn" [routerLink]="['/crm/customers', a.partnerId]">{{ partnerName(a.partnerId) }}</a> }
                        @if (a.dealId) { · <a class="sr-link-btn" [routerLink]="['/crm/pipeline', a.dealId]">{{ dealCode(a.dealId) }}</a> }
                      </div>
                    </td>
                    <td>{{ a.ownerName || '—' }}</td>
                    <td class="col-numeric tabular-nums">{{ a.dueAt ? fmtDate(a.dueAt) : '—' }}</td>
                    <td><app-status-indicator [tone]="toneOf(a.status)" [label]="a.status" /></td>
                    <td class="col-numeric">
                      <div class="sr-row-actions">
                        @if (a.status !== 'COMPLETED') {
                          <button type="button" class="sr-link-btn" (click)="complete(a)">{{ isThai() ? 'เสร็จสิ้น' : 'Complete' }}</button>
                        }
                        <button type="button" class="sr-link-btn sr-link-btn--danger" (click)="remove(a)">{{ isThai() ? 'ลบ' : 'Delete' }}</button>
                      </div>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      }
    </section>
  `,
  styles: `
    .act-quick-bar { display: flex; flex-wrap: wrap; gap: var(--space-2); align-items: center; }
  `,
})
export class CrmActivitiesPageComponent implements OnInit {
  private readonly erp = inject(ErpApi);
  private readonly language = inject(LanguageService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly isThai = computed(() => this.language.language() === 'th');
  protected readonly loading = signal(false);
  protected readonly saving = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly toastMessage = signal<string | null>(null);
  protected readonly activities = signal<CrmActivityDto[]>([]);
  protected readonly partners = signal<ErpBusinessPartnerDto[]>([]);
  protected readonly deals = signal<ErpDealLeadDto[]>([]);
  protected readonly activeTab = signal('OPEN');
  protected readonly filterType = signal('ALL');
  protected readonly searchQuery = signal('');

  protected form = { activityType: 'CALL', subject: '', partnerId: null as string | null, dueDate: '' };

  protected readonly typeOptions: ComboOption[] = TYPES.map((t) => ({ value: t, label: t }));
  protected readonly typeFilterOptions = computed<ComboOption[]>(() => [
    { value: 'ALL', label: this.isThai() ? 'ทุกประเภท' : 'All Types' },
    ...this.typeOptions,
  ]);
  protected readonly partnerOptions = computed<ComboOption[]>(() => [
    { value: 'NONE', label: this.isThai() ? '— ไม่ผูกลูกค้า —' : '— No Account —' },
    ...this.partners().map((p) => ({ value: p.id, label: p.name })),
  ]);

  protected readonly openCount = computed(() => this.activities().filter((a) => a.status === 'OPEN').length);
  protected readonly completedCount = computed(() => this.activities().filter((a) => a.status === 'COMPLETED').length);
  protected readonly overdueCount = computed(() => {
    const now = Date.now();
    return this.activities().filter((a) => a.status === 'OPEN' && a.dueAt && new Date(a.dueAt).getTime() < now).length;
  });

  protected readonly tabs = computed<UnderlineTabItem[]>(() => [
    { id: 'OPEN', label: this.isThai() ? 'งานค้าง' : 'Open', count: this.openCount() },
    { id: 'OVERDUE', label: this.isThai() ? 'เกินกำหนด' : 'Overdue', count: this.overdueCount() },
    { id: 'COMPLETED', label: this.isThai() ? 'เสร็จแล้ว' : 'Completed', count: this.completedCount() },
    { id: 'ALL', label: this.isThai() ? 'ทั้งหมด' : 'All', count: this.activities().length },
  ]);

  protected readonly filtered = computed(() => {
    const tab = this.activeTab();
    const type = this.filterType();
    const q = this.searchQuery().trim().toLowerCase();
    const now = Date.now();
    return this.activities().filter((a) => {
      if (tab === 'OPEN' && a.status !== 'OPEN') return false;
      if (tab === 'COMPLETED' && a.status !== 'COMPLETED') return false;
      if (tab === 'OVERDUE' && !(a.status === 'OPEN' && a.dueAt && new Date(a.dueAt).getTime() < now)) return false;
      if (type !== 'ALL' && a.activityType !== type) return false;
      if (!q) return true;
      return a.subject.toLowerCase().includes(q) || a.ownerName.toLowerCase().includes(q);
    });
  });

  ngOnInit(): void {
    this.load();
    this.erp.getPartners({ isCustomer: true }).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({ next: (p) => this.partners.set(p), error: () => {} });
    this.erp.getDeals().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({ next: (d) => this.deals.set(d), error: () => {} });
  }

  protected load(): void {
    this.loading.set(true);
    this.errorMessage.set(null);
    this.erp.getActivities().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (r) => { this.activities.set(r); this.loading.set(false); },
      error: () => { this.errorMessage.set(this.isThai() ? 'โหลดข้อมูลไม่สำเร็จ' : 'Unable to load activities.'); this.loading.set(false); },
    });
  }

  protected quickCreate(): void {
    if (!this.form.subject.trim()) return;
    this.saving.set(true);
    this.erp
      .createActivity({
        activityType: this.form.activityType,
        subject: this.form.subject.trim(),
        description: '',
        partnerId: this.form.partnerId,
        dealId: null,
        ticketId: null,
        ownerName: 'Sales Rep',
        dueAt: this.form.dueDate ? new Date(`${this.form.dueDate}T09:00:00Z`).toISOString() : null,
        status: 'OPEN',
        outcome: '',
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.saving.set(false);
          this.form = { activityType: this.form.activityType, subject: '', partnerId: null, dueDate: '' };
          this.showToast(this.isThai() ? 'บันทึกกิจกรรมแล้ว' : 'Activity logged.');
          this.load();
        },
        error: () => { this.saving.set(false); this.errorMessage.set(this.isThai() ? 'บันทึกไม่สำเร็จ' : 'Failed to log.'); },
      });
  }

  protected complete(a: CrmActivityDto): void {
    this.erp.completeActivity(a.id, '').pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => { this.showToast(this.isThai() ? 'ทำเสร็จแล้ว' : 'Completed.'); this.load(); },
      error: () => this.errorMessage.set(this.isThai() ? 'อัปเดตไม่สำเร็จ' : 'Failed to update.'),
    });
  }

  protected remove(a: CrmActivityDto): void {
    this.erp.deleteActivity(a.id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => { this.showToast(this.isThai() ? 'ลบแล้ว' : 'Deleted.'); this.load(); },
      error: () => this.errorMessage.set(this.isThai() ? 'ลบไม่สำเร็จ' : 'Failed to delete.'),
    });
  }

  protected partnerName(id: string): string { return this.partners().find((p) => p.id === id)?.name ?? 'Customer'; }
  protected dealCode(id: string): string { return this.deals().find((d) => d.id === id)?.dealCode ?? 'Deal'; }
  private showToast(m: string): void { this.toastMessage.set(m); setTimeout(() => this.toastMessage.set(null), 3000); }
  protected fmtDate(v: string): string { return formatDateShort(v); }
  protected toneOf(s: string) { return statusToneOf(s); }
}
