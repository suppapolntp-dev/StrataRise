import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { GoalItemDto } from '../../../types/core/core.types';

/**
 * Monochrome Performance Analytics Band (ported from HrmSaas performance-analytics-band).
 * Shows Target-100% bar chart, Top-5 leaderboard, and status distribution bars from live API data.
 */
@Component({
  selector: 'app-performance-analytics-band',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="sr-bento-grid sr-bento-grid--equal" [attr.aria-label]="isThai() ? 'กราฟและอันดับ KPI / OKR' : 'KPI Analytics'">
      <article class="sr-panel">
        <div class="sr-panel__header">
          <div>
            <h2 class="sr-panel__title">{{ isThai() ? 'ผลความสำเร็จเทียบเป้าหมาย' : 'Progress vs Target' }}</h2>
            <p class="sr-panel__subtitle">{{ isThai() ? 'เส้นประด้านบนคือเป้าหมาย 100%' : 'Top line represents 100% target' }}</p>
          </div>
          <span class="sr-mono-id">Target 100%</span>
        </div>
        <div class="sr-panel__body">
          @if (barItems().length === 0) {
            <p class="sr-text-muted" style="margin: 0; font-size: 0.875rem;">
              {{ isThai() ? 'ยังไม่มีข้อมูลเป้าหมายสำหรับแสดงกราฟ' : 'No goals available to chart.' }}
            </p>
          } @else {
            <svg viewBox="0 0 380 150" style="width: 100%; height: auto; display: block;" aria-hidden="true">
              <line x1="8" y1="20" x2="372" y2="20" stroke="var(--border-strong)" stroke-dasharray="4 4" stroke-width="1" />
              <line x1="8" y1="120" x2="372" y2="120" stroke="var(--border-subtle)" stroke-width="1" />
              @for (item of barItems(); track item.id) {
                <rect
                  [attr.x]="item.x"
                  [attr.y]="120 - item.height"
                  width="32"
                  [attr.height]="item.height"
                  rx="4"
                  fill="var(--text-primary)"
                  [attr.opacity]="item.pct >= 65 ? 1 : 0.45"
                />
                <text [attr.x]="item.x + 16" [attr.y]="114 - item.height" text-anchor="middle" fill="var(--text-secondary)" font-size="10">
                  {{ item.pct }}%
                </text>
                <text [attr.x]="item.x + 16" y="138" text-anchor="middle" fill="var(--text-muted)" font-size="10">
                  {{ item.label }}
                </text>
              }
            </svg>
          }
        </div>
      </article>

      <article class="sr-panel">
        <div class="sr-panel__header">
          <div>
            <h2 class="sr-panel__title">{{ isThai() ? 'อันดับเป้าหมายเด่น (Leaderboard)' : 'Top Goals Leaderboard' }}</h2>
            <p class="sr-panel__subtitle">{{ isThai() ? 'เรียงตามเปอร์เซ็นต์ความสำเร็จสูงสุด' : 'Sorted by completion percent' }}</p>
          </div>
          <span class="sr-mono-id">Top 5</span>
        </div>
        <div class="sr-entity-list">
          @for (goal of leaderboard(); track goal.id; let idx = $index) {
            <div class="sr-entity-row" style="gap: 12px;">
              <span class="sr-mono-id" style="width: 18px;">#{{ idx + 1 }}</span>
              <div class="sr-entity-main">
                <span class="sr-entity-title">{{ goal.title }}</span>
                <span class="sr-entity-meta">{{ goal.level }} · {{ goal.cycleCode }}</span>
              </div>
              <div style="width: 110px; display: flex; align-items: center; gap: 8px; flex-shrink: 0;">
                <div class="sr-progress-track">
                  <div class="sr-progress-fill" [style.width.%]="goal.progressPercent"></div>
                </div>
                <span class="sr-mono-id" style="min-width: 34px; text-align: right;">{{ goal.progressPercent }}%</span>
              </div>
            </div>
          }
        </div>
      </article>

      <article class="sr-panel" style="grid-column: 1 / -1;">
        <div class="sr-panel__header">
          <h2 class="sr-panel__title">{{ isThai() ? 'สัดส่วนความคืบหน้าตามสถานะ' : 'Status Breakdown' }}</h2>
        </div>
        <div class="sr-panel__body sr-form-stack">
          @for (row of breakdown(); track row.label) {
            <div style="display: grid; grid-template-columns: 180px minmax(0, 1fr) 56px; align-items: center; gap: 12px;">
              <span style="font-size: 0.8125rem; color: var(--text-secondary);">{{ row.label }}</span>
              <div class="sr-progress-track">
                <div class="sr-progress-fill" [style.width.%]="row.pct"></div>
              </div>
              <span class="sr-mono-id" style="text-align: right;">{{ row.pct }}%</span>
            </div>
          }
        </div>
      </article>
    </section>
  `,
})
export class PerformanceAnalyticsBandComponent {
  readonly goals = input.required<GoalItemDto[]>();
  readonly isThai = input(true);

  protected readonly barItems = computed(() => {
    const list = this.goals().slice(0, 6);
    if (list.length === 0) return [];
    const step = Math.floor(360 / list.length);
    return list.map((g, i) => ({
      id: g.id,
      label: `G${i + 1}`,
      pct: g.progressPercent,
      height: Math.max(6, Math.round((g.progressPercent / 100) * 100)),
      x: 16 + i * step,
    }));
  });

  protected readonly leaderboard = computed(() =>
    [...this.goals()].sort((a, b) => b.progressPercent - a.progressPercent).slice(0, 5),
  );

  protected readonly breakdown = computed(() => {
    const list = this.goals();
    const total = Math.max(1, list.length);
    const pct = (statuses: string[]) =>
      Math.round((list.filter((g) => statuses.includes(g.status)).length / total) * 100);
    return [
      { label: this.isThai() ? 'บรรลุเป้าหมาย (Completed)' : 'Completed', pct: pct(['COMPLETED']) },
      { label: this.isThai() ? 'ตามแผน (On Track)' : 'On Track', pct: pct(['ON_TRACK']) },
      { label: this.isThai() ? 'เฝ้าระวัง / ล่าช้า (At Risk)' : 'At Risk / Behind', pct: pct(['AT_RISK', 'BEHIND']) },
    ];
  });
}
