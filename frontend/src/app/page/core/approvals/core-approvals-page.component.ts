import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { CoreApi } from '../../../api/core.api';
import { SlideOverDrawerComponent } from '../../../component/drawer/slide-over-drawer.component';
import { EmptyStateComponent } from '../../../component/empty-state/empty-state.component';
import { KpiCardComponent } from '../../../component/kpi-card/kpi-card.component';
import { ComboOption, SelectDropdownComponent } from '../../../component/select-dropdown/select-dropdown.component';
import { StatusIndicatorComponent } from '../../../component/status-indicator/status-indicator.component';
import { UnderlineTabItem, UnderlineTabsComponent } from '../../../component/underline-tabs/underline-tabs.component';
import { LanguageService } from '../../../core/i18n/language.service';
import { formatCurrencyThb, formatDateShort, statusLabelTh, statusToneOf } from '../../../core/utils/core-format';
import { MyRequestItemDto, MyRequestSummaryDto } from '../../../types/core/core.types';

@Component({
  selector: 'app-core-approvals-page',
  imports: [
    FormsModule,
    RouterLink,
    KpiCardComponent,
    UnderlineTabsComponent,
    StatusIndicatorComponent,
    EmptyStateComponent,
    SlideOverDrawerComponent,
    SelectDropdownComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="sr-page">
      <header class="sr-page-header">
        <div class="sr-page-heading">
          <div class="sr-title-row">
            <h1 class="sr-page-title">{{ isThai() ? 'คำขอและการติดตามของฉัน' : 'My Requests & Approvals' }}</h1>
            <span class="sr-title-count">{{ summary().totalCount }}</span>
          </div>
          <p class="sr-page-subtitle">
            {{ isThai() ? 'ติดตามสถานะใบลา OT เบิกจ่าย คำร้องภายใน และคำขอแก้ข้อมูลส่วนตัวที่คุณส่งไปทั้งหมด' : 'Track every leave, OT, expense, service request, and profile change you submitted' }}
          </p>
        </div>
        <div class="sr-header-actions">
          <app-select-dropdown
            style="min-width: 170px;"
            size="sm"
            [options]="typeFilterOptions()"
            [value]="typeFilter()"
            (valueChange)="onTypeChange($event)"
            [ariaLabel]="isThai() ? 'กรองประเภทคำขอ' : 'Filter request type'"
          />
          <a class="sr-btn sr-btn--secondary sr-btn--sm" routerLink="/core/attendance" [queryParams]="{ tab: 'leaves' }">
            {{ isThai() ? 'ยื่นใบลา' : 'Request Leave' }}
          </a>
          <a class="sr-btn sr-btn--primary sr-btn--sm" routerLink="/core/requests">
            {{ isThai() ? 'สร้างคำร้องใหม่' : 'New Request' }}
          </a>
        </div>
      </header>

      <div class="sr-kpi-band">
        <app-kpi-card
          [label]="isThai() ? 'รออนุมัติ' : 'Pending'"
          [value]="'' + summary().pendingCount"
          [meta]="isThai() ? 'อยู่ระหว่างรอการพิจารณา' : 'Awaiting review'"
        />
        <app-kpi-card
          [label]="isThai() ? 'อนุมัติแล้ว' : 'Approved'"
          [value]="'' + summary().approvedCount"
          [meta]="isThai() ? 'ผ่านการพิจารณาแล้ว' : 'Approved or processed'"
        />
        <app-kpi-card
          [label]="isThai() ? 'ไม่อนุมัติ' : 'Rejected'"
          [value]="'' + summary().rejectedCount"
          [meta]="isThai() ? 'ดูหมายเหตุผู้อนุมัติได้' : 'Check review comments'"
        />
        <app-kpi-card
          [label]="isThai() ? 'ยกเลิกแล้ว' : 'Cancelled'"
          [value]="'' + summary().cancelledCount"
          [meta]="isThai() ? 'รายการที่คุณยกเลิก' : 'Withdrawn requests'"
        />
      </div>

      <app-underline-tabs [tabs]="tabs()" [activeId]="statusTab()" (tabSelect)="onStatusTab($event)" />

      @if (errorMessage()) {
        <div class="sr-error-banner" role="alert">
          <app-status-indicator tone="danger" [label]="isThai() ? 'โหลดรายการคำขอของคุณไม่สำเร็จ' : 'Failed to load your requests'" />
          <p class="sr-error-banner__detail">{{ errorMessage() }}</p>
          <div>
            <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="load()">
              {{ isThai() ? 'ลองใหม่อีกครั้ง' : 'Retry' }}
            </button>
          </div>
        </div>
      } @else {
        <div class="sr-table-panel" [class.sr-refetching]="isLoading() && items().length > 0">
          @if (isLoading() && items().length === 0) {
            <div style="padding: 16px; display: flex; flex-direction: column; gap: 8px;">
              <div class="skeleton-block skeleton-row"></div>
              <div class="skeleton-block skeleton-row"></div>
              <div class="skeleton-block skeleton-row"></div>
            </div>
          } @else if (items().length === 0) {
            <app-empty-state
              [title]="isThai() ? 'ยังไม่มีรายการในหมวดนี้' : 'No requests here'"
              [description]="isThai() ? 'คำขอที่คุณยื่นจากหน้าใบลา OT เบิกจ่าย หรือคำร้องภายในจะมารวมอยู่ที่นี่' : 'Your submitted leave, OT, expense, and internal requests will appear here.'"
            />
          } @else {
            <div class="sr-table-scroll">
              <table class="sr-table">
                <thead>
                  <tr>
                    <th>{{ isThai() ? 'เลขที่' : 'Ref' }}</th>
                    <th>{{ isThai() ? 'รายการ' : 'Item' }}</th>
                    <th class="col-numeric">{{ isThai() ? 'จำนวน / ยอด' : 'Amount / Days' }}</th>
                    <th class="col-numeric">{{ isThai() ? 'วันที่ส่ง' : 'Submitted' }}</th>
                    <th>{{ isThai() ? 'สถานะ' : 'Status' }}</th>
                    <th class="col-numeric">{{ isThai() ? 'จัดการ' : 'Action' }}</th>
                  </tr>
                </thead>
                <tbody>
                  @for (row of items(); track row.id) {
                    <tr>
                      <td><span class="sr-mono-id">{{ row.referenceCode }}</span></td>
                      <td>
                        <div style="font-weight: 500;">{{ row.title }}</div>
                        <div class="sr-text-muted" style="font-size: 0.75rem;">{{ typeLabel(row.itemType) }}</div>
                      </td>
                      <td class="col-numeric">
                        @if (row.amount !== null) {
                          ฿{{ fmtMoney(row.amount) }}
                        } @else if (row.daysCount !== null) {
                          {{ row.daysCount }} {{ row.itemType === 'OVERTIME' ? (isThai() ? 'ชม.' : 'h') : (isThai() ? 'วัน' : 'd') }}
                        } @else { — }
                      </td>
                      <td class="col-numeric">{{ fmtDate(row.submittedAt) }}</td>
                      <td><app-status-indicator [tone]="toneOf(row.status)" [label]="labelOf(row.status)" /></td>
                      <td class="col-numeric">
                        <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="selected.set(row)">
                          {{ isThai() ? 'ดูรายละเอียด' : 'Details' }}
                        </button>
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </div>
      }

      <app-slide-over-drawer
        [open]="selected() !== null"
        [title]="selected()?.title ?? ''"
        [subtitle]="selected()?.referenceCode ?? null"
        (close)="selected.set(null)"
      >
        @if (selected(); as item) {
          <div class="sr-form-stack">
            <dl class="sr-desc-grid">
              <div class="sr-desc-item">
                <dt>{{ isThai() ? 'ประเภทคำขอ' : 'Type' }}</dt>
                <dd>{{ typeLabel(item.itemType) }}</dd>
              </div>
              <div class="sr-desc-item">
                <dt>{{ isThai() ? 'วันที่ส่งคำขอ' : 'Submitted' }}</dt>
                <dd class="tabular-nums">{{ fmtDate(item.submittedAt) }}</dd>
              </div>
              <div class="sr-desc-item">
                <dt>{{ isThai() ? 'สถานะปัจจุบัน' : 'Status' }}</dt>
                <dd><app-status-indicator [tone]="toneOf(item.status)" [label]="labelOf(item.status)" /></dd>
              </div>
              <div class="sr-desc-item">
                <dt>{{ isThai() ? 'จำนวน / ยอด' : 'Amount / Days' }}</dt>
                <dd class="tabular-nums">
                  @if (item.amount !== null) {
                    ฿{{ fmtMoney(item.amount) }}
                  } @else if (item.daysCount !== null) {
                    {{ item.daysCount }} {{ item.itemType === 'OVERTIME' ? (isThai() ? 'ชม.' : 'h') : (isThai() ? 'วัน' : 'd') }}
                  } @else { — }
                </dd>
              </div>
            </dl>

            <div class="sr-panel">
              <div class="sr-panel__body">
                <div class="sr-kpi-card__label" style="margin-bottom: 6px;">{{ isThai() ? 'รายละเอียดที่คุณส่ง' : 'Your details' }}</div>
                <p style="margin: 0; font-size: 0.875rem; line-height: 1.6; color: var(--text-secondary);">
                  {{ item.detailText }}
                </p>
              </div>
            </div>

            @if (item.reviewComment) {
              <div class="sr-panel">
                <div class="sr-panel__body">
                  <div class="sr-kpi-card__label" style="margin-bottom: 6px;">{{ isThai() ? 'หมายเหตุจากผู้อนุมัติ' : 'Reviewer comment' }}</div>
                  <p style="margin: 0; font-size: 0.875rem; line-height: 1.6; color: var(--text-primary);">
                    {{ item.reviewComment }}
                  </p>
                </div>
              </div>
            }

            @if (item.canCancel) {
              <div class="sr-drawer-footer">
                <button
                  type="button"
                  class="sr-btn sr-btn--danger-outline sr-btn--sm"
                  [disabled]="isCancelling()"
                  (click)="cancelRequest(item)"
                >
                  {{ isCancelling() ? (isThai() ? 'กำลังยกเลิก...' : 'Cancelling...') : (isThai() ? 'ยกเลิกคำขอนี้' : 'Cancel Request') }}
                </button>
              </div>
            }
          </div>
        }
      </app-slide-over-drawer>

      @if (toastMessage()) {
        <div class="sr-toast-bar" role="status">{{ toastMessage() }}</div>
      }
    </section>
  `,
})
export class CoreApprovalsPageComponent implements OnInit {
  private readonly coreApi = inject(CoreApi);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly languageService = inject(LanguageService);

  protected readonly isThai = computed(() => this.languageService.language() === 'th');

  protected readonly typeFilterOptions = computed<ComboOption[]>(() => [
    { value: 'ALL', label: this.isThai() ? 'ทุกประเภท' : 'All types' },
    { value: 'LEAVE', label: this.isThai() ? 'ใบลา' : 'Leave' },
    { value: 'OVERTIME', label: 'OT' },
    { value: 'EXPENSE', label: this.isThai() ? 'เบิกจ่าย' : 'Expense' },
    { value: 'REQUEST', label: this.isThai() ? 'คำร้องภายใน' : 'Service Request' },
    { value: 'PERSONAL_CHANGE', label: this.isThai() ? 'แก้ไขข้อมูลส่วนตัว' : 'Profile Change' },
  ]);
  protected readonly statusTab = signal('ALL');
  protected readonly typeFilter = signal('ALL');
  protected readonly items = signal<MyRequestItemDto[]>([]);
  protected readonly summary = signal<MyRequestSummaryDto>({
    pendingCount: 0,
    approvedCount: 0,
    rejectedCount: 0,
    cancelledCount: 0,
    totalCount: 0,
  });
  protected readonly selected = signal<MyRequestItemDto | null>(null);
  protected readonly isLoading = signal(false);
  protected readonly isCancelling = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly toastMessage = signal<string | null>(null);

  protected readonly tabs = computed<UnderlineTabItem[]>(() => [
    { id: 'ALL', label: this.isThai() ? 'ทั้งหมด' : 'All', count: this.summary().totalCount },
    { id: 'PENDING', label: this.isThai() ? 'รออนุมัติ' : 'Pending', count: this.summary().pendingCount },
    { id: 'APPROVED', label: this.isThai() ? 'อนุมัติแล้ว' : 'Approved', count: this.summary().approvedCount },
    { id: 'REJECTED', label: this.isThai() ? 'ไม่อนุมัติ' : 'Rejected', count: this.summary().rejectedCount },
    { id: 'CANCELLED', label: this.isThai() ? 'ยกเลิกแล้ว' : 'Cancelled', count: this.summary().cancelledCount },
  ]);

  protected readonly fmtDate = formatDateShort;
  protected readonly fmtMoney = formatCurrencyThb;
  protected readonly toneOf = statusToneOf;
  protected readonly labelOf = statusLabelTh;

  ngOnInit(): void {
    this.load();
  }

  protected onStatusTab(tabId: string): void {
    this.statusTab.set(tabId);
    this.load();
  }

  protected onTypeChange(type: string): void {
    this.typeFilter.set(type);
    this.load();
  }

  protected typeLabel(itemType: string): string {
    switch (itemType.toUpperCase()) {
      case 'LEAVE': return this.isThai() ? 'ใบลา' : 'Leave';
      case 'OVERTIME': return 'OT';
      case 'EXPENSE': return this.isThai() ? 'เบิกจ่าย' : 'Expense';
      case 'REQUEST': return this.isThai() ? 'คำร้องภายใน' : 'Service Request';
      case 'PERSONAL_CHANGE': return this.isThai() ? 'แก้ไขข้อมูลส่วนตัว' : 'Profile Change';
      default: return itemType;
    }
  }

  protected load(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);
    this.coreApi
      .getMyRequests(this.typeFilter(), this.statusTab())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          this.summary.set(res.summary);
          this.items.set(res.items);
          this.isLoading.set(false);
        },
        error: (err) => {
          this.errorMessage.set(err?.error?.detail ?? err?.error?.title ?? 'Failed to load your requests');
          this.isLoading.set(false);
        },
      });
  }

  protected cancelRequest(item: MyRequestItemDto): void {
    if (!item.canCancel) return;
    this.isCancelling.set(true);
    const call$ = item.itemType === 'LEAVE'
      ? this.coreApi.cancelLeave(item.id)
      : this.coreApi.cancelOvertimeRequest(item.id);

    call$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.isCancelling.set(false);
        this.selected.set(null);
        this.showToast(this.isThai() ? 'ยกเลิกคำขอเรียบร้อยแล้ว' : 'Request cancelled');
        this.load();
      },
      error: (err) => {
        this.isCancelling.set(false);
        this.errorMessage.set(err?.error?.detail ?? err?.error?.title ?? (this.isThai() ? 'ยกเลิกคำขอไม่สำเร็จ' : 'Cancel failed'));
      },
    });
  }

  private showToast(msg: string): void {
    this.toastMessage.set(msg);
    setTimeout(() => this.toastMessage.set(null), 2600);
  }
}
