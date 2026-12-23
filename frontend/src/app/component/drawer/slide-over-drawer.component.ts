import {
  ChangeDetectionStrategy,
  Component,
  HostListener,
  input,
  output,
} from '@angular/core';

@Component({
  selector: 'app-slide-over-drawer',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (open()) {
      <div class="drawer-backdrop" (click)="close.emit()" aria-hidden="true"></div>
      <aside
        class="drawer-panel"
        [style.max-width]="width()"
        role="dialog"
        aria-modal="true"
        [attr.aria-label]="title()"
      >
        <header class="drawer-header">
          <div class="drawer-heading">
            <h2 class="drawer-title">{{ title() }}</h2>
            @if (subtitle()) {
              <p class="drawer-subtitle">{{ subtitle() }}</p>
            }
          </div>
          <button
            type="button"
            class="drawer-close sr-icon-btn"
            (click)="close.emit()"
            [attr.aria-label]="closeLabel()"
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path
                d="M3.5 3.5L12.5 12.5M12.5 3.5L3.5 12.5"
                stroke="currentColor"
                stroke-width="1.5"
                stroke-linecap="round"
              />
            </svg>
          </button>
        </header>

        <div class="drawer-body">
          <ng-content />
        </div>
      </aside>
    }
  `,
  styles: `
    .drawer-backdrop {
      position: fixed;
      inset: 0;
      z-index: var(--z-drawer);
      background-color: var(--bg-canvas);
      opacity: 0.72;
    }

    .drawer-panel {
      position: fixed;
      top: 0;
      right: 0;
      bottom: 0;
      z-index: calc(var(--z-drawer) + 1);
      width: 100%;
      max-width: 560px;
      display: flex;
      flex-direction: column;
      background-color: var(--bg-surface-elevated);
      border-left: 1px solid var(--border-subtle);
      box-shadow: var(--shadow-popover);
    }

    .drawer-header {
      flex-shrink: 0;
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: var(--space-3);
      padding: var(--space-4) var(--space-6);
      border-bottom: 1px solid var(--border-subtle);
      background-color: var(--bg-canvas);
    }

    .drawer-heading {
      min-width: 0;
    }

    .drawer-title {
      margin: 0;
      font-size: 1.0625rem;
      font-weight: 600;
      color: var(--text-primary);
    }

    .drawer-subtitle {
      margin: 2px 0 0;
      font-size: 0.8125rem;
      color: var(--text-muted);
    }

    .drawer-close {
      flex-shrink: 0;
      width: 32px;
      height: 32px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      border: 1px solid var(--border-subtle);
      border-radius: var(--radius-sm);
      background-color: var(--action-secondary-bg);
      color: var(--text-secondary);
      cursor: pointer;
    }

    @media (hover: hover) {
      .drawer-close:hover {
        background-color: var(--surface-hover);
        color: var(--text-primary);
      }
    }

    .drawer-body {
      flex: 1;
      overflow-y: auto;
      padding: var(--space-6);
      padding-bottom: max(var(--space-6), env(safe-area-inset-bottom));
    }

    @media (max-width: 640px) {
      .drawer-header {
        padding: var(--space-4);
      }

      .drawer-body {
        padding: var(--space-4);
      }
    }
  `,
})
export class SlideOverDrawerComponent {
  readonly open = input(false);
  readonly title = input.required<string>();
  readonly subtitle = input<string | null>(null);
  readonly width = input('560px');
  readonly closeLabel = input('Close');
  readonly close = output<void>();

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.open()) {
      this.close.emit();
    }
  }
}
