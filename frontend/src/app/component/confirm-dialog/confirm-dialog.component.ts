import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

@Component({
  selector: 'app-confirm-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:keydown.escape)': 'onEscape()',
  },
  template: `
    @if (isOpen()) {
      <div class="sr-modal-backdrop" (click)="onCancel()" aria-hidden="true"></div>
      <div class="sr-modal-dialog" role="alertdialog" aria-modal="true" [attr.aria-label]="title()">
        <h2 class="sr-modal-title">{{ title() }}</h2>
        <p class="sr-modal-message">{{ message() }}</p>
        <div class="sr-modal-footer">
          <button
            type="button"
            class="sr-btn sr-btn--secondary sr-btn--sm"
            [disabled]="isSubmitting()"
            (click)="onCancel()"
          >
            {{ cancelLabel() }}
          </button>
          <button
            type="button"
            class="sr-btn sr-btn--sm"
            [class.sr-btn--danger-outline]="tone() === 'danger'"
            [class.sr-btn--primary]="tone() !== 'danger'"
            [disabled]="isSubmitting()"
            (click)="onConfirm()"
          >
            {{ isSubmitting() ? submittingLabel() : confirmLabel() }}
          </button>
        </div>
      </div>
    }
  `,
})
export class ConfirmDialogComponent {
  readonly isOpen = input<boolean>(false);
  readonly title = input.required<string>();
  readonly message = input.required<string>();
  readonly confirmLabel = input<string>('ยืนยัน');
  readonly cancelLabel = input<string>('ยกเลิก');
  readonly submittingLabel = input<string>('กำลังดำเนินการ...');
  readonly tone = input<'primary' | 'danger'>('primary');
  readonly isSubmitting = input<boolean>(false);

  readonly confirmed = output<void>();
  readonly cancelled = output<void>();

  protected onConfirm(): void {
    if (this.isSubmitting()) return;
    this.confirmed.emit();
  }

  protected onCancel(): void {
    if (this.isSubmitting()) return;
    this.cancelled.emit();
  }

  protected onEscape(): void {
    if (!this.isOpen() || this.isSubmitting()) return;
    this.cancelled.emit();
  }
}
