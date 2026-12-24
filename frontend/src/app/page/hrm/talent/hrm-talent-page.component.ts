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
import { ActivatedRoute, Router } from '@angular/router';
import { forkJoin } from 'rxjs';
import { HrmApi } from '../../../api/hrm.api';
import { SlideOverDrawerComponent } from '../../../component/drawer/slide-over-drawer.component';
import { EmptyStateComponent } from '../../../component/empty-state/empty-state.component';
import { ModalDialogComponent } from '../../../component/modal-dialog/modal-dialog.component';
import { ComboOption, SelectDropdownComponent } from '../../../component/select-dropdown/select-dropdown.component';
import { StatusIndicatorComponent } from '../../../component/status-indicator/status-indicator.component';
import {
  UnderlineTabItem,
  UnderlineTabsComponent,
} from '../../../component/underline-tabs/underline-tabs.component';
import { LanguageService } from '../../../core/i18n/language.service';
import { statusToneOf } from '../../../core/utils/core-format';
import {
  HrmEngagementSurveyDto,
  HrmGoalSummaryDto,
  HrmTrainingCourseDto,
} from '../../../types/hrm/hrm.types';

type TalentTab = 'goals' | 'ninebox' | 'courses' | 'surveys';

@Component({
  selector: 'app-hrm-talent-page',
  imports: [
    FormsModule,
    UnderlineTabsComponent,
    StatusIndicatorComponent,
    SelectDropdownComponent,
    EmptyStateComponent,
    SlideOverDrawerComponent,
    ModalDialogComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="sr-page">
      <header class="sr-page-header">
        <div class="sr-page-heading">
          <h1 class="sr-page-title">
            {{ isThai() ? 'ประเมินผลงาน (KPI/9-Box) อบรม & สุขภาวะ' : 'Performance, LMS & 9-Box' }}
          </h1>
          <p class="sr-page-subtitle">
            {{
              isThai()
                ? 'ติดตามรอบประเมิน KPI/OKR ตาราง 9-Box จากข้อมูลจริง คอร์สอบรม LMS และผลสำรวจแบบ Anonymous'
                : 'Track KPI/OKR cycles, live 9-Box grid, LMS courses, and anonymized engagement surveys'
            }}
          </p>
        </div>
        <div class="sr-header-actions">
          <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="exportCsv()">
            {{ isThai() ? 'ส่งออก CSV' : 'Export CSV' }}
          </button>
          @if (activeTab() === 'courses') {
            <button type="button" class="sr-btn sr-btn--primary sr-btn--sm" (click)="openCreateCourse()">
              {{ isThai() ? 'เพิ่มคอร์สอบรม' : 'Add Course' }}
            </button>
          } @else if (activeTab() === 'surveys') {
            <button type="button" class="sr-btn sr-btn--primary sr-btn--sm" (click)="openCreateSurvey()">
              {{ isThai() ? 'สร้างแบบสำรวจ' : 'New Survey' }}
            </button>
          }
        </div>
      </header>

      <div class="sr-kpi-band">
        <article class="sr-kpi-card">
          <div class="sr-kpi-card__body">
            <span class="sr-kpi-card__label">{{ isThai() ? 'ความคืบหน้า KPI เฉลี่ย' : 'Avg KPI Progress' }}</span>
            <span class="sr-kpi-card__value">{{ avgGoalProgress() }}%</span>
            <span class="sr-kpi-card__meta">{{ goals().length }} {{ isThai() ? 'เป้าหมาย' : 'goals' }}</span>
          </div>
        </article>
        <article class="sr-kpi-card">
          <div class="sr-kpi-card__body">
            <span class="sr-kpi-card__label">{{ isThai() ? 'กลุ่มดาวเด่น (High Perf)' : 'Top Performers' }}</span>
            <span class="sr-kpi-card__value">{{ highPerfCount() }}</span>
            <span class="sr-kpi-card__meta">≥ 75% progress</span>
          </div>
        </article>
        <article class="sr-kpi-card">
          <div class="sr-kpi-card__body">
            <span class="sr-kpi-card__label">{{ isThai() ? 'คอร์สอบรม LMS' : 'LMS Courses' }}</span>
            <span class="sr-kpi-card__value">{{ courses().length }}</span>
            <span class="sr-kpi-card__meta">{{ avgCompletion() }}% {{ isThai() ? 'เฉลี่ยเรียนจบ' : 'avg completion' }}</span>
          </div>
        </article>
        <article class="sr-kpi-card">
          <div class="sr-kpi-card__body">
            <span class="sr-kpi-card__label">{{ isThai() ? 'คะแนนความผูกพัน' : 'Avg Engagement' }}</span>
            <span class="sr-kpi-card__value">{{ avgSurveyScore() }}</span>
            <span class="sr-kpi-card__meta">/ 5.00 ({{ totalSurveyResponses() }} {{ isThai() ? 'คำตอบ' : 'responses' }})</span>
          </div>
        </article>
      </div>

      <app-underline-tabs [tabs]="tabs()" [activeId]="activeTab()" (tabSelect)="selectTab($event)" />

      <div class="sr-table-panel" style="margin-bottom: 12px;">
        <div class="sr-table-toolbar">
          <input
            type="search"
            class="sr-field-input"
            style="min-width: 240px; max-width: 340px;"
            [ngModel]="searchQuery()"
            (ngModelChange)="onSearchChange($event)"
            [placeholder]="isThai() ? 'ค้นหาเป้าหมาย คอร์สอบรม หรือแบบสำรวจ...' : 'Search goals, courses, surveys...'"
          />
          <div class="sr-toolbar__right">
            @if (searchQuery()) {
              <button type="button" class="sr-link-btn" (click)="onSearchChange('')">
                {{ isThai() ? 'ล้างคำค้น' : 'Clear' }}
              </button>
            }
          </div>
        </div>
      </div>

      @if (toastMessage()) {
        <div class="sr-toast-inline" role="status">{{ toastMessage() }}</div>
      }

      @if (loading()) {
        <div class="sr-table-panel" aria-busy="true">
          <div class="sr-skeleton-stack">
            <div class="sr-skeleton-row"></div>
            <div class="sr-skeleton-row"></div>
            <div class="sr-skeleton-row"></div>
          </div>
        </div>
      } @else if (errorMessage()) {
        <div class="sr-error-banner" role="alert">
          <app-status-indicator tone="danger" [label]="isThai() ? 'โหลดข้อมูลไม่สำเร็จ' : 'Failed to load talent data'" />
          <p class="sr-error-banner__detail">{{ errorMessage() }}</p>
          <div>
            <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="loadAll()">
              {{ isThai() ? 'ลองใหม่' : 'Retry' }}
            </button>
          </div>
        </div>
      } @else if (activeTab() === 'goals') {
        <div class="sr-table-panel">
          @if (filteredGoals().length === 0) {
            <app-empty-state [title]="isThai() ? 'ยังไม่มีรายการ KPI/OKR' : 'No KPI/OKR items found'" />
          } @else {
            <div class="sr-table-scroll">
              <table class="sr-table">
                <thead>
                  <tr>
                    <th>{{ isThai() ? 'รอบ' : 'Cycle' }}</th>
                    <th>{{ isThai() ? 'ระดับ' : 'Level' }}</th>
                    <th>{{ isThai() ? 'เป้าหมาย' : 'Goal' }}</th>
                    <th>{{ isThai() ? 'ผู้รับผิดชอบ' : 'Owner' }}</th>
                    <th class="col-numeric">{{ isThai() ? 'ความคืบหน้า' : 'Progress' }}</th>
                    <th>{{ isThai() ? 'สถานะ' : 'Status' }}</th>
                  </tr>
                </thead>
                <tbody>
                  @for (g of filteredGoals(); track g.id) {
                    <tr>
                      <td class="sr-mono-id">{{ g.cycleCode }}</td>
                      <td class="sr-mono-id">{{ g.level }}</td>
                      <td class="sr-cell-strong">{{ g.title }}</td>
                      <td>{{ g.ownerName }}</td>
                      <td class="col-numeric">
                        <div style="display: flex; align-items: center; justify-content: flex-end; gap: 8px;">
                          <div style="width: 72px; height: 4px; background: var(--surface-hover); border-radius: 2px; overflow: hidden;">
                            <div [style.width.%]="g.progressPercent" style="height: 100%; background: var(--text-primary);"></div>
                          </div>
                          <span>{{ g.progressPercent }}%</span>
                        </div>
                      </td>
                      <td><app-status-indicator [tone]="toneOf(g.status)" [label]="g.status" /></td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </div>
      } @else if (activeTab() === 'ninebox') {
        <div class="sr-table-panel" style="padding: var(--space-4);">
          <p class="sr-page-subtitle" style="margin-bottom: var(--space-3);">
            {{
              isThai()
                ? 'ตาราง 9-Box จัดกลุ่มอัตโนมัติจากระดับเป้าหมาย (Potential) และความคืบหน้า KPI (Performance) จริงในระบบ'
                : 'Live 9-Box matrix plotted from goal scope (Potential) and KPI progress (Performance).'
            }}
          </p>
          <div style="display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: var(--space-3);">
            @for (cell of nineBoxCells(); track cell.key) {
              <div style="border: 1px solid var(--border-subtle); border-radius: var(--radius-md); padding: var(--space-3); min-height: 112px;">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: var(--space-2);">
                  <span class="sr-cell-strong">{{ cell.label }}</span>
                  <span class="sr-mono-id">{{ cell.items.length }}</span>
                </div>
                @for (item of cell.items; track item.id) {
                  <div class="sr-cell-sub" style="margin-bottom: 4px;">
                    {{ item.ownerName }} · <span class="sr-mono-id">{{ item.progressPercent }}%</span>
                  </div>
                } @empty {
                  <div class="sr-cell-sub">—</div>
                }
              </div>
            }
          </div>
        </div>
      } @else if (activeTab() === 'courses') {
        <div class="sr-table-panel">
          @if (filteredCourses().length === 0) {
            <app-empty-state
              [title]="isThai() ? 'ยังไม่มีคอร์สอบรม' : 'No LMS courses'"
              [actionLabel]="isThai() ? 'เพิ่มคอร์สอบรม' : 'Add Course'"
              (action)="openCreateCourse()"
            />
          } @else {
            <div class="sr-table-scroll">
              <table class="sr-table">
                <thead>
                  <tr>
                    <th>{{ isThai() ? 'รหัสคอร์ส' : 'Code' }}</th>
                    <th>{{ isThai() ? 'ชื่อคอร์ส' : 'Title' }}</th>
                    <th>{{ isThai() ? 'หมวด' : 'Category' }}</th>
                    <th class="col-numeric">{{ isThai() ? 'ชั่วโมง' : 'Hours' }}</th>
                    <th class="col-numeric">{{ isThai() ? 'ลงทะเบียน' : 'Enrolled' }}</th>
                    <th class="col-numeric">{{ isThai() ? 'เรียนจบ' : 'Completion' }}</th>
                    <th>{{ isThai() ? 'สถานะ' : 'Status' }}</th>
                    <th class="col-numeric">{{ isThai() ? 'จัดการ' : 'Actions' }}</th>
                  </tr>
                </thead>
                <tbody>
                  @for (c of filteredCourses(); track c.id) {
                    <tr>
                      <td class="sr-mono-id">{{ c.courseCode }}</td>
                      <td class="sr-cell-strong">{{ c.title }}</td>
                      <td>{{ c.category }}</td>
                      <td class="col-numeric">{{ c.hours }}</td>
                      <td class="col-numeric">{{ c.enrolledCount }}</td>
                      <td class="col-numeric">{{ c.completionRate }}%</td>
                      <td><app-status-indicator [tone]="toneOf(c.status)" [label]="c.status" /></td>
                      <td class="col-numeric">
                        <div class="sr-row-actions">
                          <button type="button" class="sr-link-btn" (click)="openEditCourse(c)">
                            {{ isThai() ? 'แก้ไข' : 'Edit' }}
                          </button>
                          <button type="button" class="sr-link-btn sr-link-btn--danger" (click)="promptDelete('course', c.id, c.courseCode)">
                            {{ isThai() ? 'ลบ' : 'Delete' }}
                          </button>
                        </div>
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
          <div style="padding: var(--space-3) var(--space-4); border-bottom: 1px solid var(--border-subtle);">
            <app-status-indicator
              tone="info"
              [label]="isThai() ? 'คุ้มครองความเป็นส่วนตัว: แสดงผลแบบไม่ระบุตัวตน (Anonymous)' : 'Privacy shield: responses are anonymized and aggregated'"
            />
          </div>
          @if (filteredSurveys().length === 0) {
            <app-empty-state
              [title]="isThai() ? 'ยังไม่มีแบบสำรวจ' : 'No engagement surveys'"
              [actionLabel]="isThai() ? 'สร้างแบบสำรวจ' : 'New Survey'"
              (action)="openCreateSurvey()"
            />
          } @else {
            <div class="sr-table-scroll">
              <table class="sr-table">
                <thead>
                  <tr>
                    <th>{{ isThai() ? 'รหัส' : 'Code' }}</th>
                    <th>{{ isThai() ? 'หัวข้อแบบสำรวจ' : 'Title' }}</th>
                    <th>{{ isThai() ? 'รอบ' : 'Period' }}</th>
                    <th class="col-numeric">{{ isThai() ? 'ผู้ตอบ' : 'Responses' }}</th>
                    <th class="col-numeric">{{ isThai() ? 'คะแนนเฉลี่ย' : 'Avg Score' }}</th>
                    <th>{{ isThai() ? 'สถานะ' : 'Status' }}</th>
                    <th class="col-numeric">{{ isThai() ? 'จัดการ' : 'Actions' }}</th>
                  </tr>
                </thead>
                <tbody>
                  @for (s of filteredSurveys(); track s.id) {
                    <tr>
                      <td class="sr-mono-id">{{ s.surveyCode }}</td>
                      <td class="sr-cell-strong">{{ s.title }}</td>
                      <td class="sr-mono-id">{{ s.periodCode }}</td>
                      <td class="col-numeric">{{ s.responseCount }}</td>
                      <td class="col-numeric">{{ s.averageScore }} / 5.0</td>
                      <td><app-status-indicator [tone]="toneOf(s.status)" [label]="s.status" /></td>
                      <td class="col-numeric">
                        <div class="sr-row-actions">
                          <button type="button" class="sr-link-btn" (click)="openEditSurvey(s)">
                            {{ isThai() ? 'แก้ไข' : 'Edit' }}
                          </button>
                          <button type="button" class="sr-link-btn sr-link-btn--danger" (click)="promptDelete('survey', s.id, s.surveyCode)">
                            {{ isThai() ? 'ลบ' : 'Delete' }}
                          </button>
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

      <!-- Course Drawer -->
      <app-slide-over-drawer
        [open]="courseDrawerOpen()"
        [title]="editingCourse() ? (isThai() ? 'แก้ไขคอร์สอบรม LMS' : 'Edit LMS Course') : (isThai() ? 'เพิ่มคอร์สอบรม LMS' : 'Add LMS Course')"
        (close)="courseDrawerOpen.set(false)"
      >
        <form class="sr-form-stack" (ngSubmit)="saveCourse()">
          @if (!editingCourse()) {
            <div class="sr-field">
              <label class="sr-field-label">{{ isThai() ? 'รหัสคอร์ส' : 'Course Code' }}</label>
              <input class="sr-field-input" [(ngModel)]="courseForm.courseCode" name="courseCode" required placeholder="LMS-201" />
            </div>
          }
          <div class="sr-field">
            <label class="sr-field-label">{{ isThai() ? 'ชื่อคอร์ส' : 'Title' }}</label>
            <input class="sr-field-input" [(ngModel)]="courseForm.title" name="title" required />
          </div>
          <div class="sr-form-grid-2">
            <div class="sr-field">
              <label class="sr-field-label">{{ isThai() ? 'หมวด' : 'Category' }}</label>
              <input class="sr-field-input" [(ngModel)]="courseForm.category" name="category" required />
            </div>
            <div class="sr-field">
              <label class="sr-field-label">{{ isThai() ? 'ชั่วโมง' : 'Hours' }}</label>
              <input class="sr-field-input" type="number" step="0.5" [(ngModel)]="courseForm.hours" name="hours" required />
            </div>
          </div>
          <div class="sr-form-grid-2">
            <div class="sr-field">
              <label class="sr-field-label">{{ isThai() ? 'จำนวนผู้ลงทะเบียน' : 'Enrolled' }}</label>
              <input class="sr-field-input" type="number" [(ngModel)]="courseForm.enrolledCount" name="enrolledCount" />
            </div>
            @if (editingCourse()) {
              <div class="sr-field">
                <label class="sr-field-label">{{ isThai() ? 'เรียนจบ (%)' : 'Completion %' }}</label>
                <input class="sr-field-input" type="number" min="0" max="100" [(ngModel)]="courseForm.completionRate" name="completionRate" />
              </div>
            }
          </div>
          @if (editingCourse()) {
            <div class="sr-field">
              <label class="sr-field-label">{{ isThai() ? 'สถานะ' : 'Status' }}</label>
              <app-select-dropdown
                [options]="courseStatusOptions"
                [value]="courseForm.status"
                (valueChange)="courseForm.status = $event"
                ariaLabel="Course Status"
              />
            </div>
          }
          <div class="sr-form-actions">
            <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="courseDrawerOpen.set(false)">
              {{ isThai() ? 'ยกเลิก' : 'Cancel' }}
            </button>
            <button type="submit" class="sr-btn sr-btn--primary sr-btn--sm" [disabled]="saving()">
              {{ isThai() ? 'บันทึกคอร์ส' : 'Save Course' }}
            </button>
          </div>
        </form>
      </app-slide-over-drawer>

      <!-- Survey Drawer -->
      <app-slide-over-drawer
        [open]="surveyDrawerOpen()"
        [title]="editingSurvey() ? (isThai() ? 'แก้ไขแบบสำรวจ' : 'Edit Survey') : (isThai() ? 'สร้างแบบสำรวจความพึงพอใจ' : 'New Engagement Survey')"
        (close)="surveyDrawerOpen.set(false)"
      >
        <form class="sr-form-stack" (ngSubmit)="saveSurvey()">
          @if (!editingSurvey()) {
            <div class="sr-field">
              <label class="sr-field-label">{{ isThai() ? 'รหัสแบบสำรวจ' : 'Survey Code' }}</label>
              <input class="sr-field-input" [(ngModel)]="surveyForm.surveyCode" name="surveyCode" required placeholder="ENG-2026-Q4" />
            </div>
          }
          <div class="sr-field">
            <label class="sr-field-label">{{ isThai() ? 'หัวข้อ' : 'Title' }}</label>
            <input class="sr-field-input" [(ngModel)]="surveyForm.title" name="title" required />
          </div>
          <div class="sr-field">
            <label class="sr-field-label">{{ isThai() ? 'รอบ (Period)' : 'Period Code' }}</label>
            <input class="sr-field-input" [(ngModel)]="surveyForm.periodCode" name="periodCode" required placeholder="2026-Q4" />
          </div>
          @if (editingSurvey()) {
            <div class="sr-form-grid-2">
              <div class="sr-field">
                <label class="sr-field-label">{{ isThai() ? 'จำนวนผู้ตอบ' : 'Responses' }}</label>
                <input class="sr-field-input" type="number" [(ngModel)]="surveyForm.responseCount" name="responseCount" />
              </div>
              <div class="sr-field">
                <label class="sr-field-label">{{ isThai() ? 'คะแนนเฉลี่ย (0-5)' : 'Avg Score (0-5)' }}</label>
                <input class="sr-field-input" type="number" step="0.1" min="0" max="5" [(ngModel)]="surveyForm.averageScore" name="averageScore" />
              </div>
            </div>
            <div class="sr-field">
              <label class="sr-field-label">{{ isThai() ? 'สถานะ' : 'Status' }}</label>
              <app-select-dropdown
                [options]="surveyStatusOptions"
                [value]="surveyForm.status"
                (valueChange)="surveyForm.status = $event"
                ariaLabel="Survey Status"
              />
            </div>
          }
          <div class="sr-form-actions">
            <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="surveyDrawerOpen.set(false)">
              {{ isThai() ? 'ยกเลิก' : 'Cancel' }}
            </button>
            <button type="submit" class="sr-btn sr-btn--primary sr-btn--sm" [disabled]="saving()">
              {{ isThai() ? 'บันทึกแบบสำรวจ' : 'Save Survey' }}
            </button>
          </div>
        </form>
      </app-slide-over-drawer>

      <!-- M3 Delete Modal -->
      <app-modal-dialog
        [open]="deleteTarget() !== null"
        [title]="isThai() ? 'ยืนยันการลบรายการ' : 'Confirm Delete'"
        (close)="deleteTarget.set(null)"
      >
        @if (deleteTarget(); as t) {
          <div class="sr-form-stack">
            <p class="sr-page-subtitle">
              {{ isThai() ? 'พิมพ์ "' + t.label + '" เพื่อยืนยันการลบ' : 'Type "' + t.label + '" to confirm deletion.' }}
            </p>
            <input class="sr-field-input" [(ngModel)]="deleteConfirmText" [placeholder]="t.label" />
            <div class="sr-form-actions">
              <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="deleteTarget.set(null)">
                {{ isThai() ? 'ยกเลิก' : 'Cancel' }}
              </button>
              <button
                type="button"
                class="sr-btn sr-btn--primary sr-btn--sm"
                [disabled]="deleteConfirmText.trim().toUpperCase() !== t.label.toUpperCase() || saving()"
                (click)="confirmDelete()"
              >
                {{ isThai() ? 'ยืนยันลบ' : 'Delete' }}
              </button>
            </div>
          </div>
        }
      </app-modal-dialog>
    </section>
  `,
})
export class HrmTalentPageComponent implements OnInit {
  private readonly hrmApi = inject(HrmApi);
  private readonly language = inject(LanguageService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly isThai = computed(() => this.language.language() === 'th');

  protected readonly courseStatusOptions: ComboOption[] = [
    { value: 'ACTIVE', label: 'ACTIVE' },
    { value: 'DRAFT', label: 'DRAFT' },
    { value: 'ARCHIVED', label: 'ARCHIVED' },
  ];

  protected readonly surveyStatusOptions: ComboOption[] = [
    { value: 'ACTIVE', label: 'ACTIVE' },
    { value: 'CLOSED', label: 'CLOSED' },
    { value: 'DRAFT', label: 'DRAFT' },
  ];
  protected readonly activeTab = signal<TalentTab>('goals');
  protected readonly loading = signal(false);
  protected readonly saving = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly toastMessage = signal<string | null>(null);
  protected readonly searchQuery = signal('');

  protected readonly goals = signal<HrmGoalSummaryDto[]>([]);
  protected readonly courses = signal<HrmTrainingCourseDto[]>([]);
  protected readonly surveys = signal<HrmEngagementSurveyDto[]>([]);

  protected readonly courseDrawerOpen = signal(false);
  protected readonly editingCourse = signal<HrmTrainingCourseDto | null>(null);
  protected readonly surveyDrawerOpen = signal(false);
  protected readonly editingSurvey = signal<HrmEngagementSurveyDto | null>(null);
  protected readonly deleteTarget = signal<{ kind: 'course' | 'survey'; id: string; label: string } | null>(null);
  protected deleteConfirmText = '';

  protected courseForm = {
    courseCode: '',
    title: '',
    category: 'SECURITY',
    hours: 2,
    enrolledCount: 0,
    completionRate: 0,
    status: 'ACTIVE',
  };
  protected surveyForm = {
    surveyCode: '',
    title: '',
    periodCode: '2026-Q4',
    responseCount: 0,
    averageScore: 0,
    status: 'ACTIVE',
  };

  protected readonly tabs = computed<UnderlineTabItem[]>(() => [
    { id: 'goals', label: this.isThai() ? 'รอบประเมิน KPI/OKR' : 'KPI / OKR', count: this.goals().length },
    { id: 'ninebox', label: '9-Box Grid' },
    { id: 'courses', label: this.isThai() ? 'คอร์สอบรม (LMS)' : 'LMS Courses', count: this.courses().length },
    { id: 'surveys', label: this.isThai() ? 'แบบสำรวจความผูกพัน' : 'Engagement Surveys', count: this.surveys().length },
  ]);

  protected readonly avgGoalProgress = computed(() => {
    const list = this.goals();
    if (list.length === 0) return 0;
    return Math.round(list.reduce((s, g) => s + g.progressPercent, 0) / list.length);
  });

  protected readonly highPerfCount = computed(() => this.goals().filter((g) => g.progressPercent >= 75).length);

  protected readonly avgCompletion = computed(() => {
    const list = this.courses();
    if (list.length === 0) return 0;
    return Math.round(list.reduce((s, c) => s + c.completionRate, 0) / list.length);
  });

  protected readonly totalSurveyResponses = computed(() => this.surveys().reduce((s, x) => s + x.responseCount, 0));

  protected readonly avgSurveyScore = computed(() => {
    const list = this.surveys().filter((s) => s.responseCount > 0);
    if (list.length === 0) return '0.00';
    return (list.reduce((s, x) => s + x.averageScore, 0) / list.length).toFixed(2);
  });

  protected readonly filteredGoals = computed(() => {
    const q = this.searchQuery().trim().toLowerCase();
    if (!q) return this.goals();
    return this.goals().filter(
      (g) =>
        g.title.toLowerCase().includes(q) ||
        g.ownerName.toLowerCase().includes(q) ||
        g.cycleCode.toLowerCase().includes(q),
    );
  });

  protected readonly filteredCourses = computed(() => {
    const q = this.searchQuery().trim().toLowerCase();
    if (!q) return this.courses();
    return this.courses().filter(
      (c) =>
        c.courseCode.toLowerCase().includes(q) ||
        c.title.toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q),
    );
  });

  protected readonly filteredSurveys = computed(() => {
    const q = this.searchQuery().trim().toLowerCase();
    if (!q) return this.surveys();
    return this.surveys().filter(
      (s) =>
        s.surveyCode.toLowerCase().includes(q) ||
        s.title.toLowerCase().includes(q) ||
        s.periodCode.toLowerCase().includes(q),
    );
  });

  protected readonly nineBoxCells = computed(() => {
    const labels: Record<string, string> = {
      'H-L': 'Enigma',
      'H-M': 'Growth',
      'H-H': 'Star',
      'M-L': 'Dilemma',
      'M-M': 'Core',
      'M-H': 'High Impact',
      'L-L': 'Risk',
      'L-M': 'Effective',
      'L-H': 'Trusted Pro',
    };
    const buckets: Record<string, HrmGoalSummaryDto[]> = {
      'H-L': [], 'H-M': [], 'H-H': [],
      'M-L': [], 'M-M': [], 'M-H': [],
      'L-L': [], 'L-M': [], 'L-H': [],
    };
    for (const g of this.goals()) {
      const pot = g.level === 'COMPANY' ? 'H' : g.level === 'TEAM' ? 'M' : 'L';
      const perf = g.progressPercent >= 75 ? 'H' : g.progressPercent >= 40 ? 'M' : 'L';
      buckets[`${pot}-${perf}`].push(g);
    }
    return ['H-L', 'H-M', 'H-H', 'M-L', 'M-M', 'M-H', 'L-L', 'L-M', 'L-H'].map((key) => ({
      key,
      label: labels[key],
      items: buckets[key],
    }));
  });

  ngOnInit(): void {
    const qp = this.route.snapshot.queryParamMap;
    const t = qp.get('tab');
    if (t === 'goals' || t === 'ninebox' || t === 'courses' || t === 'surveys') this.activeTab.set(t);
    if (qp.get('search')) this.searchQuery.set(qp.get('search') ?? '');
    this.loadAll();
  }

  protected loadAll(): void {
    this.loading.set(true);
    this.errorMessage.set(null);
    forkJoin({
      goals: this.hrmApi.getGoals(),
      courses: this.hrmApi.getTrainingCourses(),
      surveys: this.hrmApi.getEngagementSurveys(),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          this.goals.set(res.goals);
          this.courses.set(res.courses);
          this.surveys.set(res.surveys);
          this.loading.set(false);
        },
        error: () => {
          this.errorMessage.set(
            this.isThai() ? 'ไม่สามารถเชื่อมต่อข้อมูลพัฒนาบุคลากรได้' : 'Unable to load talent data.',
          );
          this.loading.set(false);
        },
      });
  }

  protected selectTab(id: string): void {
    this.activeTab.set(id as TalentTab);
    this.syncUrl();
  }

  protected onSearchChange(val: string): void {
    this.searchQuery.set(val);
    this.syncUrl();
  }

  protected openCreateCourse(): void {
    this.editingCourse.set(null);
    this.courseForm = {
      courseCode: '',
      title: '',
      category: 'SECURITY',
      hours: 2,
      enrolledCount: 0,
      completionRate: 0,
      status: 'ACTIVE',
    };
    this.courseDrawerOpen.set(true);
  }

  protected openEditCourse(c: HrmTrainingCourseDto): void {
    this.editingCourse.set(c);
    this.courseForm = {
      courseCode: c.courseCode,
      title: c.title,
      category: c.category,
      hours: c.hours,
      enrolledCount: c.enrolledCount,
      completionRate: c.completionRate,
      status: c.status,
    };
    this.courseDrawerOpen.set(true);
  }

  protected saveCourse(): void {
    this.saving.set(true);
    const editing = this.editingCourse();
    const req = editing
      ? this.hrmApi.updateTrainingCourse(editing.id, {
          title: this.courseForm.title,
          category: this.courseForm.category,
          hours: Number(this.courseForm.hours),
          enrolledCount: Number(this.courseForm.enrolledCount),
          completionRate: Number(this.courseForm.completionRate),
          status: this.courseForm.status,
        })
      : this.hrmApi.createTrainingCourse({
          courseCode: this.courseForm.courseCode,
          title: this.courseForm.title,
          category: this.courseForm.category,
          hours: Number(this.courseForm.hours),
          enrolledCount: Number(this.courseForm.enrolledCount),
        });
    req.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.saving.set(false);
        this.courseDrawerOpen.set(false);
        this.showToast(this.isThai() ? 'บันทึกคอร์สอบรมแล้ว' : 'Course saved.');
        this.loadAll();
      },
      error: () => {
        this.saving.set(false);
        this.errorMessage.set(this.isThai() ? 'บันทึกคอร์สอบรมไม่สำเร็จ' : 'Failed to save course.');
      },
    });
  }

  protected openCreateSurvey(): void {
    this.editingSurvey.set(null);
    this.surveyForm = {
      surveyCode: '',
      title: '',
      periodCode: '2026-Q4',
      responseCount: 0,
      averageScore: 0,
      status: 'ACTIVE',
    };
    this.surveyDrawerOpen.set(true);
  }

  protected openEditSurvey(s: HrmEngagementSurveyDto): void {
    this.editingSurvey.set(s);
    this.surveyForm = {
      surveyCode: s.surveyCode,
      title: s.title,
      periodCode: s.periodCode,
      responseCount: s.responseCount,
      averageScore: s.averageScore,
      status: s.status,
    };
    this.surveyDrawerOpen.set(true);
  }

  protected saveSurvey(): void {
    this.saving.set(true);
    const editing = this.editingSurvey();
    const req = editing
      ? this.hrmApi.updateEngagementSurvey(editing.id, {
          title: this.surveyForm.title,
          periodCode: this.surveyForm.periodCode,
          responseCount: Number(this.surveyForm.responseCount),
          averageScore: Number(this.surveyForm.averageScore),
          status: this.surveyForm.status,
        })
      : this.hrmApi.createEngagementSurvey({
          surveyCode: this.surveyForm.surveyCode,
          title: this.surveyForm.title,
          periodCode: this.surveyForm.periodCode,
        });
    req.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.saving.set(false);
        this.surveyDrawerOpen.set(false);
        this.showToast(this.isThai() ? 'บันทึกแบบสำรวจแล้ว' : 'Survey saved.');
        this.loadAll();
      },
      error: () => {
        this.saving.set(false);
        this.errorMessage.set(this.isThai() ? 'บันทึกแบบสำรวจไม่สำเร็จ' : 'Failed to save survey.');
      },
    });
  }

  protected promptDelete(kind: 'course' | 'survey', id: string, label: string): void {
    this.deleteConfirmText = '';
    this.deleteTarget.set({ kind, id, label });
  }

  protected confirmDelete(): void {
    const target = this.deleteTarget();
    if (!target) return;
    this.saving.set(true);
    const req =
      target.kind === 'course'
        ? this.hrmApi.deleteTrainingCourse(target.id)
        : this.hrmApi.deleteEngagementSurvey(target.id);
    req.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.saving.set(false);
        this.deleteTarget.set(null);
        this.showToast(this.isThai() ? 'ลบรายการแล้ว' : 'Deleted.');
        this.loadAll();
      },
      error: () => {
        this.saving.set(false);
        this.errorMessage.set(this.isThai() ? 'ลบรายการไม่สำเร็จ' : 'Failed to delete record.');
      },
    });
  }

  protected exportCsv(): void {
    const lines = this.filteredCourses().map((c) =>
      [c.courseCode, c.title, c.category, c.hours, c.enrolledCount, c.completionRate, c.status]
        .map((v) => `"${String(v).replaceAll('"', '""')}"`)
        .join(','),
    );
    const blob = new Blob([['CourseCode,Title,Category,Hours,Enrolled,CompletionRate,Status', ...lines].join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'hrm-talent-courses.csv';
    link.click();
    URL.revokeObjectURL(url);
  }

  private syncUrl(): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: {
        tab: this.activeTab(),
        search: this.searchQuery() || null,
      },
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }

  private showToast(msg: string): void {
    this.toastMessage.set(msg);
    setTimeout(() => this.toastMessage.set(null), 3000);
  }

  protected toneOf(status: string) {
    return statusToneOf(status);
  }
}
