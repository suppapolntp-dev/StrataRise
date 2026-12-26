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
import { HrmApi } from '../../../api/hrm.api';
import { SlideOverDrawerComponent } from '../../../component/drawer/slide-over-drawer.component';
import { EmptyStateComponent } from '../../../component/empty-state/empty-state.component';
import { KpiCardComponent } from '../../../component/kpi-card/kpi-card.component';
import { ComboOption, SelectDropdownComponent } from '../../../component/select-dropdown/select-dropdown.component';
import { StatusIndicatorComponent, StatusTone } from '../../../component/status-indicator/status-indicator.component';
import { LanguageService } from '../../../core/i18n/language.service';
import { formatDateShort } from '../../../core/utils/core-format';
import { HrmCalendarEventDto } from '../../../types/hrm/hrm.types';

@Component({
  selector: 'app-hrm-calendar-page',
  imports: [FormsModule, SlideOverDrawerComponent, EmptyStateComponent, KpiCardComponent, StatusIndicatorComponent, SelectDropdownComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="sr-page">
      <header class="sr-page-header">
        <div class="sr-page-heading">
          <div class="sr-title-row">
            <h1 class="sr-page-title">{{ isThai() ? 'ปฏิทินบริษัท & วันหยุด' : 'Company Calendar & Holidays' }}</h1>
            <span class="sr-title-count">{{ events().length }}</span>
          </div>
          <p class="sr-page-subtitle">
            {{ isThai() ? 'กำหนดวันหยุดนักขัตฤกษ์ วันกิจกรรมบริษัท และประกาศกำหนดการสำคัญให้พนักงานเห็นอัตโนมัติ' : 'Manage official company holidays and events visible to employees' }}
          </p>
        </div>
        <div class="sr-header-actions">
          <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="load()">{{ isThai() ? 'รีเฟรช' : 'Refresh' }}</button>
          <button type="button" class="sr-btn sr-btn--primary sr-btn--sm" (click)="openCreate()">{{ isThai() ? 'เพิ่มวันหยุด / กิจกรรม' : 'Add Event' }}</button>
        </div>
      </header>

      <div class="sr-kpi-band sr-kpi-band--4">
        <app-kpi-card
          [label]="isThai() ? 'รายการทั้งหมด' : 'Total events'"
          [value]="'' + events().length"
          [meta]="isThai() ? 'ปฏิทินบริษัท' : 'Company calendar'"
        />
        <app-kpi-card
          [label]="isThai() ? 'วันหยุดนักขัตฤกษ์' : 'Holidays'"
          [value]="'' + holidayCount()"
          [meta]="isThai() ? 'วันหยุดทางการ' : 'Official holidays'"
        />
        <app-kpi-card
          [label]="isThai() ? 'กิจกรรมบริษัท' : 'Events'"
          [value]="'' + eventCount()"
          [meta]="isThai() ? 'กำหนดการองค์กร' : 'Company events'"
        />
        <app-kpi-card
          [label]="isThai() ? 'กำลังจะมาถึง' : 'Upcoming'"
          [value]="'' + upcomingCount()"
          [meta]="isThai() ? 'นับจากวันนี้' : 'From today'"
        />
      </div>

      @if (errorMessage()) {
        <div class="sr-error-banner" role="alert">
          <app-status-indicator tone="danger" [label]="errorMessage()!" />
          <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="load()">{{ isThai() ? 'ลองใหม่' : 'Retry' }}</button>
        </div>
      } @else {
        <div class="sr-table-panel">
          <div class="sr-table-toolbar">
            <input
              type="search"
              class="sr-field-input"
              style="min-width: 240px; max-width: 340px;"
              [ngModel]="search()"
              (ngModelChange)="search.set($event)"
              [placeholder]="isThai() ? 'ค้นหาชื่อวันหยุดหรือกิจกรรม...' : 'Search event title...'"
            />
            <span class="sr-cell-sub tabular-nums">{{ filtered().length }} {{ isThai() ? 'รายการ' : 'events' }}</span>
          </div>

          @if (filtered().length === 0) {
            <app-empty-state
              [title]="isThai() ? 'ยังไม่มีรายการวันหยุดหรือกิจกรรมบริษัท' : 'No company events yet'"
              [actionLabel]="isThai() ? 'เพิ่มรายการแรก' : 'Add Event'"
              (action)="openCreate()"
            />
          } @else {
            <div class="sr-table-scroll">
              <table class="sr-table">
                <thead>
                  <tr>
                    <th class="col-date">{{ isThai() ? 'วันที่' : 'Dates' }}</th>
                    <th>{{ isThai() ? 'หัวข้อ' : 'Title' }}</th>
                    <th>{{ isThai() ? 'ประเภท' : 'Type' }}</th>
                    <th>{{ isThai() ? 'แผนก' : 'Department' }}</th>
                    <th class="col-actions">{{ isThai() ? 'จัดการ' : 'Actions' }}</th>
                  </tr>
                </thead>
                <tbody>
                  @for (ev of filtered(); track ev.id) {
                    <tr>
                      <td class="col-date">{{ fmtDate(ev.startDate) }}@if (ev.endDate !== ev.startDate) { – {{ fmtDate(ev.endDate) }} }</td>
                      <td>
                        <div style="font-weight: 500;">{{ ev.title }}</div>
                        @if (ev.notes) { <div class="sr-cell-sub">{{ ev.notes }}</div> }
                      </td>
                      <td><app-status-indicator [tone]="typeTone(ev.eventType)" [label]="typeLabel(ev.eventType)" /></td>
                      <td>{{ ev.departmentName || 'ALL' }}</td>
                      <td class="col-actions">
                        <div class="sr-row-actions">
                          <button type="button" class="sr-link-btn" (click)="openEdit(ev)">{{ isThai() ? 'แก้ไข' : 'Edit' }}</button>
                          <button type="button" class="sr-link-btn" (click)="remove(ev.id)">{{ isThai() ? 'ลบ' : 'Delete' }}</button>
                        </div>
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
        [title]="editingId() ? (isThai() ? 'แก้ไขกิจกรรมบริษัท' : 'Edit Company Event') : (isThai() ? 'เพิ่มวันหยุด / กิจกรรมบริษัท' : 'New Company Event')"
        (close)="drawerOpen.set(false)"
      >
        <form class="sr-form-stack" (ngSubmit)="save()">
          <div>
            <label class="sr-field-label">{{ isThai() ? 'หัวข้อ *' : 'Title *' }}</label>
            <input type="text" class="sr-field-input" [(ngModel)]="formTitle" name="title" required />
          </div>
          <div class="sr-form-grid-2">
            <div>
              <label class="sr-field-label">{{ isThai() ? 'ประเภท' : 'Type' }}</label>
              <app-select-dropdown
                [options]="eventTypeOptions()"
                [value]="formType"
                (valueChange)="formType = $event"
                [ariaLabel]="isThai() ? 'ประเภท' : 'Type'"
              />
            </div>
            <div>
              <label class="sr-field-label">{{ isThai() ? 'แผนกที่เกี่ยวข้อง' : 'Department' }}</label>
              <input type="text" class="sr-field-input" [(ngModel)]="formDept" name="dept" placeholder="ALL" />
            </div>
          </div>
          <div class="sr-form-grid-2">
            <div>
              <label class="sr-field-label">{{ isThai() ? 'วันที่เริ่ม *' : 'Start Date *' }}</label>
              <input type="date" class="sr-field-input" [(ngModel)]="formStart" name="startDate" required />
            </div>
            <div>
              <label class="sr-field-label">{{ isThai() ? 'วันที่สิ้นสุด *' : 'End Date *' }}</label>
              <input type="date" class="sr-field-input" [(ngModel)]="formEnd" name="endDate" required />
            </div>
          </div>
          <div>
            <label class="sr-field-label">{{ isThai() ? 'รายละเอียดเพิ่มเติม' : 'Notes' }}</label>
            <textarea class="sr-field-textarea" rows="3" [(ngModel)]="formNotes" name="notes"></textarea>
          </div>
          <div class="sr-header-actions" style="justify-content: flex-end;">
            <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="drawerOpen.set(false)">{{ isThai() ? 'ยกเลิก' : 'Cancel' }}</button>
            <button type="submit" class="sr-btn sr-btn--primary sr-btn--sm" [disabled]="isSaving() || !formTitle.trim()">{{ isThai() ? 'บันทึก' : 'Save' }}</button>
          </div>
        </form>
      </app-slide-over-drawer>
    </section>
  `,
})
export class HrmCalendarPageComponent implements OnInit {
  private readonly api = inject(HrmApi);
  private readonly destroyRef = inject(DestroyRef);
  private readonly languageService = inject(LanguageService);
  protected readonly isThai = computed(() => this.languageService.language() === 'th');

  protected readonly eventTypeOptions = computed<ComboOption[]>(() => [
    { value: 'HOLIDAY', label: this.isThai() ? 'วันหยุดบริษัท' : 'Holiday' },
    { value: 'COMPANY_EVENT', label: this.isThai() ? 'กิจกรรมบริษัท' : 'Company Event' },
    { value: 'MEETING', label: this.isThai() ? 'ประชุมองค์กร' : 'Meeting' },
    { value: 'DEADLINE', label: this.isThai() ? 'กำหนดส่งสำคัญ' : 'Deadline' },
  ]);

  protected readonly events = signal<HrmCalendarEventDto[]>([]);
  protected readonly holidayCount = computed(() =>
    this.events().filter((e) => (e.eventType || '').toUpperCase() === 'HOLIDAY').length,
  );
  protected readonly eventCount = computed(() =>
    this.events().filter((e) => (e.eventType || '').toUpperCase() !== 'HOLIDAY').length,
  );
  protected readonly upcomingCount = computed(() => {
    const today = new Date().toISOString().slice(0, 10);
    return this.events().filter((e) => e.startDate >= today).length;
  });
  protected readonly search = signal('');
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly isSaving = signal(false);
  protected readonly drawerOpen = signal(false);
  protected readonly editingId = signal<string | null>(null);

  protected formTitle = '';
  protected formType = 'HOLIDAY';
  protected formDept = 'ALL';
  protected formStart = new Date().toISOString().slice(0, 10);
  protected formEnd = new Date().toISOString().slice(0, 10);
  protected formNotes = '';
  protected readonly fmtDate = formatDateShort;

  protected readonly filtered = computed(() => {
    const q = this.search().trim().toLowerCase();
    if (!q) return this.events();
    return this.events().filter((e) => `${e.title} ${e.notes} ${e.departmentName}`.toLowerCase().includes(q));
  });

  ngOnInit(): void {
    this.load();
  }

  protected load(): void {
    this.errorMessage.set(null);
    this.api.getCalendarEvents(undefined, undefined, 'COMPANY').pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (rows) => this.events.set(rows),
      error: (err) => this.errorMessage.set(err?.error?.detail ?? err?.message ?? 'Load failed'),
    });
  }

  protected openCreate(): void {
    const today = new Date().toISOString().slice(0, 10);
    this.editingId.set(null);
    this.formTitle = '';
    this.formType = 'HOLIDAY';
    this.formDept = 'ALL';
    this.formStart = today;
    this.formEnd = today;
    this.formNotes = '';
    this.drawerOpen.set(true);
  }

  protected openEdit(ev: HrmCalendarEventDto): void {
    this.editingId.set(ev.id);
    this.formTitle = ev.title;
    this.formType = ev.eventType;
    this.formDept = ev.departmentName || 'ALL';
    this.formStart = ev.startDate;
    this.formEnd = ev.endDate;
    this.formNotes = ev.notes;
    this.drawerOpen.set(true);
  }

  protected save(): void {
    if (!this.formTitle.trim()) return;
    this.isSaving.set(true);
    const id = this.editingId();
    const req$ = id
      ? this.api.updateCompanyCalendarEvent(id, {
          title: this.formTitle.trim(),
          eventType: this.formType,
          visibility: 'COMPANY',
          departmentName: this.formDept.trim() || 'ALL',
          startDate: this.formStart,
          endDate: this.formEnd || this.formStart,
          isAllDay: true,
          notes: this.formNotes.trim(),
        })
      : this.api.createCompanyCalendarEvent({
          eventCode: null,
          title: this.formTitle.trim(),
          eventType: this.formType,
          departmentName: this.formDept.trim() || 'ALL',
          startDate: this.formStart,
          endDate: this.formEnd || this.formStart,
          isAllDay: true,
          notes: this.formNotes.trim(),
        });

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
    this.api.deleteCompanyCalendarEvent(id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => this.load(),
      error: (err) => this.errorMessage.set(err?.error?.detail ?? 'Delete failed'),
    });
  }

  protected typeTone(t: string): StatusTone {
    if (t === 'HOLIDAY') return 'danger';
    if (t === 'DEADLINE') return 'warning';
    return 'info';
  }

  protected typeLabel(t: string): string {
    if (!this.isThai()) return t;
    switch (t) {
      case 'HOLIDAY': return 'วันหยุดบริษัท';
      case 'COMPANY_EVENT': return 'กิจกรรมบริษัท';
      case 'MEETING': return 'ประชุมองค์กร';
      case 'DEADLINE': return 'กำหนดส่งสำคัญ';
      default: return t;
    }
  }
}
