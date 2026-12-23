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
import { EmptyStateComponent } from '../../../component/empty-state/empty-state.component';
import { ComboOption, SelectDropdownComponent } from '../../../component/select-dropdown/select-dropdown.component';
import { StatusIndicatorComponent } from '../../../component/status-indicator/status-indicator.component';
import { LanguageService } from '../../../core/i18n/language.service';
import { formatDateShort } from '../../../core/utils/core-format';
import { DirectoryEmployeeDto } from '../../../types/core/core.types';

interface CriterionDraft {
  score: number;
  comment: string;
}

@Component({
  selector: 'app-core-kpi-vote-page',
  imports: [FormsModule, StatusIndicatorComponent, EmptyStateComponent, SelectDropdownComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="sr-page">
      <header class="sr-page-header">
        <div class="sr-page-heading">
          <div class="sr-title-row">
            <h1 class="sr-page-title">{{ isThai() ? 'โหวตประเมิน KPI (360°)' : 'KPI Evaluation & Voting' }}</h1>
          </div>
          <p class="sr-page-subtitle">
            {{
              isThai()
                ? 'ให้คะแนนตามเกณฑ์ที่ฝ่ายบุคคลกำหนด เพื่อนำไปคำนวณรวมกับเวลาเข้างานและงานที่ส่งมอบจริง'
                : 'Score colleagues across HR-defined criteria blended with attendance and completed work tasks'
            }}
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
        </div>
      } @else if (!cycle() || !isWindowOpen()) {
        <div class="sr-table-panel">
          <app-empty-state [title]="isThai() ? 'ขณะนี้ยังไม่มีรอบเปิดรับโหวตประเมิน KPI' : 'No KPI voting window is currently open'" />
        </div>
      } @else {
        <!-- Active Cycle Info -->
        <div class="sr-panel" style="padding: 16px 20px; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px;">
          <div>
            <div style="display: flex; align-items: center; gap: 10px; flex-wrap: wrap;">
              <span class="sr-mono-id">{{ cycle()!.cycleCode }}</span>
              <strong style="font-size: 1rem;">{{ cycle()!.title }}</strong>
              <app-status-indicator tone="success" [label]="isThai() ? 'เปิดรับโหวต' : 'OPEN'" />
            </div>
            <p class="sr-cell-sub" style="margin: 4px 0 0;">
              {{ fmtDate(cycle()!.startDate) }} – {{ fmtDate(cycle()!.endDate) }} ·
              {{ isThai() ? 'รูปแบบ:' : 'Mode:' }} {{ cycle()!.evaluationMode }} ·
              {{ isThai() ? 'น้ำหนักเกณฑ์รวม:' : 'Criteria weight:' }} {{ cycle()!.totalWeightPercent }}%
            </p>
          </div>
          @if (successMessage()) {
            <app-status-indicator tone="success" [label]="successMessage()!" />
          }
        </div>

        <!-- Voting Form -->
        <form class="sr-table-panel" style="padding: 20px; display: flex; flex-direction: column; gap: 16px;" (ngSubmit)="submitVotes()">
          <div class="sr-form-grid-2">
            <div>
              <label class="sr-field-label">{{ isThai() ? 'เลือกผู้ที่ต้องการประเมิน *' : 'Select Colleague *' }}</label>
              <app-select-dropdown
                [options]="colleagueOptions()"
                [value]="selectedEmployeeId"
                (valueChange)="selectedEmployeeId = $event"
                [searchable]="true"
                [placeholder]="isThai() ? '-- เลือกพนักงาน --' : '-- Choose employee --'"
                [ariaLabel]="isThai() ? 'เลือกผู้ที่ต้องการประเมิน' : 'Select Colleague'"
              />
            </div>
            <div>
              <label class="sr-field-label">{{ isThai() ? 'ความสัมพันธ์ในการประเมิน' : 'Relation Type' }}</label>
              <app-select-dropdown
                [options]="relationOptions()"
                [value]="relationType"
                (valueChange)="relationType = $any($event)"
                [ariaLabel]="isThai() ? 'ความสัมพันธ์ในการประเมิน' : 'Relation Type'"
              />
            </div>
          </div>

          <div style="display: flex; flex-direction: column; gap: 12px;">
            @for (crit of criteria(); track crit.id) {
              <div class="sr-panel" style="padding: 14px 16px; display: flex; flex-direction: column; gap: 10px;">
                <div style="display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; flex-wrap: wrap;">
                  <div>
                    <div style="font-weight: 600; font-size: 0.9rem;">{{ crit.sortOrder }}. {{ crit.title }}</div>
                    <div class="sr-cell-sub">{{ crit.description }}</div>
                  </div>
                  <span class="sr-mono-id">{{ isThai() ? 'น้ำหนัก' : 'Weight' }} {{ crit.weightPercent }}% · {{ isThai() ? 'เต็ม' : 'Max' }} {{ crit.maxScore }}</span>
                </div>

                <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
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
                  <input
                    type="text"
                    class="sr-field-input"
                    style="flex: 1; min-width: 200px;"
                    [ngModel]="getDraft(crit.id).comment"
                    (ngModelChange)="setComment(crit.id, $event)"
                    [name]="'comment-' + crit.id"
                    [placeholder]="isThai() ? 'ความเห็นเพิ่มเติม (ไม่บังคับ)...' : 'Optional comment...'"
                  />
                </div>
              </div>
            }
          </div>

          <div style="display: flex; justify-content: flex-end; gap: 10px;">
            <button
              type="submit"
              class="sr-btn sr-btn--primary sr-btn--sm"
              [disabled]="isSubmitting() || !selectedEmployeeId || criteria().length === 0"
            >
              {{ isSubmitting() ? (isThai() ? 'กำลังส่งคะแนน...' : 'Submitting...') : (isThai() ? 'ส่งผลโหวตประเมิน' : 'Submit Evaluation') }}
            </button>
          </div>
        </form>

        <!-- My Submissions History -->
        <div class="sr-table-panel">
          <div class="sr-table-toolbar">
            <strong style="font-size: 0.9375rem;">{{ isThai() ? 'ประวัติการโหวตของฉันในรอบนี้' : 'My Submitted Votes' }}</strong>
            <span class="sr-cell-sub tabular-nums">{{ mySubmissions().length }} {{ isThai() ? 'รายการ' : 'items' }}</span>
          </div>
          @if (mySubmissions().length === 0) {
            <app-empty-state [title]="isThai() ? 'คุณยังไม่ได้ส่งผลโหวตในรอบนี้' : 'You have not voted in this cycle yet'" />
          } @else {
            <div class="sr-table-scroll">
              <table class="sr-table">
                <thead>
                  <tr>
                    <th>{{ isThai() ? 'ผู้ถูกประเมิน' : 'Evaluatee' }}</th>
                    <th>{{ isThai() ? 'เกณฑ์' : 'Criterion' }}</th>
                    <th>{{ isThai() ? 'ความสัมพันธ์' : 'Relation' }}</th>
                    <th class="col-numeric">{{ isThai() ? 'คะแนน' : 'Score' }}</th>
                    <th>{{ isThai() ? 'ความเห็น' : 'Comment' }}</th>
                    <th class="col-date">{{ isThai() ? 'วันที่' : 'Date' }}</th>
                  </tr>
                </thead>
                <tbody>
                  @for (s of mySubmissions(); track s.id) {
                    <tr>
                      <td style="font-weight: 500;">{{ s.evaluateeName }}</td>
                      <td>{{ s.criterionTitle }}</td>
                      <td><span class="sr-mono-id">{{ s.relationType }}</span></td>
                      <td class="col-numeric">{{ s.score }} / {{ s.maxScore }}</td>
                      <td class="sr-cell-wrap">{{ s.comment || '-' }}</td>
                      <td class="col-date">{{ fmtDate(s.submittedAt) }}</td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </div>
      }
    </section>
  `,
})
export class CoreKpiVotePageComponent implements OnInit {
  private readonly api = inject(CoreApi);
  private readonly destroyRef = inject(DestroyRef);
  private readonly languageService = inject(LanguageService);
  protected readonly isThai = computed(() => this.languageService.language() === 'th');

  protected readonly colleagueOptions = computed<ComboOption[]>(() =>
    this.colleagues().map((emp) => ({
      value: emp.id,
      label: emp.fullNameTh,
      hint: `${emp.departmentName} · ${emp.positionTitle}`,
    })),
  );

  protected readonly relationOptions = computed<ComboOption[]>(() => [
    { value: 'PEER', label: this.isThai() ? 'เพื่อนร่วมงาน / ข้ามแผนก (Peer)' : 'Peer' },
    { value: 'MANAGER', label: this.isThai() ? 'หัวหน้าประเมินลูกทีม (Manager)' : 'Manager' },
    { value: 'SELF', label: this.isThai() ? 'ประเมินตนเอง (Self)' : 'Self' },
  ]);

  protected readonly isLoading = signal(false);
  protected readonly isSubmitting = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly successMessage = signal<string | null>(null);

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

  protected selectedEmployeeId = '';
  protected relationType = 'PEER';
  private drafts: Record<string, CriterionDraft> = {};
  protected readonly fmtDate = formatDateShort;

  ngOnInit(): void {
    this.load();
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
    const emp = this.colleagues().find((c) => c.id === this.selectedEmployeeId);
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
          this.successMessage.set(this.isThai() ? 'ส่งผลโหวตเรียบร้อยแล้ว' : 'Evaluation submitted');
          this.load();
        },
        error: (err) => {
          this.errorMessage.set(err?.error?.detail ?? err?.error?.title ?? err?.message ?? 'Submit failed');
          this.isSubmitting.set(false);
        },
      });
  }
}
