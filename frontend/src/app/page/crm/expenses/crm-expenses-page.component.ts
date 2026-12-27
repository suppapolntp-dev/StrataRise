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
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { AttachmentsApi } from '../../../api/attachments.api';
import { CoreApi } from '../../../api/core.api';
import { ErpApi } from '../../../api/erp.api';
import { SlideOverDrawerComponent } from '../../../component/drawer/slide-over-drawer.component';
import { EmptyStateComponent } from '../../../component/empty-state/empty-state.component';
import { KpiCardComponent } from '../../../component/kpi-card/kpi-card.component';
import { ComboOption, SelectDropdownComponent } from '../../../component/select-dropdown/select-dropdown.component';
import { StatusIndicatorComponent } from '../../../component/status-indicator/status-indicator.component';
import { UnderlineTabItem, UnderlineTabsComponent } from '../../../component/underline-tabs/underline-tabs.component';
import { AuthSessionStore } from '../../../core/auth/auth-session.store';
import { LanguageService } from '../../../core/i18n/language.service';
import { formatCurrencyThb, formatDateShort, statusLabelTh, statusToneOf } from '../../../core/utils/core-format';
import { ExpenseClaimDto } from '../../../types/core/core.types';
import { ErpBusinessPartnerDto, ErpDealLeadDto } from '../../../types/erp/erp.types';

const CATEGORY_LABELS: Record<string, { th: string; en: string }> = {
  CLIENT_MEAL: { th: 'ค่าอาหารรับรองลูกค้า', en: 'Client Dining' },
  CLIENT_DRINK: { th: 'กาแฟ / เครื่องดื่มนัดคุย', en: 'Coffee & Drinks' },
  TRAVEL: { th: 'ค่าเดินทางพบลูกค้า', en: 'Client Travel' },
  GIFT: { th: 'ของฝาก / กระเช้าลูกค้า', en: 'Client Gift' },
  EVENT: { th: 'งานสัมมนา / กิจกรรมปิดดีล', en: 'Event / Activity' },
  MEAL: { th: 'ค่าอาหารรับรอง', en: 'Meal' },
  OTHER: { th: 'อื่นๆ', en: 'Other' },
};

