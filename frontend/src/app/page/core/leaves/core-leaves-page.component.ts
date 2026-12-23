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
import { CoreApi } from '../../../api/core.api';
import { ConfirmDialogComponent } from '../../../component/confirm-dialog/confirm-dialog.component';
import { SlideOverDrawerComponent } from '../../../component/drawer/slide-over-drawer.component';
import { EmptyStateComponent } from '../../../component/empty-state/empty-state.component';
import { KpiCardComponent } from '../../../component/kpi-card/kpi-card.component';
import { StatusIndicatorComponent } from '../../../component/status-indicator/status-indicator.component';
import { UnderlineTabItem, UnderlineTabsComponent } from '../../../component/underline-tabs/underline-tabs.component';
import { LanguageService } from '../../../core/i18n/language.service';
import { formatDateShort, statusLabelTh, statusToneOf } from '../../../core/utils/core-format';
import { LeaveRequestDto, LeavesOverviewDto } from '../../../types/core/core.types';

@Component({
  selector: 'app-core-leaves-page',
  imports: [FormsModule, RouterLink, KpiCardComponent, UnderlineTabsComponent, StatusIndicatorComponent, EmptyStateComponent, SlideOverDrawerComponent, ConfirmDialogComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="sr-page">
      <header class="sr-page-header">
        <div class="sr-page-heading">
          <h1 class="sr-page-title">{{ isThai() ? 'จัดการวันลาและโควตา' : 'Leave Management' }}</h1>
          <p class="sr-page-subtitle">
            {{ isThai() ? 'ตรวจสอบวันลาคงเหลือและประวัติการยื่นใบลาทุกประเภท' : 'Check leave balances and manage leave requests' }}
          </p>
        </div>
        <div class="sr-header-actions">
          <a class="sr-btn sr-btn--secondary sr-btn--sm" routerLink="/core/attendance">
            {{ isThai() ? 'บันทึกเวลาเข้า-ออก' : 'Attendance Log' }}
          </a>
          <button type="button" class="sr-btn sr-btn--primary sr-btn--sm" (click)="drawerOpen.set(true)">
            {{ isThai() ? 'ยื่นใบลาใหม่' : 'New Leave Request' }}
          </button>
        </div>
      </header>

      @if (errorMessage()) {
        <div class="sr-error-banner" role="alert">
          <app-status-indicator tone="danger" [label]="isThai() ? 'ไม่สามารถโหลดข้อมูลวันลาได้' : 'Failed to load leaves'" />
          <p class="sr-error-banner__detail">{{ errorMessage() }}</p>
          <div>
            <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="load()">
              {{ isThai() ? 'ลองใหม่อีกครั้ง' : 'Retry' }}
            </button>
          </div>
        </div>
      } @else {
        @if (overview(); as o) {
          <div class="sr-kpi-band sr-kpi-band--3">
            <app-kpi-card
              [label]="isThai() ? 'ลาพักร้อนคงเหลือ' : 'Annual leave'"
              [value]="o.balance.annualRemaining + (isThai() ? ' วัน' : ' d')"
              [meta]="isThai() ? 'โควตาประจำปี' : 'Yearly quota'"
            />
            <app-kpi-card
              [label]="isThai() ? 'ลาป่วยคงเหลือ' : 'Sick leave'"
              [value]="o.balance.sickRemaining + (isThai() ? ' วัน' : ' d')"
              [meta]="isThai() ? 'มีใบรับรองแพทย์เมื่อลา ≥ 3 วัน' : 'Medical cert for ≥ 3 days'"
            />
            <app-kpi-card
              [label]="isThai() ? 'ลากิจคงเหลือ' : 'Personal leave'"
              [value]="o.balance.personalRemaining + (isThai() ? ' วัน' : ' d')"
              [meta]="(isThai() ? 'รออนุมัติ ' : 'Pending ') + o.balance.pendingDays + (isThai() ? ' วัน' : ' d')"
            />
          </div>
        }

        <app-underline-tabs [tabs]="tabs()" [activeId]="statusFilter()" (tabSelect)="onFilter($event)" />

        @if (statusFilter() === 'CALENDAR') {
          <div class="sr-panel">
            <div class="sr-cal-header">
              <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="shiftMonth(-1)">‹ {{ isThai() ? 'เดือนก่อน' : 'Prev' }}</button>
              <strong style="font-size: 0.9375rem;">{{ calendarMonthLabel() }}</strong>
              <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="shiftMonth(1)">{{ isThai() ? 'เดือนถัดไป' : 'Next' }} ›</button>
            </div>
            <div class="sr-cal-weekdays">
              @for (day of weekdayLabels(); track day) {
                <div class="sr-cal-weekday">{{ day }}</div>
              }
            </div>
            <div class="sr-cal-grid">
              @for (cell of calendarCells(); track cell.isoDate) {
                <div class="sr-cal-cell" [class.is-muted]="!cell.inMonth">
                  <span class="sr-cal-day" [class.is-today]="cell.isToday">{{ cell.day }}</span>
                  @for (ev of cell.events; track ev.id) {
                    <span class="sr-cal-event" [title]="ev.reason">
                      {{ leaveTypeLabel(ev.leaveType) }} · {{ labelOf(ev.status) }}
                    </span>
                  }
                </div>
              }
            </div>
          </div>
        } @else {
          <div class="sr-table-panel">
            @if (isLoading() && !overview()) {
              <div style="padding: 16px; display: flex; flex-direction: column; gap: 8px;">
                <div class="skeleton-block skeleton-row"></div>
                <div class="skeleton-block skeleton-row"></div>
              </div>
            } @else if (!overview()?.items?.length) {
              <app-empty-state
                [title]="isThai() ? 'ไม่มีประวัติใบลาในหมวดนี้' : 'No leave requests found'"
                [actionLabel]="isThai() ? 'ยื่นใบลาใหม่' : 'Request Leave'"
                (action)="drawerOpen.set(true)"
              />
            } @else {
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
                    @for (row of overview()!.items; track row.id) {
                      <tr>
                        <td>{{ leaveTypeLabel(row.leaveType) }}</td>
                        <td class="tabular-nums">{{ fmtDate(row.startDate) }} – {{ fmtDate(row.endDate) }}</td>
                        <td class="col-numeric">{{ row.daysCount }}</td>
                        <td>{{ row.reason }}</td>
                        <td><app-status-indicator [tone]="toneOf(row.status)" [label]="labelOf(row.status)" /></td>
                        <td class="col-numeric">
                          @if (row.status === 'PENDING') {
                            <button type="button" class="sr-link-btn" (click)="pendingCancelId.set(row.id)">
                              {{ isThai() ? 'ยกเลิก' : 'Cancel' }}
                            </button>
                          } @else { — }
                        </td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            }
          </div>
        }
      }

      <app-slide-over-drawer
        [open]="drawerOpen()"
        [title]="isThai() ? 'ยื่นใบลาใหม่' : 'Submit Leave Request'"
        [subtitle]="isThai() ? 'ระบบจะส่งเข้ากล่องอนุมัติของหัวหน้างานทันที' : 'Sent directly to Unified Approval Inbox'"
        (close)="drawerOpen.set(false)"
      >
        <form class="sr-form-stack" (ngSubmit)="submit()">
          <div>
            <label class="sr-field-label">{{ isThai() ? 'ประเภทการลา' : 'Leave type' }}</label>
            <select class="sr-field-select" [(ngModel)]="leaveType" name="leaveType">
              <option value="ANNUAL">{{ isThai() ? 'ลาพักร้อน (Annual)' : 'Annual Leave' }}</option>
              <option value="SICK">{{ isThai() ? 'ลาป่วย (Sick)' : 'Sick Leave' }}</option>
              <option value="PERSONAL">{{ isThai() ? 'ลากิจ (Personal)' : 'Personal Leave' }}</option>
              <option value="UNPAID">{{ isThai() ? 'ลาไม่รับค่าจ้าง (Unpaid)' : 'Unpaid Leave' }}</option>
            </select>
          </div>
          <div class="sr-form-grid-2">
            <div>
              <label class="sr-field-label">{{ isThai() ? 'วันที่เริ่ม' : 'Start date' }}</label>
              <input class="sr-field-input" type="date" [(ngModel)]="startDate" name="startDate" required />
            </div>
            <div>
              <label class="sr-field-label">{{ isThai() ? 'วันที่สิ้นสุด' : 'End date' }}</label>
              <input class="sr-field-input" type="date" [(ngModel)]="endDate" name="endDate" required />
            </div>
          </div>
          <div>
            <label class="sr-field-label">{{ isThai() ? 'จำนวนวันลา' : 'Days count' }}</label>
            <input class="sr-field-input tabular-nums" type="number" step="0.5" min="0.5" [(ngModel)]="daysCount" name="daysCount" required />
          </div>
          <div>
            <label class="sr-field-label">{{ isThai() ? 'เหตุผล' : 'Reason' }}</label>
            <textarea class="sr-field-textarea" [(ngModel)]="reason" name="reason" required></textarea>
          </div>
          <div class="sr-drawer-footer">
            <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="drawerOpen.set(false)">
              {{ isThai() ? 'ยกเลิก' : 'Cancel' }}
            </button>
            <button type="submit" class="sr-btn sr-btn--primary sr-btn--sm" [disabled]="isSaving()">
              {{ isSaving() ? (isThai() ? 'กำลังบันทึก...' : 'Saving...') : (isThai() ? 'บันทึกใบลา' : 'Submit Leave') }}
            </button>
          </div>
        </form>
      </app-slide-over-drawer>

      <app-confirm-dialog
        [isOpen]="pendingCancelId() !== null"
        [title]="isThai() ? 'ยืนยันการยกเลิกใบลา' : 'Cancel leave request?'"
        [message]="isThai() ? 'ใบลาที่ยกเลิกแล้วจะไม่สามารถกู้คืนได้ คุณต้องการยกเลิกคำขอนี้หรือไม่?' : 'Are you sure you want to cancel this pending leave request?'"
        [confirmLabel]="isThai() ? 'ยกเลิกใบลา' : 'Cancel Leave'"
        [cancelLabel]="isThai() ? 'กลับไป' : 'Keep'"
        tone="danger"
        [isSubmitting]="isSaving()"
        (confirmed)="confirmCancel()"
        (cancelled)="pendingCancelId.set(null)"
      />
    </section>
  `,
})
export class CoreLeavesPageComponent implements OnInit {
  private readonly coreApi = inject(CoreApi);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly languageService = inject(LanguageService);

  protected readonly isThai = computed(() => this.languageService.language() === 'th');
  protected readonly overview = signal<LeavesOverviewDto | null>(null);
  protected readonly statusFilter = signal('ALL');
  protected readonly isLoading = signal(false);
  protected readonly isSaving = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly drawerOpen = signal(false);
  protected readonly pendingCancelId = signal<string | null>(null);
  protected readonly calendarMonth = signal(new Date(new Date().getFullYear(), new Date().getMonth(), 1));

  protected leaveType = 'ANNUAL';
  protected startDate = new Date(Date.now() + 86400000 * 7).toISOString().slice(0, 10);
  protected endDate = new Date(Date.now() + 86400000 * 7).toISOString().slice(0, 10);
  protected daysCount = 1;
  protected reason = '';

  protected readonly tabs = computed<UnderlineTabItem[]>(() => [
    { id: 'ALL', label: this.isThai() ? 'ทั้งหมด' : 'All' },
    { id: 'PENDING', label: this.isThai() ? 'รออนุมัติ' : 'Pending' },
    { id: 'APPROVED', label: this.isThai() ? 'อนุมัติแล้ว' : 'Approved' },
    { id: 'REJECTED', label: this.isThai() ? 'ไม่อนุมัติ' : 'Rejected' },
    { id: 'CALENDAR', label: this.isThai() ? 'ปฏิทินวันลา' : 'Calendar' },
  ]);

  protected readonly weekdayLabels = computed(() =>
    this.isThai() ? ['อา', 'จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส'] : ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
  );

  protected readonly calendarMonthLabel = computed(() =>
    this.calendarMonth().toLocaleDateString(this.isThai() ? 'th-TH' : 'en-US', { month: 'long', year: 'numeric' }),
  );

  protected readonly calendarCells = computed(() => {
    const base = this.calendarMonth();
    const year = base.getFullYear();
    const month = base.getMonth();
    const firstWeekday = new Date(year, month, 1).getDay();
    const todayIso = new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10);
    const leaveItems = this.overview()?.items ?? [];

    const cells: Array<{ isoDate: string; day: number; inMonth: boolean; isToday: boolean; events: LeaveRequestDto[] }> = [];
    for (let i = 0; i < 42; i++) {
      const d = new Date(year, month, 1 - firstWeekday + i);
      const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const events = leaveItems.filter((l) => l.status !== 'CANCELLED' && iso >= l.startDate && iso <= l.endDate);
      cells.push({
        isoDate: iso,
        day: d.getDate(),
        inMonth: d.getMonth() === month,
        isToday: iso === todayIso,
        events,
      });
    }
    return cells;
  });

  protected readonly fmtDate = formatDateShort;
  protected readonly toneOf = statusToneOf;
  protected readonly labelOf = statusLabelTh;

  ngOnInit(): void {
    this.load();
  }

  protected onFilter(tabId: string): void {
    this.statusFilter.set(tabId);
    this.load(tabId === 'CALENDAR' ? 'ALL' : undefined);
  }

  protected shiftMonth(delta: number): void {
    const cur = this.calendarMonth();
    this.calendarMonth.set(new Date(cur.getFullYear(), cur.getMonth() + delta, 1));
  }

  protected load(overrideStatus?: string): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);
    const status = overrideStatus ?? (this.statusFilter() === 'CALENDAR' ? 'ALL' : this.statusFilter());
    this.coreApi.getLeaves(status).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (res) => { this.overview.set(res); this.isLoading.set(false); },
      error: (err) => {
        this.errorMessage.set(err?.error?.detail ?? err?.error?.title ?? 'Failed to load leaves');
        this.isLoading.set(false);
      },
    });
  }

  protected submit(): void {
    if (!this.reason.trim()) return;
    this.isSaving.set(true);
    this.coreApi.createLeave({
      leaveType: this.leaveType,
      startDate: this.startDate,
      endDate: this.endDate,
      daysCount: Number(this.daysCount),
      reason: this.reason.trim(),
    }).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.isSaving.set(false);
        this.drawerOpen.set(false);
        this.reason = '';
        this.load();
      },
      error: (err) => { this.isSaving.set(false); this.errorMessage.set(err?.error?.detail ?? 'Failed to submit leave'); },
    });
  }

  protected confirmCancel(): void {
    const id = this.pendingCancelId();
    if (!id) return;
    this.isSaving.set(true);
    this.coreApi.cancelLeave(id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => { this.isSaving.set(false); this.pendingCancelId.set(null); this.load(); },
      error: (err) => { this.isSaving.set(false); this.pendingCancelId.set(null); this.errorMessage.set(err?.error?.detail ?? 'Failed to cancel leave'); },
    });
  }

  protected leaveTypeLabel(type: string): string {
    switch (type) {
      case 'ANNUAL': return this.isThai() ? 'ลาพักร้อน' : 'Annual';
      case 'SICK': return this.isThai() ? 'ลาป่วย' : 'Sick';
      case 'PERSONAL': return this.isThai() ? 'ลากิจ' : 'Personal';
      case 'UNPAID': return this.isThai() ? 'ไม่รับค่าจ้าง' : 'Unpaid';
      default: return type;
    }
  }
}
