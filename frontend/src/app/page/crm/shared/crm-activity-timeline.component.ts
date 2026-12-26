import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ErpApi } from '../../../api/erp.api';
import { EmptyStateComponent } from '../../../component/empty-state/empty-state.component';
import { ComboOption, SelectDropdownComponent } from '../../../component/select-dropdown/select-dropdown.component';
import { StatusIndicatorComponent } from '../../../component/status-indicator/status-indicator.component';
import { UnderlineTabItem, UnderlineTabsComponent } from '../../../component/underline-tabs/underline-tabs.component';
import { LanguageService } from '../../../core/i18n/language.service';
import { formatDateShort, statusToneOf } from '../../../core/utils/core-format';
import { CrmActivityDto } from '../../../types/erp/erp.types';

const ACTIVITY_TYPES = ['ALL', 'CALL', 'MEETING', 'VISIT', 'NOTE', 'TASK', 'EMAIL'] as const;

@Component({
  selector: 'app-crm-activity-timeline',
  imports: [FormsModule, StatusIndicatorComponent, EmptyStateComponent, SelectDropdownComponent, UnderlineTabsComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="sr-form-stack">
      <div class="sr-table-panel" style="padding: var(--space-3); overflow: visible; position: relative; z-index: 20;">
        <form class="sr-form-stack" (ngSubmit)="submit()">
          <div class="sr-form-grid-2">
            <div class="sr-field">
              <label class="sr-field-label">{{ isThai() ? 'ประเภทกิจกรรม' : 'Activity Type' }}</label>
              <app-select-dropdown [options]="typeOptions()" [value]="form.activityType" (valueChange)="form.activityType = $event" ariaLabel="Activity Type" />
            </div>
            <div class="sr-field">
              <label class="sr-field-label">{{ isThai() ? 'ผู้รับผิดชอบ' : 'Owner' }}</label>
              <input class="sr-field-input" [(ngModel)]="form.ownerName" name="ownerName" [placeholder]="isThai() ? 'ชื่อผู้บันทึก' : 'Owner name'" />
            </div>
          </div>
          <div class="sr-field">
            <label class="sr-field-label">{{ isThai() ? 'หัวข้อกิจกรรม' : 'Subject' }}</label>
            <input class="sr-field-input" [(ngModel)]="form.subject" name="subject" required [placeholder]="isThai() ? 'เช่น โทรติดตามใบเสนอราคา / เข้าพบลูกค้า' : 'e.g. Follow up quote / Client visit'" />
          </div>
          <div class="sr-form-grid-2">
            <div class="sr-field">
              <label class="sr-field-label">{{ isThai() ? 'วันนัดหมาย (ถ้ามี)' : 'Due Date (optional)' }}</label>
              <input class="sr-field-input" type="datetime-local" [(ngModel)]="form.dueAt" name="dueAt" />
            </div>
            <div class="sr-field">
              <label class="sr-field-label">{{ isThai() ? 'สถานะ' : 'Status' }}</label>
              <app-select-dropdown [options]="statusOptions" [value]="form.status" (valueChange)="form.status = $event" ariaLabel="Status" />
            </div>
          </div>
          <div class="sr-field">
            <label class="sr-field-label">{{ isThai() ? 'รายละเอียด / บันทึกผล' : 'Details / Outcome' }}</label>
            <textarea class="sr-field-textarea" rows="2" [(ngModel)]="form.description" name="description"></textarea>
          </div>
          <div class="sr-form-actions">
            <button type="submit" class="sr-btn sr-btn--primary sr-btn--sm" [disabled]="saving() || !form.subject.trim()">
              {{ isThai() ? 'บันทึกกิจกรรม' : 'Log Activity' }}
            </button>
          </div>
        </form>
      </div>

      <app-underline-tabs [tabs]="typeTabs()" [activeId]="filterType()" (tabSelect)="filterType.set($event)" />

      @if (errorMessage()) {
        <div class="sr-error-banner" role="alert">
          <app-status-indicator tone="danger" [label]="isThai() ? 'โหลดไทม์ไลน์ไม่สำเร็จ' : 'Failed to load timeline'" />
          <p class="sr-error-banner__detail">{{ errorMessage() }}</p>
          <div><button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="load()">{{ isThai() ? 'ลองใหม่' : 'Retry' }}</button></div>
        </div>
      } @else if (loading()) {
        <div class="sr-table-panel"><div class="sr-skeleton-stack"><div class="sr-skeleton-row"></div><div class="sr-skeleton-row"></div></div></div>
      } @else if (filtered().length === 0) {
        <div class="sr-table-panel"><app-empty-state [title]="isThai() ? 'ยังไม่มีบันทึกกิจกรรม' : 'No activities logged yet'" /></div>
      } @else {
        <div class="sr-form-stack">
          @for (a of filtered(); track a.id) {
            <article class="sr-table-panel" style="padding: var(--space-3);">
              <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: var(--space-2);">
                <div>
                  <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
                    <span class="sr-mono-id">{{ a.activityType }}</span>
                    <strong class="sr-cell-strong">{{ a.subject }}</strong>
                    <app-status-indicator [tone]="toneOf(a.status)" [label]="a.status" />
                  </div>
                  <div class="sr-cell-sub" style="margin-top: 4px;">
                    {{ a.ownerName || '—' }} · {{ fmtDate(a.createdAt) }}
                    @if (a.dueAt) { · {{ isThai() ? 'นัด' : 'Due' }} {{ fmtDate(a.dueAt) }} }
                  </div>
                </div>
                <div class="sr-row-actions">
                  @if (a.status !== 'COMPLETED') {
                    <button type="button" class="sr-link-btn" (click)="complete(a)">{{ isThai() ? 'เสร็จสิ้น' : 'Complete' }}</button>
                  }
                  <button type="button" class="sr-link-btn sr-link-btn--danger" (click)="remove(a)">{{ isThai() ? 'ลบ' : 'Delete' }}</button>
                </div>
              </div>
              @if (a.description) {
                <p class="sr-page-subtitle" style="margin-top: 8px;">{{ a.description }}</p>
              }
              @if (a.outcome) {
                <p class="sr-cell-sub" style="margin-top: 6px;">{{ isThai() ? 'ผลลัพธ์:' : 'Outcome:' }} {{ a.outcome }}</p>
              }
            </article>
          }
        </div>
      }
    </div>
  `,
})
export class CrmActivityTimelineComponent implements OnInit {
  private readonly erp = inject(ErpApi);
  private readonly language = inject(LanguageService);
  private readonly destroyRef = inject(DestroyRef);

  readonly partnerId = input<string | null>(null);
  readonly dealId = input<string | null>(null);

  protected readonly isThai = computed(() => this.language.language() === 'th');
  protected readonly activityTypes = ACTIVITY_TYPES;
  protected readonly typeOptions = computed<ComboOption[]>(() =>
    ACTIVITY_TYPES.filter((t) => t !== 'ALL').map((t) => ({ value: t, label: t })),
  );
  protected readonly statusOptions: ComboOption[] = [
    { value: 'OPEN', label: 'OPEN' },
    { value: 'COMPLETED', label: 'COMPLETED' },
  ];

  protected readonly loading = signal(false);
  protected readonly saving = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly activities = signal<CrmActivityDto[]>([]);
  protected readonly filterType = signal('ALL');
  protected readonly typeTabs = computed<UnderlineTabItem[]>(() =>
    ACTIVITY_TYPES.map((t) => ({
      id: t,
      label: t === 'ALL' ? (this.isThai() ? 'ทั้งหมด' : 'All') : t,
      count: t === 'ALL' ? this.activities().length : this.activities().filter((a) => a.activityType === t).length,
    })),
  );

  protected form = { activityType: 'CALL', subject: '', description: '', ownerName: '', status: 'OPEN', dueAt: '' };

  protected readonly filtered = computed(() => {
    const t = this.filterType();
    return this.activities().filter((a) => t === 'ALL' || a.activityType === t);
  });

  ngOnInit(): void {
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.errorMessage.set(null);
    this.erp
      .getActivities({
        partnerId: this.partnerId() ?? undefined,
        dealId: this.dealId() ?? undefined,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (rows) => {
          this.activities.set(rows);
          this.loading.set(false);
        },
        error: () => {
          this.errorMessage.set(this.isThai() ? 'โหลดข้อมูลกิจกรรมไม่สำเร็จ' : 'Unable to load activities.');
          this.loading.set(false);
        },
      });
  }

  protected submit(): void {
    if (!this.form.subject.trim()) return;
    this.saving.set(true);
    this.erp
      .createActivity({
        activityType: this.form.activityType,
        subject: this.form.subject.trim(),
        description: this.form.description.trim(),
        partnerId: this.partnerId(),
        dealId: this.dealId(),
        ticketId: null,
        ownerName: this.form.ownerName.trim() || 'Sales Rep',
        dueAt: this.form.dueAt ? new Date(this.form.dueAt).toISOString() : null,
        status: this.form.status,
        outcome: '',
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.saving.set(false);
          this.form = { activityType: this.form.activityType, subject: '', description: '', ownerName: this.form.ownerName, status: 'OPEN', dueAt: '' };
          this.load();
        },
        error: () => {
          this.saving.set(false);
          this.errorMessage.set(this.isThai() ? 'บันทึกกิจกรรมไม่สำเร็จ' : 'Failed to log activity.');
        },
      });
  }

  protected complete(a: CrmActivityDto): void {
    this.erp.completeActivity(a.id, '').pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => this.load(),
      error: () => this.errorMessage.set(this.isThai() ? 'อัปเดตสถานะไม่สำเร็จ' : 'Failed to complete activity.'),
    });
  }

  protected remove(a: CrmActivityDto): void {
    this.erp.deleteActivity(a.id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => this.load(),
      error: () => this.errorMessage.set(this.isThai() ? 'ลบกิจกรรมไม่สำเร็จ' : 'Failed to delete activity.'),
    });
  }

  protected fmtDate(v: string): string { return formatDateShort(v); }
  protected toneOf(s: string) { return statusToneOf(s); }
}
