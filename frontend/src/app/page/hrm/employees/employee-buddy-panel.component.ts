import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { MentoringApi } from '../../../api/mentoring.api';
import { StatusIndicatorComponent, StatusTone } from '../../../component/status-indicator/status-indicator.component';
import { AuthSessionStore } from '../../../core/auth/auth-session.store';
import { LanguageService } from '../../../core/i18n/language.service';
import { HrmEmployeeDto } from '../../../types/hrm/hrm.types';
import { HrmBuddySummaryDto, HrmProbationEvaluationDto } from '../../../types/hrm/mentoring.types';

@Component({
  selector: 'app-employee-buddy-panel',
  imports: [FormsModule, StatusIndicatorComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div style="display: flex; flex-direction: column; gap: 14px;">
      <!-- Buddy / Mentor Multi-Select -->
      <div>
        <div style="display: flex; justify-content: space-between; align-items: center; gap: 8px; margin-bottom: 6px;">
          <label class="sr-field-label" style="margin: 0;">
            {{ isThai() ? 'พี่เลี้ยงประจำตัว (Buddy / Mentor)' : 'Assigned Buddies / Mentors' }}
            @if (selectedIds().length > 0) {
              <span class="sr-cell-sub">({{ selectedIds().length }})</span>
            }
          </label>
          @if (canManage()) {
            <button
              type="button"
              class="sr-btn sr-btn--primary sr-btn--sm"
              [disabled]="saving()"
              (click)="saveBuddies()"
            >
              {{ saving() ? (isThai() ? 'กำลังบันทึก...' : 'Saving...') : (isThai() ? 'บันทึกพี่เลี้ยง' : 'Save Buddies') }}
            </button>
          }
        </div>

        @if (errorMessage()) {
          <div class="sr-error-banner" role="alert" style="margin-bottom: 8px;">
            <app-status-indicator tone="danger" [label]="errorMessage()!" />
          </div>
        }
        @if (toastMessage()) {
          <div class="sr-panel" style="padding: 8px 12px; margin-bottom: 8px;">
            <app-status-indicator tone="success" [label]="toastMessage()!" />
          </div>
        }

        <div
          style="border: 1px solid var(--border-subtle); border-radius: var(--radius-sm); background: var(--bg-surface); max-height: 164px; overflow-y: auto; padding: 6px 8px; display: flex; flex-direction: column; gap: 4px;"
        >
          @for (emp of candidateMentors(); track emp.id) {
            <label
              style="display: flex; align-items: center; gap: 8px; padding: 4px 6px; border-radius: var(--radius-sm); cursor: pointer; font-size: 0.84rem;"
            >
              <input
                type="checkbox"
                [checked]="selectedIds().includes(emp.id)"
                [disabled]="!canManage()"
                (change)="toggle(emp.id)"
              />
              <span style="min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">
                {{ emp.fullNameTh }}
              </span>
              <span class="sr-cell-sub" style="margin-left: auto; white-space: nowrap;">{{ emp.departmentName }}</span>
            </label>
          }
        </div>
        @if (buddies().length > 0) {
          <div class="sr-cell-sub" style="margin-top: 6px;">
            {{ isThai() ? 'พี่เลี้ยงปัจจุบัน:' : 'Current buddies:' }} {{ currentNames() }}
          </div>
        }
      </div>

      <!-- 30 / 60 / 90-Day Probation Evaluations -->
      <div>
        <div class="sr-field-label" style="margin-bottom: 6px;">
          {{ isThai() ? 'ผลประเมินทดลองงาน (30 / 60 / 90 วัน)' : 'Probation Evaluations (30 / 60 / 90d)' }}
        </div>
        <div style="display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px;">
          @for (day of milestones; track day) {
            @let ev = evalFor(day);
            <div class="sr-panel" style="padding: 10px 12px; display: flex; flex-direction: column; gap: 6px;">
              <div style="display: flex; justify-content: space-between; align-items: center; gap: 4px;">
                <strong class="tabular-nums" style="font-size: 0.84rem;">{{ day }} {{ isThai() ? 'วัน' : 'd' }}</strong>
                <app-status-indicator [tone]="decisionTone(ev?.hrDecision)" [label]="ev ? ev.hrDecision : (isThai() ? 'รอประเมิน' : 'N/A')" />
              </div>
              <div class="tabular-nums" style="font-size: 1rem; font-weight: 600;">
                {{ ev?.weightedTotal != null ? ev!.weightedTotal + ' / 100' : '—' }}
              </div>
              @if (ev?.comment) {
                <div class="sr-cell-sub" style="font-size: 0.75rem;">{{ ev!.comment }}</div>
              }
              @if (canManage() && ev && ev.weightedTotal != null && ev.hrDecision === 'PENDING') {
                <div style="display: flex; gap: 6px; margin-top: 2px;">
                  <button type="button" class="sr-link-btn" (click)="review(ev.id, 'PASS')">{{ isThai() ? 'ผ่าน' : 'Pass' }}</button>
                  <button type="button" class="sr-link-btn" (click)="review(ev.id, 'EXTEND')">{{ isThai() ? 'ต่ออายุ' : 'Extend' }}</button>
                  <button type="button" class="sr-link-btn" (click)="review(ev.id, 'FAIL')">{{ isThai() ? 'ไม่ผ่าน' : 'Fail' }}</button>
                </div>
              }
            </div>
          }
        </div>
      </div>
    </div>
  `,
})
export class EmployeeBuddyPanelComponent {
  private readonly api = inject(MentoringApi);
  private readonly sessionStore = inject(AuthSessionStore);
  private readonly destroyRef = inject(DestroyRef);
  private readonly languageService = inject(LanguageService);
  protected readonly isThai = computed(() => this.languageService.language() === 'th');
  protected readonly canManage = computed(() => this.sessionStore.hasPermission('hrm.employees.write'));

  readonly employeeId = input.required<string>();
  readonly employees = input.required<HrmEmployeeDto[]>();

  protected readonly milestones = [30, 60, 90];
  protected readonly buddies = signal<HrmBuddySummaryDto[]>([]);
  protected readonly evals = signal<HrmProbationEvaluationDto[]>([]);
  protected readonly selectedIds = signal<string[]>([]);
  protected readonly saving = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly toastMessage = signal<string | null>(null);

  protected readonly candidateMentors = computed(() =>
    this.employees().filter((e) => e.id !== this.employeeId()),
  );

  protected readonly currentNames = computed(() =>
    this.buddies()
      .map((b) => b.mentorNameTh)
      .join(', '),
  );

  constructor() {
    effect(() => {
      const id = this.employeeId();
      if (id) {
        this.load(id);
      }
    });
  }

  protected load(id: string): void {
    this.errorMessage.set(null);
    this.toastMessage.set(null);
    this.api
      .listEmployeeBuddies(id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (rows) => {
          this.buddies.set(rows);
          this.selectedIds.set(rows.map((r) => r.mentorEmployeeId));
        },
        error: () => this.errorMessage.set(this.isThai() ? 'โหลดรายชื่อพี่เลี้ยงไม่สำเร็จ' : 'Failed to load buddies'),
      });
    this.api
      .listProbationEvaluations(id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (rows) => this.evals.set(rows),
        error: () => {},
      });
  }

  protected toggle(mentorId: string): void {
    const curr = this.selectedIds();
    this.selectedIds.set(curr.includes(mentorId) ? curr.filter((x) => x !== mentorId) : [...curr, mentorId]);
  }

  protected saveBuddies(): void {
    this.saving.set(true);
    this.errorMessage.set(null);
    this.toastMessage.set(null);
    this.api
      .replaceEmployeeBuddies(this.employeeId(), this.selectedIds())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (rows) => {
          this.saving.set(false);
          this.buddies.set(rows);
          this.selectedIds.set(rows.map((r) => r.mentorEmployeeId));
          this.toastMessage.set(this.isThai() ? 'บันทึกพี่เลี้ยงเรียบร้อย' : 'Buddies saved');
        },
        error: (err) => {
          this.saving.set(false);
          this.errorMessage.set(err?.error?.detail ?? err?.error?.message ?? 'Save failed');
        },
      });
  }

  protected evalFor(day: number): HrmProbationEvaluationDto | undefined {
    return this.evals().find((e) => e.milestoneDay === day);
  }

  protected decisionTone(decision?: string): StatusTone {
    switch (decision) {
      case 'PASS':
        return 'success';
      case 'EXTEND':
        return 'warning';
      case 'FAIL':
        return 'danger';
      case 'PENDING':
        return 'info';
      default:
        return 'neutral';
    }
  }

  protected review(evalId: string, decision: string): void {
    this.api
      .reviewProbation(evalId, decision)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.toastMessage.set(this.isThai() ? `บันทึกผลพิจารณา (${decision}) เรียบร้อย` : `Reviewed: ${decision}`);
          this.load(this.employeeId());
        },
        error: (err) => this.errorMessage.set(err?.error?.detail ?? err?.error?.message ?? 'Review failed'),
      });
  }
}
