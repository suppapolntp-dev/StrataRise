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
import { SlideOverDrawerComponent } from '../../../component/drawer/slide-over-drawer.component';
import { EmptyStateComponent } from '../../../component/empty-state/empty-state.component';
import { KpiCardComponent } from '../../../component/kpi-card/kpi-card.component';
import { StatusIndicatorComponent } from '../../../component/status-indicator/status-indicator.component';
import { UnderlineTabItem, UnderlineTabsComponent } from '../../../component/underline-tabs/underline-tabs.component';
import { CoreKpiCellCommitEvent, KpiExcelGridComponent } from './kpi-excel-grid.component';
import { PerformanceAnalyticsBandComponent } from './performance-analytics-band.component';
import { LanguageService } from '../../../core/i18n/language.service';
import { formatDateShort, statusLabelTh, statusToneOf } from '../../../core/utils/core-format';
import { GoalItemDto } from '../../../types/core/core.types';

@Component({
  selector: 'app-core-goals-page',
  imports: [FormsModule, RouterLink, KpiCardComponent, UnderlineTabsComponent, StatusIndicatorComponent, EmptyStateComponent, SlideOverDrawerComponent, KpiExcelGridComponent, PerformanceAnalyticsBandComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="sr-page">
      <header class="sr-page-header">
        <div class="sr-page-heading">
          <div class="sr-title-row">
            <h1 class="sr-page-title">{{ isThai() ? 'เป้าหมาย KPI / OKR ของฉัน' : 'Goals, KPI & OKR Check-in' }}</h1>
            <span class="sr-title-count">{{ goals().length }}</span>
          </div>
          <p class="sr-page-subtitle">
            {{ isThai() ? 'อัปเดตความคืบหน้า KPI และ OKR ประจำสัปดาห์เทียบเป้ารายไตรมาส' : 'Track and check in weekly progress on KPI and OKR goals' }}
          </p>
        </div>
        <div class="sr-header-actions">
          <div class="sr-mode-chips" role="group" [attr.aria-label]="isThai() ? 'สลับมุมมอง' : 'View mode'">
            <button type="button" class="sr-mode-chip" [class.is-active]="viewMode() === 'LIST'" (click)="viewMode.set('LIST')">
              {{ isThai() ? 'รายการ' : 'List' }}
            </button>
            <button type="button" class="sr-mode-chip" [class.is-active]="viewMode() === 'GRID'" (click)="viewMode.set('GRID')">
              {{ isThai() ? 'ตาราง Excel' : 'Excel Grid' }}
            </button>
            <button type="button" class="sr-mode-chip" [class.is-active]="viewMode() === 'ANALYTICS'" (click)="viewMode.set('ANALYTICS')">
              {{ isThai() ? 'กราฟ & อันดับ' : 'Analytics' }}
            </button>
          </div>
          <a class="sr-btn sr-btn--secondary sr-btn--sm" routerLink="/core/directory">
            {{ isThai() ? 'สมุดรายชื่อ & ผังองค์กร' : 'Directory' }}
          </a>
          <button type="button" class="sr-btn sr-btn--primary sr-btn--sm" (click)="createOpen.set(true)">
            {{ isThai() ? 'เพิ่มเป้าหมายใหม่' : 'New Goal' }}
          </button>
        </div>
      </header>

      @if (errorMessage()) {
        <div class="sr-error-banner" role="alert">
          <app-status-indicator tone="danger" [label]="isThai() ? 'โหลดเป้าหมายไม่สำเร็จ' : 'Failed to load goals'" />
          <p class="sr-error-banner__detail">{{ errorMessage() }}</p>
          <div>
            <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="load()">
              {{ isThai() ? 'ลองใหม่อีกครั้ง' : 'Retry' }}
            </button>
          </div>
        </div>
      } @else {
        <div class="sr-kpi-band sr-kpi-band--3">
          <app-kpi-card
            [label]="isThai() ? 'ความคืบหน้าเฉลี่ย' : 'Average progress'"
            [value]="avgProgress() + '%'"
            [meta]="isThai() ? 'รอบปัจจุบัน 2026-Q4' : 'Cycle 2026-Q4'"
          />
          <app-kpi-card
            [label]="isThai() ? 'ตามแผน / บรรลุเป้า' : 'On track / done'"
            [value]="'' + onTrackCount()"
            [meta]="isThai() ? 'จากเป้าหมายทั้งหมด ' + goals().length + ' รายการ' : 'Of ' + goals().length + ' total goals'"
          />
          <app-kpi-card
            [label]="isThai() ? 'ต้องเฝ้าระวัง / ล่าช้า' : 'At risk / behind'"
            [value]="'' + atRiskCount()"
            [meta]="isThai() ? 'แนะนำอัปเดต Check-in รายสัปดาห์' : 'Update check-in regularly'"
          />
        </div>

        <app-underline-tabs [tabs]="tabs()" [activeId]="levelFilter()" (tabSelect)="onFilter($event)" />

        @if (viewMode() === 'ANALYTICS') {
          <app-performance-analytics-band [goals]="goals()" [isThai]="isThai()" />
        } @else if (viewMode() === 'GRID') {
          <app-kpi-excel-grid
            [goals]="goals()"
            [isThai]="isThai()"
            [savingIds]="gridSavingIds()"
            [saveErrorById]="gridSaveErrorById()"
            [lastSavedAt]="gridLastSavedAt()"
            (cellCommit)="onGridCommit($event)"
          />
        } @else {
          <div class="sr-panel">
            @if (isLoading() && goals().length === 0) {
              <div style="padding: 16px; display: flex; flex-direction: column; gap: 8px;">
                <div class="skeleton-block skeleton-row"></div>
                <div class="skeleton-block skeleton-row"></div>
              </div>
            } @else if (goals().length === 0) {
              <app-empty-state
                [title]="isThai() ? 'ยังไม่มีเป้าหมาย KPI/OKR ในหมวดนี้' : 'No goals found'"
                [actionLabel]="isThai() ? 'เพิ่มเป้าหมายใหม่' : 'New Goal'"
                (action)="createOpen.set(true)"
              />
            } @else {
              <div class="sr-entity-list">
                @for (g of goals(); track g.id) {
                  <div class="sr-entity-row" style="align-items: flex-start; gap: 16px;">
                    <div class="sr-entity-main" style="gap: 8px;">
                      <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
                        <span class="sr-mono-id">{{ g.level }}</span>
                        <span class="sr-entity-title" style="white-space: normal;">{{ g.title }}</span>
                      </div>
                      <div class="sr-progress-track" style="max-width: 520px;">
                        <div class="sr-progress-fill" [style.width.%]="g.progressPercent"></div>
                      </div>
                      <span class="sr-entity-meta">
                        {{ g.ownerName }} · <span class="tabular-nums">{{ g.currentValue }} / {{ g.targetValue }} {{ g.metricUnit }}</span>
                        @if (g.lastCheckInNote) { · {{ g.lastCheckInNote }} }
                        @if (g.lastCheckInAt) { · {{ fmtDate(g.lastCheckInAt) }} }
                      </span>
                    </div>
                    <div class="sr-entity-right">
                      <span class="sr-mono-id" style="font-weight: 600; font-size: 0.875rem;">{{ g.progressPercent }}%</span>
                      <app-status-indicator [tone]="toneOf(g.status)" [label]="labelOf(g.status)" />
                      <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="openCheckIn(g)">
                        {{ isThai() ? 'Check-in' : 'Check in' }}
                      </button>
                    </div>
                  </div>
                }
              </div>
            }
          </div>
        }
      }

      <app-slide-over-drawer
        [open]="checkInGoal() !== null"
        [title]="isThai() ? 'อัปเดตความคืบหน้า KPI / OKR' : 'Weekly Goal Check-in'"
        [subtitle]="checkInGoal()?.title ?? null"
        (close)="checkInGoal.set(null)"
      >
        @if (checkInGoal(); as g) {
          <form class="sr-form-stack" (ngSubmit)="submitCheckIn()">
            <div>
              <label class="sr-field-label">
                {{ isThai() ? 'ค่าปัจจุบัน (เป้าหมาย ' : 'Current value (target ' }}{{ g.targetValue }} {{ g.metricUnit }})
              </label>
              <input class="sr-field-input tabular-nums" type="number" step="0.1" min="0" [(ngModel)]="ciValue" name="ciValue" required />
            </div>
            <div>
              <label class="sr-field-label">{{ isThai() ? 'สถานะความมั่นใจ' : 'Confidence status' }}</label>
              <div class="sr-choicebox-grid">
                @for (opt of statusOptions(); track opt.id) {
                  <button
                    type="button"
                    class="sr-choicebox"
                    [class.is-selected]="ciStatus === opt.id"
                    (click)="ciStatus = opt.id"
                  >
                    <span class="sr-choicebox__title">{{ opt.label }}</span>
                    <span class="sr-choicebox__desc">{{ opt.desc }}</span>
                  </button>
                }
              </div>
            </div>
            <div>
              <label class="sr-field-label">{{ isThai() ? 'สรุปความคืบหน้าสัปดาห์นี้' : 'Check-in note' }}</label>
              <textarea class="sr-field-textarea" [(ngModel)]="ciNote" name="ciNote" [placeholder]="isThai() ? 'สิ่งที่ทำสำเร็จหรืออุปสรรคที่พบ' : 'Progress summary or blockers'"></textarea>
            </div>
            <div class="sr-drawer-footer">
              <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="checkInGoal.set(null)">
                {{ isThai() ? 'ยกเลิก' : 'Cancel' }}
              </button>
              <button type="submit" class="sr-btn sr-btn--primary sr-btn--sm" [disabled]="isSaving()">
                {{ isSaving() ? (isThai() ? 'กำลังบันทึก...' : 'Saving...') : (isThai() ? 'บันทึก Check-in' : 'Save Check-in') }}
              </button>
            </div>
          </form>
        }
      </app-slide-over-drawer>

      <app-slide-over-drawer
        [open]="createOpen()"
        [title]="isThai() ? 'เพิ่มเป้าหมาย KPI / OKR ใหม่' : 'Create Goal'"
        (close)="createOpen.set(false)"
      >
        <form class="sr-form-stack" (ngSubmit)="submitCreate()">
          <div class="sr-form-grid-2">
            <div>
              <label class="sr-field-label">{{ isThai() ? 'รอบประเมิน' : 'Cycle' }}</label>
              <input class="sr-field-input" type="text" [(ngModel)]="newCycle" name="newCycle" required />
            </div>
            <div>
              <label class="sr-field-label">{{ isThai() ? 'ระดับ' : 'Level' }}</label>
              <select class="sr-field-select" [(ngModel)]="newLevel" name="newLevel">
                <option value="INDIVIDUAL">{{ isThai() ? 'รายบุคคล' : 'Individual' }}</option>
                <option value="TEAM">{{ isThai() ? 'ทีม' : 'Team' }}</option>
                <option value="COMPANY">{{ isThai() ? 'องค์กร' : 'Company' }}</option>
              </select>
            </div>
          </div>
          <div>
            <label class="sr-field-label">{{ isThai() ? 'ชื่อเป้าหมาย / KPI' : 'Title' }}</label>
            <input class="sr-field-input" type="text" [(ngModel)]="newTitle" name="newTitle" required />
          </div>
          <div class="sr-form-grid-2">
            <div>
              <label class="sr-field-label">{{ isThai() ? 'ค่าเป้าหมาย' : 'Target' }}</label>
              <input class="sr-field-input tabular-nums" type="number" step="0.1" min="0.1" [(ngModel)]="newTarget" name="newTarget" required />
            </div>
            <div>
              <label class="sr-field-label">{{ isThai() ? 'หน่วยวัด' : 'Unit' }}</label>
              <input class="sr-field-input" type="text" [(ngModel)]="newUnit" name="newUnit" required />
            </div>
          </div>
          <div class="sr-drawer-footer">
            <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="createOpen.set(false)">
              {{ isThai() ? 'ยกเลิก' : 'Cancel' }}
            </button>
            <button type="submit" class="sr-btn sr-btn--primary sr-btn--sm" [disabled]="isSaving()">
              {{ isThai() ? 'สร้างเป้าหมาย' : 'Create Goal' }}
            </button>
          </div>
        </form>
      </app-slide-over-drawer>
    </section>
  `,
})
export class CoreGoalsPageComponent implements OnInit {
  private readonly coreApi = inject(CoreApi);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly languageService = inject(LanguageService);

  protected readonly isThai = computed(() => this.languageService.language() === 'th');
  protected readonly goals = signal<GoalItemDto[]>([]);
  protected readonly levelFilter = signal('ALL');
  protected readonly viewMode = signal<'LIST' | 'GRID' | 'ANALYTICS'>('LIST');
  protected readonly gridSavingIds = signal<ReadonlySet<string>>(new Set());
  protected readonly gridSaveErrorById = signal<Readonly<Record<string, string>>>({});
  protected readonly gridLastSavedAt = signal<string | null>(null);
  protected readonly isLoading = signal(false);
  protected readonly isSaving = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly checkInGoal = signal<GoalItemDto | null>(null);
  protected readonly createOpen = signal(false);

  protected ciValue = 0;
  protected ciStatus = '';
  protected ciNote = '';

  protected newCycle = '2026-Q4';
  protected newLevel = 'INDIVIDUAL';
  protected newTitle = '';
  protected newTarget = 100;
  protected newUnit = '%';

  protected readonly avgProgress = computed(() => {
    const list = this.goals();
    if (list.length === 0) return 0;
    return Math.round(list.reduce((sum, g) => sum + g.progressPercent, 0) / list.length);
  });

  protected readonly onTrackCount = computed(() =>
    this.goals().filter((g) => g.status === 'ON_TRACK' || g.status === 'COMPLETED').length,
  );

  protected readonly atRiskCount = computed(() =>
    this.goals().filter((g) => g.status === 'AT_RISK' || g.status === 'BEHIND').length,
  );

  protected readonly tabs = computed<UnderlineTabItem[]>(() => [
    { id: 'ALL', label: this.isThai() ? 'ทั้งหมด' : 'All' },
    { id: 'COMPANY', label: this.isThai() ? 'องค์กร' : 'Company' },
    { id: 'TEAM', label: this.isThai() ? 'ทีม' : 'Team' },
    { id: 'INDIVIDUAL', label: this.isThai() ? 'รายบุคคล' : 'Individual' },
  ]);

  protected readonly statusOptions = computed(() => [
    { id: 'ON_TRACK', label: this.isThai() ? 'ตามแผน' : 'On Track', desc: this.isThai() ? 'เดินหน้าได้ตามเป้าหมาย' : 'Progressing well' },
    { id: 'AT_RISK', label: this.isThai() ? 'เฝ้าระวัง' : 'At Risk', desc: this.isThai() ? 'มีจุดเสี่ยงที่ต้องติดตาม' : 'Needs attention' },
    { id: 'BEHIND', label: this.isThai() ? 'ล่าช้า' : 'Behind', desc: this.isThai() ? 'ต่ำกว่าแผนที่วางไว้' : 'Off target' },
    { id: 'COMPLETED', label: this.isThai() ? 'บรรลุเป้า' : 'Completed', desc: this.isThai() ? 'ส่งมอบครบถ้วนแล้ว' : 'Goal achieved' },
  ]);

  protected readonly fmtDate = formatDateShort;
  protected readonly toneOf = statusToneOf;
  protected readonly labelOf = statusLabelTh;

  ngOnInit(): void {
    this.load();
  }

  protected onFilter(tabId: string): void {
    this.levelFilter.set(tabId);
    this.load();
  }

  protected load(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);
    this.coreApi.getGoals('ALL', this.levelFilter()).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (rows) => { this.goals.set(rows); this.isLoading.set(false); },
      error: (err) => {
        this.errorMessage.set(err?.error?.detail ?? err?.error?.title ?? 'Failed to load goals');
        this.isLoading.set(false);
      },
    });
  }

  protected openCheckIn(goal: GoalItemDto): void {
    this.ciValue = goal.currentValue;
    this.ciStatus = goal.status;
    this.ciNote = '';
    this.checkInGoal.set(goal);
  }

  protected submitCheckIn(): void {
    const goal = this.checkInGoal();
    if (!goal) return;
    this.isSaving.set(true);
    this.coreApi.checkInGoal(goal.id, {
      currentValue: Number(this.ciValue),
      statusOverride: this.ciStatus || null,
      note: this.ciNote.trim(),
    }).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => { this.isSaving.set(false); this.checkInGoal.set(null); this.load(); },
      error: (err) => { this.isSaving.set(false); this.errorMessage.set(err?.error?.detail ?? 'Check-in failed'); },
    });
  }

  protected onGridCommit(event: CoreKpiCellCommitEvent): void {
    this.gridSavingIds.update((prev) => new Set([...prev, event.goalId]));
    this.gridSaveErrorById.update((prev) => {
      const next = { ...prev };
      delete next[event.goalId];
      return next;
    });

    this.coreApi.checkInGoal(event.goalId, {
      currentValue: event.currentValue,
      statusOverride: event.status || null,
      note: 'Updated via KPI Excel Grid',
    }).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (updated) => {
        this.goals.update((list) => list.map((g) => (g.id === updated.id ? updated : g)));
        this.gridSavingIds.update((prev) => {
          const next = new Set(prev);
          next.delete(event.goalId);
          return next;
        });
        this.gridLastSavedAt.set(
          new Date().toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit', hour12: false }),
        );
      },
      error: (err) => {
        this.gridSavingIds.update((prev) => {
          const next = new Set(prev);
          next.delete(event.goalId);
          return next;
        });
        this.gridSaveErrorById.update((prev) => ({
          ...prev,
          [event.goalId]: err?.error?.detail ?? 'Save failed',
        }));
      },
    });
  }

  protected submitCreate(): void {
    if (!this.newTitle.trim()) return;
    this.isSaving.set(true);
    this.coreApi.createGoal({
      cycleCode: this.newCycle.trim(),
      level: this.newLevel,
      title: this.newTitle.trim(),
      metricUnit: this.newUnit.trim(),
      targetValue: Number(this.newTarget),
      currentValue: 0,
    }).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.isSaving.set(false);
        this.createOpen.set(false);
        this.newTitle = '';
        this.load();
      },
      error: (err) => { this.isSaving.set(false); this.errorMessage.set(err?.error?.detail ?? 'Create goal failed'); },
    });
  }
}
