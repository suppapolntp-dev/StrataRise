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
import { RouterLink } from '@angular/router';
import { CoreApi } from '../../../api/core.api';
import { EmptyStateComponent } from '../../../component/empty-state/empty-state.component';
import { StatusIndicatorComponent } from '../../../component/status-indicator/status-indicator.component';
import { LanguageService } from '../../../core/i18n/language.service';
import {
  StatusTone,
  formatCurrencyThb,
  formatDateShort,
  formatTimeShort,
  initialsOf,
  statusLabelTh,
  statusToneOf,
} from '../../../core/utils/core-format';
import {
  AttendanceItemDto,
  CoreDashboardDto,
  EmployeePayslipDto,
  LeaveBalanceDto,
} from '../../../types/core/core.types';

interface WeekDayTile {
  dateKey: string;
  weekdayLabel: string;
  dayNumber: string;
  timeLabel: string;
  tone: StatusTone;
  isToday: boolean;
}

interface LeaveMeterItem {
  label: string;
  remaining: number;
  percent: number;
}

interface QuickShortcut {
  route: string;
  labelTh: string;
  labelEn: string;
  descTh: string;
  descEn: string;
}

@Component({
  selector: 'app-core-dashboard-page',
  imports: [RouterLink, StatusIndicatorComponent, EmptyStateComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './core-dashboard-page.component.html',
})
export class CoreDashboardPageComponent implements OnInit {
  private readonly coreApi = inject(CoreApi);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly languageService = inject(LanguageService);

  protected readonly isThai = computed(() => this.languageService.language() === 'th');
  protected readonly data = signal<CoreDashboardDto | null>(null);
  protected readonly attendanceItems = signal<AttendanceItemDto[]>([]);
  protected readonly latestPayslip = signal<EmployeePayslipDto | null>(null);
  protected readonly leaveBalance = signal<LeaveBalanceDto | null>(null);

  protected readonly isLoading = signal(false);
  protected readonly isActing = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly actionError = signal<string | null>(null);
  protected readonly attendanceError = signal<string | null>(null);
  protected readonly payslipError = signal<string | null>(null);
  protected readonly leaveBalanceError = signal<string | null>(null);
  protected readonly toastMessage = signal<string | null>(null);

  protected readonly showSalary = signal(false);
  protected readonly shortcutsOpen = signal(false);
  protected readonly selectedMode = signal<'OFFICE' | 'HYBRID' | 'REMOTE'>('OFFICE');
  protected readonly workModes: Array<'OFFICE' | 'HYBRID' | 'REMOTE'> = ['OFFICE', 'HYBRID', 'REMOTE'];
  protected readonly nowTick = signal(new Date());

  protected readonly quickShortcuts: QuickShortcut[] = [
    {
      route: '/core/directory',
      labelTh: 'ทำเนียบพนักงาน & Org Chart',
      labelEn: 'Directory & Org Chart',
      descTh: 'ค้นหาเพื่อนร่วมงานและผังองค์กร',
      descEn: 'Find teammates and reporting lines',
    },
    {
      route: '/core/knowledge',
      labelTh: 'คู่มือ SOP & นโยบาย',
      labelEn: 'SOP & Knowledge Base',
      descTh: 'อ่านระเบียบและขั้นตอนการทำงาน',
      descEn: 'Policies, guides, and procedures',
    },
    {
      route: '/core/settings',
      labelTh: 'ตั้งค่าบัญชีและข้อมูลส่วนตัว',
      labelEn: 'Account & Personal Info',
      descTh: 'ธีม ภาษา การแจ้งเตือน และขอแก้ข้อมูล',
      descEn: 'Theme, language, alerts & profile edits',
    },
    {
      route: '/core/help',
      labelTh: 'ศูนย์ช่วยเหลือ',
      labelEn: 'Help Center',
      descTh: 'คู่มือการใช้งานและคำถามที่พบบ่อย',
      descEn: 'Product guides and FAQs',
    },
  ];

  protected readonly userInitials = computed(() => {
    const name = this.data()?.displayName;
    return name ? initialsOf(name) : 'SR';
  });

  protected readonly greetingLabel = computed(() => {
    const hour = this.nowTick().getHours();
    if (this.isThai()) {
      if (hour < 12) return 'สวัสดีตอนเช้า';
      if (hour < 17) return 'สวัสดีตอนบ่าย';
      return 'สวัสดีตอนเย็น';
    }
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  });

  protected readonly todayDateText = computed(() => {
    const locale = this.isThai() ? 'th-TH' : 'en-GB';
    return this.nowTick().toLocaleDateString(locale, {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  });

  protected readonly liveClockText = computed(() => {
    const d = this.data()?.todayAttendance;
    if (d?.clockOutAt && d.clockInAt) {
      return `${formatTimeShort(d.clockInAt)} – ${formatTimeShort(d.clockOutAt)}`;
    }
    return this.nowTick().toLocaleTimeString('th-TH', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    });
  });

  protected readonly heroStatusTone = computed<StatusTone>(() => {
    const att = this.data()?.todayAttendance;
    if (!att?.clockInAt) return 'neutral';
    if (att.clockOutAt) return 'success';
    return statusToneOf(att.status);
  });

  protected readonly heroStatusText = computed(() => {
    const att = this.data()?.todayAttendance;
    if (!att?.clockInAt) {
      return this.isThai() ? 'ยังไม่ได้ลงเวลาเข้างานวันนี้' : 'Not clocked in yet';
    }
    if (att.clockOutAt) {
      return this.isThai() ? 'ลงเวลาออกงานเรียบร้อยแล้ว' : 'Completed shift for today';
    }
    const label = this.isThai() ? statusLabelTh(att.status) : att.status.replace(/_/g, ' ');
    return this.isThai() ? `กำลังปฏิบัติงาน · ${label}` : `Working · ${label}`;
  });

  protected readonly elapsedWorkText = computed(() => {
    const att = this.data()?.todayAttendance;
    if (!att?.clockInAt || att.clockOutAt) return null;
    const startMs = new Date(att.clockInAt).getTime();
    if (Number.isNaN(startMs)) return null;
    const diffMin = Math.max(0, Math.floor((this.nowTick().getTime() - startMs) / 60000));
    const hrs = Math.floor(diffMin / 60);
    const mins = diffMin % 60;
    return this.isThai() ? `ทำงานแล้ว ${hrs} ชม. ${mins} นาที` : `${hrs}h ${mins}m elapsed`;
  });

  protected readonly weekStrip = computed<WeekDayTile[]>(() => {
    const today = this.nowTick();
    const todayKey = this.toDateKey(today);
    const byDate = new Map<string, AttendanceItemDto>();
    for (const row of this.attendanceItems()) {
      byDate.set(row.workDate.slice(0, 10), row);
    }

    const locale = this.isThai() ? 'th-TH' : 'en-US';
    const result: WeekDayTile[] = [];
    for (let i = 6; i >= 0; i--) {
      const dt = new Date(today);
      dt.setDate(today.getDate() - i);
      const key = this.toDateKey(dt);
      const record = byDate.get(key);

      let timeLabel = '—';
      let tone: StatusTone = 'neutral';
      if (record) {
        tone = statusToneOf(record.status);
        if (record.clockInAt) {
          timeLabel = formatTimeShort(record.clockInAt);
        } else {
          timeLabel = this.isThai() ? statusLabelTh(record.status) : record.status.slice(0, 5);
        }
      }

      result.push({
        dateKey: key,
        weekdayLabel: dt.toLocaleDateString(locale, { weekday: 'short' }),
        dayNumber: String(dt.getDate()),
        timeLabel,
        tone,
        isToday: key === todayKey,
      });
    }
    return result;
  });

  protected readonly leaveMeters = computed<LeaveMeterItem[]>(() => {
    const d = this.data();
    const bal = this.leaveBalance();
    const annual = bal?.annualRemaining ?? d?.annualLeaveRemaining ?? 0;
    const sick = bal?.sickRemaining ?? d?.sickLeaveRemaining ?? 0;
    const personal = bal?.personalRemaining ?? 0;
    const maxDays = Math.max(1, annual, sick, bal ? personal : 0);
    const rows: LeaveMeterItem[] = [
      {
        label: this.isThai() ? 'ลาพักร้อน' : 'Annual leave',
        remaining: annual,
        percent: Math.round((annual / maxDays) * 100),
      },
      {
        label: this.isThai() ? 'ลาป่วย' : 'Sick leave',
        remaining: sick,
        percent: Math.round((sick / maxDays) * 100),
      },
    ];
    if (bal) {
      rows.push({
        label: this.isThai() ? 'ลากิจ' : 'Personal leave',
        remaining: personal,
        percent: Math.round((personal / maxDays) * 100),
      });
    }
    return rows;
  });

  protected readonly fmtMoney = formatCurrencyThb;
  protected readonly fmtTime = formatTimeShort;
  protected readonly fmtDate = formatDateShort;
  protected readonly initials = initialsOf;
  protected readonly toneOf = statusToneOf;
  protected readonly labelOf = statusLabelTh;

  ngOnInit(): void {
    const timer = setInterval(() => this.nowTick.set(new Date()), 1000);
    this.destroyRef.onDestroy(() => clearInterval(timer));
    this.refreshAll();
  }

  protected modeLabel(mode: 'OFFICE' | 'HYBRID' | 'REMOTE'): string {
    if (!this.isThai()) return mode.charAt(0) + mode.slice(1).toLowerCase();
    if (mode === 'OFFICE') return 'ออฟฟิศ';
    if (mode === 'HYBRID') return 'ไฮบริด';
    return 'รีโมท';
  }

  protected refreshAll(): void {
    this.loadDashboard();
    this.loadWeeklyAttendance();
    this.loadPayslip();
    this.loadLeaveBalance();
  }

  protected loadDashboard(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);
    this.coreApi
      .getDashboard()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          this.data.set(res);
          this.isLoading.set(false);
        },
        error: (err) => {
          this.data.set(null);
          this.errorMessage.set(err?.error?.detail ?? err?.error?.title ?? 'Unable to connect to API.');
          this.isLoading.set(false);
        },
      });
  }

  protected loadWeeklyAttendance(): void {
    this.attendanceError.set(null);
    const today = new Date();
    const from = new Date(today);
    from.setDate(today.getDate() - 6);
    this.coreApi
      .getAttendance(this.toDateKey(from), this.toDateKey(today))
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (items) => this.attendanceItems.set(items),
        error: (err) => {
          this.attendanceItems.set([]);
          this.attendanceError.set(err?.error?.detail ?? err?.error?.title ?? (this.isThai() ? 'โหลดประวัติ 7 วันไม่สำเร็จ' : 'Failed to load weekly attendance'));
        },
      });
  }

  protected loadPayslip(): void {
    this.payslipError.set(null);
    this.coreApi
      .getPayslips()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (list) => {
          if (list.length === 0) {
            this.latestPayslip.set(null);
            return;
          }
          const sorted = [...list].sort((a, b) => b.payDate.localeCompare(a.payDate));
          this.latestPayslip.set(sorted[0]);
        },
        error: (err) => {
          this.latestPayslip.set(null);
          this.payslipError.set(err?.error?.detail ?? err?.error?.title ?? (this.isThai() ? 'โหลดสลิปไม่สำเร็จ' : 'Unable to load payslip'));
        },
      });
  }

  protected loadLeaveBalance(): void {
    this.leaveBalanceError.set(null);
    this.coreApi
      .getLeaves()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => this.leaveBalance.set(res.balance),
        error: (err) => {
          this.leaveBalance.set(null);
          this.leaveBalanceError.set(err?.error?.detail ?? err?.error?.title ?? (this.isThai() ? 'โหลดโควตาวันลาไม่สำเร็จ' : 'Unable to load leave balance'));
        },
      });
  }

  protected clockIn(): void {
    this.isActing.set(true);
    this.actionError.set(null);
    this.coreApi
      .clockIn(this.selectedMode())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.isActing.set(false);
          this.showToast(this.isThai() ? 'ลงเวลาเข้างานเรียบร้อยแล้ว' : 'Clocked in successfully');
          this.loadDashboard();
          this.loadWeeklyAttendance();
        },
        error: (err) => {
          this.isActing.set(false);
          this.actionError.set(err?.error?.detail ?? err?.error?.title ?? (this.isThai() ? 'ลงเวลาเข้างานไม่สำเร็จ' : 'Clock-in failed'));
        },
      });
  }

  protected clockOut(): void {
    this.isActing.set(true);
    this.actionError.set(null);
    this.coreApi
      .clockOut()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.isActing.set(false);
          this.showToast(this.isThai() ? 'ลงเวลาออกงานเรียบร้อยแล้ว' : 'Clocked out successfully');
          this.loadDashboard();
          this.loadWeeklyAttendance();
        },
        error: (err) => {
          this.isActing.set(false);
          this.actionError.set(err?.error?.detail ?? err?.error?.title ?? (this.isThai() ? 'ลงเวลาออกงานไม่สำเร็จ' : 'Clock-out failed'));
        },
      });
  }

  private toDateKey(dt: Date): string {
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, '0');
    const d = String(dt.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  private showToast(msg: string): void {
    this.toastMessage.set(msg);
    setTimeout(() => this.toastMessage.set(null), 2600);
  }
}
