import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

@Component({
  selector: 'app-modal-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:keydown.escape)': 'onEscape()',
  },
  template: `
    @if (open()) {
      <div class="sr-modal-backdrop" (click)="close.emit()" aria-hidden="true"></div>
      <div
        class="sr-modal-dialog"
        [style.width]="'min(' + width() + ', calc(100vw - 32px))'"
        role="dialog"
        aria-modal="true"
        [attr.aria-label]="title()"
      >
        <header style="display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; margin-bottom: 16px;">
          <div>
            <h2 class="sr-modal-title" style="margin: 0;">{{ title() }}</h2>
            @if (subtitle()) {
              <p class="sr-text-muted" style="margin: 2px 0 0; font-size: 0.8125rem;">{{ subtitle() }}</p>
            }
          </div>
          <button type="button" class="sr-btn sr-btn--ghost sr-btn--sm" style="width: 32px; height: 32px; padding: 0; flex-shrink: 0;" (click)="close.emit()" aria-label="Close">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M18 6 6 18" />
              <path d="m6 6 12 12" />
            </svg>
          </button>
        </header>
        <ng-content />
      </div>
    }
  `,
})
export class ModalDialogComponent {
  readonly open = input(false);
  readonly title = input.required<string>();
  readonly subtitle = input<string | null>(null);
  readonly width = input('520px');
  readonly close = output<void>();

  protected onEscape(): void {
    if (this.open()) this.close.emit();
  }
}
