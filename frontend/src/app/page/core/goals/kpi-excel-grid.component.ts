import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { ComboOption, SelectDropdownComponent } from '../../../component/select-dropdown/select-dropdown.component';
import { StatusIndicatorComponent } from '../../../component/status-indicator/status-indicator.component';
import { StatusTone } from '../../../core/utils/core-format';
import { GoalItemDto } from '../../../types/core/core.types';

export interface CoreKpiCellCommitEvent {
  goalId: string;
  currentValue: number;
  status: string;
}

@Component({
  selector: 'app-kpi-excel-grid',
  imports: [StatusIndicatorComponent, SelectDropdownComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="sr-panel" aria-label="ตารางกรอกคะแนน KPI แบบ Excel">
      <div class="sr-panel__header">
        <div>
          <h2 class="sr-panel__title">{{ isThai() ? 'ตารางกรอกคะแนน KPI / OKR แบบ Excel' : 'KPI / OKR Inline Excel Grid' }}</h2>
          <p class="sr-panel__subtitle">
            {{ isThai()
              ? 'กด Enter เพื่อบันทึกและเลื่อนลงแถวถัดไป · Tab เลื่อนแนวนอน · Esc คืนค่าเดิม (Auto-save เมื่อออกจากช่อง)'
              : 'Enter saves & moves down · Tab moves horizontally · Esc reverts draft (auto-save on blur)' }}
          </p>
        </div>
        <div class="sr-header-actions">
          <app-status-indicator [tone]="autoSaveTone()" [label]="autoSaveLabel()" />
          <button
            type="button"
            class="sr-btn sr-btn--secondary sr-btn--sm"
            [disabled]="isAnySaving() || goals().length === 0"
            (click)="exportCsv()"
          >
            {{ isThai() ? 'Export Excel (.csv)' : 'Export CSV' }}
          </button>
          <button
            type="button"
            class="sr-btn sr-btn--secondary sr-btn--sm"
            [disabled]="isAnySaving() || goals().length === 0"
            (click)="printGrid()"
          >
            {{ isThai() ? 'พิมพ์' : 'Print' }}
          </button>
        </div>
      </div>

      <div class="sr-table-scroll">
        <table class="sr-table sr-kpi-excel-table">
          <thead>
            <tr>
              <th class="col-numeric" style="width: 48px;">#</th>
              <th>{{ isThai() ? 'ระดับ' : 'Level' }}</th>
              <th>{{ isThai() ? 'เป้าหมาย KPI / OKR' : 'Goal / KPI' }}</th>
              <th>{{ isThai() ? 'ผู้รับผิดชอบ' : 'Owner' }}</th>
              <th class="col-numeric">{{ isThai() ? 'เป้าหมาย' : 'Target' }}</th>
              <th class="col-numeric" style="width: 132px;">{{ isThai() ? 'ค่าที่ทำได้' : 'Actual' }}</th>
              <th class="col-numeric">{{ isThai() ? 'ความสำเร็จ (%)' : 'Progress' }}</th>
              <th style="min-width: 148px; white-space: nowrap;">{{ isThai() ? 'สถานะ' : 'Status' }}</th>
              <th style="min-width: 132px; white-space: nowrap;">{{ isThai() ? 'บันทึก' : 'Sync' }}</th>
            </tr>
          </thead>
          <tbody>
            @for (goal of goals(); track goal.id; let idx = $index) {
              <tr>
                <td class="col-numeric">{{ idx + 1 }}</td>
                <td><span class="sr-mono-id">{{ goal.level }}</span></td>
                <td>
                  <div style="font-weight: 500;">{{ goal.title }}</div>
                  <div class="sr-text-muted" style="font-size: 0.75rem;">{{ goal.cycleCode }} · {{ goal.metricUnit }}</div>
                </td>
                <td>{{ goal.ownerName }}</td>
                <td class="col-numeric">{{ formatNum(goal.targetValue) }}</td>
                <td class="col-numeric">
                  <input
                    type="number"
                    step="any"
                    min="0"
                    class="sr-grid-cell-input tabular-nums"
                    [attr.data-kpi-row]="idx"
                    [attr.aria-label]="goal.title"
                    [value]="getInputValue(goal)"
                    [disabled]="isSavingRow(goal.id)"
                    (input)="onValueInput(goal.id, $any($event.target).value)"
                    (keydown)="onValueKeydown($event, goal, idx)"
                    (blur)="commitRow(goal)"
                  />
                </td>
                <td class="col-numeric">{{ computePercent(goal) }}%</td>
                <td>
                  <app-select-dropdown
                    style="min-width: 132px;"
                    size="sm"
                    [options]="statusComboOptions()"
                    [value]="getStatusValue(goal)"
                    [disabled]="isSavingRow(goal.id)"
                    (valueChange)="onStatusChange(goal, $event)"
                    [ariaLabel]="goal.title"
                  />
                </td>
                <td>
                  @if (isSavingRow(goal.id)) {
                    <app-status-indicator tone="warning" [label]="isThai() ? 'กำลังบันทึก...' : 'Saving...'" />
                  } @else if (rowError(goal.id); as err) {
                    <div style="display: flex; align-items: center; gap: 6px;">
                      <app-status-indicator tone="danger" [label]="isThai() ? 'ผิดพลาด' : 'Error'" [title]="err" />
                      <button type="button" class="sr-link-btn" (click)="retryRow(goal)">
                        {{ isThai() ? 'ลองใหม่' : 'Retry' }}
                      </button>
                    </div>
                  } @else {
                    <app-status-indicator tone="success" [label]="isThai() ? 'พร้อม' : 'Synced'" />
                  }
                </td>
              </tr>
            }
          </tbody>
          @if (goals().length > 0) {
            <tfoot>
              <tr>
                <td colspan="6" style="font-weight: 600;">
                  {{ isThai() ? 'สรุปทั้งหมด (' + goals().length + ' รายการ)' : 'Summary (' + goals().length + ' items)' }}
                </td>
                <td class="col-numeric" style="font-weight: 600;">{{ avgProgress() }}%</td>
                <td colspan="2"></td>
              </tr>
            </tfoot>
          }
        </table>
      </div>
    </section>
  `,
})
export class KpiExcelGridComponent {
  private readonly hostEl = inject(ElementRef<HTMLElement>);

  readonly goals = input.required<GoalItemDto[]>();
  readonly isThai = input<boolean>(true);
  readonly savingIds = input<ReadonlySet<string>>(new Set());
  readonly saveErrorById = input<Readonly<Record<string, string>>>({});
  readonly lastSavedAt = input<string | null>(null);

  readonly cellCommit = output<CoreKpiCellCommitEvent>();

  readonly draftValues = signal<Record<string, string>>({});
  readonly draftStatuses = signal<Record<string, string>>({});
  readonly statusChoices: readonly string[] = ['ON_TRACK', 'AT_RISK', 'BEHIND', 'COMPLETED'];
  protected readonly statusComboOptions = computed<ComboOption[]>(() =>
    this.statusChoices.map((st) => ({ value: st, label: this.statusLabel(st) })),
  );

  readonly isAnySaving = computed(() => this.savingIds().size > 0);
  readonly hasAnyError = computed(() => Object.keys(this.saveErrorById()).length > 0);

  readonly autoSaveLabel = computed(() => {
    if (this.isAnySaving()) return this.isThai() ? 'กำลังบันทึก...' : 'Saving...';
    if (this.hasAnyError()) return this.isThai() ? 'บันทึกไม่สำเร็จบางรายการ' : 'Some rows failed';
    if (this.lastSavedAt()) return (this.isThai() ? 'บันทึกล่าสุด ' : 'Saved ') + this.lastSavedAt();
    return this.isThai() ? 'พร้อมกรอกคะแนน (Auto-save)' : 'Ready (Auto-save)';
  });

  readonly autoSaveTone = computed<StatusTone>(() => {
    if (this.isAnySaving()) return 'warning';
    if (this.hasAnyError()) return 'danger';
    if (this.lastSavedAt()) return 'success';
    return 'neutral';
  });

  readonly avgProgress = computed(() => {
    const list = this.goals();
    if (list.length === 0) return 0;
    const sum = list.reduce((acc, g) => acc + this.computePercent(g), 0);
    return Math.round(sum / list.length);
  });

  protected getInputValue(goal: GoalItemDto): string {
    const draft = this.draftValues()[goal.id];
    return draft !== undefined ? draft : String(goal.currentValue);
  }

  protected getStatusValue(goal: GoalItemDto): string {
    const draft = this.draftStatuses()[goal.id];
    return draft !== undefined ? draft : goal.status;
  }

  protected isSavingRow(id: string): boolean {
    return this.savingIds().has(id);
  }

  protected rowError(id: string): string | null {
    return this.saveErrorById()[id] ?? null;
  }

  protected onValueInput(goalId: string, raw: string): void {
    this.draftValues.update((prev) => ({ ...prev, [goalId]: raw }));
  }

  protected onValueKeydown(event: KeyboardEvent, goal: GoalItemDto, idx: number): void {
    if (event.key === 'Enter') {
      event.preventDefault();
      this.commitRow(goal);
      const next = this.hostEl.nativeElement.querySelector(
        `input[data-kpi-row="${idx + 1}"]`,
      ) as HTMLInputElement | null;
      next?.focus();
      next?.select();
      return;
    }
    if (event.key === 'Escape') {
      event.preventDefault();
      this.draftValues.update((prev) => {
        const copy = { ...prev };
        delete copy[goal.id];
        return copy;
      });
      this.draftStatuses.update((prev) => {
        const copy = { ...prev };
        delete copy[goal.id];
        return copy;
      });
    }
  }

  protected onStatusChange(goal: GoalItemDto, nextStatus: string): void {
    this.draftStatuses.update((prev) => ({ ...prev, [goal.id]: nextStatus }));
    this.commitRow(goal);
  }

  protected commitRow(goal: GoalItemDto): void {
    const parsed = Number.parseFloat(this.getInputValue(goal));
    if (!Number.isFinite(parsed) || parsed < 0) return;
    const nextStatus = this.getStatusValue(goal);
    const hasErr = Boolean(this.saveErrorById()[goal.id]);
    if (parsed === goal.currentValue && nextStatus === goal.status && !hasErr) return;

    this.cellCommit.emit({ goalId: goal.id, currentValue: parsed, status: nextStatus });
  }

  protected retryRow(goal: GoalItemDto): void {
    const parsed = Number.parseFloat(this.getInputValue(goal));
    const currentValue = Number.isFinite(parsed) && parsed >= 0 ? parsed : goal.currentValue;
    this.cellCommit.emit({ goalId: goal.id, currentValue, status: this.getStatusValue(goal) });
  }

  protected computePercent(goal: GoalItemDto): number {
    if (goal.targetValue <= 0) return 0;
    const parsed = Number.parseFloat(this.getInputValue(goal));
    const val = Number.isFinite(parsed) && parsed >= 0 ? parsed : goal.currentValue;
    return Math.min(100, Math.max(0, Math.round((val / goal.targetValue) * 100)));
  }

  protected formatNum(val: number): string {
    return val.toLocaleString('th-TH', { maximumFractionDigits: 2 });
  }

  protected statusLabel(code: string): string {
    switch (code) {
      case 'ON_TRACK': return this.isThai() ? 'ตามแผน' : 'On Track';
      case 'AT_RISK': return this.isThai() ? 'เฝ้าระวัง' : 'At Risk';
      case 'BEHIND': return this.isThai() ? 'ล่าช้า' : 'Behind';
      case 'COMPLETED': return this.isThai() ? 'บรรลุเป้า' : 'Completed';
      default: return code;
    }
  }

  protected exportCsv(): void {
    const header = ['#', 'Level', 'Cycle', 'Title', 'Owner', 'Target', 'Actual', 'Unit', 'Progress(%)', 'Status'];
    const lines = [header.join(',')];
    this.goals().forEach((g, idx) => {
      const cells = [
        idx + 1,
        g.level,
        g.cycleCode,
        `"${g.title.replace(/"/g, '""')}"`,
        `"${g.ownerName.replace(/"/g, '""')}"`,
        g.targetValue,
        this.getInputValue(g),
        `"${g.metricUnit.replace(/"/g, '""')}"`,
        this.computePercent(g),
        this.getStatusValue(g),
      ];
      lines.push(cells.join(','));
    });
    const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'stratarise-kpi-grid.csv';
    link.click();
    URL.revokeObjectURL(url);
  }

  protected printGrid(): void {
    window.print();
  }
}
