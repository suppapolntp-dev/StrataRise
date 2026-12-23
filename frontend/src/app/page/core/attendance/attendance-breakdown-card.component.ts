import { ChangeDetectionStrategy, Component, computed, inject, input, output, signal } from '@angular/core';
import { LanguageService } from '../../../core/i18n/language.service';

export interface AttendanceBreakdownStats {
  totalDays: number;
  presentCount: number;
  lateCount: number;
  earlyOutCount: number;
  exceptionCount: number;
  onLeaveCount: number;
  punctualRate: number;
  lateOrEarlyCount?: number;
  totalLateMinutes?: number;
  totalWorkedText?: string;
  totalOtText?: string;
}

interface DonutSliceVm {
  id: string;
  label: string;
  count: number;
  strokeDasharray: string;
  strokeDashoffset: number;
}

interface BreakdownBarVm {
  id: string;
  label: string;
  count: number;
  total: number;
  percent: number;
  barClass: string;
}

@Component({
  selector: 'app-attendance-breakdown-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <article class="ab-card">
      <header class="ab-header">
        <div>
          <h2 class="ab-title">{{ isThai() ? 'รายละเอียดเวลาทำงาน' : 'Attendance Breakdown' }}</h2>
          <p class="ab-subtitle tabular-nums">{{ periodLabel() }}</p>
        </div>

        <div class="ab-header-right">
          <nav class="ab-tabs" role="tablist" [attr.aria-label]="isThai() ? 'มุมมองสรุปเวลาทำงาน' : 'Attendance summary view'">
            <button
              type="button"
              role="tab"
              class="ab-tab"
              [class.is-active]="activeTab() === 'DONUT'"
              [attr.aria-selected]="activeTab() === 'DONUT'"
              (click)="activeTab.set('DONUT')"
            >
              {{ isThai() ? 'กราฟสัดส่วน' : 'Breakdown' }}
            </button>
            <button
              type="button"
              role="tab"
              class="ab-tab"
              [class.is-active]="activeTab() === 'SUMMARY'"
              [attr.aria-selected]="activeTab() === 'SUMMARY'"
              (click)="activeTab.set('SUMMARY')"
            >
              {{ isThai() ? 'สรุปช่วงที่เลือก' : 'Period Summary' }}
            </button>
          </nav>

          @if (showAdjustmentAction()) {
            <button type="button" class="sr-btn sr-btn--primary sr-btn--sm" (click)="requestAdjustment.emit()">
              {{ isThai() ? 'ยื่นคำขอแก้ไขเวลา' : 'Request Adjustment' }}
            </button>
          }
        </div>
      </header>

      @if (activeTab() === 'DONUT') {
        <div class="ab-body">
          <div class="ab-donut-wrap">
            <svg viewBox="0 0 144 144" class="ab-donut-svg" role="img" [attr.aria-label]="isThai() ? 'กราฟโดนัทสัดส่วนสถานะการลงเวลา' : 'Attendance breakdown donut chart'">
              @if (showDonutTrack()) {
                <circle cx="72" cy="72" r="56" class="ab-donut-track" />
              }
              @for (seg of donutSegments(); track seg.id) {
                <circle
                  cx="72"
                  cy="72"
                  r="56"
                  class="ab-donut-seg"
                  [class.ab-seg-present]="seg.id === 'present'"
                  [class.ab-seg-late]="seg.id === 'late'"
                  [class.ab-seg-early]="seg.id === 'early-out'"
                  [class.ab-seg-exception]="seg.id === 'exception'"
                  [class.ab-seg-leave]="seg.id === 'leave'"
                  [attr.stroke-dasharray]="seg.strokeDasharray"
                  [attr.stroke-dashoffset]="seg.strokeDashoffset"
                >
                  <title>{{ seg.label }}: {{ seg.count }}</title>
                </circle>
              }
            </svg>

            <div class="ab-donut-center">
              <strong class="ab-center-val tabular-nums">{{ stats().punctualRate }}%</strong>
              <span class="ab-center-cap">{{ isThai() ? 'ตรงเวลา' : 'On time' }}</span>
            </div>
          </div>

          <div class="ab-bars-list" [attr.aria-label]="isThai() ? 'สัดส่วนสถานะการลงเวลาแต่ละประเภท' : 'Attendance status bars'">
            @for (bar of breakdownBars(); track bar.id) {
              <div class="ab-bar-row">
                <div class="ab-bar-meta">
                  <span class="ab-bar-label">{{ bar.label }}</span>
                  <span class="ab-bar-fraction tabular-nums">{{ bar.count }} / {{ bar.total }}</span>
                </div>
                <div class="ab-bar-track" role="progressbar" [attr.aria-valuenow]="bar.percent" aria-valuemin="0" aria-valuemax="100">
                  <div class="ab-bar-fill" [class]="bar.barClass" [style.width.%]="bar.percent"></div>
                </div>
              </div>
            }
          </div>
        </div>
      } @else {
        <div class="ab-kpi-grid" [attr.aria-label]="isThai() ? 'สรุปเวลาทำงานในช่วงที่เลือก' : 'Attendance summary'">
          <article class="ab-kpi-tile">
            <div class="ab-tile-top">
              <span class="ab-tile-label">{{ isThai() ? 'วันทำงานที่มีข้อมูล' : 'Recorded Days' }}</span>
              <span class="ab-tile-period">{{ isThai() ? 'ช่วงที่เลือก' : 'Selected' }}</span>
            </div>
            <div class="ab-tile-bottom">
              <strong class="ab-tile-value tabular-nums">{{ stats().totalDays }} {{ isThai() ? 'วัน' : 'd' }}</strong>
              <span class="ab-tile-sub tabular-nums">{{ isThai() ? 'ลงเวลาปกติ' : 'Normal' }} {{ stats().presentCount }} {{ isThai() ? 'วัน' : 'd' }}</span>
            </div>
          </article>

          <article class="ab-kpi-tile">
            <div class="ab-tile-top">
              <span class="ab-tile-label">{{ isThai() ? 'อัตราตรงเวลา' : 'Punctuality Rate' }}</span>
              <span class="ab-tile-period">{{ isThai() ? '30 วัน' : '30 days' }}</span>
            </div>
            <div class="ab-tile-bottom">
              <strong class="ab-tile-value tabular-nums">{{ stats().punctualRate }}%</strong>
              <span class="ab-tile-sub tabular-nums">{{ stats().totalWorkedText || (isThai() ? '0 ชม. 00 นาที' : '0h 00m') }}</span>
            </div>
          </article>

          <article class="ab-kpi-tile">
            <div class="ab-tile-top">
              <span class="ab-tile-label">{{ isThai() ? 'มาสาย / ออกก่อน' : 'Late / Early Out' }}</span>
              <span class="ab-tile-period">{{ isThai() ? 'สะสม' : 'Total' }}</span>
            </div>
            <div class="ab-tile-bottom">
              <strong class="ab-tile-value tabular-nums">{{ stats().lateOrEarlyCount ?? (stats().lateCount + stats().earlyOutCount) }} {{ isThai() ? 'ครั้ง' : 'x' }}</strong>
              <span class="ab-tile-sub tabular-nums">{{ isThai() ? 'สายรวม' : 'Late' }} {{ stats().totalLateMinutes ?? 0 }} {{ isThai() ? 'นาที' : 'm' }}</span>
            </div>
          </article>

          <article class="ab-kpi-tile">
            <div class="ab-tile-top">
              <span class="ab-tile-label">{{ isThai() ? 'ลืมลงเวลา / ขาดงาน' : 'Missed / Absent' }}</span>
              <span class="ab-tile-period">OT</span>
            </div>
            <div class="ab-tile-bottom">
              <strong class="ab-tile-value tabular-nums">{{ stats().exceptionCount }} {{ isThai() ? 'ครั้ง' : 'x' }}</strong>
              <span class="ab-tile-sub tabular-nums">OT {{ stats().totalOtText || (isThai() ? '0 ชม. 00 นาที' : '0h 00m') }}</span>
            </div>
          </article>
        </div>
      }
    </article>
  `,
})
export class AttendanceBreakdownCardComponent {
  private readonly language = inject(LanguageService);

  readonly stats = input.required<AttendanceBreakdownStats>();
  readonly periodLabel = input<string>('30 วันล่าสุด');
  readonly showAdjustmentAction = input<boolean>(false);
  readonly requestAdjustment = output<void>();

  protected readonly isThai = computed(() => this.language.language() === 'th');
  readonly activeTab = signal<'DONUT' | 'SUMMARY'>('DONUT');

  private readonly donutRadius = 56;
  private readonly donutCircumference = 2 * Math.PI * this.donutRadius;
  private readonly sliceGapPx = 3;

  protected readonly showDonutTrack = computed(() => {
    const s = this.stats();
    const sum = s.presentCount + s.lateCount + s.earlyOutCount + s.exceptionCount + s.onLeaveCount;
    return sum <= 0 || s.totalDays > sum;
  });

  protected readonly donutSegments = computed<DonutSliceVm[]>(() => {
    const s = this.stats();
    const rawSlices = [
      { id: 'present', label: this.isThai() ? 'มาตรงเวลา (ปกติ)' : 'On time (Normal)', count: s.presentCount },
      { id: 'late', label: this.isThai() ? 'มาสาย' : 'Late', count: s.lateCount },
      { id: 'early-out', label: this.isThai() ? 'ออกก่อน' : 'Early out', count: s.earlyOutCount },
      { id: 'exception', label: this.isThai() ? 'ลืมลงเวลา / ขาดงาน' : 'Missed / Absent', count: s.exceptionCount },
      { id: 'leave', label: this.isThai() ? 'วันลา' : 'Leave', count: s.onLeaveCount },
    ];

    const activeSlices = rawSlices.filter((slice) => slice.count > 0);
    const totalCount = activeSlices.reduce((acc, slice) => acc + slice.count, 0);
    if (totalCount <= 0) {
      return [];
    }

    const gapPx = activeSlices.length > 1 ? this.sliceGapPx : 0;
    const segments: DonutSliceVm[] = [];
    let cumulativeLength = 0;

    for (const slice of activeSlices) {
      const rawLength = (slice.count / totalCount) * this.donutCircumference;
      const visibleLength = Math.max(0, rawLength - gapPx);
      segments.push({
        id: slice.id,
        label: slice.label,
        count: slice.count,
        strokeDasharray: `${visibleLength.toFixed(2)} ${this.donutCircumference.toFixed(2)}`,
        strokeDashoffset: -cumulativeLength,
      });
      cumulativeLength += rawLength;
    }

    return segments;
  });

  protected readonly breakdownBars = computed<BreakdownBarVm[]>(() => {
    const s = this.stats();
    const denominator = Math.max(1, s.totalDays);

    const rows = [
      { id: 'present', label: this.isThai() ? 'มาตรงเวลา (ปกติ)' : 'On time (Normal)', count: s.presentCount, barClass: 'ab-bar-present' },
      { id: 'late', label: this.isThai() ? 'มาสาย' : 'Late', count: s.lateCount, barClass: 'ab-bar-late' },
      { id: 'early-out', label: this.isThai() ? 'ออกก่อน' : 'Early out', count: s.earlyOutCount, barClass: 'ab-bar-early' },
      { id: 'exception', label: this.isThai() ? 'ลืมลงเวลา / ขาดงาน' : 'Missed / Absent', count: s.exceptionCount, barClass: 'ab-bar-exception' },
      { id: 'leave', label: this.isThai() ? 'วันลา' : 'Leave', count: s.onLeaveCount, barClass: 'ab-bar-leave' },
    ];

    return rows.map((row) => ({
      id: row.id,
      label: row.label,
      count: row.count,
      total: s.totalDays,
      percent: Math.min(100, Math.round((row.count / denominator) * 100)),
      barClass: row.barClass,
    }));
  });
}
