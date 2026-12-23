import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { CoreApi } from '../../../api/core.api';
import { ConfirmDialogComponent } from '../../../component/confirm-dialog/confirm-dialog.component';
import { SlideOverDrawerComponent } from '../../../component/drawer/slide-over-drawer.component';
import { EmptyStateComponent } from '../../../component/empty-state/empty-state.component';
import { ComboOption, SelectDropdownComponent } from '../../../component/select-dropdown/select-dropdown.component';
import { StatusIndicatorComponent } from '../../../component/status-indicator/status-indicator.component';
import { UnderlineTabItem, UnderlineTabsComponent } from '../../../component/underline-tabs/underline-tabs.component';
import { LanguageService } from '../../../core/i18n/language.service';
import { formatDateShort, formatTimeShort, statusLabelTh, statusToneOf } from '../../../core/utils/core-format';
import { AttendanceItemDto, OvertimeRequestDto, ShiftSwapDto } from '../../../types/core/core.types';
import { CoreLeavesPanelComponent } from '../leaves/core-leaves-panel.component';
import {
  AttendanceBreakdownCardComponent,
  AttendanceBreakdownStats,
} from './attendance-breakdown-card.component';
import { AttendanceCheckinCardComponent } from './attendance-checkin-card.component';

@Component({
  selector: 'app-core-attendance-page',
  imports: [
    FormsModule,
    UnderlineTabsComponent,
    StatusIndicatorComponent,
    EmptyStateComponent,
    SlideOverDrawerComponent,
    ConfirmDialogComponent,
    CoreLeavesPanelComponent,
    AttendanceBreakdownCardComponent,
    AttendanceCheckinCardComponent,
    SelectDropdownComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="sr-page">
      <header class="sr-page-header">
        <div class="sr-page-heading">
          <div class="sr-title-row">
            <h1 class="sr-page-title">{{ isThai() ? 'เวลาเข้า-ออกงาน แลกกะ และขอทำ OT' : 'Attendance, Shift Swap & Overtime' }}</h1>
            <span class="sr-title-count">{{ records().length }}</span>
          </div>
          <p class="sr-page-subtitle">
            {{ isThai() ? 'บันทึกเวลาเข้า-ออกรายวัน สลับกะทำงาน และยื่นคำขอทำงานล่วงเวลา (OT)' : 'Track daily time logs, shift swaps, and overtime requests' }}
          </p>
        </div>
        <div class="sr-header-actions">
          @if (activeTab() === 'leaves') {
            <button type="button" class="sr-btn sr-btn--primary sr-btn--sm" (click)="openLeavesDrawer()">
              + {{ isThai() ? 'ยื่นใบลา' : 'Request Leave' }}
            </button>
          } @else if (activeTab() === 'ot') {
            <button type="button" class="sr-btn sr-btn--primary sr-btn--sm" (click)="otDrawerOpen.set(true)">
              {{ isThai() ? 'ขอทำ OT' : 'Request OT' }}
            </button>
          } @else {
            <button type="button" class="sr-btn sr-btn--primary sr-btn--sm" (click)="drawerOpen.set(true)">
              {{ isThai() ? 'ขอแลกกะทำงาน' : 'Request Shift Swap' }}
            </button>
          }
        </div>
      </header>

      <app-underline-tabs [tabs]="tabs()" [activeId]="activeTab()" (tabSelect)="selectTab($event)" />

      @if (errorMessage() && activeTab() !== 'leaves') {
        <div class="sr-error-banner" role="alert">
          <app-status-indicator tone="danger" [label]="isThai() ? 'ไม่สามารถโหลดข้อมูลเวลาทำงานได้' : 'Failed to load attendance'" />
          <p class="sr-error-banner__detail">{{ errorMessage() }}</p>
          <div>
            <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="loadAll()">
              {{ isThai() ? 'ลองใหม่อีกครั้ง' : 'Retry' }}
            </button>
          </div>
        </div>
      } @else if (activeTab() === 'log') {
        <div class="att-overview-grid">
          <app-attendance-checkin-card
            [record]="todayRecord()"
            [workMode]="workMode()"
            [isSaving]="isSaving()"
            (modeChange)="workMode.set($event)"
            (clockIn)="clockIn()"
            (clockOut)="clockOut()"
          />

          <app-attendance-breakdown-card
            [stats]="attendanceStats()"
            [periodLabel]="attendancePeriodLabel()"
            [showAdjustmentAction]="false"
          />
        </div>

        <div class="sr-table-panel">
          @if (isLoading() && records().length === 0) {
            <div style="padding: 16px; display: flex; flex-direction: column; gap: 8px;">
              <div class="skeleton-block skeleton-row"></div>
              <div class="skeleton-block skeleton-row"></div>
              <div class="skeleton-block skeleton-row"></div>
            </div>
          } @else if (records().length === 0) {
            <app-empty-state [title]="isThai() ? 'ยังไม่มีประวัติการลงเวลา' : 'No attendance records'" />
          } @else {
            <div class="sr-table-scroll">
              <table class="sr-table">
                <thead>
                  <tr>
                    <th>{{ isThai() ? 'วันที่' : 'Date' }}</th>
                    <th>{{ isThai() ? 'กะ / รูปแบบ' : 'Shift / Mode' }}</th>
                    <th class="col-numeric">{{ isThai() ? 'เข้างาน' : 'Clock In' }}</th>
                    <th class="col-numeric">{{ isThai() ? 'ออกงาน' : 'Clock Out' }}</th>
                    <th class="col-numeric">{{ isThai() ? 'สาย (นาที)' : 'Late (m)' }}</th>
                    <th class="col-numeric">{{ isThai() ? 'OT (นาที)' : 'OT (m)' }}</th>
                    <th>{{ isThai() ? 'สถานะ' : 'Status' }}</th>
                  </tr>
                </thead>
                <tbody>
                  @for (row of records(); track row.id) {
                    <tr>
                      <td class="tabular-nums">{{ fmtDate(row.workDate) }}</td>
                      <td><span class="sr-mono-id">{{ row.shiftCode }}</span> · {{ row.workMode }}</td>
                      <td class="col-numeric">{{ fmtTime(row.clockInAt) }}</td>
                      <td class="col-numeric">{{ fmtTime(row.clockOutAt) }}</td>
                      <td class="col-numeric">{{ row.lateMinutes > 0 ? row.lateMinutes : '—' }}</td>
                      <td class="col-numeric">{{ row.overtimeMinutes > 0 ? row.overtimeMinutes : '—' }}</td>
                      <td><app-status-indicator [tone]="toneOf(row.status)" [label]="labelOf(row.status)" /></td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </div>
      } @else if (activeTab() === 'leaves') {
        <app-core-leaves-panel #leavesPanel />
      } @else if (activeTab() === 'swap') {
        <div class="sr-table-panel">
          @if (swaps().length === 0) {
            <app-empty-state
              [title]="isThai() ? 'ยังไม่มีคำขอแลกกะ' : 'No shift swap requests'"
              [actionLabel]="isThai() ? 'ขอแลกกะใหม่' : 'New shift swap'"
              (action)="drawerOpen.set(true)"
            />
          } @else {
            <div class="sr-table-scroll">
              <table class="sr-table">
                <thead>
                  <tr>
                    <th>{{ isThai() ? 'วันที่ต้องการแลก' : 'Work Date' }}</th>
                    <th>{{ isThai() ? 'ผู้ขอ' : 'Requester' }}</th>
                    <th>{{ isThai() ? 'กะเดิม → กะใหม่' : 'Shift Change' }}</th>
                    <th>{{ isThai() ? 'เหตุผล' : 'Reason' }}</th>
                    <th>{{ isThai() ? 'สถานะ' : 'Status' }}</th>
                    <th class="col-numeric">{{ isThai() ? 'จัดการ' : 'Action' }}</th>
                  </tr>
                </thead>
                <tbody>
                  @for (s of swaps(); track s.id) {
                    <tr>
                      <td class="tabular-nums">{{ fmtDate(s.workDate) }}</td>
                      <td>{{ s.requesterName }}</td>
                      <td class="sr-mono-id">{{ s.currentShiftCode }} → {{ s.requestedShiftCode }}</td>
                      <td>{{ s.reason }}</td>
                      <td><app-status-indicator [tone]="toneOf(s.status)" [label]="labelOf(s.status)" /></td>
                      <td class="col-numeric">
                        @if (s.status === 'PENDING') {
                          <button type="button" class="sr-link-btn" (click)="cancelSwap(s.id)">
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
      } @else if (activeTab() === 'ot') {
        <div class="sr-table-panel">
          @if (otRequests().length === 0) {
            <app-empty-state
              [title]="isThai() ? 'ยังไม่มีคำขอทำงานล่วงเวลา (OT)' : 'No overtime requests'"
              [actionLabel]="isThai() ? 'ยื่นขอทำ OT' : 'Request OT'"
              (action)="otDrawerOpen.set(true)"
            />
          } @else {
            <div class="sr-table-scroll">
              <table class="sr-table">
                <thead>
                  <tr>
                    <th>{{ isThai() ? 'เลขที่' : 'No.' }}</th>
                    <th>{{ isThai() ? 'วันที่ทำ OT' : 'Date' }}</th>
                    <th>{{ isThai() ? 'ช่วงเวลา' : 'Time Range' }}</th>
                    <th class="col-numeric">{{ isThai() ? 'ชั่วโมง' : 'Hours' }}</th>
                    <th>{{ isThai() ? 'เหตุผล' : 'Reason' }}</th>
                    <th>{{ isThai() ? 'สถานะ' : 'Status' }}</th>
                    <th class="col-numeric">{{ isThai() ? 'จัดการ' : 'Action' }}</th>
                  </tr>
                </thead>
                <tbody>
                  @for (ot of otRequests(); track ot.id) {
                    <tr>
                      <td style="white-space: nowrap;"><span class="sr-mono-id">{{ ot.requestNumber }}</span></td>
                      <td class="tabular-nums" style="white-space: nowrap;">{{ fmtDate(ot.workDate) }}</td>
                      <td class="tabular-nums" style="white-space: nowrap;">{{ ot.startTime }} – {{ ot.endTime }}</td>
                      <td class="col-numeric">{{ ot.hours }}</td>
                      <td>{{ ot.reason }}</td>
                      <td style="white-space: nowrap;"><app-status-indicator [tone]="toneOf(ot.status)" [label]="labelOf(ot.status)" /></td>
                      <td class="col-numeric" style="white-space: nowrap;">
                        @if (ot.status === 'PENDING') {
                          <button type="button" class="sr-link-btn" (click)="pendingCancelOtId.set(ot.id)">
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
      } @else if (activeTab() === 'leaves') {
        <app-core-leaves-panel #leavesPanel />
      }

      <app-slide-over-drawer
        [open]="drawerOpen()"
        [title]="isThai() ? 'ยื่นคำขอแลกกะทำงาน' : 'Request Shift Swap'"
        [subtitle]="isThai() ? 'ส่งคำขอสลับกะเข้าสู่คิวหัวหน้างาน' : 'Submit a shift swap for approval'"
        (close)="drawerOpen.set(false)"
      >
        <form class="sr-form-stack" (ngSubmit)="submitSwap()">
          <div>
            <label class="sr-field-label">{{ isThai() ? 'วันที่ต้องการแลกกะ' : 'Work date' }}</label>
            <input class="sr-field-input" type="date" [(ngModel)]="swapDate" name="swapDate" required />
          </div>
          <div class="sr-form-grid-2">
            <div>
              <label class="sr-field-label">{{ isThai() ? 'กะปัจจุบัน' : 'Current shift' }}</label>
              <app-select-dropdown
                [options]="shiftOptions"
                [value]="currentShift"
                (valueChange)="currentShift = $event"
                [ariaLabel]="isThai() ? 'กะปัจจุบัน' : 'Current shift'"
              />
            </div>
            <div>
              <label class="sr-field-label">{{ isThai() ? 'กะที่ต้องการ' : 'Requested shift' }}</label>
              <app-select-dropdown
                [options]="shiftOptions"
                [value]="requestedShift"
                (valueChange)="requestedShift = $event"
                [ariaLabel]="isThai() ? 'กะที่ต้องการ' : 'Requested shift'"
              />
            </div>
          </div>
          <div>
            <label class="sr-field-label">{{ isThai() ? 'เหตุผล' : 'Reason' }}</label>
            <textarea class="sr-field-textarea" [(ngModel)]="swapReason" name="swapReason" required></textarea>
          </div>
          <div class="sr-drawer-footer">
            <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="drawerOpen.set(false)">
              {{ isThai() ? 'ยกเลิก' : 'Cancel' }}
            </button>
            <button type="submit" class="sr-btn sr-btn--primary sr-btn--sm" [disabled]="isSaving()">
              {{ isSaving() ? (isThai() ? 'กำลังบันทึก...' : 'Saving...') : (isThai() ? 'ส่งคำขอแลกกะ' : 'Submit Swap') }}
            </button>
          </div>
        </form>
      </app-slide-over-drawer>

      <app-slide-over-drawer
        [open]="otDrawerOpen()"
        [title]="isThai() ? 'ยื่นคำขอทำงานล่วงเวลา (OT)' : 'Request Overtime'"
        [subtitle]="isThai() ? 'ส่งเข้ากล่องอนุมัติรวมของหัวหน้างาน' : 'Routed to Unified Approval Inbox'"
        (close)="otDrawerOpen.set(false)"
      >
        <form class="sr-form-stack" (ngSubmit)="submitOt()">
          <div>
            <label class="sr-field-label">{{ isThai() ? 'วันที่ทำ OT' : 'Work date' }}</label>
            <input class="sr-field-input" type="date" [(ngModel)]="otDate" name="otDate" required />
          </div>
          <div class="sr-form-grid-2">
            <div>
              <label class="sr-field-label">{{ isThai() ? 'เวลาเริ่ม' : 'Start time' }}</label>
              <input class="sr-field-input" type="time" [(ngModel)]="otStart" name="otStart" required />
            </div>
            <div>
              <label class="sr-field-label">{{ isThai() ? 'เวลาสิ้นสุด' : 'End time' }}</label>
              <input class="sr-field-input" type="time" [(ngModel)]="otEnd" name="otEnd" required />
            </div>
          </div>
          <div>
            <label class="sr-field-label">{{ isThai() ? 'จำนวนชั่วโมง OT' : 'Hours' }}</label>
            <input class="sr-field-input tabular-nums" type="number" step="0.5" min="0.5" max="16" [(ngModel)]="otHours" name="otHours" required />
          </div>
          <div>
            <label class="sr-field-label">{{ isThai() ? 'เหตุผล / งานที่ทำ' : 'Reason' }}</label>
            <textarea class="sr-field-textarea" [(ngModel)]="otReason" name="otReason" required></textarea>
          </div>
          <div class="sr-drawer-footer">
            <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="otDrawerOpen.set(false)">
              {{ isThai() ? 'ยกเลิก' : 'Cancel' }}
            </button>
            <button type="submit" class="sr-btn sr-btn--primary sr-btn--sm" [disabled]="isSaving()">
              {{ isSaving() ? (isThai() ? 'กำลังบันทึก...' : 'Submitting...') : (isThai() ? 'ส่งคำขอ OT' : 'Submit OT') }}
            </button>
          </div>
        </form>
      </app-slide-over-drawer>

      <app-confirm-dialog
        [isOpen]="pendingCancelOtId() !== null"
        [title]="isThai() ? 'ยืนยันยกเลิกคำขอ OT' : 'Cancel OT request?'"
        [message]="isThai() ? 'ต้องการยกเลิกคำขอทำงานล่วงเวลารายการนี้หรือไม่?' : 'Are you sure you want to cancel this overtime request?'"
        [confirmLabel]="isThai() ? 'ยกเลิกคำขอ' : 'Cancel OT'"
        [cancelLabel]="isThai() ? 'กลับไป' : 'Keep'"
        tone="danger"
        [isSubmitting]="isSaving()"
        (confirmed)="confirmCancelOt()"
        (cancelled)="pendingCancelOtId.set(null)"
      />
    </section>
  `,
})
export class CoreAttendancePageComponent implements OnInit {
  private readonly coreApi = inject(CoreApi);
  private readonly destroyRef = inject(DestroyRef);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  protected readonly languageService = inject(LanguageService);

  private readonly leavesPanelRef = viewChild<CoreLeavesPanelComponent>('leavesPanel');
  protected readonly isThai = computed(() => this.languageService.language() === 'th');

  protected readonly shiftOptions: ComboOption[] = [
    { value: 'STD-09', label: 'STD-09 (09:00–18:00)' },
    { value: 'FLEX-10', label: 'FLEX-10 (10:00–19:00)' },
    { value: 'EARLY-08', label: 'EARLY-08 (08:00–17:00)' },
  ];
  protected readonly activeTab = signal('log');
  protected readonly records = signal<AttendanceItemDto[]>([]);
  protected readonly swaps = signal<ShiftSwapDto[]>([]);
  protected readonly otRequests = signal<OvertimeRequestDto[]>([]);
  protected readonly isLoading = signal(false);
  protected readonly isSaving = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly drawerOpen = signal(false);
  protected readonly otDrawerOpen = signal(false);
  protected readonly pendingCancelOtId = signal<string | null>(null);
  protected readonly workMode = signal<'OFFICE' | 'HYBRID' | 'REMOTE'>('OFFICE');
  protected readonly workModes: Array<'OFFICE' | 'HYBRID' | 'REMOTE'> = ['OFFICE', 'HYBRID', 'REMOTE'];

  protected swapDate = new Date(Date.now() + 86400000 * 2).toISOString().slice(0, 10);
  protected currentShift = 'STD-09';
  protected requestedShift = 'FLEX-10';
  protected swapReason = '';

  protected otDate = new Date().toISOString().slice(0, 10);
  protected otStart = '18:00';
  protected otEnd = '20:00';
  protected otHours = 2;
  protected otReason = '';

  protected readonly todayRecord = computed(() => {
    const today = new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10);
    return this.records().find((r) => r.workDate === today) ?? null;
  });

  protected readonly attendanceStats = computed<AttendanceBreakdownStats>(() => {
    const rows = this.records();
    let present = 0;
    let late = 0;
    let earlyOut = 0;
    let exception = 0;
    let onLeave = 0;
    let totalLateMinutes = 0;
    let totalOtMinutes = 0;
    let totalWorkedMinutes = 0;

    for (const r of rows) {
      totalLateMinutes += Math.max(0, r.lateMinutes ?? 0);
      totalOtMinutes += Math.max(0, r.overtimeMinutes ?? 0);
      if (r.clockInAt && r.clockOutAt) {
        const diffMs = new Date(r.clockOutAt).getTime() - new Date(r.clockInAt).getTime();
        if (diffMs > 0) {
          totalWorkedMinutes += Math.round(diffMs / 60000);
        }
      }

      const st = (r.status ?? '').toUpperCase();
      if (st === 'LEAVE' || st === 'ON_LEAVE') {
        onLeave++;
      } else if (st === 'ABSENT' || st === 'MISSING' || (!r.clockInAt && st !== 'HOLIDAY' && st !== 'OFFDAY')) {
        exception++;
      } else if (st === 'EARLY_OUT') {
        earlyOut++;
      } else if (st === 'LATE' || (r.lateMinutes ?? 0) > 0) {
        late++;
      } else {
        present++;
      }
    }

    const totalDays = rows.length;
    const punctualRate = totalDays > 0 ? Math.round((present / totalDays) * 100) : 0;
    const fmtMins = (mins: number) => {
      const h = Math.floor(mins / 60);
      const m = mins % 60;
      return this.isThai() ? `${h} ชม. ${String(m).padStart(2, '0')} นาที` : `${h}h ${String(m).padStart(2, '0')}m`;
    };

    return {
      totalDays,
      presentCount: present,
      lateCount: late,
      earlyOutCount: earlyOut,
      exceptionCount: exception,
      onLeaveCount: onLeave,
      punctualRate,
      lateOrEarlyCount: late + earlyOut,
      totalLateMinutes,
      totalWorkedText: fmtMins(totalWorkedMinutes),
      totalOtText: fmtMins(totalOtMinutes),
    };
  });

  protected readonly attendancePeriodLabel = computed(() => {
    const rows = this.records();
    if (rows.length === 0) return this.isThai() ? 'ยังไม่มีข้อมูลช่วงเวลา' : 'No recorded period';
    const sorted = [...rows].sort((a, b) => a.workDate.localeCompare(b.workDate));
    const first = formatDateShort(sorted[0].workDate);
    const last = formatDateShort(sorted[sorted.length - 1].workDate);
    return first === last ? first : `${first} - ${last}`;
  });

  protected readonly tabs = computed<UnderlineTabItem[]>(() => [
    { id: 'log', label: this.isThai() ? 'บันทึกเวลาเข้า-ออก' : 'Time Log', count: this.records().length },
    { id: 'swap', label: this.isThai() ? 'แลกกะทำงาน' : 'Shift Swap', count: this.swaps().length },
    { id: 'ot', label: this.isThai() ? 'ขอทำ OT' : 'Overtime (OT)', count: this.otRequests().length },
    { id: 'leaves', label: this.isThai() ? 'วันลา' : 'Leaves' },
  ]);

  protected readonly fmtDate = formatDateShort;
  protected readonly fmtTime = formatTimeShort;
  protected readonly toneOf = statusToneOf;
  protected readonly labelOf = statusLabelTh;

  ngOnInit(): void {
    const initialTab = this.route.snapshot.queryParamMap.get('tab');
    if (initialTab === 'log' || initialTab === 'swap' || initialTab === 'ot' || initialTab === 'leaves') {
      this.activeTab.set(initialTab);
    }
    this.loadAll();
  }

  protected selectTab(tabId: string): void {
    this.activeTab.set(tabId);
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { tab: tabId },
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }

  protected openLeavesDrawer(): void {
    this.leavesPanelRef()?.openDrawer();
  }

  protected loadAll(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);
    this.coreApi.getAttendance().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (rows) => { this.records.set(rows); this.isLoading.set(false); },
      error: (err) => {
        this.errorMessage.set(err?.error?.detail ?? err?.error?.title ?? 'Failed to load attendance');
        this.isLoading.set(false);
      },
    });
    this.coreApi.getShiftSwaps().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (rows) => this.swaps.set(rows),
      error: () => void 0,
    });
    this.coreApi.getOvertimeRequests().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (rows) => this.otRequests.set(rows),
      error: () => void 0,
    });
  }

  protected clockIn(): void {
    this.isSaving.set(true);
    this.coreApi.clockIn(this.workMode()).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => { this.isSaving.set(false); this.loadAll(); },
      error: (err) => { this.isSaving.set(false); this.errorMessage.set(err?.error?.detail ?? 'Clock-in failed'); },
    });
  }

  protected clockOut(): void {
    this.isSaving.set(true);
    this.coreApi.clockOut().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => { this.isSaving.set(false); this.loadAll(); },
      error: (err) => { this.isSaving.set(false); this.errorMessage.set(err?.error?.detail ?? 'Clock-out failed'); },
    });
  }

  protected submitSwap(): void {
    if (!this.swapReason.trim()) return;
    this.isSaving.set(true);
    this.coreApi.createShiftSwap({
      targetUserId: null,
      workDate: this.swapDate,
      currentShiftCode: this.currentShift,
      requestedShiftCode: this.requestedShift,
      reason: this.swapReason.trim(),
    }).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.isSaving.set(false);
        this.drawerOpen.set(false);
        this.swapReason = '';
        this.activeTab.set('swap');
        this.loadAll();
      },
      error: (err) => { this.isSaving.set(false); this.errorMessage.set(err?.error?.detail ?? 'Failed to create swap'); },
    });
  }

  protected cancelSwap(id: string): void {
    this.coreApi.cancelShiftSwap(id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => this.loadAll(),
      error: (err) => this.errorMessage.set(err?.error?.detail ?? 'Cancel failed'),
    });
  }

  protected submitOt(): void {
    if (!this.otReason.trim()) return;
    this.isSaving.set(true);
    this.coreApi.createOvertimeRequest({
      workDate: this.otDate,
      startTime: this.otStart,
      endTime: this.otEnd,
      hours: Number(this.otHours),
      reason: this.otReason.trim(),
    }).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.isSaving.set(false);
        this.otDrawerOpen.set(false);
        this.otReason = '';
        this.activeTab.set('ot');
        this.loadAll();
      },
      error: (err) => { this.isSaving.set(false); this.errorMessage.set(err?.error?.detail ?? 'OT request failed'); },
    });
  }

  protected confirmCancelOt(): void {
    const id = this.pendingCancelOtId();
    if (!id) return;
    this.isSaving.set(true);
    this.coreApi.cancelOvertimeRequest(id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => { this.isSaving.set(false); this.pendingCancelOtId.set(null); this.loadAll(); },
      error: (err) => { this.isSaving.set(false); this.pendingCancelOtId.set(null); this.errorMessage.set(err?.error?.detail ?? 'Cancel failed'); },
    });
  }
}
