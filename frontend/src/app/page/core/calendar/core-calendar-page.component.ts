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
import { DatePickerModalComponent } from '../../../component/date-picker-modal/date-picker-modal.component';
import { SlideOverDrawerComponent } from '../../../component/drawer/slide-over-drawer.component';
import { EmptyStateComponent } from '../../../component/empty-state/empty-state.component';
import { KpiCardComponent } from '../../../component/kpi-card/kpi-card.component';
import { ComboOption, SelectDropdownComponent } from '../../../component/select-dropdown/select-dropdown.component';
import { StatusIndicatorComponent, StatusTone } from '../../../component/status-indicator/status-indicator.component';
import { LanguageService } from '../../../core/i18n/language.service';
import { formatDateShort } from '../../../core/utils/core-format';
import { CoreCalendarEventDto } from '../../../types/core/core.types';

interface CalendarDayCell {
  iso: string;
  dayNum: number;
  isCurrentMonth: boolean;
  isToday: boolean;
  events: CoreCalendarEventDto[];
}

@Component({
  selector: 'app-core-calendar-page',
  imports: [FormsModule, SlideOverDrawerComponent, EmptyStateComponent, KpiCardComponent, StatusIndicatorComponent, SelectDropdownComponent, DatePickerModalComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="sr-page">
      <header class="sr-page-header">
        <div class="sr-page-heading">
          <div class="sr-title-row">
            <h1 class="sr-page-title">{{ isThai() ? 'ปฏิทินบริษัท & นัดส่วนตัว' : 'Calendar & Schedule' }}</h1>
            <span class="sr-title-count">{{ events().length }}</span>
          </div>
          <p class="sr-page-subtitle">
            {{ isThai() ? 'ดูวันหยุดบริษัท กิจกรรมองค์กร และจัดการตารางนัดหมายส่วนตัวของคุณ' : 'View company holidays, events, and manage your personal schedule' }}
          </p>
        </div>
        <div class="sr-header-actions">
          <div class="att-range-nav">
            <button type="button" class="att-range-nav__btn" (click)="shiftMonth(-1)">‹</button>
            <span class="att-range-nav__label">{{ monthLabel() }}</span>
            <button type="button" class="att-range-nav__btn" (click)="shiftMonth(1)">›</button>
          </div>
          <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="goToday()">
            {{ isThai() ? 'วันนี้' : 'Today' }}
          </button>
          <button type="button" class="sr-btn sr-btn--primary sr-btn--sm" (click)="openCreate()">
            {{ isThai() ? 'เพิ่มนัดส่วนตัว' : 'New Personal Event' }}
          </button>
        </div>
      </header>

      <div class="sr-kpi-band sr-kpi-band--4">
        <app-kpi-card
          [label]="isThai() ? 'รายการทั้งหมด' : 'Total events'"
          [value]="'' + events().length"
          [meta]="monthLabel()"
        />
        <app-kpi-card
          [label]="isThai() ? 'วันหยุดบริษัท' : 'Holidays'"
          [value]="'' + holidayCount()"
          [meta]="isThai() ? 'วันหยุดทางการ' : 'Official holidays'"
        />
        <app-kpi-card
          [label]="isThai() ? 'กิจกรรมองค์กร' : 'Company events'"
          [value]="'' + companyEventCount()"
          [meta]="isThai() ? 'ประกาศโดยบริษัท' : 'Org schedule'"
        />
        <app-kpi-card
          [label]="isThai() ? 'นัดส่วนตัว' : 'Personal'"
          [value]="'' + personalCount()"
          [meta]="isThai() ? 'ตารางของคุณ' : 'Your notes'"
        />
      </div>

      @if (errorMessage()) {
        <div class="sr-error-banner" role="alert">
          <app-status-indicator tone="danger" [label]="errorMessage()!" />
          <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="load()">{{ isThai() ? 'ลองใหม่' : 'Retry' }}</button>
        </div>
      } @else {
        <div class="cal-grid-wrap">
          <div class="cal-weekdays">
            @for (wd of weekdays(); track wd) {
              <div class="cal-weekday">{{ wd }}</div>
            }
          </div>
          <div class="cal-grid">
            @for (cell of dayCells(); track cell.iso) {
              <div class="cal-day" [class.is-other-month]="!cell.isCurrentMonth" [class.is-today]="cell.isToday">
                <div class="cal-day__num">{{ cell.dayNum }}</div>
                @for (ev of cell.events; track ev.id) {
                  <button type="button" class="cal-event-item" (click)="openEvent(ev)" [title]="ev.title">
                    <span class="cal-dot" [class]="dotClass(ev)"></span>
                    <span>{{ ev.title }}</span>
                  </button>
                }
              </div>
            }
          </div>
        </div>

        <div class="sr-table-panel" style="margin-top: 14px;">
          <div class="sr-table-toolbar">
            <strong style="font-size: 0.9375rem;">{{ isThai() ? 'รายการในเดือนนี้' : 'Events This Month' }}</strong>
            <div class="sr-toolbar__right">
              <span class="sr-cell-sub"><span class="cal-dot cal-dot--holiday"></span> {{ isThai() ? 'วันหยุด' : 'Holiday' }}</span>
              <span class="sr-cell-sub"><span class="cal-dot cal-dot--company"></span> {{ isThai() ? 'กิจกรรมบริษัท' : 'Company' }}</span>
              <span class="sr-cell-sub"><span class="cal-dot cal-dot--personal"></span> {{ isThai() ? 'ส่วนตัว' : 'Personal' }}</span>
            </div>
          </div>
          @if (events().length === 0) {
            <app-empty-state
              [title]="isThai() ? 'ยังไม่มีวันหยุดหรือนัดหมายในเดือนนี้' : 'No events in this month'"
              [actionLabel]="isThai() ? 'เพิ่มนัดส่วนตัว' : 'Add Personal Event'"
              (action)="openCreate()"
            />
          } @else {
            <div class="sr-table-scroll">
              <table class="sr-table">
                <thead>
                  <tr>
                    <th class="col-date">{{ isThai() ? 'วันที่' : 'Date' }}</th>
                    <th>{{ isThai() ? 'หัวข้อ' : 'Title' }}</th>
                    <th>{{ isThai() ? 'ประเภท' : 'Type' }}</th>
                    <th>{{ isThai() ? 'ผู้สร้าง' : 'Owner' }}</th>
                    <th class="col-actions">{{ isThai() ? 'จัดการ' : 'Actions' }}</th>
                  </tr>
                </thead>
                <tbody>
                  @for (ev of events(); track ev.id) {
                    <tr>
                      <td class="col-date">{{ fmtDate(ev.startDate) }}@if (ev.endDate !== ev.startDate) { – {{ fmtDate(ev.endDate) }} }</td>
                      <td>
                        <div style="font-weight: 500;">{{ ev.title }}</div>
                        @if (ev.notes) { <div class="sr-cell-sub">{{ ev.notes }}</div> }
                      </td>
                      <td><app-status-indicator [tone]="eventTone(ev)" [label]="eventLabel(ev)" /></td>
                      <td>{{ ev.ownerName }}</td>
                      <td class="col-actions">
                        @if (ev.scope === 'PERSONAL') {
                          <div class="sr-row-actions">
                            <button type="button" class="sr-link-btn" (click)="openEvent(ev)">{{ isThai() ? 'แก้ไข' : 'Edit' }}</button>
                            <button type="button" class="sr-link-btn" (click)="remove(ev.id)">{{ isThai() ? 'ลบ' : 'Delete' }}</button>
                          </div>
                        } @else {
                          <span class="sr-cell-sub">{{ isThai() ? 'ส่วนกลาง' : 'Company' }}</span>
                        }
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
        [title]="drawerReadonly() ? (isThai() ? 'รายละเอียดกิจกรรมบริษัท' : 'Event Details') : editingId() ? (isThai() ? 'แก้ไขนัดส่วนตัว' : 'Edit Personal Event') : (isThai() ? 'เพิ่มนัดส่วนตัว' : 'New Personal Event')"
        (close)="drawerOpen.set(false)"
      >
        <form class="sr-form-stack" (ngSubmit)="save()">
          <div>
            <label class="sr-field-label">{{ isThai() ? 'หัวข้อ *' : 'Title *' }}</label>
            <input type="text" class="sr-field-input" [(ngModel)]="formTitle" name="title" [readonly]="drawerReadonly()" required />
          </div>
          <div class="sr-form-grid-2">
            <div>
              <label class="sr-field-label">{{ isThai() ? 'วันที่เริ่ม *' : 'Start Date *' }}</label>
              <button
                type="button"
                class="cal-date-trigger"
                [disabled]="drawerReadonly()"
                (click)="openDatePicker('start')"
              >
                <span>{{ formStart ? fmtDate(formStart) : (isThai() ? 'เลือกวันที่' : 'Pick date') }}</span>
                <span aria-hidden="true">▾</span>
              </button>
            </div>
            <div>
              <label class="sr-field-label">{{ isThai() ? 'วันที่สิ้นสุด *' : 'End Date *' }}</label>
              <button
                type="button"
                class="cal-date-trigger"
                [disabled]="drawerReadonly()"
                (click)="openDatePicker('end')"
              >
                <span>{{ formEnd ? fmtDate(formEnd) : (isThai() ? 'เลือกวันที่' : 'Pick date') }}</span>
                <span aria-hidden="true">▾</span>
              </button>
            </div>
          </div>
          @if (!drawerReadonly()) {
            <div>
              <label class="sr-field-label">{{ isThai() ? 'การมองเห็น' : 'Visibility' }}</label>
              <app-select-dropdown
                [options]="visibilityOptions()"
                [value]="formVisibility"
                (valueChange)="formVisibility = $event"
                [ariaLabel]="isThai() ? 'การมองเห็น' : 'Visibility'"
              />
            </div>
          }
          <div>
            <label class="sr-field-label">{{ isThai() ? 'หมายเหตุ' : 'Notes' }}</label>
            <textarea class="sr-field-textarea" rows="3" [(ngModel)]="formNotes" name="notes" [readonly]="drawerReadonly()"></textarea>
          </div>
          <div class="sr-header-actions" style="justify-content: flex-end;">
            <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="drawerOpen.set(false)">
              {{ drawerReadonly() ? (isThai() ? 'ปิด' : 'Close') : (isThai() ? 'ยกเลิก' : 'Cancel') }}
            </button>
            @if (!drawerReadonly()) {
              @if (editingId()) {
                <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="remove(editingId()!)">{{ isThai() ? 'ลบ' : 'Delete' }}</button>
              }
              <button type="submit" class="sr-btn sr-btn--primary sr-btn--sm" [disabled]="isSaving() || !formTitle.trim()">
                {{ isThai() ? 'บันทึก' : 'Save' }}
              </button>
            }
          </div>
        </form>
      </app-slide-over-drawer>

      <!-- Design System Calendar Picker Modal -->
      <app-date-picker-modal
        [open]="datePickerOpen()"
        [title]="datePickerTarget() === 'start' ? (isThai() ? 'เลือกวันที่เริ่มต้น' : 'Select Start Date') : (isThai() ? 'เลือกวันที่สิ้นสุด' : 'Select End Date')"
        [value]="pickerSelectedIso()"
        (dateSelect)="pickDate($event)"
        (close)="datePickerOpen.set(false)"
      />
    </section>
  `,
})
export class CoreCalendarPageComponent implements OnInit {
  private readonly api = inject(CoreApi);
  private readonly destroyRef = inject(DestroyRef);
  private readonly languageService = inject(LanguageService);
  protected readonly isThai = computed(() => this.languageService.language() === 'th');

  protected readonly viewYear = signal(new Date().getFullYear());
  protected readonly viewMonth = signal(new Date().getMonth());
  protected readonly events = signal<CoreCalendarEventDto[]>([]);
  protected readonly holidayCount = computed(() =>
    this.events().filter((e) => (e.eventType || '').toUpperCase() === 'HOLIDAY').length,
  );
  protected readonly companyEventCount = computed(() =>
    this.events().filter((e) => (e.eventType || '').toUpperCase() !== 'HOLIDAY' && e.scope !== 'PERSONAL').length,
  );
  protected readonly personalCount = computed(() =>
    this.events().filter((e) => e.scope === 'PERSONAL').length,
  );
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly isSaving = signal(false);

  protected readonly drawerOpen = signal(false);
  protected readonly editingId = signal<string | null>(null);
  protected readonly drawerReadonly = signal(false);

  protected readonly datePickerOpen = signal(false);
  protected readonly datePickerTarget = signal<'start' | 'end'>('start');
  protected readonly pickerYear = signal(new Date().getFullYear());
  protected readonly pickerMonth = signal(new Date().getMonth());

  protected readonly visibilityOptions = computed<ComboOption[]>(() => [
    { value: 'PRIVATE', label: this.isThai() ? 'เห็นเฉพาะฉัน (Private)' : 'Private', hint: this.isThai() ? 'แสดงเฉพาะในปฏิทินของคุณ' : 'Visible only to you' },
    { value: 'TEAM', label: this.isThai() ? 'ทีมของฉัน (Team)' : 'Team', hint: this.isThai() ? 'เพื่อนร่วมทีมสามารถมองเห็นได้' : 'Visible to your team' },
  ]);

  protected readonly pickerMonthLabel = computed(() =>
    new Date(this.pickerYear(), this.pickerMonth(), 1).toLocaleDateString(
      this.isThai() ? 'th-TH' : 'en-US',
      { month: 'long', year: 'numeric' },
    ),
  );

  protected readonly pickerSelectedIso = computed(() =>
    this.datePickerTarget() === 'start' ? this.formStart : this.formEnd,
  );

  protected readonly pickerDays = computed(() => {
    const y = this.pickerYear();
    const m = this.pickerMonth();
    const first = new Date(y, m, 1);
    const offset = (first.getDay() + 6) % 7;
    const out: { iso: string; dayNum: number; isCurrentMonth: boolean }[] = [];
    for (let i = 0; i < 42; i++) {
      const d = new Date(y, m, 1 - offset + i);
      out.push({ iso: this.toIso(d), dayNum: d.getDate(), isCurrentMonth: d.getMonth() === m });
    }
    return out;
  });

  protected openDatePicker(target: 'start' | 'end'): void {
    if (this.drawerReadonly()) return;
    this.datePickerTarget.set(target);
    const currentIso = target === 'start' ? this.formStart : this.formEnd;
    const parsed = currentIso ? new Date(currentIso + 'T00:00:00') : new Date();
    if (!Number.isNaN(parsed.getTime())) {
      this.pickerYear.set(parsed.getFullYear());
      this.pickerMonth.set(parsed.getMonth());
    }
    this.datePickerOpen.set(true);
  }

  protected shiftPickerMonth(delta: number): void {
    const d = new Date(this.pickerYear(), this.pickerMonth() + delta, 1);
    this.pickerYear.set(d.getFullYear());
    this.pickerMonth.set(d.getMonth());
  }

  protected pickDate(iso: string): void {
    if (this.datePickerTarget() === 'start') {
      this.formStart = iso;
      if (this.formEnd && this.formEnd < iso) this.formEnd = iso;
    } else {
      this.formEnd = iso;
      if (this.formStart && iso < this.formStart) this.formStart = iso;
    }
    this.datePickerOpen.set(false);
  }

  protected formTitle = '';
  protected formStart = '';
  protected formEnd = '';
  protected formVisibility = 'PRIVATE';
  protected formNotes = '';
  protected readonly fmtDate = formatDateShort;

  protected readonly weekdays = computed(() =>
    this.isThai() ? ['จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.', 'อา.'] : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
  );

  protected readonly monthLabel = computed(() => {
    const d = new Date(this.viewYear(), this.viewMonth(), 1);
    return d.toLocaleDateString(this.isThai() ? 'th-TH' : 'en-US', { month: 'long', year: 'numeric' });
  });

  protected readonly dayCells = computed<CalendarDayCell[]>(() => {
    const y = this.viewYear();
    const m = this.viewMonth();
    const first = new Date(y, m, 1);
    const startOffset = (first.getDay() + 6) % 7;
    const todayIso = this.toIso(new Date());
    const evs = this.events();
    const cells: CalendarDayCell[] = [];

    for (let i = 0; i < 42; i++) {
      const d = new Date(y, m, 1 - startOffset + i);
      const iso = this.toIso(d);
      cells.push({
        iso,
        dayNum: d.getDate(),
        isCurrentMonth: d.getMonth() === m,
        isToday: iso === todayIso,
        events: evs.filter((e) => iso >= e.startDate && iso <= e.endDate),
      });
    }
    return cells;
  });

  ngOnInit(): void {
    this.load();
  }

  protected shiftMonth(delta: number): void {
    const d = new Date(this.viewYear(), this.viewMonth() + delta, 1);
    this.viewYear.set(d.getFullYear());
    this.viewMonth.set(d.getMonth());
    this.load();
  }

  protected goToday(): void {
    const now = new Date();
    this.viewYear.set(now.getFullYear());
    this.viewMonth.set(now.getMonth());
    this.load();
  }

  protected load(): void {
    const from = this.toIso(new Date(this.viewYear(), this.viewMonth(), 1));
    const to = this.toIso(new Date(this.viewYear(), this.viewMonth() + 1, 0));
    this.errorMessage.set(null);
    this.api.getCalendarEvents(from, to).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (rows) => this.events.set(rows),
      error: (err) => this.errorMessage.set(err?.error?.detail ?? err?.message ?? 'Load failed'),
    });
  }

  protected openCreate(): void {
    const today = this.toIso(new Date());
    this.editingId.set(null);
    this.drawerReadonly.set(false);
    this.formTitle = '';
    this.formStart = today;
    this.formEnd = today;
    this.formVisibility = 'PRIVATE';
    this.formNotes = '';
    this.drawerOpen.set(true);
  }

  protected openEvent(ev: CoreCalendarEventDto): void {
    this.editingId.set(ev.id);
    this.drawerReadonly.set(ev.scope !== 'PERSONAL');
    this.formTitle = ev.title;
    this.formStart = ev.startDate;
    this.formEnd = ev.endDate;
    this.formVisibility = ev.visibility;
    this.formNotes = ev.notes;
    this.drawerOpen.set(true);
  }

  protected save(): void {
    if (this.drawerReadonly() || !this.formTitle.trim()) return;
    this.isSaving.set(true);
    const payload = {
      title: this.formTitle.trim(),
      visibility: this.formVisibility,
      startDate: this.formStart,
      endDate: this.formEnd || this.formStart,
      isAllDay: true,
      notes: this.formNotes.trim(),
    };
    const id = this.editingId();
    const req$ = id ? this.api.updatePersonalCalendarEvent(id, payload) : this.api.createPersonalCalendarEvent(payload);
    req$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.isSaving.set(false);
        this.drawerOpen.set(false);
        this.load();
      },
      error: (err) => {
        this.errorMessage.set(err?.error?.detail ?? 'Save failed');
        this.isSaving.set(false);
      },
    });
  }

  protected remove(id: string): void {
    this.api.deletePersonalCalendarEvent(id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.drawerOpen.set(false);
        this.load();
      },
      error: (err) => this.errorMessage.set(err?.error?.detail ?? 'Delete failed'),
    });
  }

  protected dotClass(ev: CoreCalendarEventDto): string {
    if (ev.eventType === 'HOLIDAY') return 'cal-dot--holiday';
    if (ev.scope === 'PERSONAL') return 'cal-dot--personal';
    return 'cal-dot--company';
  }

  protected eventTone(ev: CoreCalendarEventDto): StatusTone {
    if (ev.eventType === 'HOLIDAY') return 'danger';
    if (ev.scope === 'PERSONAL') return 'neutral';
    return 'info';
  }

  protected eventLabel(ev: CoreCalendarEventDto): string {
    if (ev.eventType === 'HOLIDAY') return this.isThai() ? 'วันหยุด' : 'Holiday';
    if (ev.scope === 'PERSONAL') return this.isThai() ? 'ส่วนตัว' : 'Personal';
    return this.isThai() ? 'กิจกรรมบริษัท' : 'Company Event';
  }

  private toIso(d: Date): string {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }
}
