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
import { forkJoin } from 'rxjs';
import { CoreApi } from '../../../api/core.api';
import { AvatarComponent } from '../../../component/avatar/avatar.component';
import { SlideOverDrawerComponent } from '../../../component/drawer/slide-over-drawer.component';
import { EmptyStateComponent } from '../../../component/empty-state/empty-state.component';
import { KpiCardComponent } from '../../../component/kpi-card/kpi-card.component';
import { ComboOption, SelectDropdownComponent } from '../../../component/select-dropdown/select-dropdown.component';
import { StatusIndicatorComponent } from '../../../component/status-indicator/status-indicator.component';
import { UnderlineTabItem, UnderlineTabsComponent } from '../../../component/underline-tabs/underline-tabs.component';
import { LanguageService } from '../../../core/i18n/language.service';
import { formatDateShort } from '../../../core/utils/core-format';
import { DirectoryEmployeeDto } from '../../../types/core/core.types';

interface CriterionDraft {
  score: number;
  comment: string;
}

type VoteFilterTab = 'all' | 'pending' | 'voted';

@Component({
  selector: 'app-core-kpi-vote-page',
  imports: [
    FormsModule,
    StatusIndicatorComponent,
    EmptyStateComponent,
    SlideOverDrawerComponent,
    KpiCardComponent,
    UnderlineTabsComponent,
    SelectDropdownComponent,
    AvatarComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="sr-page">
      <header class="sr-page-header">
        <div class="sr-page-heading">
          <div class="sr-title-row">
            <h1 class="sr-page-title">
              {{ cycle()?.title || (isThai() ? 'โหวตประเมิน KPI' : 'KPI Evaluation & Voting') }}
            </h1>
            @if (cycle()) {
              <span class="sr-mono-id">{{ cycle()!.cycleCode }}</span>
            }
          </div>
          <p class="sr-page-subtitle">
            @if (cycle(); as c) {
              {{ c.description || (isThai() ? 'เลือกการ์ดพนักงานเพื่อเปิดหน้าต่างให้คะแนนตามเกณฑ์ที่ฝ่ายบุคคลกำหนด' : 'Select a colleague card to open the scoring drawer across HR-defined criteria') }}
              · {{ c.evaluationMode }}
            } @else {
              {{
                isThai()
                  ? 'เลือกการ์ดพนักงานเพื่อเปิดหน้าต่างให้คะแนนตามเกณฑ์ที่ฝ่ายบุคคลกำหนด'
                  : 'Select a colleague card to open the scoring drawer across HR-defined criteria'
              }}
            }
          </p>
        </div>
        <div class="sr-header-actions">
          <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="load()">
            {{ isThai() ? 'รีเฟรช' : 'Refresh' }}
          </button>
        </div>
      </header>

      @if (errorMessage()) {
        <div class="sr-error-banner" role="alert">
          <app-status-indicator tone="danger" [label]="errorMessage()!" />
          <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="load()">
            {{ isThai() ? 'ลองใหม่' : 'Retry' }}
          </button>
        </div>
      } @else if (isLoading()) {
        <div class="sr-panel" style="padding: 16px; display: flex; flex-direction: column; gap: 10px;">
          <div class="skeleton-block skeleton-row"></div>
          <div class="skeleton-block skeleton-row"></div>
          <div class="skeleton-block skeleton-row"></div>
        </div>
      } @else if (!cycle() || !isWindowOpen()) {
        <div class="sr-table-panel">
          <app-empty-state [title]="isThai() ? 'ขณะนี้ยังไม่มีรอบเปิดรับโหวตประเมิน KPI' : 'No KPI voting window is currently open'" />
        </div>
      } @else {
        <!-- Summary KPI Cards -->
        <div class="sr-kpi-band sr-kpi-band--4">
          <app-kpi-card
            [label]="isThai() ? 'รอบประเมิน' : 'Active cycle'"
            [value]="cycle()!.cycleCode"
            [meta]="fmtDate(cycle()!.startDate) + ' – ' + fmtDate(cycle()!.endDate)"
          />
          <app-kpi-card
            [label]="isThai() ? 'โหวตแล้ว' : 'Voted'"
            [value]="votedCount() + ' / ' + colleagues().length"
            [meta]="progressPercent() + '% ' + (isThai() ? 'ของทั้งหมด' : 'completed')"
          />
          <app-kpi-card
            [label]="isThai() ? 'รอคุณโหวต' : 'Pending'"
            [value]="'' + pendingCount()"
            [meta]="isThai() ? 'พนักงานที่ยังไม่ได้ให้คะแนน' : 'Colleagues awaiting score'"
          />
          <app-kpi-card
            [label]="isThai() ? 'จำนวนเกณฑ์' : 'Criteria'"
            [value]="'' + criteria().length"
            [meta]="isThai() ? 'น้ำหนักรวม ' + cycle()!.totalWeightPercent + '%' : 'Total ' + cycle()!.totalWeightPercent + '%'"
          />
        </div>

        @if (successMessage()) {
          <div class="sr-panel" style="padding: 10px 16px;">
            <app-status-indicator tone="success" [label]="successMessage()!" />
          </div>
        }

        <app-underline-tabs [tabs]="tabs()" [activeId]="activeTab()" (tabSelect)="onTabSelect($event)" />

        <div class="sr-table-panel">
          <div class="sr-table-toolbar sr-panel-toolbar-divider">
            <input
              type="search"
              class="sr-field-input"
              style="min-width: 240px; max-width: 340px;"
              [ngModel]="searchQuery()"
              (ngModelChange)="searchQuery.set($event)"
              [placeholder]="isThai() ? 'ค้นหาชื่อ รหัส หรือแผนก...' : 'Search name, code, or department...'"
            />
            <span class="sr-cell-sub tabular-nums">{{ filteredColleagues().length }} {{ isThai() ? 'คน' : 'people' }}</span>
          </div>

          @if (filteredColleagues().length === 0) {
            <app-empty-state
              [title]="isThai() ? 'ไม่พบรายชื่อพนักงานในหมวดนี้' : 'No colleagues in this filter'"
            />
          } @else {
            <div class="sr-emp-card-grid">
              @for (emp of filteredColleagues(); track emp.id) {
                <button
                  type="button"
                  class="sr-emp-card sr-vote-card"
                  (click)="openVoteDrawer(emp)"
                >
                  <div class="sr-emp-card__head" style="width: 100%; align-items: center;">
                    <div class="sr-emp-cell" style="min-width: 0; flex: 1;">
                      <app-avatar [name]="emp.fullNameTh || emp.fullNameEn" size="lg" shape="rounded" />
                      <div style="min-width: 0; flex: 1;">
                        <div class="sr-cell-strong sr-vote-truncate">{{ isThai() ? emp.fullNameTh : emp.fullNameEn }}</div>
                        <div class="sr-mono-id">{{ emp.employeeCode }}</div>
                      </div>
                    </div>
                    <app-status-indicator
                      [tone]="isVoted(emp) ? 'success' : 'warning'"
                      [label]="isVoted(emp) ? (isThai() ? 'โหวตแล้ว' : 'Voted') : (isThai() ? 'รอโหวต' : 'Pending')"
                    />
                  </div>

                  <div class="sr-emp-card__meta" style="width: 100%;">
                    <div style="min-width: 0;">
                      <div class="sr-cell-sub">{{ isThai() ? 'แผนก' : 'Department' }}</div>
                      <div class="sr-vote-truncate" [title]="emp.departmentName">{{ emp.departmentName }}</div>
                    </div>
                    <div style="min-width: 0;">
                      <div class="sr-cell-sub">{{ isThai() ? 'ตำแหน่ง' : 'Position' }}</div>
                      <div class="sr-vote-truncate" [title]="emp.positionTitle">{{ emp.positionTitle }}</div>
                    </div>
                  </div>
                </button>
              }
            </div>
          }
        </div>
      }

      <!-- Voting Slide-Over Drawer -->
      <app-slide-over-drawer
        [open]="!!selectedEmployee()"
        [title]="selectedEmployee() ? (isThai() ? 'โหวตประเมิน: ' : 'Evaluate: ') + selectedEmployee()!.fullNameTh : ''"
        (close)="closeDrawer()"
      >
        @if (selectedEmployee(); as emp) {
          <form class="sr-form-stack" (ngSubmit)="submitVotes()">
            <div class="sr-panel" style="padding: 18px 16px; display: flex; flex-direction: column; align-items: center; text-align: center; gap: 8px;">
              <app-avatar [name]="emp.fullNameTh || emp.fullNameEn" size="lg" shape="rounded" />
              <div style="min-width: 0; width: 100%; text-align: center;">
                <div class="sr-cell-strong">{{ emp.fullNameTh }}</div>
                <div class="sr-cell-sub">{{ emp.employeeCode }} · {{ emp.departmentName }} · {{ emp.positionTitle }}</div>
              </div>
              <app-status-indicator
                [tone]="isVoted(emp) ? 'success' : 'warning'"
                [label]="isVoted(emp) ? (isThai() ? 'เคยโหวตแล้ว' : 'Voted') : (isThai() ? 'ยังไม่โหวต' : 'Pending')"
              />
            </div>

            <div>
              <label class="sr-field-label">{{ isThai() ? 'ความสัมพันธ์ในการประเมิน' : 'Relation Type' }}</label>
              <app-select-dropdown
                [options]="relationOptions()"
                [value]="relationType"
                (valueChange)="relationType = $event"
                [ariaLabel]="isThai() ? 'ความสัมพันธ์ในการประเมิน' : 'Relation type'"
              />
            </div>

            <div style="display: flex; flex-direction: column; gap: 10px;">
              @for (crit of criteria(); track crit.id) {
                <div class="sr-panel" style="padding: 12px 14px; display: flex; flex-direction: column; gap: 8px;">
                  <div style="display: flex; align-items: flex-start; justify-content: space-between; gap: 8px;">
                    <div>
                      <div style="font-weight: 600; font-size: 0.875rem;">{{ crit.sortOrder }}. {{ crit.title }}</div>
                      <div class="sr-cell-sub">{{ crit.description }}</div>
                    </div>
                    <span class="sr-mono-id" style="white-space: nowrap;">{{ crit.weightPercent }}%</span>
                  </div>

                  <div style="display: flex; align-items: center; gap: 6px; flex-wrap: wrap;">
                    @for (step of scoreSteps(crit.maxScore); track step) {
                      <button
                        type="button"
                        class="sr-btn sr-btn--sm"
                        [class.sr-btn--primary]="getDraft(crit.id).score === step"
                        [class.sr-btn--secondary]="getDraft(crit.id).score !== step"
                        (click)="setScore(crit.id, step)"
                      >
                        {{ step }}
                      </button>
                    }
                  </div>

                  <input
                    type="text"
                    class="sr-field-input"
                    [ngModel]="getDraft(crit.id).comment"
                    (ngModelChange)="setComment(crit.id, $event)"
                    [name]="'comment-' + crit.id"
                    [placeholder]="isThai() ? 'ความเห็นเพิ่มเติม (ไม่บังคับ)...' : 'Optional comment...'"
                  />
                </div>
              }
            </div>

            <div class="sr-header-actions" style="justify-content: flex-end; padding-top: 8px; border-top: 1px solid var(--border-subtle);">
              <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="closeDrawer()">
                {{ isThai() ? 'ยกเลิก' : 'Cancel' }}
              </button>
              <button
                type="submit"
                class="sr-btn sr-btn--primary sr-btn--sm"
                [disabled]="isSubmitting() || criteria().length === 0"
              >
                {{ isSubmitting() ? (isThai() ? 'กำลังบันทึก...' : 'Submitting...') : (isThai() ? 'ส่งผลโหวตประเมิน' : 'Submit Vote') }}
              </button>
            </div>
          </form>
        }
      </app-slide-over-drawer>
    </section>
  `,
})
export class CoreKpiVotePageComponent implements OnInit {
  private readonly api = inject(CoreApi);
  private readonly destroyRef = inject(DestroyRef);
  private readonly languageService = inject(LanguageService);
  protected readonly isThai = computed(() => this.languageService.language() === 'th');

  protected readonly isLoading = signal(false);
  protected readonly isSubmitting = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly successMessage = signal<string | null>(null);

  protected readonly activeTab = signal<VoteFilterTab>('all');
  protected readonly searchQuery = signal('');

  protected readonly isWindowOpen = signal(false);
  protected readonly cycle = signal<{
    id: string;
    cycleCode: string;
    title: string;
    description: string;
    startDate: string;
    endDate: string;
    status: string;
    evaluationMode: string;
    totalWeightPercent: number;
  } | null>(null);
  protected readonly criteria = signal<{
    id: string;
    cycleId: string;
    title: string;
    description: string;
    weightPercent: number;
    maxScore: number;
    sortOrder: number;
  }[]>([]);
  protected readonly mySubmissions = signal<{
    id: string;
    criterionTitle: string;
    evaluateeName: string;
    relationType: string;
    score: number;
    maxScore: number;
    comment: string;
    submittedAt: string;
  }[]>([]);
  protected readonly colleagues = signal<DirectoryEmployeeDto[]>([]);
  protected readonly selectedEmployee = signal<DirectoryEmployeeDto | null>(null);

  protected relationType = 'PEER';
  private drafts: Record<string, CriterionDraft> = {};
  protected readonly fmtDate = formatDateShort;

  protected readonly relationOptions = computed<ComboOption[]>(() => [
    { value: 'PEER', label: this.isThai() ? 'เพื่อนร่วมงาน / ข้ามแผนก (Peer)' : 'Peer' },
    { value: 'MANAGER', label: this.isThai() ? 'หัวหน้าประเมินลูกทีม (Manager)' : 'Manager' },
    { value: 'SELF', label: this.isThai() ? 'ประเมินตนเอง (Self)' : 'Self' },
  ]);

  protected readonly votedNames = computed(() => {
    const set = new Set<string>();
    for (const s of this.mySubmissions()) {
      if (s.evaluateeName) set.add(s.evaluateeName.trim().toLowerCase());
    }
    return set;
  });

  protected readonly votedCount = computed(() =>
    this.colleagues().filter((c) => this.isVoted(c)).length,
  );

  protected readonly pendingCount = computed(() =>
    Math.max(0, this.colleagues().length - this.votedCount()),
  );

  protected readonly progressPercent = computed(() => {
    const total = this.colleagues().length;
    if (total === 0) return 0;
    return Math.round((this.votedCount() / total) * 100);
  });

  protected readonly tabs = computed<UnderlineTabItem[]>(() => [
    { id: 'all', label: this.isThai() ? 'ทั้งหมด' : 'All', count: this.colleagues().length },
    { id: 'pending', label: this.isThai() ? 'รอคุณโหวต' : 'Pending', count: this.pendingCount() },
    { id: 'voted', label: this.isThai() ? 'โหวตแล้ว' : 'Voted', count: this.votedCount() },
  ]);

  protected readonly filteredColleagues = computed(() => {
    const q = this.searchQuery().trim().toLowerCase();
    const tab = this.activeTab();
    return this.colleagues().filter((c) => {
      const voted = this.isVoted(c);
      if (tab === 'pending' && voted) return false;
      if (tab === 'voted' && !voted) return false;
      if (!q) return true;
      return `${c.employeeCode} ${c.fullNameTh} ${c.fullNameEn} ${c.departmentName} ${c.positionTitle}`.toLowerCase().includes(q);
    });
  });

  ngOnInit(): void {
    this.load();
  }

  protected onTabSelect(id: string): void {
    if (id === 'all' || id === 'pending' || id === 'voted') {
      this.activeTab.set(id);
    }
  }

  protected load(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);
    forkJoin({
      active: this.api.getActiveKpi(),
      directory: this.api.getDirectory(),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ active, directory }) => {
          this.isWindowOpen.set(active.isWindowOpen);
          this.cycle.set(active.cycle);
          this.criteria.set(active.criteria);
          this.mySubmissions.set(active.mySubmissions);
          this.colleagues.set(directory);
          for (const c of active.criteria) {
            this.drafts[c.id] ??= { score: Math.min(4, c.maxScore), comment: '' };
          }
          this.isLoading.set(false);
        },
        error: (err) => {
          this.errorMessage.set(err?.error?.detail ?? err?.error?.title ?? err?.message ?? 'Load failed');
          this.isLoading.set(false);
        },
      });
  }

  protected isVoted(emp: DirectoryEmployeeDto): boolean {
    const names = this.votedNames();
    return (
      names.has((emp.fullNameTh || '').trim().toLowerCase()) ||
      names.has((emp.fullNameEn || '').trim().toLowerCase())
    );
  }

  protected avgScoreGiven(emp: DirectoryEmployeeDto): number {
    const targetTh = (emp.fullNameTh || '').trim().toLowerCase();
    const targetEn = (emp.fullNameEn || '').trim().toLowerCase();
    const mine = this.mySubmissions().filter((s) => {
      const n = (s.evaluateeName || '').trim().toLowerCase();
      return n === targetTh || n === targetEn;
    });
    if (mine.length === 0) return 0;
    const sum = mine.reduce((acc, s) => acc + (Number(s.score) || 0), 0);
    return Math.round((sum / mine.length) * 10) / 10;
  }

  protected openVoteDrawer(emp: DirectoryEmployeeDto): void {
    this.successMessage.set(null);
    this.relationType = 'PEER';
    this.drafts = {};
    for (const c of this.criteria()) {
      this.drafts[c.id] = { score: Math.min(4, c.maxScore), comment: '' };
    }
    this.selectedEmployee.set(emp);
  }

  protected closeDrawer(): void {
    this.selectedEmployee.set(null);
  }

  protected scoreSteps(maxScore: number): number[] {
    const count = Math.max(1, Math.min(10, Math.round(maxScore || 5)));
    return Array.from({ length: count }, (_, i) => i + 1);
  }

  protected getDraft(criterionId: string): CriterionDraft {
    this.drafts[criterionId] ??= { score: 4, comment: '' };
    return this.drafts[criterionId];
  }

  protected setScore(criterionId: string, score: number): void {
    this.getDraft(criterionId).score = score;
  }

  protected setComment(criterionId: string, comment: string): void {
    this.getDraft(criterionId).comment = comment;
  }

  protected submitVotes(): void {
    const cycle = this.cycle();
    const emp = this.selectedEmployee();
    if (!cycle || !emp) return;

    this.isSubmitting.set(true);
    this.errorMessage.set(null);
    this.successMessage.set(null);

    this.api
      .submitKpiScores({
        cycleId: cycle.id,
        evaluateeEmployeeId: emp.id,
        evaluateeName: emp.fullNameTh,
        relationType: this.relationType,
        scores: this.criteria().map((c) => ({
          criterionId: c.id,
          score: this.getDraft(c.id).score,
          comment: this.getDraft(c.id).comment.trim(),
        })),
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.isSubmitting.set(false);
          this.selectedEmployee.set(null);
          this.successMessage.set(
            this.isThai()
              ? `ส่งผลโหวตให้ ${emp.fullNameTh} เรียบร้อยแล้ว`
              : `Submitted evaluation for ${emp.fullNameEn}`,
          );
          this.load();
        },
        error: (err) => {
          this.errorMessage.set(err?.error?.detail ?? err?.error?.title ?? err?.message ?? 'Submit failed');
          this.isSubmitting.set(false);
        },
      });
  }
}
