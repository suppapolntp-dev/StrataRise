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
import { MentoringApi } from '../../../api/mentoring.api';
import { AvatarComponent } from '../../../component/avatar/avatar.component';
import { SlideOverDrawerComponent } from '../../../component/drawer/slide-over-drawer.component';
import { EmptyStateComponent } from '../../../component/empty-state/empty-state.component';
import { KpiCardComponent } from '../../../component/kpi-card/kpi-card.component';
import { StatusIndicatorComponent, StatusTone } from '../../../component/status-indicator/status-indicator.component';
import { LanguageService } from '../../../core/i18n/language.service';
import { CoreProbationMenteeDto, HrmProbationEvaluationDto } from '../../../types/hrm/mentoring.types';

@Component({
  selector: 'app-core-probation-panel',
  imports: [
    FormsModule,
    AvatarComponent,
    KpiCardComponent,
    EmptyStateComponent,
    StatusIndicatorComponent,
    SlideOverDrawerComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div style="display: flex; flex-direction: column; gap: 14px;">
      @if (errorMessage()) {
        <div class="sr-error-banner" role="alert">
          <app-status-indicator tone="danger" [label]="errorMessage()!" />
          <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="load()">
            {{ isThai() ? 'ลองใหม่' : 'Retry' }}
          </button>
        </div>
      } @else {
        <div class="sr-kpi-band sr-kpi-band--4">
          <app-kpi-card
            [label]="isThai() ? 'ทั้งหมดในความดูแล' : 'Assigned mentees'"
            [value]="'' + mentees().length"
            [meta]="isThai() ? 'พนักงานทดลองงาน' : 'Probation cohort'"
          />
          <app-kpi-card
            [label]="isThai() ? 'รอประเมินผล' : 'Pending evaluation'"
            [value]="'' + pendingCount()"
            [meta]="isThai() ? 'ยังไม่มีคะแนนรอบปัจจุบัน' : 'Needs mentor score'"
          />
          <app-kpi-card
            [label]="isThai() ? 'ส่งให้ HR ตรวจแล้ว' : 'In HR review'"
            [value]="'' + reviewCount()"
            [meta]="isThai() ? 'รอ HR สรุปผล' : 'Awaiting HR'"
          />
          <app-kpi-card
            [label]="isThai() ? 'ผ่านทดลองงานแล้ว' : 'Passed'"
            [value]="'' + passedCount()"
            [meta]="isThai() ? 'รอบ 30 / 60 / 90 วัน' : '30 / 60 / 90d'"
          />
        </div>

        @if (toastMessage()) {
          <div class="sr-panel" style="padding: 10px 16px;">
            <app-status-indicator tone="success" [label]="toastMessage()!" />
          </div>
        }

        <div class="sr-table-panel">
          <div class="sr-table-toolbar sr-panel-toolbar-divider">
            <input
              type="search"
              class="sr-field-input"
              style="min-width: 240px; max-width: 340px;"
              [ngModel]="search()"
              (ngModelChange)="search.set($event)"
              [placeholder]="isThai() ? 'ค้นหารหัส ชื่อ แผนก หรือตำแหน่ง...' : 'Search code, name, dept...'"
            />
            <span class="sr-cell-sub tabular-nums">{{ filteredMentees().length }} {{ isThai() ? 'คน' : 'employees' }}</span>
          </div>

          @if (loading() && mentees().length === 0) {
            <div style="padding: 16px; display: flex; flex-direction: column; gap: 10px;">
              <div class="skeleton-block skeleton-row"></div>
              <div class="skeleton-block skeleton-row"></div>
            </div>
          } @else if (filteredMentees().length === 0) {
            <app-empty-state
              [title]="
                mentees().length === 0
                  ? (isThai() ? 'ยังไม่มีพนักงานใหม่ที่คุณได้รับมอบหมายเป็นพี่เลี้ยง' : 'No probation mentees assigned to you')
                  : (isThai() ? 'ไม่พบรายการที่ตรงกับคำค้นหา' : 'No matching employees')
              "
            />
          } @else {
            <div class="sr-emp-card-grid" style="grid-template-columns: repeat(auto-fit, minmax(360px, 1fr));">
              @for (m of filteredMentees(); track m.employeeProfileId) {
                @let latest = latestEval(m);
                <article class="sr-emp-card">
                  <div class="sr-emp-card__head" style="align-items: center;">
                    <div class="sr-emp-cell" style="min-width: 0; flex: 1;">
                      <app-avatar [name]="m.fullNameTh" size="lg" shape="rounded" />
                      <div style="min-width: 0; flex: 1;">
                        <div class="sr-cell-strong sr-vote-truncate">{{ m.fullNameTh }}</div>
                        <div class="sr-mono-id">{{ m.employeeCode }} · {{ m.departmentName }}</div>
                      </div>
                    </div>
                    <app-status-indicator [tone]="m.employmentStatus === 'ACTIVE' ? 'success' : 'warning'" [label]="m.employmentStatus" />
                  </div>

                  <div class="sr-emp-card__meta">
                    <div style="min-width: 0;">
                      <div class="sr-cell-sub">{{ isThai() ? 'ตำแหน่ง / แผนก' : 'Role / Dept' }}</div>
                      <div class="sr-vote-truncate" [title]="m.positionTitle">{{ m.positionTitle }}</div>
                      <div class="sr-cell-sub sr-vote-truncate">{{ m.departmentName }}</div>
                    </div>
                    <div style="min-width: 0;">
                      <div class="sr-cell-sub">{{ isThai() ? 'รอบประเมิน' : 'Milestones' }}</div>
                      <div class="sr-cell-sub tabular-nums">{{ milestoneSummary(m) }}</div>
                    </div>
                  </div>

                  <div class="sr-emp-card__meta" style="padding-top: 8px;">
                    <div style="min-width: 0;">
                      <div class="sr-cell-sub">{{ isThai() ? 'วันเริ่มงาน' : 'Joined Date' }}</div>
                      <div class="tabular-nums" style="white-space: nowrap;">{{ m.joinedDate }}</div>
                    </div>
                    <div style="text-align: right;">
                      <div class="sr-cell-sub">{{ isThai() ? 'คะแนนล่าสุด' : 'Latest Score' }}</div>
                      <div class="tabular-nums" style="font-weight: 600;">
                        {{ latest?.weightedTotal != null ? latest!.weightedTotal + ' / 100' : '—' }}
                      </div>
                    </div>
                  </div>

                  <div class="sr-emp-card__foot">
                    <span class="sr-cell-sub sr-vote-truncate" style="max-width: 60%;">
                      {{ latest ? (isThai() ? 'รอบ ' + latest.milestoneDay + ' วัน · ' + latest.hrDecision : latest.milestoneDay + 'd · ' + latest.hrDecision) : (isThai() ? 'พร้อมประเมินผล 30 / 60 / 90 วัน' : 'Ready for 30 / 60 / 90d') }}
                    </span>
                    <button
                      type="button"
                      class="sr-btn sr-btn--sm"
                      [class.sr-btn--primary]="!latest"
                      [class.sr-btn--secondary]="!!latest"
                      (click)="openEval(m, nextMilestone(m))"
                    >
                      {{ latest ? (isThai() ? 'ดู / แก้ไขผล' : 'Edit Eval') : (isThai() ? 'ประเมินผล' : 'Evaluate') }}
                    </button>
                  </div>
                </article>
              }
            </div>
          }
        </div>
      }

      <app-slide-over-drawer
        [open]="!!target()"
        [title]="target() ? (isThai() ? 'ประเมินผล: ' : 'Evaluate: ') + target()!.fullNameTh : ''"
        [subtitle]="target() ? target()!.employeeCode + ' · ' + target()!.positionTitle + ' (' + target()!.departmentName + ')' : ''"
        (close)="target.set(null)"
      >
        @if (target(); as t) {
          <form class="sr-form-stack" (ngSubmit)="submit()">
            <div>
              <label class="sr-field-label">{{ isThai() ? 'เลือกรอบประเมิน' : 'Milestone' }}</label>
              <div class="sr-segmented" role="group">
                @for (day of milestones; track day) {
                  <button
                    type="button"
                    class="sr-segmented__btn"
                    [class.is-active]="selectedMilestone() === day"
                    (click)="switchMilestone(t, day)"
                  >
                    {{ day }} {{ isThai() ? 'วัน' : 'd' }}
                  </button>
                }
              </div>
            </div>

            <div class="sr-panel" style="padding: 12px 14px; font-size: 0.8125rem;">
              <div><strong>{{ t.departmentName }}</strong> · {{ t.positionTitle }}</div>
              <div class="sr-cell-sub tabular-nums">{{ isThai() ? 'เริ่มงาน:' : 'Joined:' }} {{ t.joinedDate }}</div>
            </div>

            <div>
              <label class="sr-field-label">{{ isThai() ? 'คุณภาพงานและความแม่นยำ (40%) · 0–100' : 'Work Quality (40%)' }}</label>
              <input class="sr-field-input" type="number" min="0" max="100" [(ngModel)]="score1" name="s1" required />
            </div>
            <div>
              <label class="sr-field-label">{{ isThai() ? 'การเรียนรู้และปรับตัว (30%) · 0–100' : 'Learning & Adaptability (30%)' }}</label>
              <input class="sr-field-input" type="number" min="0" max="100" [(ngModel)]="score2" name="s2" required />
            </div>
            <div>
              <label class="sr-field-label">{{ isThai() ? 'การทำงานร่วมกับทีม (30%) · 0–100' : 'Collaboration (30%)' }}</label>
              <input class="sr-field-input" type="number" min="0" max="100" [(ngModel)]="score3" name="s3" required />
            </div>
            <div>
              <label class="sr-field-label">{{ isThai() ? 'ความเห็นพี่เลี้ยง' : 'Mentor Comment' }}</label>
              <textarea class="sr-field-textarea" rows="3" [(ngModel)]="comment" name="comment"></textarea>
            </div>

            <div class="sr-panel" style="padding: 12px 14px; display: flex; justify-content: space-between; align-items: center;">
              <div>
                <div class="sr-cell-sub">{{ isThai() ? 'คะแนนรวมถ่วงน้ำหนัก' : 'Weighted Total' }}</div>
                <app-status-indicator
                  [tone]="previewNumeric() >= 70 ? 'success' : 'warning'"
                  [label]="previewNumeric() >= 70 ? (isThai() ? 'ผ่านเกณฑ์' : 'Pass') : (isThai() ? 'ต่ำกว่าเกณฑ์' : 'Below threshold')"
                />
              </div>
              <strong class="tabular-nums" style="font-size: 1.25rem;">{{ previewWeighted() }} / 100</strong>
            </div>

            <div class="sr-header-actions" style="justify-content: flex-end;">
              <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="target.set(null)">
                {{ isThai() ? 'ยกเลิก' : 'Cancel' }}
              </button>
              <button type="submit" class="sr-btn sr-btn--primary sr-btn--sm" [disabled]="saving()">
                {{ saving() ? (isThai() ? 'กำลังส่ง...' : 'Submitting...') : (isThai() ? 'ส่งผลประเมินให้ HR' : 'Submit to HR') }}
              </button>
            </div>
          </form>
        }
      </app-slide-over-drawer>
    </div>
  `,
})
export class CoreProbationPanelComponent implements OnInit {
  private readonly api = inject(MentoringApi);
  private readonly destroyRef = inject(DestroyRef);
  private readonly languageService = inject(LanguageService);
  protected readonly isThai = computed(() => this.languageService.language() === 'th');

  protected readonly milestones = [30, 60, 90];
  protected readonly mentees = signal<CoreProbationMenteeDto[]>([]);
  protected readonly search = signal('');
  protected readonly loading = signal(false);
  protected readonly saving = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly toastMessage = signal<string | null>(null);

  protected readonly target = signal<CoreProbationMenteeDto | null>(null);
  protected readonly selectedMilestone = signal(30);
  protected score1 = 80;
  protected score2 = 80;
  protected score3 = 80;
  protected comment = '';

  protected readonly filteredMentees = computed(() => {
    const q = this.search().trim().toLowerCase();
    if (!q) return this.mentees();
    return this.mentees().filter((m) =>
      `${m.employeeCode} ${m.fullNameTh} ${m.departmentName} ${m.positionTitle}`.toLowerCase().includes(q),
    );
  });

  protected readonly pendingCount = computed(() =>
    this.mentees().filter((m) => m.evaluations.length === 0).length,
  );
  protected readonly reviewCount = computed(() =>
    this.mentees().filter((m) => m.evaluations.some((e) => e.hrDecision === 'PENDING')).length,
  );
  protected readonly passedCount = computed(() =>
    this.mentees().filter((m) => m.evaluations.some((e) => e.hrDecision === 'PASS' && e.milestoneDay === 90)).length,
  );

  ngOnInit(): void {
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.errorMessage.set(null);
    this.api
      .listMyProbationMentees()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (rows) => {
          this.mentees.set(rows);
          this.loading.set(false);
        },
        error: (err) => {
          this.loading.set(false);
          this.errorMessage.set(err?.error?.detail ?? err?.error?.message ?? 'ไม่สามารถโหลดรายชื่อพนักงานทดลองงานได้');
        },
      });
  }

  protected latestEval(m: CoreProbationMenteeDto): HrmProbationEvaluationDto | undefined {
    if (m.evaluations.length === 0) return undefined;
    return [...m.evaluations].sort((a, b) => b.milestoneDay - a.milestoneDay)[0];
  }

  protected nextMilestone(m: CoreProbationMenteeDto): number {
    for (const day of this.milestones) {
      if (!m.evaluations.some((e) => e.milestoneDay === day)) return day;
    }
    return 90;
  }

  protected milestoneSummary(m: CoreProbationMenteeDto): string {
    return this.milestones
      .map((d) => {
        const ev = m.evaluations.find((e) => e.milestoneDay === d);
        return `${d}d: ${ev?.weightedTotal != null ? ev.weightedTotal : '—'}`;
      })
      .join(' · ');
  }

  protected openEval(m: CoreProbationMenteeDto, day: number): void {
    this.target.set(m);
    this.switchMilestone(m, day);
  }

  protected switchMilestone(m: CoreProbationMenteeDto, day: number): void {
    const existing = m.evaluations.find((e) => e.milestoneDay === day);
    this.selectedMilestone.set(day);
    this.score1 = existing?.score1 ?? 80;
    this.score2 = existing?.score2 ?? 80;
    this.score3 = existing?.score3 ?? 80;
    this.comment = existing?.comment ?? '';
  }

  protected previewNumeric(): number {
    return (
      Math.max(0, Math.min(100, Number(this.score1) || 0)) * 0.4 +
      Math.max(0, Math.min(100, Number(this.score2) || 0)) * 0.3 +
      Math.max(0, Math.min(100, Number(this.score3) || 0)) * 0.3
    );
  }

  protected previewWeighted(): string {
    return this.previewNumeric().toFixed(2);
  }

  protected submit(): void {
    const t = this.target();
    if (!t) return;
    this.saving.set(true);
    this.errorMessage.set(null);
    this.api
      .submitProbationEvaluation({
        employeeProfileId: t.employeeProfileId,
        milestoneDay: this.selectedMilestone(),
        score1: Number(this.score1) || 0,
        score2: Number(this.score2) || 0,
        score3: Number(this.score3) || 0,
        comment: this.comment,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.saving.set(false);
          this.target.set(null);
          this.toastMessage.set(this.isThai() ? 'ส่งผลประเมินทดลองงานให้ HR เรียบร้อย' : 'Probation evaluation submitted');
          this.load();
        },
        error: (err) => {
          this.saving.set(false);
          this.errorMessage.set(err?.error?.detail ?? err?.error?.message ?? 'ส่งผลประเมินไม่สำเร็จ');
        },
      });
  }
}
