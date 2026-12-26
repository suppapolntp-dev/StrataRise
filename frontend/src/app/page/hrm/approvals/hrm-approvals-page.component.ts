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
import { CoreApi } from '../../../api/core.api';
import { SlideOverDrawerComponent } from '../../../component/drawer/slide-over-drawer.component';
import { EmptyStateComponent } from '../../../component/empty-state/empty-state.component';
import { KpiCardComponent } from '../../../component/kpi-card/kpi-card.component';
import { ComboOption, SelectDropdownComponent } from '../../../component/select-dropdown/select-dropdown.component';
import { StatusIndicatorComponent } from '../../../component/status-indicator/status-indicator.component';
import { UnderlineTabItem, UnderlineTabsComponent } from '../../../component/underline-tabs/underline-tabs.component';
import { LanguageService } from '../../../core/i18n/language.service';
import { formatCurrencyThb, formatDateShort, statusLabelTh, statusToneOf } from '../../../core/utils/core-format';
import { ApprovalInboxItemDto, ColleagueOptionDto, DelegationDto } from '../../../types/core/core.types';

@Component({
  selector: 'app-hrm-approvals-page',
  imports: [FormsModule, KpiCardComponent, UnderlineTabsComponent, StatusIndicatorComponent, EmptyStateComponent, SlideOverDrawerComponent, SelectDropdownComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="sr-page">
      <header class="sr-page-header">
        <div class="sr-page-heading">
          <div class="sr-title-row">
            <h1 class="sr-page-title">{{ isThai() ? 'กล่องอนุมัติคำขอพนักงาน (HR)' : 'HR Approval Inbox' }}</h1>
            <span class="sr-title-count">{{ items().length }}</span>
          </div>
          <p class="sr-page-subtitle">
            {{ isThai() ? 'ตรวจสอบและอนุมัติใบลา OT เบิกค่าใช้จ่าย คำร้องภายใน และคำขอแก้ข้อมูลส่วนตัวของพนักงานทั้งองค์กร' : 'Review and approve leave, OT, expenses, requests, and profile changes across the organization' }}
          </p>
        </div>
        <div class="sr-header-actions">
          <app-select-dropdown
            style="min-width: 150px;"
            size="sm"
            [options]="statusFilterOptions()"
            [value]="statusFilter()"
            (valueChange)="onStatusChange($event)"
            [ariaLabel]="isThai() ? 'กรองสถานะ' : 'Filter status'"
          />
          <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="openDelegationDrawer()">
            {{ isThai() ? 'ตั้งโอนสิทธิ์อนุมัติ' : 'Delegate Authority' }}
          </button>
        </div>
      </header>

      <div class="sr-kpi-band sr-kpi-band--4">
        <app-kpi-card
          [label]="isThai() ? 'คำขอทั้งหมด' : 'Total requests'"
          [value]="'' + items().length"
          [meta]="statusFilterLabel()"
        />
        <app-kpi-card
          [label]="isThai() ? 'ใบลา & OT' : 'Leave & OT'"
          [value]="'' + leaveOtCount()"
          [meta]="isThai() ? 'คำขอด้านเวลาทำงาน' : 'Time & attendance'"
        />
        <app-kpi-card
          [label]="isThai() ? 'เบิกค่าใช้จ่าย' : 'Expenses'"
          [value]="'' + expenseCount()"
          [meta]="'฿' + fmtMoney(expenseTotal())"
        />
        <app-kpi-card
          [label]="isThai() ? 'คำร้อง & แก้ข้อมูล' : 'Requests & Profile'"
          [value]="'' + otherRequestCount()"
          [meta]="isThai() ? 'โอนสิทธิ์ใช้งาน ' + delegations().length : 'Delegations: ' + delegations().length"
        />
      </div>

      <app-underline-tabs [tabs]="tabs()" [activeId]="activeTab()" (tabSelect)="onTab($event)" />

      @if (errorMessage()) {
        <div class="sr-error-banner" role="alert">
          <app-status-indicator tone="danger" [label]="isThai() ? 'โหลดรายการอนุมัติไม่สำเร็จ' : 'Failed to load approvals'" />
          <p class="sr-error-banner__detail">{{ errorMessage() }}</p>
          <div>
            <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="load()">
              {{ isThai() ? 'ลองใหม่อีกครั้ง' : 'Retry' }}
            </button>
          </div>
        </div>
      } @else if (activeTab() === 'DELEGATIONS') {
        <div class="sr-table-panel">
          @if (delegations().length === 0) {
            <app-empty-state
              [title]="isThai() ? 'ยังไม่มีการตั้งโอนสิทธิ์อนุมัติ' : 'No active delegations'"
              [description]="isThai() ? 'ตั้งค่าให้เพื่อนร่วมงานช่วยอนุมัติแทนช่วงลาพักร้อนได้' : 'Delegate approval authority while you are away.'"
              [actionLabel]="isThai() ? 'ตั้งโอนสิทธิ์ใหม่' : 'Add Delegation'"
              (action)="openDelegationDrawer()"
            />
          } @else {
            <div class="sr-table-scroll">
              <table class="sr-table">
                <thead>
                  <tr>
                    <th>{{ isThai() ? 'ผู้โอน → ผู้รับสิทธิ์' : 'Delegator → Delegate' }}</th>
                    <th>{{ isThai() ? 'ช่วงวันที่' : 'Period' }}</th>
                    <th>{{ isThai() ? 'ขอบเขต' : 'Scope' }}</th>
                    <th>{{ isThai() ? 'เหตุผล' : 'Reason' }}</th>
                    <th>{{ isThai() ? 'สถานะ' : 'Status' }}</th>
                    <th class="col-numeric">{{ isThai() ? 'จัดการ' : 'Action' }}</th>
                  </tr>
                </thead>
                <tbody>
                  @for (d of delegations(); track d.id) {
                    <tr>
                      <td>{{ d.delegatorName }} → {{ d.delegateName }}</td>
                      <td class="tabular-nums">{{ fmtDate(d.startDate) }} – {{ fmtDate(d.endDate) }}</td>
                      <td><span class="sr-mono-id">{{ d.moduleScope }}</span></td>
                      <td>{{ d.reason }}</td>
                      <td>
                        <app-status-indicator
                          [tone]="d.isActive ? 'success' : 'neutral'"
                          [label]="d.isActive ? (isThai() ? 'ใช้งานอยู่' : 'Active') : (isThai() ? 'สิ้นสุดแล้ว' : 'Inactive')"
                        />
                      </td>
                      <td class="col-numeric">
                        @if (d.isActive) {
                          <button type="button" class="sr-link-btn" (click)="deactivate(d.id)">
                            {{ isThai() ? 'ปิดใช้งาน' : 'Revoke' }}
                          </button>
                        } @else { — }
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </div>
      } @else {
        <div class="sr-table-panel">
          @if (isLoading() && items().length === 0) {
            <div style="padding: 16px; display: flex; flex-direction: column; gap: 8px;">
              <div class="skeleton-block skeleton-row"></div>
              <div class="skeleton-block skeleton-row"></div>
              <div class="skeleton-block skeleton-row"></div>
            </div>
          } @else if (items().length === 0) {
            <app-empty-state
              [title]="isThai() ? 'ไม่มีรายการในกล่องอนุมัติ' : 'Inbox is clear'"
              [description]="isThai() ? 'ไม่มีคำขอที่ตรงกับเงื่อนไขที่เลือก' : 'No matching approval items.'"
            />
          } @else {
            <div class="sr-table-scroll">
              <table class="sr-table">
                <thead>
                  <tr>
                    <th>{{ isThai() ? 'เลขที่' : 'Ref' }}</th>
                    <th>{{ isThai() ? 'รายการ' : 'Item' }}</th>
                    <th>{{ isThai() ? 'ผู้ยื่นคำขอ' : 'Requester' }}</th>
                    <th class="col-numeric">{{ isThai() ? 'จำนวน / ยอด' : 'Amount / Days' }}</th>
                    <th class="col-numeric">{{ isThai() ? 'วันที่ส่ง' : 'Submitted' }}</th>
                    <th>{{ isThai() ? 'สถานะ' : 'Status' }}</th>
                    <th class="col-numeric">{{ isThai() ? 'ตรวจสอบ' : 'Action' }}</th>
                  </tr>
                </thead>
                <tbody>
                  @for (row of items(); track row.id) {
                    <tr>
                      <td><span class="sr-mono-id">{{ row.referenceCode }}</span></td>
                      <td>
                        <div style="font-weight: 500;">{{ row.title }}</div>
                        <div class="sr-text-muted" style="font-size: 0.75rem;">{{ row.itemType }}</div>
                      </td>
                      <td>{{ row.requesterName }} <span class="sr-text-muted">· {{ row.departmentName }}</span></td>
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
                        <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="selected.set(row); reviewComment = ''">
                          {{ isThai() ? 'เปิดดู' : 'Review' }}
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
                <dt>{{ isThai() ? 'ผู้ยื่นคำขอ' : 'Requester' }}</dt>
                <dd>{{ item.requesterName }}</dd>
              </div>
              <div class="sr-desc-item">
                <dt>{{ isThai() ? 'แผนก' : 'Department' }}</dt>
                <dd>{{ item.departmentName }}</dd>
              </div>
              <div class="sr-desc-item">
                <dt>{{ isThai() ? 'วันที่ส่ง' : 'Submitted' }}</dt>
                <dd class="tabular-nums">{{ fmtDate(item.submittedAt) }}</dd>
              </div>
              <div class="sr-desc-item">
                <dt>{{ isThai() ? 'สถานะ' : 'Status' }}</dt>
                <dd><app-status-indicator [tone]="toneOf(item.status)" [label]="labelOf(item.status)" /></dd>
              </div>
            </dl>

            <div class="sr-panel">
              <div class="sr-panel__body">
                <div class="sr-kpi-card__label" style="margin-bottom: 6px;">{{ isThai() ? 'รายละเอียดคำขอ' : 'Details' }}</div>
                <p style="margin: 0; font-size: 0.875rem; line-height: 1.6; color: var(--text-secondary);">
                  {{ item.detailText }}
                </p>
              </div>
            </div>

            @if (item.status === 'PENDING' || item.status === 'WAITING_APPROVAL' || item.status === 'OPEN') {
              <div>
                <label class="sr-field-label">{{ isThai() ? 'หมายเหตุผู้อนุมัติ (ไม่บังคับ)' : 'Review comment (optional)' }}</label>
                <textarea class="sr-field-textarea" [(ngModel)]="reviewComment" name="reviewComment"></textarea>
              </div>
              <div class="sr-drawer-footer">
                <button type="button" class="sr-btn sr-btn--danger-outline sr-btn--sm" [disabled]="isSaving()" (click)="decide(item, false)">
                  {{ isThai() ? 'ไม่อนุมัติ' : 'Reject' }}
                </button>
                <button type="button" class="sr-btn sr-btn--primary sr-btn--sm" [disabled]="isSaving()" (click)="decide(item, true)">
                  {{ isSaving() ? (isThai() ? 'กำลังบันทึก...' : 'Processing...') : (isThai() ? 'อนุมัติคำขอ' : 'Approve') }}
                </button>
              </div>
            }
          </div>
        }
      </app-slide-over-drawer>

      <app-slide-over-drawer
        [open]="delegationOpen()"
        [title]="isThai() ? 'ตั้งค่าโอนสิทธิ์อนุมัติชั่วคราว' : 'Delegate Approval Authority'"
        (close)="delegationOpen.set(false)"
      >
        <form class="sr-form-stack" (ngSubmit)="submitDelegation()">
          <div>
            <label class="sr-field-label">{{ isThai() ? 'ผู้รับโอนสิทธิ์' : 'Delegate to' }}</label>
            <app-select-dropdown
              [options]="colleagueOptions()"
              [value]="delegateUserId"
              (valueChange)="delegateUserId = $event"
              [searchable]="true"
              [ariaLabel]="isThai() ? 'ผู้รับโอนสิทธิ์' : 'Delegate to'"
            />
            @if (colleagues().length === 0) {
              <p class="sr-text-muted" style="font-size: 0.75rem; margin: 6px 0 0;">
                {{ isThai() ? 'ไม่พบรายชื่อผู้ใช้งานอื่นที่เชื่อมบัญชีแล้วในบริษัทนี้' : 'No other linked user accounts available.' }}
              </p>
            }
          </div>
          <div class="sr-form-grid-2">
            <div>
              <label class="sr-field-label">{{ isThai() ? 'เริ่มวันที่' : 'Start date' }}</label>
              <input class="sr-field-input" type="date" [(ngModel)]="delStart" name="delStart" required />
            </div>
            <div>
              <label class="sr-field-label">{{ isThai() ? 'ถึงวันที่' : 'End date' }}</label>
              <input class="sr-field-input" type="date" [(ngModel)]="delEnd" name="delEnd" required />
            </div>
          </div>
          <div>
            <label class="sr-field-label">{{ isThai() ? 'เหตุผล' : 'Reason' }}</label>
            <textarea class="sr-field-textarea" [(ngModel)]="delReason" name="delReason" required></textarea>
          </div>
          <div class="sr-drawer-footer">
            <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="delegationOpen.set(false)">
              {{ isThai() ? 'ยกเลิก' : 'Cancel' }}
            </button>
            <button type="submit" class="sr-btn sr-btn--primary sr-btn--sm" [disabled]="isSaving() || !delegateUserId">
              {{ isThai() ? 'บันทึกการโอนสิทธิ์' : 'Save Delegation' }}
            </button>
          </div>
        </form>
      </app-slide-over-drawer>
    </section>
  `,
})
export class HrmApprovalsPageComponent implements OnInit {
  private readonly coreApi = inject(CoreApi);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly languageService = inject(LanguageService);

  protected readonly isThai = computed(() => this.languageService.language() === 'th');

  protected readonly statusFilterOptions = computed<ComboOption[]>(() => [
    { value: 'PENDING', label: this.isThai() ? 'รออนุมัติ' : 'Pending' },
    { value: 'APPROVED', label: this.isThai() ? 'อนุมัติแล้ว' : 'Approved' },
    { value: 'REJECTED', label: this.isThai() ? 'ไม่อนุมัติ' : 'Rejected' },
    { value: 'ALL', label: this.isThai() ? 'ทั้งหมด' : 'All Statuses' },
  ]);

  protected readonly colleagueOptions = computed<ComboOption[]>(() =>
    this.colleagues().map((c) => ({ value: c.userId, label: c.displayName, hint: c.departmentName })),
  );
  protected readonly activeTab = signal('ALL');
  protected readonly statusFilter = signal('PENDING');
  protected readonly items = signal<ApprovalInboxItemDto[]>([]);
  protected readonly leaveOtCount = computed(() =>
    this.items().filter((i) => i.itemType === 'LEAVE' || i.itemType === 'OVERTIME').length,
  );
  protected readonly expenseCount = computed(() =>
    this.items().filter((i) => i.itemType === 'EXPENSE').length,
  );
  protected readonly expenseTotal = computed(() =>
    this.items()
      .filter((i) => i.itemType === 'EXPENSE')
      .reduce((acc, i) => acc + (i.amount ?? 0), 0),
  );
  protected readonly otherRequestCount = computed(() =>
    this.items().filter((i) => i.itemType === 'REQUEST' || i.itemType === 'PERSONAL_CHANGE').length,
  );
  protected readonly statusFilterLabel = computed(() => {
    const found = this.statusFilterOptions().find((o) => o.value === this.statusFilter());
    return found?.label ?? this.statusFilter();
  });
  protected readonly delegations = signal<DelegationDto[]>([]);
  protected readonly colleagues = signal<ColleagueOptionDto[]>([]);
  protected readonly selected = signal<ApprovalInboxItemDto | null>(null);
  protected readonly delegationOpen = signal(false);
  protected readonly isLoading = signal(false);
  protected readonly isSaving = signal(false);
  protected readonly errorMessage = signal<string | null>(null);

  protected reviewComment = '';
  protected delegateUserId = '';
  protected delStart = new Date().toISOString().slice(0, 10);
  protected delEnd = new Date(Date.now() + 86400000 * 5).toISOString().slice(0, 10);
  protected delReason = '';

  protected readonly tabs = computed<UnderlineTabItem[]>(() => [
    { id: 'ALL', label: this.isThai() ? 'ทั้งหมด' : 'All' },
    { id: 'LEAVE', label: this.isThai() ? 'ใบลา' : 'Leaves' },
    { id: 'OVERTIME', label: 'OT' },
    { id: 'EXPENSE', label: this.isThai() ? 'เบิกจ่าย' : 'Expenses' },
    { id: 'REQUEST', label: this.isThai() ? 'คำร้องภายใน' : 'Requests' },
    { id: 'PERSONAL_CHANGE', label: this.isThai() ? 'แก้ไขข้อมูลส่วนตัว' : 'Data Change' },
    { id: 'DELEGATIONS', label: this.isThai() ? 'โอนสิทธิ์อนุมัติ' : 'Delegations', count: this.delegations().length },
  ]);

  protected readonly fmtDate = formatDateShort;
  protected readonly fmtMoney = formatCurrencyThb;
  protected readonly toneOf = statusToneOf;
  protected readonly labelOf = statusLabelTh;

  ngOnInit(): void {
    this.load();
    this.coreApi.getDelegations().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (rows) => this.delegations.set(rows),
      error: () => void 0,
    });
  }

  protected onTab(tabId: string): void {
    this.activeTab.set(tabId);
    if (tabId !== 'DELEGATIONS') this.load();
  }

  protected onStatusChange(status: string): void {
    this.statusFilter.set(status);
    this.load();
  }

  protected load(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);
    const type = this.activeTab() === 'DELEGATIONS' ? 'ALL' : this.activeTab();
    this.coreApi.getApprovals(type, this.statusFilter()).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (rows) => { this.items.set(rows); this.isLoading.set(false); },
      error: (err) => {
        this.errorMessage.set(err?.error?.detail ?? err?.error?.title ?? 'Failed to load approvals');
        this.isLoading.set(false);
      },
    });
  }

  protected decide(item: ApprovalInboxItemDto, approve: boolean): void {
    this.isSaving.set(true);
    this.coreApi.processApproval(item.id, { itemType: item.itemType, approve, comment: this.reviewComment })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => { this.isSaving.set(false); this.selected.set(null); this.load(); },
        error: (err) => { this.isSaving.set(false); this.errorMessage.set(err?.error?.detail ?? 'Approval action failed'); },
      });
  }

  protected openDelegationDrawer(): void {
    this.delegationOpen.set(true);
    this.coreApi.getColleagues().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (rows) => {
        this.colleagues.set(rows);
        if (rows.length > 0 && !this.delegateUserId) this.delegateUserId = rows[0].userId;
      },
      error: () => void 0,
    });
  }

  protected submitDelegation(): void {
    if (!this.delegateUserId || !this.delReason.trim()) return;
    this.isSaving.set(true);
    this.coreApi.createDelegation({
      delegateUserId: this.delegateUserId,
      startDate: this.delStart,
      endDate: this.delEnd,
      moduleScope: 'ALL',
      reason: this.delReason.trim(),
    }).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.isSaving.set(false);
        this.delegationOpen.set(false);
        this.delReason = '';
        this.coreApi.getDelegations().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({ next: (r) => this.delegations.set(r) });
      },
      error: (err) => { this.isSaving.set(false); this.errorMessage.set(err?.error?.detail ?? 'Delegation failed'); },
    });
  }

  protected deactivate(id: string): void {
    this.coreApi.deactivateDelegation(id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => this.coreApi.getDelegations().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({ next: (r) => this.delegations.set(r) }),
      error: (err) => this.errorMessage.set(err?.error?.detail ?? 'Revoke failed'),
    });
  }
}
