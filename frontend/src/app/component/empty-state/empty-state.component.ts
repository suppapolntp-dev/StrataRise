import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

@Component({
  selector: 'app-empty-state',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="es-wrap">
      <div class="es-icon" aria-hidden="true">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
          <rect x="4" y="5" width="16" height="14" rx="2" />
          <path d="M4 10h16M9 14h6" stroke-linecap="round" />
        </svg>
      </div>
      <h3 class="es-title">{{ title() }}</h3>
      @if (description()) {
        <p class="es-desc">{{ description() }}</p>
      }
      @if (actionLabel()) {
        <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="action.emit()">
          {{ actionLabel() }}
        </button>
      }
    </div>
  `,
  styles: `
    .es-wrap {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      text-align: center;
      gap: var(--space-2);
      padding: var(--space-8) var(--space-4);
    }

    .es-icon {
      width: 44px;
      height: 44px;
      border-radius: 10px;
      border: 1px solid var(--border-subtle);
      background-color: var(--bg-surface);
      color: var(--text-muted);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      margin-bottom: var(--space-1);
    }

    .es-title {
      margin: 0;
      font-size: 0.9375rem;
      font-weight: 600;
      color: var(--text-primary);
    }

    .es-desc {
      margin: 0;
      max-width: 380px;
      font-size: 0.8125rem;
      line-height: 1.5;
      color: var(--text-muted);
    }
  `,
})
export class EmptyStateComponent {
  readonly title = input.required<string>();
  readonly description = input<string | null>(null);
  readonly actionLabel = input<string | null>(null);
  readonly action = output<void>();
}
