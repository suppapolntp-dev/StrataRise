import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';

export interface ComboOption {
  value: string;
  label: string;
  hint?: string;
}

interface PanelCoords {
  top: number;
  left: number;
  width: number;
  openUp: boolean;
}

/**
 * D2 Boxless Searchable ComboBox (StrataRise locked style).
 * Uses position: fixed floating panel anchored to the trigger button so it
 * never gets clipped by table/card overflow: hidden or buried under drawers/modals.
 */
@Component({
  selector: 'app-select-dropdown',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:keydown.escape)': 'close()',
    '(window:resize)': 'close()',
    '(window:scroll)': 'onWindowScroll($event)',
    'style': 'display: block;',
  },
  template: `
    <div class="d2-anchor" [class.d2-anchor--sm]="size() === 'sm'">
      <button
        #triggerBtn
        type="button"
        class="d2-trigger"
        [class.d2-trigger--sm]="size() === 'sm'"
        [disabled]="disabled()"
        [attr.aria-expanded]="open()"
        [attr.aria-label]="ariaLabel()"
        (click)="toggleOpen()"
      >
        <span class="d2-trigger__text">{{ triggerLabel() }}</span>
        <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <path d="M4 6L8 10L12 6" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" />
        </svg>
      </button>

      @if (open()) {
        <div class="d2-backdrop" (click)="close()" aria-hidden="true"></div>
        <div
          class="d2-panel"
          role="listbox"
          [attr.aria-multiselectable]="multiple()"
          [style.top.px]="coords().openUp ? null : coords().top"
          [style.bottom.px]="coords().openUp ? coords().top : null"
          [style.left.px]="coords().left"
          [style.min-width.px]="coords().width"
        >
          <div class="d2-mode-hint">
            <span>{{ multiple() ? 'เลือกได้หลายรายการ' : 'เลือกได้ 1 รายการ' }}</span>
            @if (multiple()) {
              <span class="tabular-nums">{{ selectedValues().length }} / {{ options().length }}</span>
            }
          </div>

          @if (options().length > 8 || searchable()) {
            <div class="d2-search-wrap">
              <input
                type="search"
                class="sr-field-input"
                style="height: 34px;"
                [value]="query()"
                (input)="query.set($any($event.target).value)"
                [placeholder]="searchPlaceholder()"
              />
            </div>
          }

          @if (multiple()) {
            <div class="d2-multi-bar">
              <button type="button" class="sr-link-btn" (click)="selectAllFiltered()">เลือกทั้งหมด</button>
              <button type="button" class="sr-link-btn" (click)="clearAll()">ล้างทั้งหมด</button>
            </div>
          }

          <div class="d2-list">
            @for (opt of filtered(); track opt.value) {
              <button
                type="button"
                role="option"
                class="d2-option"
                [class.is-selected]="isSelected(opt.value)"
                [attr.aria-selected]="isSelected(opt.value)"
                (click)="toggle(opt.value)"
              >
                <span class="d2-option__main">
                  <span class="d2-option__label">{{ opt.label }}</span>
                  @if (opt.hint) {
                    <span class="d2-option__hint">{{ opt.hint }}</span>
                  }
                </span>
                @if (isSelected(opt.value)) {
                  <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                    <path d="M3.5 8.5L6.5 11.5L12.5 4.5" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" />
                  </svg>
                }
              </button>
            } @empty {
              <div class="d2-empty">ไม่พบตัวเลือกที่ค้นหา</div>
            }
          </div>
        </div>
      }
    </div>
  `,
  styles: `
    .d2-anchor { position: relative; display: inline-block; width: 100%; }
    .d2-trigger {
      display: flex; align-items: center; justify-content: space-between; gap: 8px;
      width: 100%; height: 38px; padding: 0 12px;
      border: 1px solid var(--border-subtle); border-radius: 9px;
      background: var(--bg-canvas); color: var(--text-primary);
      font-family: inherit; font-size: 0.875rem; cursor: pointer;
    }
    .d2-trigger--sm { height: 32px; padding: 0 10px; font-size: 0.8125rem; border-radius: 8px; }
    .d2-trigger:disabled { opacity: 0.55; cursor: not-allowed; }
    .d2-trigger__text { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .d2-backdrop { position: fixed; inset: 0; z-index: calc(var(--z-popover) - 1); }
    .d2-panel {
      position: fixed; min-width: 220px; max-width: min(360px, calc(100vw - 16px));
      z-index: var(--z-popover);
      background: var(--bg-surface-elevated); border: 1px solid var(--border-subtle);
      border-radius: 10px; box-shadow: var(--shadow-popover); overflow: hidden;
    }
    .d2-mode-hint {
      display: flex; justify-content: space-between; padding: 8px 12px;
      font-size: 0.6875rem; color: var(--text-muted); border-bottom: 1px solid var(--border-subtle);
    }
    .d2-search-wrap { padding: 8px; border-bottom: 1px solid var(--border-subtle); }
    .d2-multi-bar { display: flex; justify-content: space-between; padding: 6px 12px; border-bottom: 1px solid var(--border-subtle); }
    .d2-list { max-height: 240px; overflow-y: auto; padding: 4px; }
    .d2-option {
      display: flex; align-items: center; justify-content: space-between; gap: 8px;
      width: 100%; min-height: 36px; padding: 6px 10px; border: 0; border-radius: 7px;
      background: transparent; color: var(--text-primary); font-family: inherit;
      font-size: 0.8125rem; text-align: left; cursor: pointer;
    }
    .d2-option:hover { background: var(--surface-hover); }
    .d2-option.is-selected { background: var(--surface-selected); font-weight: 600; }
    .d2-option__main { display: flex; flex-direction: column; min-width: 0; }
    .d2-option__label { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .d2-option__hint { font-size: 0.6875rem; color: var(--text-muted); }
    .d2-empty { padding: 14px; text-align: center; font-size: 0.8125rem; color: var(--text-muted); }
  `,
})
export class SelectDropdownComponent {
  readonly options = input.required<ComboOption[]>();
  readonly value = input<string | null>(null);
  readonly values = input<string[]>([]);
  readonly multiple = input(false);
  readonly searchable = input(false);
  readonly disabled = input(false);
  readonly size = input<'md' | 'sm'>('md');
  readonly placeholder = input('เลือกรายการ...');
  readonly searchPlaceholder = input('ค้นหา...');
  readonly ariaLabel = input('Select option');

