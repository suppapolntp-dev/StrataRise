import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { StatusIndicatorComponent } from '../../../component/status-indicator/status-indicator.component';
import { LanguageService } from '../../../core/i18n/language.service';
import { formatTimeShort } from '../../../core/utils/core-format';
import { AttendanceItemDto } from '../../../types/core/core.types';

@Component({
  selector: 'app-attendance-checkin-card',
  imports: [StatusIndicatorComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="ac-card" [attr.aria-label]="isThai() ? 'สถานะการลงเวลาทำงานวันนี้' : 'Today attendance status'">
      <header class="ac-header">
        <div class="ac-meta">
          <div class="ac-title-row">
            <h2 class="ac-title">{{ isThai() ? 'การลงเวลาทำงานวันนี้' : "Today's Attendance" }}</h2>
            <app-status-indicator [label]="statusLabel()" [tone]="statusTone()" />
          </div>
          <p class="ac-subtitle tabular-nums">
            {{ formattedToday() }} · {{ workMode() }}
          </p>
        </div>

        <div class="ac-clock-block">
          <span class="ac-clock-label">{{ isThai() ? 'เวลาปัจจุบัน' : 'Current time' }}</span>
          <div class="ac-clock-readout">
            <svg class="ac-clock-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
              <circle cx="12" cy="12" r="9" />
              <path stroke-linecap="round" stroke-linejoin="round" d="M12 7v5l3 2" />
            </svg>
            <span class="ac-clock-value tabular-nums">{{ currentTimeText() }}</span>
          </div>
        </div>
      </header>

      <div class="ac-shift-strip">
        <div class="ac-shift-info">
          <svg class="ac-shift-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
            <rect x="3" y="4" width="18" height="17" rx="2" />
            <path stroke-linecap="round" d="M16 2v4M8 2v4M3 10h18" />
          </svg>
          <div class="ac-shift-text">
            <span class="ac-shift-caption">{{ isThai() ? 'กะงานวันนี้' : "Today's shift" }}</span>
            <span class="ac-shift-name">
              @if (record()?.shiftCode) {
                <span class="sr-mono-id">{{ record()!.shiftCode }}</span>
              } @else {
                {{ isThai() ? 'ไม่ระบุกะงานประจำวัน' : 'Standard schedule' }}
              }
            </span>
          </div>
        </div>

        <div class="ac-shift-hours">
          <span class="ac-shift-caption">{{ isThai() ? 'เวลากะมาตรฐาน' : 'Standard hours' }}</span>
          <span class="ac-shift-time tabular-nums">{{ shiftWindowText() }}</span>
        </div>
      </div>

      <div class="ac-metrics-grid">
        <div class="ac-metric-cell">
          <span class="ac-metric-label">{{ isThai() ? 'เวลาเข้างานจริง' : 'Actual Check-in' }}</span>
          <span class="ac-metric-value tabular-nums">{{ actualInText() }}</span>
        </div>

        <div class="ac-metric-cell">
          <span class="ac-metric-label">{{ isThai() ? 'เวลาออกงานจริง' : 'Actual Check-out' }}</span>
          <span class="ac-metric-value tabular-nums">{{ actualOutText() }}</span>
        </div>

        <div class="ac-metric-cell">
          <span class="ac-metric-label">{{ isThai() ? 'ชั่วโมงทำงานสุทธิ' : 'Net Worked Hours' }}</span>
          <span class="ac-metric-value tabular-nums">{{ workedDurationText() }}</span>
        </div>
      </div>

      <footer class="ac-actions">
        @if (!record()?.clockInAt) {
          <div style="display: flex; align-items: center; gap: 10px; flex-wrap: wrap;">
            <div class="sr-mode-chips">
              @for (mode of workModes; track mode) {
                <button
                  type="button"
                  class="sr-mode-chip"
                  [class.is-active]="workMode() === mode"
                  (click)="modeChange.emit(mode)"
                >
                  {{ mode }}
                </button>
              }
            </div>
            <button
              type="button"
              class="sr-btn sr-btn--primary ac-cta-punch"
              [disabled]="isSaving()"
              (click)="clockIn.emit()"
            >
              {{ isSaving() ? (isThai() ? 'กำลังบันทึกเวลาเข้างาน...' : 'Clocking in...') : (isThai() ? 'ลงเวลาเข้างาน (Check-in)' : 'Check In') }}
            </button>
          </div>
        } @else if (!record()?.clockOutAt) {
          <button
            type="button"
            class="sr-btn sr-btn--primary ac-cta-punch"
            [disabled]="isSaving()"
            (click)="clockOut.emit()"
          >
            {{ isSaving() ? (isThai() ? 'กำลังบันทึกเวลาออกงาน...' : 'Clocking out...') : (isThai() ? 'ลงเวลาออกงาน (Check-out)' : 'Check Out') }}
          </button>
        } @else {
          <span class="ac-completed-note">
            {{ isThai() ? 'ลงเวลาเข้า-ออกงานครบถ้วนแล้วสำหรับวันนี้' : 'Attendance completed for today' }}
          </span>
        }
      </footer>
    </section>
  `,
})
export class AttendanceCheckinCardComponent {
  private readonly language = inject(LanguageService);
  private readonly destroyRef = inject(DestroyRef);

  readonly record = input<AttendanceItemDto | null>(null);
  readonly workMode = input<'OFFICE' | 'HYBRID' | 'REMOTE'>('OFFICE');
  readonly isSaving = input<boolean>(false);

  readonly modeChange = output<'OFFICE' | 'HYBRID' | 'REMOTE'>();
  readonly clockIn = output<void>();
  readonly clockOut = output<void>();

  protected readonly workModes: Array<'OFFICE' | 'HYBRID' | 'REMOTE'> = ['OFFICE', 'HYBRID', 'REMOTE'];
  protected readonly isThai = computed(() => this.language.language() === 'th');
  protected readonly now = signal(new Date());

  constructor() {
    const timer = setInterval(() => this.now.set(new Date()), 1000);
    this.destroyRef.onDestroy(() => clearInterval(timer));
  }

  protected readonly currentTimeText = computed(() => {
    const d = this.now();
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    const ss = String(d.getSeconds()).padStart(2, '0');
    return `${hh}:${mm}:${ss}`;
  });

  protected readonly formattedToday = computed(() => {
    const d = this.now();
    if (this.isThai()) {
      return d.toLocaleDateString('th-TH', {
        weekday: 'long',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      });
    }
    return d.toLocaleDateString('en-US', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  });

  protected readonly statusLabel = computed(() => {
    const r = this.record();
    if (!r?.clockInAt) return this.isThai() ? 'ยังไม่ลงเวลาเข้างาน' : 'Not checked in';
    if (!r.clockOutAt) return this.isThai() ? 'กำลังทำงาน' : 'Working';
    return this.isThai() ? 'บันทึกครบแล้ว' : 'Completed';
  });

  protected readonly statusTone = computed<'success' | 'warning' | 'neutral'>(() => {
    const r = this.record();
    if (!r?.clockInAt) return 'neutral';
    if (!r.clockOutAt) return 'warning';
    return 'success';
  });

  protected readonly shiftWindowText = computed(() => {
    const code = this.record()?.shiftCode?.toUpperCase() ?? '';
    if (code === 'FLEX-10') return '10:00 – 19:00';
    if (code === 'EARLY-08') return '08:00 – 17:00';
    if (code === 'STD-09') return '09:00 – 18:00';
    return '—';
  });

  protected readonly actualInText = computed(() => {
    const at = this.record()?.clockInAt;
    return at ? formatTimeShort(at) : '—';
  });

  protected readonly actualOutText = computed(() => {
    const at = this.record()?.clockOutAt;
    return at ? formatTimeShort(at) : '—';
  });

  protected readonly workedDurationText = computed(() => {
    const r = this.record();
    if (!r?.clockInAt || !r.clockOutAt) return '—';
    const diffMs = new Date(r.clockOutAt).getTime() - new Date(r.clockInAt).getTime();
    if (diffMs <= 0) return '—';
    const totalMins = Math.round(diffMs / 60000);
    const h = Math.floor(totalMins / 60);
    const m = totalMins % 60;
    return this.isThai() ? `${h} ชม. ${String(m).padStart(2, '0')} นาที` : `${h}h ${String(m).padStart(2, '0')}m`;
  });
}