@Component({
  selector: 'app-crm-expenses-page',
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
          <h1 class="sr-page-title">{{ isThai() ? 'เบิกค่ารับรองลูกค้า' : 'Client Expenses' }}</h1>
          <p class="sr-page-subtitle">
            {{ isThai()
              ? 'บันทึกและเบิกค่าอาหาร เครื่องดื่ม ของฝาก และค่าเดินทางสำหรับนัดลูกค้าปิดดีล พร้อมผูกกับบัญชีลูกค้าและดีลจริง'
              : 'Claim meals, drinks, gifts, and travel tied directly to customer accounts and deals' }}
          </p>
        </div>
        <div class="sr-header-actions">
          <a class="sr-btn sr-btn--secondary sr-btn--sm" routerLink="/crm/pipeline">
            {{ isThai() ? 'ดูไปป์ไลน์' : 'Deal Pipeline' }}
          </a>
          <button type="button" class="sr-btn sr-btn--primary sr-btn--sm" (click)="openCreateDrawer()">
            {{ isThai() ? 'ยื่นเบิกค่ารับรอง' : 'New Claim' }}
          </button>
        </div>
      </header>

      @if (errorMessage()) {
        <div class="sr-error-banner" role="alert">
          <app-status-indicator tone="danger" [label]="isThai() ? 'โหลดข้อมูลเบิกค่ารับรองไม่สำเร็จ' : 'Failed to load client expenses'" />
          <p class="sr-error-banner__detail">{{ errorMessage() }}</p>
          <div>
            <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="load()">
              {{ isThai() ? 'ลองใหม่อีกครั้ง' : 'Retry' }}
            </button>
          </div>
        </div>
      } @else {
        <div class="sr-kpi-band sr-kpi-band--4">
          <app-kpi-card
            [label]="isThai() ? 'ยอดเบิกทั้งหมด' : 'Total Claimed'"
            [value]="'฿' + fmtMoney(totalAmount())"
            [meta]="isThai() ? allItems().length + ' รายการ' : allItems().length + ' claims'"
          />
          <app-kpi-card
            [label]="isThai() ? 'รออนุมัติ' : 'Pending Approval'"
            [value]="'฿' + fmtMoney(pendingTotal())"
            [meta]="isThai() ? pendingCount() + ' รายการรอตรวจ' : pendingCount() + ' pending'"
          />
          <app-kpi-card
            [label]="isThai() ? 'อนุมัติ / โอนคืนแล้ว' : 'Approved / Paid'"
            [value]="'฿' + fmtMoney(approvedTotal())"
            [meta]="isThai() ? 'รวมยอดผ่านการอนุมัติ' : 'Total approved'"
          />
          <app-kpi-card
            [label]="isThai() ? 'ดีลที่ผูกค่าใช้จ่าย' : 'Linked Deals'"
            [value]="linkedDealsCount() + (isThai() ? ' ดีล' : '')"
            [meta]="isThai() ? 'ติดตามต้นทุนการปิดดีล' : 'Deal closing cost tracking'"
          />
        </div>

        <app-underline-tabs [tabs]="tabs()" [activeId]="statusFilter()" (tabSelect)="onStatusTab($event)" />

        <div class="sr-table-panel">
          <div style="display: flex; flex-wrap: wrap; align-items: center; gap: 10px; padding: 12px 16px; border-bottom: 1px solid var(--border-subtle);">
            <input
              class="sr-field-input"
              style="flex: 1 1 220px; max-width: 340px;"
              type="search"
              [placeholder]="isThai() ? 'ค้นหาชื่อรายการ ร้าน ลูกค้า หรือเลขที่...' : 'Search title, venue, customer, code...'"
              [ngModel]="searchTerm()"
              (ngModelChange)="searchTerm.set($event)"
            />
            <div style="width: 220px;">
              <app-select-dropdown
                [options]="categoryFilterOptions()"
                [value]="categoryFilter()"
                (valueChange)="categoryFilter.set($event)"
                [ariaLabel]="isThai() ? 'กรองหมวดหมู่' : 'Filter category'"
              />
            </div>
            @if (searchTerm() || categoryFilter() !== 'ALL') {
              <button
                type="button"
                class="sr-btn sr-btn--secondary sr-btn--sm"
                (click)="clearFilters()"
              >
                {{ isThai() ? 'ล้างตัวกรอง' : 'Clear' }}
              </button>
            }
          </div>

          @if (isLoading() && allItems().length === 0) {
            <div style="padding: 16px; display: flex; flex-direction: column; gap: 8px;">
              <div class="skeleton-block skeleton-row"></div>
              <div class="skeleton-block skeleton-row"></div>
              <div class="skeleton-block skeleton-row"></div>
            </div>
          } @else if (filteredItems().length === 0) {
            <app-empty-state
              [title]="isThai() ? 'ยังไม่มีรายการเบิกค่ารับรองลูกค้า' : 'No client expense claims yet'"
              [actionLabel]="isThai() ? 'ยื่นเบิกค่ารับรอง' : 'New Claim'"
              (action)="openCreateDrawer()"
            />
          } @else {
            <div class="sr-table-scroll">
              <table class="sr-table">
                <thead>
                  <tr>
                    <th>{{ isThai() ? 'เลขที่' : 'No.' }}</th>
                    <th>{{ isThai() ? 'รายการ / สถานที่' : 'Expense / Venue' }}</th>
                    <th>{{ isThai() ? 'ลูกค้า / ดีล' : 'Customer / Deal' }}</th>
                    <th>{{ isThai() ? 'หมวดหมู่' : 'Category' }}</th>
                    <th>{{ isThai() ? 'ผู้เบิก' : 'Owner' }}</th>
                    <th class="col-numeric">{{ isThai() ? 'วันที่' : 'Date' }}</th>
                    <th class="col-numeric">{{ isThai() ? 'จำนวนเงิน (฿)' : 'Amount (THB)' }}</th>
                    <th>{{ isThai() ? 'สถานะ' : 'Status' }}</th>
                  </tr>
                </thead>
                <tbody>
                  @for (row of filteredItems(); track row.id) {
                    <tr class="sr-row-clickable" (click)="openDetail(row)" style="cursor: pointer;">
                      <td><span class="sr-mono-id">{{ row.claimNumber }}</span></td>
                      <td>
                        <div style="font-weight: 500;">{{ row.title }}</div>
                        @if (row.venue) {
                          <div class="sr-text-muted" style="font-size: 0.75rem;">{{ row.venue }}</div>
                        }
                      </td>
                      <td>
                        @if (row.partnerName) {
                          <div style="font-weight: 500;">{{ row.partnerName }}</div>
                        }
                        @if (row.dealCode) {
                          <div class="sr-text-muted" style="font-size: 0.75rem;">
                            <span class="sr-mono-id">{{ row.dealCode }}</span>
                            @if (row.dealTitle) { · {{ row.dealTitle }} }
                          </div>
                        }
                        @if (!row.partnerName && !row.dealCode) {
                          <span class="sr-text-muted">—</span>
                        }
                      </td>
                      <td>{{ categoryLabel(row.category) }}</td>
                      <td>{{ row.employeeName }}</td>
                      <td class="col-numeric">{{ fmtDate(row.expenseDate) }}</td>
                      <td class="col-numeric tabular-nums" style="font-weight: 500;">{{ fmtMoney(row.amount) }}</td>
                      <td><app-status-indicator [tone]="toneOf(row.status)" [label]="labelOf(row.status)" /></td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </div>
      }

      <!-- Create Claim Drawer -->
      <app-slide-over-drawer
        [open]="createDrawerOpen()"
        [title]="isThai() ? 'ยื่นเบิกค่ารับรองลูกค้า' : 'New Client Expense Claim'"
        (close)="createDrawerOpen.set(false)"
      >
        <form class="sr-form-stack" (ngSubmit)="submit()">
          <div class="sr-form-grid-2">
            <div>
              <label class="sr-field-label">{{ isThai() ? 'หมวดค่าใช้จ่าย' : 'Category' }}</label>
              <app-select-dropdown
                [options]="categoryOptions()"
                [value]="claimCategory"
                (valueChange)="claimCategory = $event"
                [ariaLabel]="isThai() ? 'หมวดค่าใช้จ่าย' : 'Category'"
              />
            </div>
            <div>
              <label class="sr-field-label">{{ isThai() ? 'วันที่นัด / ใบเสร็จ' : 'Expense date' }}</label>
              <input class="sr-field-input" type="date" [(ngModel)]="claimDate" name="claimDate" required />
            </div>
          </div>

          <div>
            <label class="sr-field-label">{{ isThai() ? 'หัวข้อรายการเบิก' : 'Title' }}</label>
            <input
              class="sr-field-input"
              type="text"
              [(ngModel)]="claimTitle"
              name="claimTitle"
              [placeholder]="isThai() ? 'เช่น เลี้ยงอาหารกลางวันปิดดีล Q1' : 'e.g. Q1 closing lunch'"
              required
            />
          </div>

          <div class="sr-form-grid-2">
            <div>
              <label class="sr-field-label">{{ isThai() ? 'ลูกค้าที่นัด (ถ้ามี)' : 'Customer' }}</label>
              <app-select-dropdown
                [options]="partnerOptions()"
                [value]="claimPartnerId"
                (valueChange)="onPartnerPicked($event)"
                [ariaLabel]="isThai() ? 'ลูกค้าที่นัด' : 'Customer'"
              />
            </div>
            <div>
              <label class="sr-field-label">{{ isThai() ? 'ดีลที่ผูก (ถ้ามี)' : 'Linked deal' }}</label>
              <app-select-dropdown
                [options]="dealOptions()"
                [value]="claimDealId"
                (valueChange)="claimDealId = $event"
                [ariaLabel]="isThai() ? 'ดีลที่ผูก' : 'Linked deal'"
              />
            </div>
          </div>

          <div class="sr-form-grid-2">
            <div>
              <label class="sr-field-label">{{ isThai() ? 'ชื่อร้าน / สถานที่นัด' : 'Venue' }}</label>
              <input
                class="sr-field-input"
                type="text"
                [(ngModel)]="claimVenue"
                name="claimVenue"
                [placeholder]="isThai() ? 'เช่น Starbucks สาขาสีลม' : 'e.g. Restaurant / Cafe'"
              />
            </div>
            <div>
              <label class="sr-field-label">{{ isThai() ? 'จำนวนเงิน (บาท)' : 'Amount (THB)' }}</label>
              <input
                class="sr-field-input tabular-nums"
                type="number"
                min="1"
                step="0.01"
                [(ngModel)]="claimAmount"
                name="claimAmount"
                required
              />
            </div>
          </div>

          <div>
            <label class="sr-field-label">{{ isThai() ? 'ผู้ร่วมโต๊ะ / รายชื่อลูกค้าที่เข้าพบ' : 'Attendees' }}</label>
            <input
              class="sr-field-input"
              type="text"
              [(ngModel)]="claimAttendees"
              name="claimAttendees"
              [placeholder]="isThai() ? 'เช่น คุณสมชาย (MD), ทีมจัดซื้อ 2 ท่าน' : 'e.g. John Doe (MD), 2 buyers'"
            />
          </div>

          <div>
            <label class="sr-field-label">{{ isThai() ? 'แนบไฟล์ใบเสร็จ / สลิป (PDF / PNG / JPG)' : 'Attach receipt' }}</label>
            <label class="sr-dropzone">
              <input type="file" accept=".pdf,.png,.jpg,.jpeg" style="display: none;" (change)="onFilePicked($event)" />
              <span style="font-size: 0.875rem; font-weight: 500;">
                {{ receiptName() ? receiptName() : (isThai() ? 'คลิกเพื่อเลือกไฟล์ใบเสร็จ หรือวางไฟล์ที่นี่' : 'Click to pick receipt file') }}
              </span>
              <span class="sr-text-muted" style="font-size: 0.75rem;">
                {{ isThai() ? 'รองรับ PDF, PNG, JPG ขนาดไม่เกิน 10 MB' : 'PDF, PNG, JPG up to 10 MB' }}
              </span>
            </label>
          </div>

          <div>
            <label class="sr-field-label">{{ isThai() ? 'หมายเหตุ / ผลลัพธ์การนัดคุย' : 'Note / Outcome' }}</label>
            <textarea
              class="sr-field-textarea"
              [(ngModel)]="claimNote"
              name="claimNote"
              [placeholder]="isThai() ? 'สรุปประเด็นที่คุยหรือขั้นตอนถัดไปเพื่อปิดดีล' : 'Meeting notes or next step'"
            ></textarea>
          </div>

          @if (formError()) {
            <p class="sr-error-banner__detail" style="color: var(--status-danger); margin: 0;">{{ formError() }}</p>
          }

          <div class="sr-drawer-footer">
            <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="createDrawerOpen.set(false)">
              {{ isThai() ? 'ยกเลิก' : 'Cancel' }}
            </button>
            <button type="submit" class="sr-btn sr-btn--primary sr-btn--sm" [disabled]="isSaving()">
              {{ isSaving() ? (isThai() ? 'กำลังส่ง...' : 'Submitting...') : (isThai() ? 'ส่งคำขอเบิก' : 'Submit Claim') }}
            </button>
          </div>
        </form>
      </app-slide-over-drawer>

      <!-- Detail & Review Drawer -->
      <app-slide-over-drawer
        [open]="!!selectedClaim()"
        [title]="selectedClaim() ? selectedClaim()!.claimNumber + ' · ' + selectedClaim()!.title : ''"
        (close)="selectedClaim.set(null)"
      >
        @if (selectedClaim(); as item) {
          <div class="sr-form-stack">
            <div style="display: flex; align-items: center; justify-content: space-between; gap: 12px; padding-bottom: 12px; border-bottom: 1px solid var(--border-subtle);">
              <app-status-indicator [tone]="toneOf(item.status)" [label]="labelOf(item.status)" />
              <div class="tabular-nums" style="font-size: 1.25rem; font-weight: 600;">
                ฿{{ fmtMoney(item.amount) }}
              </div>
            </div>

            <dl style="display: grid; grid-template-columns: 120px 1fr; row-gap: 10px; column-gap: 12px; margin: 0; font-size: 0.875rem;">
              <dt class="sr-text-muted">{{ isThai() ? 'หมวดหมู่' : 'Category' }}</dt>
              <dd style="margin: 0; font-weight: 500;">{{ categoryLabel(item.category) }}</dd>

              <dt class="sr-text-muted">{{ isThai() ? 'วันที่นัด' : 'Date' }}</dt>
              <dd style="margin: 0;" class="tabular-nums">{{ fmtDate(item.expenseDate) }}</dd>

              <dt class="sr-text-muted">{{ isThai() ? 'ผู้เบิก' : 'Claimed by' }}</dt>
              <dd style="margin: 0;">{{ item.employeeName }}</dd>

              <dt class="sr-text-muted">{{ isThai() ? 'ลูกค้า' : 'Customer' }}</dt>
              <dd style="margin: 0;">
                @if (item.partnerId && item.partnerName) {
                  <a [routerLink]="['/crm/customers', item.partnerId]" style="color: var(--action-primary); text-decoration: none; font-weight: 500;">
                    {{ item.partnerName }}
                  </a>
                } @else {
                  <span class="sr-text-muted">—</span>
                }
              </dd>

              <dt class="sr-text-muted">{{ isThai() ? 'ดีลที่ผูก' : 'Deal' }}</dt>
              <dd style="margin: 0;">
                @if (item.dealId && item.dealCode) {
                  <a [routerLink]="['/crm/pipeline', item.dealId]" style="color: var(--action-primary); text-decoration: none; font-weight: 500;">
                    <span class="sr-mono-id">{{ item.dealCode }}</span>
                    @if (item.dealTitle) { · {{ item.dealTitle }} }
                  </a>
                } @else {
                  <span class="sr-text-muted">—</span>
                }
              </dd>

              <dt class="sr-text-muted">{{ isThai() ? 'สถานที่' : 'Venue' }}</dt>
              <dd style="margin: 0;">{{ item.venue || '—' }}</dd>

              <dt class="sr-text-muted">{{ isThai() ? 'ผู้ร่วมโต๊ะ' : 'Attendees' }}</dt>
              <dd style="margin: 0;">{{ item.attendees || '—' }}</dd>

              <dt class="sr-text-muted">{{ isThai() ? 'ใบเสร็จแนบ' : 'Receipt' }}</dt>
              <dd style="margin: 0;"><span class="sr-mono-id">{{ item.receiptFileName || '—' }}</span></dd>

              <dt class="sr-text-muted">{{ isThai() ? 'หมายเหตุ' : 'Note' }}</dt>
              <dd style="margin: 0; white-space: pre-wrap;">{{ item.note || '—' }}</dd>

              @if (item.reviewComment) {
                <dt class="sr-text-muted">{{ isThai() ? 'ความเห็นอนุมัติ' : 'Review note' }}</dt>
                <dd style="margin: 0;">{{ item.reviewComment }}</dd>
              }
            </dl>

            @if (canApprove() && item.status === 'PENDING') {
              <div style="padding-top: 12px; border-top: 1px solid var(--border-subtle); display: flex; flex-direction: column; gap: 10px;">
                <label class="sr-field-label">{{ isThai() ? 'ความเห็นผู้อนุมัติ (ไม่บังคับ)' : 'Approval comment (optional)' }}</label>
                <input
                  class="sr-field-input"
                  type="text"
                  [(ngModel)]="reviewComment"
                  name="reviewComment"
                  [placeholder]="isThai() ? 'ระบุหมายเหตุการอนุมัติหรือเหตุผลที่ไม่อนุมัติ' : 'Optional note'"
                />
                <div class="sr-drawer-footer">
                  <button
                    type="button"
                    class="sr-btn sr-btn--secondary sr-btn--sm"
                    [disabled]="isReviewing()"
                    (click)="reviewClaim(item, false)"
                  >
                    {{ isThai() ? 'ไม่อนุมัติ' : 'Reject' }}
                  </button>
                  <button
                    type="button"
                    class="sr-btn sr-btn--primary sr-btn--sm"
                    [disabled]="isReviewing()"
                    (click)="reviewClaim(item, true)"
                  >
                    {{ isThai() ? 'อนุมัติคำขอ' : 'Approve' }}
                  </button>
                </div>
              </div>
            }
          </div>
        }
      </app-slide-over-drawer>
    </section>
  `,
})
export class CrmExpensesPageComponent implements OnInit {
  private readonly coreApi = inject(CoreApi);
  private readonly erpApi = inject(ErpApi);
  private readonly attachmentsApi = inject(AttachmentsApi);
  private readonly authStore = inject(AuthSessionStore);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly languageService = inject(LanguageService);

  protected readonly isThai = computed(() => this.languageService.language() === 'th');
  protected readonly canApprove = computed(() => this.authStore.hasPermission('core.approvals.manage'));

  protected readonly allItems = signal<ExpenseClaimDto[]>([]);
  protected readonly partners = signal<ErpBusinessPartnerDto[]>([]);
  protected readonly deals = signal<ErpDealLeadDto[]>([]);
  protected readonly statusFilter = signal('ALL');
  protected readonly categoryFilter = signal('ALL');
  protected readonly searchTerm = signal('');
  protected readonly isLoading = signal(false);
  protected readonly isSaving = signal(false);
  protected readonly isReviewing = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly formError = signal<string | null>(null);

  protected readonly createDrawerOpen = signal(false);
  protected readonly selectedClaim = signal<ExpenseClaimDto | null>(null);
  protected readonly receiptName = signal<string | null>(null);
  protected readonly receiptSize = signal<number | null>(null);
  protected readonly receiptFile = signal<File | null>(null);

  protected claimCategory = 'CLIENT_MEAL';
  protected claimTitle = '';
  protected claimDate = new Date().toISOString().slice(0, 10);
  protected claimAmount = 0;
  protected claimPartnerId = '';
  protected claimDealId = '';
  protected claimVenue = '';
  protected claimAttendees = '';
  protected claimNote = '';
  protected reviewComment = '';

  protected readonly tabs = computed<UnderlineTabItem[]>(() => [
    { id: 'ALL', label: this.isThai() ? 'ทั้งหมด' : 'All' },
    { id: 'PENDING', label: this.isThai() ? 'รออนุมัติ' : 'Pending' },
    { id: 'APPROVED', label: this.isThai() ? 'อนุมัติแล้ว' : 'Approved' },
    { id: 'REJECTED', label: this.isThai() ? 'ไม่อนุมัติ' : 'Rejected' },
    { id: 'REIMBURSED', label: this.isThai() ? 'โอนคืนแล้ว' : 'Reimbursed' },
  ]);

  protected readonly categoryOptions = computed<ComboOption[]>(() => [
    { value: 'CLIENT_MEAL', label: this.categoryLabel('CLIENT_MEAL') },
    { value: 'CLIENT_DRINK', label: this.categoryLabel('CLIENT_DRINK') },
    { value: 'TRAVEL', label: this.categoryLabel('TRAVEL') },
    { value: 'GIFT', label: this.categoryLabel('GIFT') },
    { value: 'EVENT', label: this.categoryLabel('EVENT') },
    { value: 'OTHER', label: this.categoryLabel('OTHER') },
  ]);

  protected readonly categoryFilterOptions = computed<ComboOption[]>(() => [
    { value: 'ALL', label: this.isThai() ? 'ทุกหมวดหมู่' : 'All categories' },
    ...this.categoryOptions(),
  ]);

  protected readonly partnerOptions = computed<ComboOption[]>(() => [
    { value: '', label: this.isThai() ? 'ไม่ระบุลูกค้า' : 'No customer' },
    ...this.partners().map((p) => ({ value: p.id, label: p.name })),
  ]);

  protected readonly dealOptions = computed<ComboOption[]>(() => {
    const pid = this.claimPartnerId;
    const list = pid ? this.deals().filter((d) => d.partnerId === pid || !d.partnerId) : this.deals();
    return [
      { value: '', label: this.isThai() ? 'ไม่ผูกดีล' : 'No deal' },
      ...list.map((d) => ({ value: d.id, label: `${d.dealCode} · ${d.title}` })),
    ];
  });

  protected readonly totalAmount = computed(() => this.allItems().reduce((sum, x) => sum + x.amount, 0));
  protected readonly pendingTotal = computed(() =>
    this.allItems().filter((x) => x.status === 'PENDING').reduce((sum, x) => sum + x.amount, 0),
  );
  protected readonly pendingCount = computed(() => this.allItems().filter((x) => x.status === 'PENDING').length);
  protected readonly approvedTotal = computed(() =>
    this.allItems()
      .filter((x) => x.status === 'APPROVED' || x.status === 'REIMBURSED')
      .reduce((sum, x) => sum + x.amount, 0),
  );
  protected readonly linkedDealsCount = computed(
    () => new Set(this.allItems().map((x) => x.dealId).filter((id): id is string => !!id)).size,
  );

  protected readonly filteredItems = computed(() => {
    const status = this.statusFilter();
    const cat = this.categoryFilter();
    const q = this.searchTerm().trim().toLowerCase();

    return this.allItems().filter((row) => {
      if (status !== 'ALL' && row.status !== status) return false;
      if (cat !== 'ALL' && row.category !== cat) return false;
      if (q) {
        const hay = `${row.claimNumber} ${row.title} ${row.venue ?? ''} ${row.partnerName ?? ''} ${row.dealCode ?? ''} ${row.employeeName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  });

  protected readonly fmtMoney = formatCurrencyThb;
  protected readonly fmtDate = formatDateShort;
  protected readonly toneOf = statusToneOf;
  protected readonly labelOf = statusLabelTh;

  ngOnInit(): void {
    const tabParam = this.route.snapshot.queryParamMap.get('tab');
    if (tabParam && ['ALL', 'PENDING', 'APPROVED', 'REJECTED', 'REIMBURSED'].includes(tabParam.toUpperCase())) {
      this.statusFilter.set(tabParam.toUpperCase());
    }
    this.load();
  }

  protected categoryLabel(cat: string): string {
    const entry = CATEGORY_LABELS[cat];
    if (!entry) return cat;
    return this.isThai() ? entry.th : entry.en;
  }

  protected load(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    forkJoin({
      expenses: this.coreApi.getExpenses('ALL', { crmOnly: true }),
      partners: this.erpApi.getPartners({ isCustomer: true }).pipe(catchError(() => of([]))),
      deals: this.erpApi.getDeals().pipe(catchError(() => of([]))),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ expenses, partners, deals }) => {
          this.allItems.set(expenses.items);
          this.partners.set(partners);
          this.deals.set(deals);
          this.isLoading.set(false);
        },
        error: (err) => {
          this.errorMessage.set(err?.error?.detail ?? err?.error?.title ?? (this.isThai() ? 'เกิดข้อผิดพลาดในการโหลดข้อมูล' : 'Unable to load claims'));
          this.isLoading.set(false);
        },
      });
  }

  protected onStatusTab(id: string): void {
    this.statusFilter.set(id);
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { tab: id === 'ALL' ? null : id.toLowerCase() },
      queryParamsHandling: 'merge',
    });
  }

  protected clearFilters(): void {
    this.searchTerm.set('');
    this.categoryFilter.set('ALL');
  }

  protected openCreateDrawer(): void {
    this.formError.set(null);
    this.createDrawerOpen.set(true);
  }

  protected openDetail(row: ExpenseClaimDto): void {
    this.reviewComment = '';
    this.selectedClaim.set(row);
  }

  protected onPartnerPicked(partnerId: string): void {
    this.claimPartnerId = partnerId;
    if (partnerId && this.claimDealId) {
      const stillValid = this.deals().some((d) => d.id === this.claimDealId && (!d.partnerId || d.partnerId === partnerId));
      if (!stillValid) this.claimDealId = '';
    }
  }

  protected onFilePicked(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    this.receiptFile.set(file);
    this.receiptName.set(file.name);
    this.receiptSize.set(file.size);
  }

  protected submit(): void {
    if (!this.claimTitle.trim() || this.claimAmount <= 0) {
      this.formError.set(this.isThai() ? 'กรุณากรอกหัวข้อรายการและจำนวนเงินที่มากกว่า 0' : 'Please enter a title and positive amount');
      return;
    }

    this.isSaving.set(true);
    this.formError.set(null);

    this.coreApi
      .createExpenseClaim({
        category: this.claimCategory,
        title: this.claimTitle.trim(),
        expenseDate: this.claimDate,
        amount: this.claimAmount,
        receiptFileName: this.receiptName(),
        receiptSizeBytes: this.receiptSize(),
        note: this.claimNote.trim() || null,
        partnerId: this.claimPartnerId || null,
        dealId: this.claimDealId || null,
        venue: this.claimVenue.trim() || null,
        attendees: this.claimAttendees.trim() || null,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (created) => {
          const file = this.receiptFile();
          const finalize = () => {
            this.isSaving.set(false);
            this.createDrawerOpen.set(false);
            this.resetForm();
            this.load();
          };
          if (file) {
            this.attachmentsApi
              .upload({
                entityType: 'EXPENSE_CLAIM',
                entityId: created.id,
                docKind: 'RECEIPT',
                purposeNote: this.claimNote.trim() || this.claimTitle.trim(),
                file,
              })
              .pipe(takeUntilDestroyed(this.destroyRef))
              .subscribe({ next: () => finalize(), error: () => finalize() });
          } else {
            finalize();
          }
        },
        error: (err) => {
          this.formError.set(err?.error?.detail ?? err?.error?.title ?? (this.isThai() ? 'บันทึกคำขอไม่สำเร็จ' : 'Failed to submit claim'));
          this.isSaving.set(false);
        },
      });
  }

  protected reviewClaim(item: ExpenseClaimDto, approve: boolean): void {
    this.isReviewing.set(true);
    this.coreApi
      .processApproval(item.id, {
        itemType: 'EXPENSE',
        approve,
        comment: this.reviewComment.trim() || undefined,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.isReviewing.set(false);
          this.selectedClaim.set(null);
          this.load();
        },
        error: (err) => {
          this.isReviewing.set(false);
          this.errorMessage.set(err?.error?.detail ?? (this.isThai() ? 'อนุมัติคำขอไม่สำเร็จ' : 'Failed to review claim'));
        },
      });
  }

  private resetForm(): void {
    this.claimCategory = 'CLIENT_MEAL';
    this.claimTitle = '';
    this.claimDate = new Date().toISOString().slice(0, 10);
    this.claimAmount = 0;
    this.claimPartnerId = '';
    this.claimDealId = '';
    this.claimVenue = '';
    this.claimAttendees = '';
    this.claimNote = '';
    this.receiptName.set(null);
    this.receiptSize.set(null);
    this.receiptFile.set(null);
  }
}