  readonly valueChange = output<string>();
  readonly valuesChange = output<string[]>();

  private readonly triggerBtn = viewChild<ElementRef<HTMLButtonElement>>('triggerBtn');

  protected readonly open = signal(false);
  protected readonly query = signal('');
  protected readonly coords = signal<PanelCoords>({ top: 0, left: 0, width: 220, openUp: false });

  protected readonly selectedValues = computed(() =>
    this.multiple() ? this.values() : this.value() !== null ? [this.value()!] : [],
  );

  protected readonly filtered = computed(() => {
    const q = this.query().trim().toLowerCase();
    if (!q) return this.options();
    return this.options().filter(
      (o) => o.label.toLowerCase().includes(q) || (o.hint?.toLowerCase().includes(q) ?? false),
    );
  });

  protected readonly triggerLabel = computed(() => {
    if (this.multiple()) {
      const sel = this.values();
      if (sel.length === 0) return this.placeholder();
      return `เลือกแล้ว ${sel.length} รายการ`;
    }
    const found = this.options().find((o) => o.value === this.value());
    return found?.label ?? this.placeholder();
  });

  protected toggleOpen(): void {
    if (this.disabled()) return;
    if (this.open()) {
      this.close();
      return;
    }
    this.updatePosition();
    this.open.set(true);
  }

  protected close(): void {
    if (this.open()) this.open.set(false);
  }

  protected onWindowScroll(event: Event): void {
    if (!this.open()) return;
    const target = event.target as HTMLElement | null;
    if (target?.closest?.('.d2-panel')) return;
    this.close();
  }

  private updatePosition(): void {
    const btn = this.triggerBtn()?.nativeElement;
    if (!btn) return;
    const rect = btn.getBoundingClientRect();
    const gap = 6;
    const estimatedHeight = 260;
    const spaceBelow = window.innerHeight - rect.bottom;
    const openUp = spaceBelow < estimatedHeight && rect.top > spaceBelow;
    const width = Math.max(220, rect.width);
    const maxLeft = Math.max(8, window.innerWidth - width - 8);
    const left = Math.min(Math.max(8, rect.left), maxLeft);
    this.coords.set({
      top: openUp ? window.innerHeight - rect.top + gap : rect.bottom + gap,
      left,
      width,
      openUp,
    });
  }

  protected isSelected(val: string): boolean {
    return this.selectedValues().includes(val);
  }

  protected toggle(val: string): void {
    if (!this.multiple()) {
      this.valueChange.emit(val);
      this.open.set(false);
      return;
    }
    const current = new Set(this.values());
    if (current.has(val)) current.delete(val);
    else current.add(val);
    this.valuesChange.emit([...current]);
  }

  protected selectAllFiltered(): void {
    const merged = new Set([...this.values(), ...this.filtered().map((o) => o.value)]);
    this.valuesChange.emit([...merged]);
  }

  protected clearAll(): void {
    this.valuesChange.emit([]);
  }
}
