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
import { CoreApi } from '../../../api/core.api';
import { ConfirmDialogComponent } from '../../../component/confirm-dialog/confirm-dialog.component';
import { SlideOverDrawerComponent } from '../../../component/drawer/slide-over-drawer.component';
import { EmptyStateComponent } from '../../../component/empty-state/empty-state.component';
import { ComboOption, SelectDropdownComponent } from '../../../component/select-dropdown/select-dropdown.component';
import { StatusIndicatorComponent } from '../../../component/status-indicator/status-indicator.component';
import { LanguageService } from '../../../core/i18n/language.service';
import { formatDateShort, statusLabelTh, statusToneOf } from '../../../core/utils/core-format';
import {
  CoreCalendarEventDto,
  LeaveRequestDto,
  LeavesOverviewDto,
} from '../../../types/core/core.types';

interface LeaveBalanceCardVm {
  key: string;
  name: string;
  code: string;
  remaining: number;
  quota: number;
  used: number;
  pending: number;
  consumedPercent: number;
  barClass: string;
}

@Component({
  selector: 'app-core-leaves-panel',
  imports: [
    FormsModule,
    StatusIndicatorComponent,
    EmptyStateComponent,
    SlideOverDrawerComponent,
    ConfirmDialogComponent,
    SelectDropdownComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="lv-sections">
      @if (feedbackSuccess(); as msg) {
        <div class="lv-feedback" role="status">
          <app-status-indicator tone="success" [label]="msg" />
          <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="feedbackSuccess.set(null)">
            {{ isThai() ? 'ปิด' : 'Dismiss' }}
          </button>
        </div>
      }

      @if (errorMessage()) {
        <div class="sr-error-banner" role="alert">
          <app-status-indicator
            tone="danger"
            [label]="isThai() ? 'ไม่สามารถโหลดข้อมูลการลาได้' : 'Failed to load leave data'"
          />
          <p class="sr-error-banner__detail">{{ errorMessage() }}</p>
          <div>
            <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="load()">
              {{ isThai() ? 'ลองใหม่อีกครั้ง' : 'Retry' }}
            </button>
          </div>
        </div>
      } @else if (isLoading() && !overview()) {
        <div class="lv-balance-strip">
          <div class="skeleton-block" style="flex: 1 0 232px; height: 126px; border-radius: 12px;"></div>
          <div class="skeleton-block" style="flex: 1 0 232px; height: 126px; border-radius: 12px;"></div>
          <div class="skeleton-block" style="flex: 1 0 232px; height: 126px; border-radius: 12px;"></div>
        </div>
        <div class="lv-main-grid">
          <div class="skeleton-block" style="height: 260px; border-radius: 12px;"></div>
          <div class="skeleton-block" style="height: 260px; border-radius: 12px;"></div>
        </div>
      } @else {
        <!-- Row 1: Scalable Leave Balance Cards -->
        @if (balanceCards().length > 0) {
          <section class="lv-balance-strip" [attr.aria-label]="isThai() ? 'โควตาวันลาคงเหลือ' : 'Leave balances'">
            @for (card of balanceCards(); track card.key) {
              <article class="lv-balance-card">
                <div class="lv-balance-top">
                  <h2 class="lv-balance-name">{{ card.name }}</h2>
                  <span class="lv-balance-code">{{ card.code }}</span>
                </div>
                <div class="lv-balance-hero">
                  <strong class="lv-balance-days tabular-nums">{{ card.remaining }}</strong>
                  <span class="lv-balance-unit tabular-nums">
                    / {{ card.quota }} {{ isThai() ? 'วันคงเหลือ' : 'days left' }}
                  </span>
                </div>
                <div class="lv-progress-track" aria-hidden="true">
                  <div class="lv-progress-fill" [class]="card.barClass" [style.width.%]="card.consumedPercent"></div>
                </div>
                <div class="lv-balance-meta tabular-nums">
                  <span>{{ isThai() ? 'ใช้ไป' : 'Used' }} {{ card.used }} {{ isThai() ? 'วัน' : 'd' }}</span>
                  <span>{{ isThai() ? 'รออนุมัติ' : 'Pending' }} {{ card.pending }}</span>
                </div>
              </article>
            }
          </section>
        }

        <!-- Row 2: Main 2-Column Layout -->
        <div class="lv-main-grid">
          <div class="lv-main-col">
            <div class="lv-toolbar-row">
              <h2 class="lv-section-title">{{ isThai() ? 'คำขอลาล่าสุด' : 'Recent Leave Requests' }}</h2>
              <div class="lv-filter-bar">
                <input
                  type="search"
                  class="sr-field-input"
                  style="width: 190px; min-height: 32px; padding: 4px 10px; font-size: 0.8125rem;"
                  [placeholder]="isThai() ? 'ค้นหาเหตุผลหรือประเภท...' : 'Search leaves...'"
                  [ngModel]="searchQuery()"
                  (ngModelChange)="searchQuery.set($event)"
                />
                <app-select-dropdown
                  style="min-width: 150px;"
                  size="sm"
                  [options]="statusFilterOptions()"
                  [value]="statusFilter()"
                  (valueChange)="statusFilter.set($event)"
                  [ariaLabel]="isThai() ? 'สถานะใบลา' : 'Leave status'"
                />
                <div class="lv-view-switch" role="group" [attr.aria-label]="isThai() ? 'รูปแบบการแสดงผล' : 'View mode'">
                  <button
                    type="button"
                    class="lv-view-btn"
                    [class.is-active]="viewMode() === 'CARDS'"
                    (click)="viewMode.set('CARDS')"
                  >
                    {{ isThai() ? 'การ์ด' : 'Cards' }}
                  </button>
                  <button
                    type="button"
                    class="lv-view-btn"
                    [class.is-active]="viewMode() === 'TABLE'"
                    (click)="viewMode.set('TABLE')"
                  >
                    {{ isThai() ? 'ตาราง' : 'Table' }}
                  </button>
                </div>
              </div>
            </div>

            @if (filteredRequests().length === 0) {
              <div class="sr-table-panel">
                <app-empty-state
                  [title]="isThai() ? 'ยังไม่มีคำขอลาในหมวดนี้' : 'No leave requests found'"
                  [actionLabel]="isThai() ? 'ยื่นใบลา' : 'Submit Leave'"
                  (action)="openDrawer()"
                />
              </div>
            } @else if (viewMode() === 'CARDS') {
              <div class="lv-card-grid">
                @for (req of filteredRequests(); track req.id) {
                  <article class="lv-req-card">
                    <div class="lv-req-stage" aria-hidden="true">
                      <svg class="lv-req-silhouette" viewBox="0 0 120 120" fill="none">
                        <circle cx="60" cy="60" r="46" fill="currentColor" fill-opacity="0.08" />
                        <rect x="34" y="38" width="52" height="44" rx="6" stroke="currentColor" stroke-width="4" />
                        <path d="M34 52h52M48 32v10M72 32v10" stroke="currentColor" stroke-width="4" stroke-linecap="round" />
                      </svg>
                    </div>
                    <div class="lv-req-body">
                      <div class="lv-req-top">
                        <span class="lv-req-code tabular-nums">{{ req.daysCount }} {{ isThai() ? 'วัน' : 'day(s)' }}</span>
                        <app-status-indicator [tone]="toneOf(req.status)" [label]="labelOf(req.status)" />
                      </div>
                      <div>
                        <h3 class="lv-req-title">{{ leaveTypeLabel(req.leaveType) }}</h3>
                        <p class="lv-req-sub tabular-nums">{{ fmtDate(req.startDate) }} – {{ fmtDate(req.endDate) }}</p>
                      </div>
                      <p class="lv-req-reason">{{ req.reason }}</p>
                      @if (req.status === 'PENDING') {
                        <div class="lv-req-actions">
                          <button
                            type="button"
                            class="sr-btn sr-btn--secondary sr-btn--sm lv-cta-full"
                            (click)="pendingCancelId.set(req.id)"
                          >
                            {{ isThai() ? 'ยกเลิกใบลา' : 'Cancel Request' }}
                          </button>
                        </div>
                      }
                    </div>
                  </article>
                }
              </div>
            } @else {
              <div class="sr-table-panel">
                <div class="sr-table-scroll">
                  <table class="sr-table">
                    <thead>
                      <tr>
                        <th>{{ isThai() ? 'ประเภท' : 'Type' }}</th>
                        <th>{{ isThai() ? 'ช่วงวันที่' : 'Date Range' }}</th>
                        <th class="col-numeric">{{ isThai() ? 'จำนวนวัน' : 'Days' }}</th>
                        <th>{{ isThai() ? 'เหตุผล' : 'Reason' }}</th>
                        <th>{{ isThai() ? 'สถานะ' : 'Status' }}</th>
                        <th class="col-numeric">{{ isThai() ? 'จัดการ' : 'Action' }}</th>
                      </tr>
                    </thead>
                    <tbody>
                      @for (req of filteredRequests(); track req.id) {
                        <tr>
                          <td>{{ leaveTypeLabel(req.leaveType) }}</td>
                          <td class="tabular-nums">{{ fmtDate(req.startDate) }} – {{ fmtDate(req.endDate) }}</td>
                          <td class="col-numeric">{{ req.daysCount }}</td>
                          <td>{{ req.reason }}</td>
                          <td><app-status-indicator [tone]="toneOf(req.status)" [label]="labelOf(req.status)" /></td>
                          <td class="col-numeric">
                            @if (req.status === 'PENDING') {
                              <button type="button" class="sr-link-btn" (click)="pendingCancelId.set(req.id)">
                                {{ isThai() ? 'ยกเลิก' : 'Cancel' }}
                              </button>
                            } @else { — }
                          </td>
                        </tr>
                      }
                    </tbody>
                  </table>
                </div>
              </div>
            }
          </div>

          <aside class="lv-side-col" [attr.aria-label]="isThai() ? 'สรุปสายอนุมัติและวันหยุดถัดไป' : 'Pipeline and holidays'">
            <!-- Side Card 1: Approval Pipeline Summary -->
            <article class="lv-side-card">
              <div>
                <h2 class="lv-section-title">{{ isThai() ? 'สรุปสายอนุมัติใบลา' : 'Leave Approval Pipeline' }}</h2>
                <p class="lv-section-sub tabular-nums">
                  {{ isThai() ? 'คำขอทั้งหมด' : 'Total requests' }} {{ pipelineStats().total }}
                  {{ isThai() ? 'รายการ' : '' }}
                </p>
              </div>
              <div class="lv-pulse-row">
                <app-status-indicator
                  tone="warning"
                  [label]="(isThai() ? 'รออนุมัติ ' : 'Pending ') + pipelineStats().pending"
                />
                <app-status-indicator
                  tone="success"
                  [label]="(isThai() ? 'อนุมัติแล้ว ' : 'Approved ') + pipelineStats().approved"
                />
              </div>
              <dl class="lv-facts">
                <div class="lv-fact-row">
                  <dt>{{ isThai() ? 'วันลาที่ใช้ไปสะสม' : 'Total days used' }}</dt>
                  <dd class="tabular-nums">{{ pipelineStats().usedDays }} {{ isThai() ? 'วัน' : 'd' }}</dd>
                </div>
                <div class="lv-fact-row">
                  <dt>{{ isThai() ? 'คำขอที่ถูกปฏิเสธ' : 'Rejected requests' }}</dt>
                  <dd class="tabular-nums">{{ pipelineStats().rejected }} {{ isThai() ? 'รายการ' : '' }}</dd>
                </div>
              </dl>
            </article>

            <!-- Side Card 2: Upcoming Holidays / Company Events -->
            <article class="lv-side-card">
              <div>
                <h2 class="lv-section-title">{{ isThai() ? 'วันหยุดและกิจกรรมถัดไป' : 'Upcoming Holidays & Events' }}</h2>
                <p class="lv-section-sub">{{ isThai() ? 'ตารางบริษัทและกำหนดการล่วงหน้า' : 'Company calendar & schedule' }}</p>
              </div>

              @if (upcomingEvents().length === 0) {
                <p class="lv-empty-inline">
                  {{ isThai() ? 'ยังไม่มีวันหยุดหรือกิจกรรมล่วงหน้า' : 'No upcoming company events yet' }}
                </p>
              } @else {
                <ul class="lv-side-list">
                  @for (ev of upcomingEvents(); track ev.id) {
                    <li class="lv-holiday-item">
                      <div class="lv-date-box tabular-nums">
                        <span class="lv-date-month">{{ monthShort(ev.startDate) }}</span>
                        <strong class="lv-date-day">{{ dayNum(ev.startDate) }}</strong>
                      </div>
                      <div class="lv-member-info">
                        <strong>{{ ev.title }}</strong>
                        <span class="tabular-nums">{{ fmtDate(ev.startDate) }}</span>
                      </div>
                      <app-status-indicator [tone]="eventTone(ev.eventType)" [label]="eventLabel(ev.eventType)" />
                    </li>
                  }
                </ul>
              }
            </article>
          </aside>
        </div>
      }

      <app-slide-over-drawer
        [open]="drawerOpen()"
        [title]="isThai() ? 'ยื่นใบลา' : 'Submit Leave Request'"
        [subtitle]="isThai() ? 'ระบบจะกันยอดวันลาเป็นสถานะรออนุมัติให้อัตโนมัติ' : 'Sent directly to Approval Inbox'"
        (close)="drawerOpen.set(false)"
      >
        <form class="sr-form-stack" (ngSubmit)="submit()">
          <div>
            <label class="sr-field-label">{{ isThai() ? 'ประเภทการลา' : 'Leave type' }}</label>
            <app-select-dropdown
              [options]="leaveTypeOptions()"
              [value]="leaveType"
              (valueChange)="leaveType = $event"
              [ariaLabel]="isThai() ? 'ประเภทการลา' : 'Leave type'"
            />
          </div>
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px;">
            <div>
              <label class="sr-field-label">{{ isThai() ? 'วันที่เริ่มลา' : 'Start date' }}</label>
              <input class="sr-field-input" type="date" [(ngModel)]="startDate" name="startDate" required />
            </div>
            <div>
              <label class="sr-field-label">{{ isThai() ? 'วันที่สิ้นสุด' : 'End date' }}</label>
              <input class="sr-field-input" type="date" [(ngModel)]="endDate" name="endDate" required />
            </div>
          </div>
          <div>
            <label class="sr-field-label">{{ isThai() ? 'จำนวนวันลา' : 'Days count' }}</label>
            <input class="sr-field-input" type="number" step="0.5" min="0.5" [(ngModel)]="daysCount" name="daysCount" required />
          </div>
          <div>
            <label class="sr-field-label">{{ isThai() ? 'เหตุผลการลา' : 'Reason' }}</label>
            <textarea class="sr-field-textarea" [(ngModel)]="reason" name="reason" required></textarea>
          </div>
          <div class="sr-drawer-footer">
            <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="drawerOpen.set(false)">
              {{ isThai() ? 'ยกเลิก' : 'Cancel' }}
            </button>
            <button type="submit" class="sr-btn sr-btn--primary sr-btn--sm" [disabled]="isSaving()">
              {{ isSaving() ? (isThai() ? 'กำลังส่ง...' : 'Submitting...') : (isThai() ? 'ส่งใบลา' : 'Submit') }}
            </button>
          </div>
        </form>
      </app-slide-over-drawer>

      <app-confirm-dialog
        [isOpen]="pendingCancelId() !== null"
        [title]="isThai() ? 'ยืนยันการยกเลิกคำขอลา' : 'Cancel leave request?'"
        [message]="isThai() ? 'เมื่อยกเลิกแล้ว ระบบจะคืนโควตาวันลาที่กันไว้กลับเข้ายอดคงเหลือทันที' : 'Your pending leave days will be restored immediately.'"
        [confirmLabel]="isThai() ? 'ยืนยันยกเลิกคำขอ' : 'Confirm Cancel'"
        [cancelLabel]="isThai() ? 'กลับไป' : 'Keep'"
        tone="danger"
        [isSubmitting]="isSaving()"
        (confirmed)="confirmCancel()"
        (cancelled)="pendingCancelId.set(null)"
      />
    </div>
  `,
})
export class CoreLeavesPanelComponent implements OnInit {
  private readonly coreApi = inject(CoreApi);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly languageService = inject(LanguageService);

  protected readonly isThai = computed(() => this.languageService.language() === 'th');

  protected readonly statusFilterOptions = computed<ComboOption[]>(() => [
    { value: 'ALL', label: this.isThai() ? 'ทุกสถานะ' : 'All statuses' },
    { value: 'PENDING', label: this.isThai() ? 'รออนุมัติ' : 'Pending' },
    { value: 'APPROVED', label: this.isThai() ? 'อนุมัติแล้ว' : 'Approved' },
    { value: 'REJECTED', label: this.isThai() ? 'ปฏิเสธ' : 'Rejected' },
    { value: 'CANCELLED', label: this.isThai() ? 'ยกเลิกแล้ว' : 'Cancelled' },
  ]);

  protected readonly leaveTypeOptions = computed<ComboOption[]>(() => [
    { value: 'ANNUAL', label: this.isThai() ? 'ลาพักร้อน' : 'Annual Leave' },
    { value: 'SICK', label: this.isThai() ? 'ลาป่วย' : 'Sick Leave' },
    { value: 'PERSONAL', label: this.isThai() ? 'ลากิจ' : 'Personal Leave' },
  ]);
  protected readonly overview = signal<LeavesOverviewDto | null>(null);
  protected readonly calendarEvents = signal<CoreCalendarEventDto[]>([]);
  protected readonly isLoading = signal(false);
  protected readonly isSaving = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly feedbackSuccess = signal<string | null>(null);
  protected readonly drawerOpen = signal(false);
  protected readonly pendingCancelId = signal<string | null>(null);

  protected readonly viewMode = signal<'CARDS' | 'TABLE'>('CARDS');
  protected readonly searchQuery = signal('');
  protected readonly statusFilter = signal('ALL');

  protected leaveType = 'ANNUAL';
  protected startDate = new Date().toISOString().slice(0, 10);
  protected endDate = new Date().toISOString().slice(0, 10);
  protected daysCount = 1;
  protected reason = '';

  protected readonly fmtDate = formatDateShort;
  protected readonly toneOf = statusToneOf;
  protected readonly labelOf = statusLabelTh;

  protected readonly currentYear = computed(() => new Date().getFullYear());

  protected readonly balanceCards = computed<LeaveBalanceCardVm[]>(() => {
    const o = this.overview();
    if (!o) return [];
    const b = o.balance;
    const items = o.items;
    const annualUsed = items
      .filter((x) => x.leaveType === 'ANNUAL' && x.status === 'APPROVED')
      .reduce((acc, x) => acc + x.daysCount, 0);
    const sickUsed = items
      .filter((x) => x.leaveType === 'SICK' && x.status === 'APPROVED')
      .reduce((acc, x) => acc + x.daysCount, 0);
    const personalUsed = items
      .filter((x) => x.leaveType === 'PERSONAL' && x.status === 'APPROVED')
      .reduce((acc, x) => acc + x.daysCount, 0);
    const pendingByType = (type: string) =>
      items
        .filter((x) => x.leaveType === type && x.status === 'PENDING')
        .reduce((acc, x) => acc + x.daysCount, 0);

    const makeCard = (
      key: string,
      name: string,
      remaining: number,
      used: number,
      pending: number,
      barClass: string,
    ): LeaveBalanceCardVm => {
      const quota = Math.max(remaining + used + pending, remaining);
      const consumedPercent = quota > 0 ? Math.min(100, Math.round((used / quota) * 100)) : 0;
      return {
        key,
        name,
        code: this.isThai() ? `โควตาปี ${this.currentYear()}` : `FY ${this.currentYear()}`,
        remaining,
        quota,
        used,
        pending,
        consumedPercent,
        barClass,
      };
    };

    return [
      makeCard(
        'SICK',
        this.isThai() ? 'ลาป่วย' : 'Sick Leave',
        b.sickRemaining,
        sickUsed,
        pendingByType('SICK'),
        'lv-bar-1',
      ),
      makeCard(
        'ANNUAL',
        this.isThai() ? 'ลาพักร้อน' : 'Annual Leave',
        b.annualRemaining,
        annualUsed,
        pendingByType('ANNUAL'),
        'lv-bar-2',
      ),
      makeCard(
        'PERSONAL',
        this.isThai() ? 'ลากิจ' : 'Personal Leave',
        b.personalRemaining,
        personalUsed,
        pendingByType('PERSONAL'),
        'lv-bar-3',
      ),
    ];
  });

  protected readonly filteredRequests = computed<LeaveRequestDto[]>(() => {
    const o = this.overview();
    if (!o) return [];
    const status = this.statusFilter();
    const q = this.searchQuery().trim().toLowerCase();
    return o.items.filter((row) => {
      if (status !== 'ALL' && row.status !== status) return false;
      if (!q) return true;
      return (
        row.reason.toLowerCase().includes(q) ||
        this.leaveTypeLabel(row.leaveType).toLowerCase().includes(q) ||
        this.labelOf(row.status).toLowerCase().includes(q)
      );
    });
  });

  protected readonly pipelineStats = computed(() => {
    const items = this.overview()?.items ?? [];
    let pending = 0;
    let approved = 0;
    let rejected = 0;
    let usedDays = 0;
    for (const r of items) {
      if (r.status === 'PENDING') pending++;
      else if (r.status === 'APPROVED') {
        approved++;
        usedDays += r.daysCount;
      } else if (r.status === 'REJECTED') rejected++;
    }
    return { total: items.length, pending, approved, rejected, usedDays };
  });

  protected readonly upcomingEvents = computed(() => this.calendarEvents().slice(0, 5));

  ngOnInit(): void {
    this.load();
  }

  openDrawer(): void {
    this.drawerOpen.set(true);
  }

  protected load(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);
    this.coreApi
      .getLeaves()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (data) => {
          this.overview.set(data);
          this.isLoading.set(false);
        },
        error: (err) => {
          this.errorMessage.set(err?.error?.detail ?? err?.error?.title ?? 'Failed to load leaves');
          this.isLoading.set(false);
        },
      });

    const today = new Date().toISOString().slice(0, 10);
    const in60Days = new Date(Date.now() + 86400000 * 60).toISOString().slice(0, 10);
    this.coreApi
      .getCalendarEvents(today, in60Days)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (events) => this.calendarEvents.set(events),
        error: () => this.calendarEvents.set([]),
      });
  }

  protected submit(): void {
    if (!this.reason.trim()) return;
    this.isSaving.set(true);
    this.coreApi
      .createLeave({
        leaveType: this.leaveType,
        startDate: this.startDate,
        endDate: this.endDate,
        daysCount: Number(this.daysCount),
        reason: this.reason.trim(),
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.isSaving.set(false);
          this.drawerOpen.set(false);
          this.feedbackSuccess.set(
            this.isThai()
              ? `ยื่นใบลาวันที่ ${formatDateShort(this.startDate)} เรียบร้อยแล้ว`
              : `Leave request submitted for ${formatDateShort(this.startDate)}`,
          );
          this.reason = '';
          this.load();
        },
        error: (err) => {
          this.isSaving.set(false);
          this.errorMessage.set(err?.error?.detail ?? 'Failed to submit leave');
        },
      });
  }

  protected confirmCancel(): void {
    const id = this.pendingCancelId();
    if (!id) return;
    this.isSaving.set(true);
    this.coreApi
      .cancelLeave(id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.isSaving.set(false);
          this.pendingCancelId.set(null);
          this.load();
        },
        error: (err) => {
          this.isSaving.set(false);
          this.pendingCancelId.set(null);
          this.errorMessage.set(err?.error?.detail ?? 'Cancel failed');
        },
      });
  }

  protected leaveTypeLabel(type: string): string {
    switch (type) {
      case 'ANNUAL':
        return this.isThai() ? 'ลาพักร้อน' : 'Annual Leave';
      case 'SICK':
        return this.isThai() ? 'ลาป่วย' : 'Sick Leave';
      case 'PERSONAL':
        return this.isThai() ? 'ลากิจ' : 'Personal Leave';
      default:
        return type;
    }
  }

  protected monthShort(iso: string): string {
    const monthsTh = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
    const monthsEn = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    return this.isThai() ? monthsTh[d.getMonth()] : monthsEn[d.getMonth()];
  }

  protected dayNum(iso: string): string {
    const d = new Date(iso);
    return Number.isNaN(d.getTime()) ? '' : String(d.getDate());
  }

  protected eventLabel(eventType: string): string {
    switch (eventType) {
      case 'HOLIDAY':
      case 'COMPANY_HOLIDAY':
        return this.isThai() ? 'วันหยุด' : 'Holiday';
      case 'OUTING':
        return 'Outing';
      case 'TOWNHALL':
        return 'Townhall';
      case 'TRAINING':
        return this.isThai() ? 'อบรม' : 'Training';
      default:
        return this.isThai() ? 'ส่วนตัว' : 'Personal';
    }
  }

  protected eventTone(eventType: string): 'success' | 'warning' | 'danger' | 'info' | 'neutral' {
    switch (eventType) {
      case 'HOLIDAY':
      case 'COMPANY_HOLIDAY':
        return 'danger';
      case 'OUTING':
      case 'TOWNHALL':
        return 'info';
      case 'TRAINING':
        return 'success';
      default:
        return 'neutral';
    }
  }
}
