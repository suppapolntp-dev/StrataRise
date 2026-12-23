import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'app-form-field',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="field">
      <label class="field__label" [attr.for]="forId()">
        {{ label() }}
        @if (required()) {
          <span class="field__required" aria-hidden="true">*</span>
        }
      </label>
      <ng-content />
      @if (error()) {
        <p class="field__error" role="alert">{{ error() }}</p>
      } @else if (hint()) {
        <p class="field__hint">{{ hint() }}</p>
      }
    </div>
  `,
  styles: `
    :host {
      display: block;
    }

    .field {
      display: flex;
      flex-direction: column;
      gap: var(--space-1);
    }

    .field__label {
      font-size: 0.8125rem;
      font-weight: 500;
      color: var(--text-primary);
    }

    .field__required {
      color: var(--status-danger);
      margin-left: 2px;
    }

    .field__hint {
      margin: 0;
      font-size: 0.75rem;
      color: var(--text-muted);
    }

    .field__error {
      margin: 0;
      font-size: 0.75rem;
      color: var(--status-danger);
    }
  `,
})
export class FormFieldComponent {
  readonly forId = input.required<string>();
  readonly label = input.required<string>();
  readonly required = input(false);
  readonly hint = input<string | null>(null);
  readonly error = input<string | null>(null);
}
