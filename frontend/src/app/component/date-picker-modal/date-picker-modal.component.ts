import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { LanguageService } from '../../core/i18n/language.service';
import { ModalDialogComponent } from '../modal-dialog/modal-dialog.component';

interface PickerDayCell {
  iso: string;
  dayNum: number;
  isCurrentMonth: boolean;
  isToday: boolean;
}

@Component({
  selector: 'app-date-picker-modal',
  imports: [FormsModule, ModalDialogComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-modal-dialog
      [open]="open()"
      [title]="title()"
      width="360px"
      (close)="close.emit()"
    >
      <div class="sr-dp">
        <div class="sr-dp__input-row">
          <div class="sr-dp__input-wrap">
            <input
              type="text"
              class="sr-field-input tabular-nums"
              [class.is-invalid]="!!inputError()"
              [ngModel]="manualText()"
              (ngModelChange)="onManualTextChange($event)"
              (keydown.enter)="applyManualInput($event)"
              [placeholder]="isThai() ? 'วว/ดด/ปปปป (เช่น 25/12/2569)' : 'DD/MM/YYYY (e.g. 25/12/2026)'"
              [attr.aria-label]="title()"
              inputmode="numeric"
              autocomplete="off"
            />
            @if (inputError()) {
              <p class="sr-dp__error">{{ inputError() }}</p>
            }
          </div>
          <button
            type="button"
            class="sr-btn sr-btn--secondary sr-btn--sm"
            (click)="applyManualInput()"
          >
            {{ isThai() ? 'ใช้วันที่' : 'Apply' }}
          </button>
        </div>

        <div class="sr-dp__nav">
          <button
            type="button"
            class="sr-btn sr-btn--secondary sr-btn--sm"
            (click)="shiftMonth(-1)"
            [attr.aria-label]="isThai() ? 'เดือนก่อนหน้า' : 'Previous month'"
          >
            ‹
          </button>
          <strong class="sr-dp__month">{{ monthLabel() }}</strong>
          <button
            type="button"
            class="sr-btn sr-btn--secondary sr-btn--sm"
            (click)="shiftMonth(1)"
            [attr.aria-label]="isThai() ? 'เดือนถัดไป' : 'Next month'"
          >
            ›
          </button>
        </div>

        <div class="cal-picker-grid">
          @for (wd of weekdays(); track wd) {
            <div class="cal-weekday" style="padding: 4px 0;">{{ wd }}</div>
          }
          @for (cell of days(); track cell.iso) {
            <button
              type="button"
              class="cal-picker-day"
              [class.is-other]="!cell.isCurrentMonth"
              [class.is-today]="cell.isToday"
              [class.is-selected]="cell.iso === selectedIso()"
              (click)="selectDay(cell.iso)"
            >
              {{ cell.dayNum }}
            </button>
          }
        </div>

        <div class="sr-dp__footer">
          <button
            type="button"
            class="sr-link-btn"
            (click)="pickToday()"
          >
            {{ isThai() ? 'วันนี้' : 'Today' }}
          </button>
          <button
            type="button"
            class="sr-btn sr-btn--ghost sr-btn--sm"
            (click)="close.emit()"
          >
            {{ isThai() ? 'ปิด' : 'Close' }}
          </button>
        </div>
      </div>
    </app-modal-dialog>
  `,
  styles: `
    .sr-dp {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    .sr-dp__input-row {
      display: flex;
      align-items: flex-start;
      gap: 8px;
    }

    .sr-dp__input-wrap {
      flex: 1;
      min-width: 0;
    }

    .sr-dp__error {
      margin: 4px 0 0;
      font-size: 0.75rem;
      color: var(--status-danger);
    }

    .sr-dp__nav {
      display: flex;
      align-items: center;
      justify-content: space-between;
    }

    .sr-dp__month {
      font-size: 0.9rem;
    }

    .sr-dp__footer {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding-top: 8px;
      border-top: 1px solid var(--border-subtle);
    }

    .cal-picker-day.is-today:not(.is-selected) {
      border-color: var(--border-strong);
      font-weight: 600;
    }

    .sr-field-input.is-invalid {
      border-color: var(--status-danger);
    }
  `,
})
export class DatePickerModalComponent {
  private readonly languageService = inject(LanguageService);
  protected readonly isThai = computed(() => this.languageService.language() === 'th');

  readonly open = input(false);
  readonly title = input<string>('Select Date');
  readonly value = input<string>('');
  readonly dateSelect = output<string>();
  readonly close = output<void>();

  protected readonly viewYear = signal(new Date().getFullYear());
  protected readonly viewMonth = signal(new Date().getMonth());
  protected readonly manualText = signal('');
  protected readonly inputError = signal<string | null>(null);

  protected readonly selectedIso = computed(() => this.value());

  protected readonly weekdays = computed(() =>
    this.isThai()
      ? ['จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.', 'อา.']
      : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
  );

  protected readonly monthLabel = computed(() =>
    new Date(this.viewYear(), this.viewMonth(), 1).toLocaleDateString(
      this.isThai() ? 'th-TH' : 'en-US',
      { month: 'long', year: 'numeric' },
    ),
  );

  protected readonly days = computed<PickerDayCell[]>(() => {
    const y = this.viewYear();
    const m = this.viewMonth();
    const first = new Date(y, m, 1);
    const offset = (first.getDay() + 6) % 7;
    const todayIso = this.toIso(new Date());
    const out: PickerDayCell[] = [];
    for (let i = 0; i < 42; i++) {
      const d = new Date(y, m, 1 - offset + i);
      const iso = this.toIso(d);
      out.push({
        iso,
        dayNum: d.getDate(),
        isCurrentMonth: d.getMonth() === m,
        isToday: iso === todayIso,
      });
    }
    return out;
  });

  constructor() {
    effect(() => {
      if (this.open()) {
        const currentIso = this.value();
        const parsed = currentIso ? new Date(currentIso + 'T00:00:00') : new Date();
        if (!Number.isNaN(parsed.getTime())) {
          this.viewYear.set(parsed.getFullYear());
          this.viewMonth.set(parsed.getMonth());
          this.manualText.set(currentIso ? this.formatDisplay(parsed) : '');
        } else {
          this.manualText.set('');
        }
        this.inputError.set(null);
      }
    });
  }

  protected shiftMonth(delta: number): void {
    const d = new Date(this.viewYear(), this.viewMonth() + delta, 1);
    this.viewYear.set(d.getFullYear());
    this.viewMonth.set(d.getMonth());
  }

  protected onManualTextChange(text: string): void {
    this.manualText.set(text);
    this.inputError.set(null);
    const iso = this.parseDateText(text);
    if (iso) {
      const d = new Date(iso + 'T00:00:00');
      this.viewYear.set(d.getFullYear());
      this.viewMonth.set(d.getMonth());
    }
  }

  protected applyManualInput(event?: Event): void {
    event?.preventDefault();
    const iso = this.parseDateText(this.manualText());
    if (!iso) {
      this.inputError.set(
        this.isThai()
          ? 'รูปแบบไม่ถูกต้อง (ใช้ วว/ดด/ปปปป เช่น 25/12/2569)'
          : 'Invalid date (use DD/MM/YYYY)',
      );
      return;
    }
    this.dateSelect.emit(iso);
    this.close.emit();
  }

  protected selectDay(iso: string): void {
    this.dateSelect.emit(iso);
    this.close.emit();
  }

  protected pickToday(): void {
    this.selectDay(this.toIso(new Date()));
  }

  private parseDateText(raw: string): string | null {
    const trimmed = raw.trim();
    if (!trimmed) return null;

    // Support ISO YYYY-MM-DD
    const isoMatch = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(trimmed);
    if (isoMatch) {
      let y = Number(isoMatch[1]);
      if (y > 2400) y -= 543;
      return this.validateDateParts(y, Number(isoMatch[2]), Number(isoMatch[3]));
    }

    // Support DD/MM/YYYY or DD-MM-YYYY (CE or BE)
    const dmyMatch = /^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{4})$/.exec(trimmed);
    if (dmyMatch) {
      let y = Number(dmyMatch[3]);
      if (y > 2400) y -= 543;
      return this.validateDateParts(y, Number(dmyMatch[2]), Number(dmyMatch[1]));
    }

    return null;
  }

  private validateDateParts(year: number, month: number, day: number): string | null {
    if (year < 1900 || year > 2200 || month < 1 || month > 12 || day < 1 || day > 31) {
      return null;
    }
    const d = new Date(year, month - 1, day);
    if (d.getFullYear() !== year || d.getMonth() !== month - 1 || d.getDate() !== day) {
      return null;
    }
    return this.toIso(d);
  }

  private formatDisplay(d: Date): string {
    const dd = String(d.getDate()).padStart(2, '0');
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const year = this.isThai() ? d.getFullYear() + 543 : d.getFullYear();
    return `${dd}/${mm}/${year}`;
  }

  private toIso(d: Date): string {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }
}
