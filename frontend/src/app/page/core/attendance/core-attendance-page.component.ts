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
import { StatusIndicatorComponent } from '../../../component/status-indicator/status-indicator.component';
import { UnderlineTabItem, UnderlineTabsComponent } from '../../../component/underline-tabs/underline-tabs.component';
import { LanguageService } from '../../../core/i18n/language.service';
import { formatDateShort, formatTimeShort, statusLabelTh, statusToneOf } from '../../../core/utils/core-format';
import { AttendanceItemDto, OvertimeRequestDto, ShiftSwapDto } from '../../../types/core/core.types';

@Component({
  selector: 'app-core-attendance-page',
  imports: [
    FormsModule,
    RouterLink,
    UnderlineTabsComponent,
    StatusIndicatorComponent,
    EmptyStateComponent,
    SlideOverDrawerComponent,
    ConfirmDialogComponent,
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
          <a class="sr-btn sr-btn--secondary sr-btn--sm" routerLink="/core/leaves">
            {{ isThai() ? 'ไปหน้าวันลา' : 'Leave Management' }}
          </a>
          @if (activeTab() === 'ot') {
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

      <app-underline-tabs [tabs]="tabs()" [activeId]="activeTab()" (tabSelect)="activeTab.set($event)" />

      @if (errorMessage()) {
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
        <div class="sr-panel" style="margin-bottom: 16px;">
          <div class="sr-panel__body">
            <div class="sr-clock-hero">
              <div>
                <span class="sr-kpi-card__label">{{ isThai() ? 'สถานะวันนี้' : "Today's status" }}</span>
                <div class="sr-clock-time" style="margin-top: 4px;">
                  @if (todayRecord()?.clockInAt) {
                    {{ fmtTime(todayRecord()!.clockInAt) }}
                    @if (todayRecord()?.clockOutAt) { — {{ fmtTime(todayRecord()!.clockOutAt) }} }
                  } @else {
                    {{ isThai() ? 'ยังไม่ลงเวลา' : 'Not clocked in' }}
                  }
                </div>
              </div>
              <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
                @if (!todayRecord()?.clockInAt) {
                  <div class="sr-mode-chips">
                    @for (mode of workModes; track mode) {
                      <button type="button" class="sr-mode-chip" [class.is-active]="workMode() === mode" (click)="workMode.set(mode)">{{ mode }}</button>
                    }
                  </div>
                  <button type="button" class="sr-btn sr-btn--primary sr-btn--sm" [disabled]="isSaving()" (click)="clockIn()">
                    {{ isThai() ? 'ลงเวลาเข้างาน' : 'Clock In' }}
                  </button>
                } @else if (!todayRecord()?.clockOutAt) {
                  <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" [disabled]="isSaving()" (click)="clockOut()">
                    {{ isThai() ? 'ลงเวลาออกงาน' : 'Clock Out' }}
                  </button>
                } @else {
                  <app-status-indicator tone="success" [label]="isThai() ? 'บันทึกครบแล้ว' : 'Completed'" />
                }
              </div>
            </div>
          </div>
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
      } @else {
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
              <select class="sr-field-select" [(ngModel)]="currentShift" name="currentShift">
                <option value="STD-09">STD-09 (09:00–18:00)</option>
                <option value="FLEX-10">FLEX-10 (10:00–19:00)</option>
                <option value="EARLY-08">EARLY-08 (08:00–17:00)</option>
              </select>
            </div>
            <div>
              <label class="sr-field-label">{{ isThai() ? 'กะที่ต้องการ' : 'Requested shift' }}</label>
              <select class="sr-field-select" [(ngModel)]="requestedShift" name="requestedShift">
                <option value="FLEX-10">FLEX-10 (10:00–19:00)</option>
                <option value="EARLY-08">EARLY-08 (08:00–17:00)</option>
                <option value="STD-09">STD-09 (09:00–18:00)</option>
              </select>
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
  protected readonly languageService = inject(LanguageService);

  protected readonly isThai = computed(() => this.languageService.language() === 'th');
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

  protected readonly tabs = computed<UnderlineTabItem[]>(() => [
    { id: 'log', label: this.isThai() ? 'บันทึกเวลาเข้า-ออก' : 'Time Log', count: this.records().length },
    { id: 'swap', label: this.isThai() ? 'แลกกะทำงาน' : 'Shift Swap', count: this.swaps().length },
    { id: 'ot', label: this.isThai() ? 'ขอทำ OT' : 'Overtime (OT)', count: this.otRequests().length },
  ]);

  protected readonly fmtDate = formatDateShort;
  protected readonly fmtTime = formatTimeShort;
  protected readonly toneOf = statusToneOf;
  protected readonly labelOf = statusLabelTh;

  ngOnInit(): void {
    this.loadAll();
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
