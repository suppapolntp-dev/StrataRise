import { ChangeDetectionStrategy, Component, input } from '@angular/core';

export type StatusTone = 'success' | 'warning' | 'danger' | 'info' | 'neutral';

@Component({
  selector: 'app-status-indicator',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span class="status-indicator" [attr.data-tone]="tone()">
      <span class="status-dot" [class]="'status-dot status-dot--' + tone()" aria-hidden="true"></span>
      <span class="status-indicator__label">{{ label() }}</span>
    </span>
  `,
  styles: `
    :host {
      display: inline-flex;
    }

    .status-indicator[data-tone='success'] .status-indicator__label {
      color: var(--status-success);
    }

    .status-indicator[data-tone='warning'] .status-indicator__label {
      color: var(--status-warning);
    }

    .status-indicator[data-tone='danger'] .status-indicator__label {
      color: var(--status-danger);
    }

    .status-indicator[data-tone='info'] .status-indicator__label {
      color: var(--status-info);
    }

    .status-indicator[data-tone='neutral'] .status-indicator__label {
      color: var(--status-neutral);
    }
  `,
})
export class StatusIndicatorComponent {
  readonly tone = input<StatusTone>('neutral');
  readonly label = input.required<string>();
}
