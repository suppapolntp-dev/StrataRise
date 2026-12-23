import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'app-kpi-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <article class="sr-kpi-card">
      <div class="sr-kpi-card__body">
        <span class="sr-kpi-card__label">{{ label() }}</span>
        <span class="sr-kpi-card__value tabular-nums">{{ value() }}</span>
        @if (meta()) {
          <span class="sr-kpi-card__meta">{{ meta() }}</span>
        }
      </div>
      @if (bars().length > 0) {
        <div class="sr-kpi-bars" aria-hidden="true">
          @for (height of normalizedBars(); track $index; let last = $last) {
            <span
              class="sr-kpi-bar"
              [class.is-latest]="last"
              [style.height.%]="height"
            ></span>
          }
        </div>
      }
    </article>
  `,
})
export class KpiCardComponent {
  readonly label = input.required<string>();
  readonly value = input.required<string>();
  readonly meta = input<string | null>(null);
  readonly bars = input<number[]>([]);

  protected normalizedBars(): number[] {
    const raw = this.bars();
    if (raw.length === 0) return [];
    const max = Math.max(1, ...raw);
    return raw.map((v) => Math.max(14, Math.round((v / max) * 100)));
  }
}
