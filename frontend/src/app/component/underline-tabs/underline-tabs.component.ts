import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

export interface UnderlineTabItem {
  id: string;
  label: string;
  count?: number;
  route?: string;
}

@Component({
  selector: 'app-underline-tabs',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <nav class="sr-tabs" role="tablist">
      @for (tab of tabs(); track tab.id) {
        <button
          type="button"
          class="sr-tab"
          role="tab"
          [class.is-active]="tab.id === activeId()"
          [attr.aria-selected]="tab.id === activeId()"
          (click)="tabSelect.emit(tab.id)"
        >
          <span>{{ tab.label }}</span>
          @if (tab.count !== undefined && tab.count !== null) {
            <span class="sr-tab__count tabular-nums">{{ tab.count }}</span>
          }
        </button>
      }
    </nav>
  `,
  styles: `
    .sr-tabs {
      display: flex;
      align-items: center;
      gap: var(--space-4);
      border-bottom: 1px solid var(--border-subtle);
      margin-bottom: var(--space-4);
      overflow-x: auto;
      scrollbar-width: none;
    }

    .sr-tabs::-webkit-scrollbar {
      display: none;
    }

    .sr-tab {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      height: 40px;
      padding: 0 2px;
      border: none;
      border-bottom: 2px solid transparent;
      margin-bottom: -1px;
      background: transparent;
      color: var(--text-muted);
      font-family: inherit;
      font-size: 0.875rem;
      font-weight: 500;
      white-space: nowrap;
      cursor: pointer;
      transition: color var(--transition-fast), border-color var(--transition-fast);
    }

    .sr-tab:hover {
      color: var(--text-primary);
    }

    .sr-tab.is-active {
      color: var(--text-primary);
      font-weight: 600;
      border-bottom-color: var(--text-primary);
    }

    .sr-tab__count {
      font-size: 0.75rem;
      color: var(--text-muted);
    }
  `,
})
export class UnderlineTabsComponent {
  readonly tabs = input.required<UnderlineTabItem[]>();
  readonly activeId = input.required<string>();
  readonly tabSelect = output<string>();
}
