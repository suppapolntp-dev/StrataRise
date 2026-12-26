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
import { InternshipsApi } from '../../../api/internships.api';
import { AvatarComponent } from '../../../component/avatar/avatar.component';
import { SlideOverDrawerComponent } from '../../../component/drawer/slide-over-drawer.component';
import { EmptyStateComponent } from '../../../component/empty-state/empty-state.component';
import { KpiCardComponent } from '../../../component/kpi-card/kpi-card.component';
import { StatusIndicatorComponent, StatusTone } from '../../../component/status-indicator/status-indicator.component';
import { UnderlineTabItem, UnderlineTabsComponent } from '../../../component/underline-tabs/underline-tabs.component';
import { LanguageService } from '../../../core/i18n/language.service';
import { formatDateShort } from '../../../core/utils/core-format';
import { HrmInternshipConfigDto, HrmInternshipDto, InternshipStatus } from '../../../types/hrm/internship.types';
import { CoreProbationPanelComponent } from './core-probation-panel.component';

type InternTabId = 'ALL' | 'PENDING' | 'REVIEW' | 'PASSED';

@Component({
  selector: 'app-core-interns-page',
  imports: [
    FormsModule,
    AvatarComponent,
    KpiCardComponent,
    UnderlineTabsComponent,
    EmptyStateComponent,
    StatusIndicatorComponent,
    SlideOverDrawerComponent,
    CoreProbationPanelComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="sr-page">
      <header class="sr-page-header">
        <div class="sr-page-heading">
          <div class="sr-title-row">
            <h1 class="sr-page-title">{{ isThai() ? 'ประเมินนักศึกษาฝึกงาน' : 'Intern Evaluations' }}</h1>
            <span class="sr-title-count tabular-nums">{{ items().length }}</span>
          </div>
          <p class="sr-page-subtitle">
            {{
              isThai()
                ? 'รายการนักศึกษาฝึกงานในความดูแลของคุณ ให้คะแนนและส่งผลประเมินไปยัง HR'
                : 'Evaluate interns assigned to you and submit weighted results to HR'
            }}
          </p>
        </div>
        <div class="sr-header-actions">
          @if (sectionMode() === 'interns') {
            <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="load()">
              {{ isThai() ? 'รีเฟรช' : 'Refresh' }}
            </button>
          }
        </div>
      </header>

      <app-underline-tabs [tabs]="sectionTabs()" [activeId]="sectionMode()" (tabSelect)="onSectionChange($event)" />

      @if (sectionMode() === 'probation') {
        <app-core-probation-panel />
      } @else if (errorMessage()) {
        <div class="sr-error-banner" role="alert">
          <app-status-indicator tone="danger" [label]="errorMessage()!" />
          <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="load()">
            {{ isThai() ? 'ลองใหม่' : 'Retry' }}
          </button>
        </div>
      } @else {
        <div class="sr-kpi-band sr-kpi-band--4">
          <app-kpi-card
            [label]="isThai() ? 'ทั้งหมดในความดูแล' : 'Assigned interns'"
            [value]="'' + items().length"
            [meta]="isThai() ? 'รอบปัจจุบัน' : 'Active cohort'"
          />
          <app-kpi-card
            [label]="isThai() ? 'รอประเมินผล' : 'Pending evaluation'"
            [value]="'' + pendingCount()"
            [meta]="isThai() ? 'ยังไม่เคยส่งคะแนน' : 'Needs mentor score'"
          />
          <app-kpi-card
            [label]="isThai() ? 'ส่งให้ HR ตรวจแล้ว' : 'In HR review'"
            [value]="'' + reviewCount()"
            [meta]="isThai() ? 'รอ HR สรุปผล' : 'Awaiting HR'"
          />
          <app-kpi-card
            [label]="isThai() ? 'ผ่านเกณฑ์ฝึกงาน' : 'Passed'"
            [value]="'' + passedCount()"
            [meta]="isThai() ? 'เกณฑ์ผ่าน ' + config().passScoreThreshold + ' / 100' : 'Pass threshold ' + config().passScoreThreshold"
          />
        </div>

        @if (toastMessage()) {
          <div class="sr-panel" style="padding: 10px 16px;">
            <app-status-indicator tone="success" [label]="toastMessage()!" />
          </div>
        }

        <app-underline-tabs [tabs]="tabs()" [activeId]="activeTab()" (tabSelect)="onTabChange($event)" />

        <div class="sr-table-panel">
          <div class="sr-table-toolbar sr-panel-toolbar-divider">
            <input
              type="search"
              class="sr-field-input"
              style="min-width: 240px; max-width: 340px;"
              [ngModel]="search()"
              (ngModelChange)="search.set($event)"
              [placeholder]="isThai() ? 'ค้นหารหัส ชื่อ มหาวิทยาลัย หรือโครงงาน...' : 'Search code, name, university...'"
            />
            <span class="sr-cell-sub tabular-nums">{{ filteredItems().length }} {{ isThai() ? 'คน' : 'interns' }}</span>
          </div>

          @if (loading() && items().length === 0) {
            <div style="padding: 16px; display: flex; flex-direction: column; gap: 10px;">
              <div class="skeleton-block skeleton-row"></div>
              <div class="skeleton-block skeleton-row"></div>
            </div>
          } @else if (filteredItems().length === 0) {
            <app-empty-state
              [title]="
                items().length === 0
                  ? (isThai() ? 'ยังไม่มีนักศึกษาฝึกงานที่มอบหมายให้คุณดูแล' : 'No interns assigned to you')
                  : (isThai() ? 'ไม่พบรายการที่ตรงกับตัวกรอง' : 'No matching interns')
              "
            />
          } @else {
            <div class="sr-emp-card-grid" style="grid-template-columns: repeat(auto-fit, minmax(360px, 1fr));">
              @for (item of filteredItems(); track item.id) {
                <article class="sr-emp-card">
                  <div class="sr-emp-card__head" style="align-items: center;">
                    <div class="sr-emp-cell" style="min-width: 0; flex: 1;">
                      <app-avatar [name]="displayAvatarName(item.fullNameTh || item.fullNameEn)" size="lg" shape="rounded" />
                      <div style="min-width: 0; flex: 1;">
                        <div class="sr-cell-strong sr-vote-truncate">{{ item.fullNameTh }}</div>
                        <div class="sr-mono-id">{{ item.internCode }} · {{ item.internshipType || 'INTERNSHIP' }}</div>
                      </div>
                    </div>
                    <app-status-indicator [tone]="toneOf(item.status)" [label]="statusLabel(item.status)" />
                  </div>

                  <div class="sr-emp-card__meta">
                    <div style="min-width: 0;">
                      <div class="sr-cell-sub">{{ isThai() ? 'ตำแหน่ง / แผนก' : 'Role / Dept' }}</div>
                      <div class="sr-vote-truncate" [title]="item.positionTitle + ' · ' + item.departmentName">
                        {{ item.positionTitle }}
                      </div>
                      <div class="sr-cell-sub sr-vote-truncate">{{ item.departmentName }}</div>
                    </div>
                    <div style="min-width: 0;">
                      <div class="sr-cell-sub">{{ isThai() ? 'มหาวิทยาลัย' : 'University' }}</div>
                      <div class="sr-vote-truncate" [title]="item.university || '-'">{{ item.university || '-' }}</div>
                      <div class="sr-cell-sub sr-vote-truncate">{{ item.faculty || '-' }}</div>
                    </div>
                  </div>

                  <div class="sr-emp-card__meta" style="padding-top: 8px;">
                    <div style="min-width: 0;">
                      <div class="sr-cell-sub">{{ isThai() ? 'ช่วงฝึกงาน' : 'Period' }}</div>
                      <div class="tabular-nums" style="white-space: nowrap;">
                        {{ fmtDate(item.startDate) }} – {{ fmtDate(item.endDate) }}
                      </div>
                    </div>
                    <div style="text-align: right;">
                      <div class="sr-cell-sub">{{ isThai() ? 'คะแนนรวม' : 'Score' }}</div>
                      <div class="tabular-nums" style="font-weight: 600;">
                        {{ item.evalWeightedTotal !== null ? (item.evalWeightedTotal + ' / 100') : '—' }}
                      </div>
                    </div>
                  </div>

                  <div class="sr-emp-card__foot">
                    <span class="sr-cell-sub sr-vote-truncate" style="max-width: 60%;" [title]="item.projectTitle || ''">
                      {{ item.projectTitle || (item.certificateNumber ? (isThai() ? 'ออกใบรับรองแล้ว: ' : 'Cert: ') + item.certificateNumber : (isThai() ? 'พร้อมประเมินผล' : 'Ready')) }}
                    </span>
                    <button
                      type="button"
                      class="sr-btn sr-btn--sm"
                      [class.sr-btn--primary]="item.evalWeightedTotal === null"
                      [class.sr-btn--secondary]="item.evalWeightedTotal !== null"
                      (click)="openEval(item)"
                    >
                      {{ item.evalWeightedTotal !== null ? (isThai() ? 'ดู / แก้ไขผล' : 'Edit Eval') : (isThai() ? 'ประเมินผล' : 'Evaluate') }}
                    </button>
                  </div>
                </article>
              }
            </div>
          }
        </div>
      }

      <!-- Evaluation Slide-over Drawer -->
      <app-slide-over-drawer
        [open]="!!target()"
        [title]="target() ? (isThai() ? 'ประเมินผล: ' : 'Evaluate: ') + target()!.fullNameTh : ''"
        [subtitle]="target() ? target()!.internCode + ' · ' + target()!.positionTitle + ' (' + target()!.departmentName + ')' : ''"
        (close)="closeDrawer()"
      >
        @if (target(); as t) {
          <form class="sr-form-stack" (ngSubmit)="submit()">
            <div class="sr-panel" style="padding: 12px 14px; font-size: 0.8125rem; display: flex; flex-direction: column; gap: 4px;">
              <div><strong>{{ t.university || '-' }}</strong> @if (t.faculty) { · {{ t.faculty }} }</div>
              <div class="sr-cell-sub tabular-nums">
                {{ fmtDate(t.startDate) }} – {{ fmtDate(t.endDate) }} ·
                {{ isThai() ? 'เกณฑ์ผ่าน' : 'Pass threshold' }} {{ config().passScoreThreshold }} / 100
              </div>
              @if (t.projectTitle) {
                <div class="sr-cell-sub">{{ isThai() ? 'โครงงาน:' : 'Project:' }} {{ t.projectTitle }}</div>
              }
              @if (t.hrReviewNote) {
                <div class="sr-cell-sub" style="margin-top: 4px;"><strong>{{ isThai() ? 'หมายเหตุจาก HR:' : 'HR Note:' }}</strong> {{ t.hrReviewNote }}</div>
              }
              @if (t.certificateNumber) {
                <div class="sr-cell-sub"><strong>{{ isThai() ? 'เลขใบรับรอง:' : 'Certificate:' }}</strong> {{ t.certificateNumber }}</div>
              }
            </div>

            @if (drawerError()) {
              <div class="sr-error-banner" role="alert">
                <app-status-indicator tone="danger" [label]="drawerError()!" />
              </div>
            }

            <div>
              <label class="sr-field-label">{{ config().criterion1Label }} ({{ config().criterion1Weight }}%) · 0–100</label>
              <input class="sr-field-input" type="number" min="0" max="100" step="1" [(ngModel)]="score1" name="s1" />
            </div>
            <div>
              <label class="sr-field-label">{{ config().criterion2Label }} ({{ config().criterion2Weight }}%) · 0–100</label>
              <input class="sr-field-input" type="number" min="0" max="100" step="1" [(ngModel)]="score2" name="s2" />
            </div>
            <div>
              <label class="sr-field-label">{{ config().criterion3Label }} ({{ config().criterion3Weight }}%) · 0–100</label>
              <input class="sr-field-input" type="number" min="0" max="100" step="1" [(ngModel)]="score3" name="s3" />
            </div>

            <div class="sr-panel" style="padding: 12px 14px;">
              <div style="display: flex; justify-content: space-between; align-items: center; gap: 12px;">
                <div>
                  <div class="sr-cell-sub">{{ isThai() ? 'คะแนนรวมถ่วงน้ำหนัก' : 'Weighted Total' }}</div>
                  @if (previewNumeric() === null) {
                    <app-status-indicator
                      tone="danger"
                      [label]="isThai() ? 'คะแนนไม่ถูกต้อง (0–100)' : 'Invalid score (0–100)'"
                    />
                  } @else {
                    <app-status-indicator
                      [tone]="previewNumeric()! >= config().passScoreThreshold ? 'success' : 'warning'"
                      [label]="previewNumeric()! >= config().passScoreThreshold ? (isThai() ? 'ผ่านเกณฑ์' : 'Pass') : (isThai() ? 'ต่ำกว่าเกณฑ์' : 'Below threshold')"
                    />
                  }
                </div>
                <strong class="tabular-nums" style="font-size: 1.25rem;">
                  {{ previewNumeric() !== null ? (previewNumeric()!.toFixed(2) + ' / 100') : '— / 100' }}
                </strong>
              </div>
            </div>

            <div>
              <label class="sr-field-label">{{ isThai() ? 'ความเห็นพี่เลี้ยง / ข้อเสนอแนะ' : 'Mentor Feedback' }}</label>
              <textarea
                class="sr-field-textarea"
                rows="4"
                [(ngModel)]="comment"
                name="comment"
                [placeholder]="isThai() ? 'สรุปจุดเด่น ข้อควรพัฒนา และความพร้อมในการทำงานจริง...' : 'Summarize strengths, growth areas, and readiness...'"
              ></textarea>
            </div>

            <div class="sr-header-actions" style="justify-content: flex-end; padding-top: 8px; border-top: 1px solid var(--border-subtle);">
              <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="closeDrawer()">
                {{ isThai() ? 'ยกเลิก' : 'Cancel' }}
              </button>
              <button type="submit" class="sr-btn sr-btn--primary sr-btn--sm" [disabled]="saving()">
                {{ saving() ? (isThai() ? 'กำลังส่ง...' : 'Submitting...') : (isThai() ? 'ส่งผลประเมินให้ HR' : 'Submit to HR') }}
              </button>
            </div>
          </form>
        }
      </app-slide-over-drawer>
    </section>
  `,
})
export class CoreInternsPageComponent implements OnInit {
  private readonly api = inject(InternshipsApi);
  private readonly destroyRef = inject(DestroyRef);
  private readonly lang = inject(LanguageService);
  protected readonly isThai = computed(() => this.lang.language() === 'th');

  protected readonly items = signal<HrmInternshipDto[]>([]);
  protected readonly config = signal<HrmInternshipConfigDto>({
    criterion1Label: 'Technical',
    criterion1Weight: 40,
    criterion2Label: 'Responsibility',
    criterion2Weight: 30,
    criterion3Label: 'Teamwork',
    criterion3Weight: 30,
    passScoreThreshold: 60,
    certificatePrefix: 'CERT-INT',
    defaultSignerName: '',
    defaultSignerTitle: '',
    companyDisplayName: '',
  });
  protected readonly sectionMode = signal<'interns' | 'probation'>('interns');
  protected readonly sectionTabs = computed<UnderlineTabItem[]>(() => [
    { id: 'interns', label: this.isThai() ? 'นักศึกษาฝึกงาน' : 'Interns', count: this.items().length },
    { id: 'probation', label: this.isThai() ? 'พนักงานทดลองงาน (30/60/90)' : 'Probation (30/60/90)' },
  ]);
  protected onSectionChange(id: string): void {
    this.sectionMode.set(id === 'probation' ? 'probation' : 'interns');
  }
  protected readonly activeTab = signal<InternTabId>('ALL');
  protected readonly search = signal('');
  protected readonly loading = signal(false);
  protected readonly saving = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly drawerError = signal<string | null>(null);
  protected readonly toastMessage = signal<string | null>(null);
  protected readonly target = signal<HrmInternshipDto | null>(null);

  protected score1: number | string | null = 80;
  protected score2: number | string | null = 80;
  protected score3: number | string | null = 80;
  protected comment = '';
  protected readonly fmtDate = formatDateShort;

  protected readonly pendingCount = computed(() =>
    this.items().filter((i) => i.evalWeightedTotal === null && (i.status === 'ACTIVE' || i.status === 'PENDING_EVALUATION')).length,
  );
  protected readonly reviewCount = computed(() =>
    this.items().filter((i) => i.status === 'HR_REVIEW').length,
  );
  protected readonly passedCount = computed(() =>
    this.items().filter((i) => i.status === 'PASSED').length,
  );

  protected readonly tabs = computed<UnderlineTabItem[]>(() => [
    { id: 'ALL', label: this.isThai() ? 'ทั้งหมด' : 'All', count: this.items().length },
    { id: 'PENDING', label: this.isThai() ? 'รอประเมิน' : 'Pending', count: this.pendingCount() },
    { id: 'REVIEW', label: this.isThai() ? 'รอ HR ตรวจ' : 'HR Review', count: this.reviewCount() },
    { id: 'PASSED', label: this.isThai() ? 'ผ่านเกณฑ์' : 'Passed', count: this.passedCount() },
  ]);

  protected readonly filteredItems = computed(() => {
    const q = this.search().trim().toLowerCase();
    const tab = this.activeTab();
    return this.items().filter((i) => {
      if (tab === 'PENDING' && i.evalWeightedTotal !== null) return false;
      if (tab === 'REVIEW' && i.status !== 'HR_REVIEW') return false;
      if (tab === 'PASSED' && i.status !== 'PASSED') return false;
      if (!q) return true;
      return `${i.internCode} ${i.fullNameTh} ${i.fullNameEn} ${i.university} ${i.departmentName} ${i.projectTitle}`.toLowerCase().includes(q);
    });
  });

  ngOnInit(): void {
    this.load();
    this.api.getCoreConfig().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (c) => this.config.set(c),
      error: () => {},
    });
  }

  protected onTabChange(id: string): void {
    if (id === 'ALL' || id === 'PENDING' || id === 'REVIEW' || id === 'PASSED') {
      this.activeTab.set(id);
    }
  }

  protected load(): void {
    this.loading.set(true);
    this.errorMessage.set(null);
    this.api.listForMentor().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (rows) => {
        this.items.set(rows);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.errorMessage.set(err?.error?.message || (this.isThai() ? 'ไม่สามารถโหลดรายการนักศึกษาฝึกงานได้' : 'Failed to load interns'));
      },
    });
  }

  protected openEval(item: HrmInternshipDto): void {
    this.toastMessage.set(null);
    this.drawerError.set(null);
    this.target.set(item);
    this.score1 = item.evalScore1 ?? 80;
    this.score2 = item.evalScore2 ?? 80;
    this.score3 = item.evalScore3 ?? 80;
    this.comment = item.evalComment || '';
  }

  protected closeDrawer(): void {
    this.target.set(null);
    this.drawerError.set(null);
  }

  protected previewNumeric(): number | null {
    const s1 = this.parseScore(this.score1);
    const s2 = this.parseScore(this.score2);
    const s3 = this.parseScore(this.score3);
    if (s1 === null || s2 === null || s3 === null) {
      return null;
    }
    const c = this.config();
    return (s1 * c.criterion1Weight + s2 * c.criterion2Weight + s3 * c.criterion3Weight) / 100;
  }

  protected submit(): void {
    const t = this.target();
    if (!t) return;

    const s1 = this.parseScore(this.score1);
    const s2 = this.parseScore(this.score2);
    const s3 = this.parseScore(this.score3);

    if (s1 === null || s2 === null || s3 === null) {
      this.drawerError.set(
        this.isThai()
          ? 'กรุณากรอกคะแนนให้ครบทั้ง 3 เกณฑ์ (ตัวเลข 0–100 เท่านั้น)'
          : 'Please enter valid integer scores between 0 and 100 for all criteria.',
      );
      return;
    }

    this.saving.set(true);
    this.drawerError.set(null);
    this.toastMessage.set(null);

    this.api
      .submitEvaluation(t.id, {
        score1: s1,
        score2: s2,
        score3: s3,
        comment: this.comment.trim(),
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.saving.set(false);
          this.target.set(null);
          this.toastMessage.set(this.isThai() ? `ส่งผลประเมินของ ${t.fullNameTh} ให้ HR เรียบร้อยแล้ว` : 'Evaluation submitted to HR');
          this.load();
        },
        error: (err) => {
          this.saving.set(false);
          this.drawerError.set(err?.error?.message || err?.error?.title || (this.isThai() ? 'ส่งผลประเมินไม่สำเร็จ' : 'Submission failed'));
        },
      });
  }

  protected displayAvatarName(rawName: string): string {
    return (rawName || '')
      .replace(/^(นาย|นางสาว|นาง|น\.ส\.|Mr\.|Mrs\.|Ms\.)\s*/i, '')
      .trim() || rawName;
  }

  protected toneOf(status: InternshipStatus): StatusTone {
    switch (status) {
      case 'PASSED': return 'success';
      case 'HR_REVIEW':
      case 'PENDING_EVALUATION': return 'warning';
      case 'FAILED':
      case 'TERMINATED': return 'danger';
      default: return 'info';
    }
  }

  protected statusLabel(status: InternshipStatus): string {
    if (!this.isThai()) return status;
    switch (status) {
      case 'ACTIVE': return 'กำลังฝึกงาน';
      case 'PENDING_EVALUATION': return 'รอประเมิน';
      case 'HR_REVIEW': return 'รอ HR ตรวจ';
      case 'PASSED': return 'ผ่านเกณฑ์';
      case 'FAILED': return 'ไม่ผ่านเกณฑ์';
      case 'TERMINATED': return 'ยุติการฝึก';
      default: return status;
    }
  }

  private parseScore(raw: number | string | null | undefined): number | null {
    if (raw === null || raw === undefined || String(raw).trim() === '') {
      return null;
    }
    const n = Number(raw);
    if (!Number.isFinite(n) || n < 0 || n > 100) {
      return null;
    }
    return Math.round(n);
  }
}
