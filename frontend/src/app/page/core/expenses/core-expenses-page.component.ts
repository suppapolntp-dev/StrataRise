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
import { RouterLink, ActivatedRoute, Router } from '@angular/router';
import { AttachmentsApi } from '../../../api/attachments.api';
import { CoreApi } from '../../../api/core.api';
import { CoreBenefitsPageComponent } from '../benefits/core-benefits-page.component';
import { SlideOverDrawerComponent } from '../../../component/drawer/slide-over-drawer.component';
import { EmptyStateComponent } from '../../../component/empty-state/empty-state.component';
import { KpiCardComponent } from '../../../component/kpi-card/kpi-card.component';
import { ComboOption, SelectDropdownComponent } from '../../../component/select-dropdown/select-dropdown.component';
import { StatusIndicatorComponent } from '../../../component/status-indicator/status-indicator.component';
import { UnderlineTabItem, UnderlineTabsComponent } from '../../../component/underline-tabs/underline-tabs.component';
import { LanguageService } from '../../../core/i18n/language.service';
import { formatCurrencyThb, formatDateShort, statusLabelTh, statusToneOf } from '../../../core/utils/core-format';
import { ExpensesOverviewDto } from '../../../types/core/core.types';

@Component({
  selector: 'app-core-expenses-page',
  imports: [FormsModule, RouterLink, KpiCardComponent, UnderlineTabsComponent, StatusIndicatorComponent, EmptyStateComponent, SlideOverDrawerComponent, SelectDropdownComponent, CoreBenefitsPageComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="sr-page">
      <header class="sr-page-header">
        <div class="sr-page-heading">
          <h1 class="sr-page-title">{{ isThai() ? 'สวัสดิการและเบิกค่าใช้จ่าย' : 'Welfare & Expense Claims' }}</h1>
          <p class="sr-page-subtitle">
            {{ isThai() ? 'เช็กโควตาค่ารักษาพยาบาล แนบใบเสร็จ และติดตามสถานะการโอนคืน' : 'Track medical welfare quota, upload receipts, and follow reimbursements' }}
          </p>
        </div>
        <div class="sr-header-actions">
          <a class="sr-btn sr-btn--secondary sr-btn--sm" routerLink="/core/vault">
            {{ isThai() ? 'เอกสารสำคัญ Vault' : 'Document Vault' }}
          </a>
          <button type="button" class="sr-btn sr-btn--primary sr-btn--sm" (click)="drawerOpen.set(true)">
            {{ isThai() ? 'ยื่นเบิกค่าใช้จ่าย' : 'New Expense Claim' }}
          </button>
        </div>
      </header>

      @if (errorMessage()) {
        <div class="sr-error-banner" role="alert">
          <app-status-indicator tone="danger" [label]="isThai() ? 'โหลดข้อมูลเบิกจ่ายไม่สำเร็จ' : 'Failed to load expenses'" />
          <p class="sr-error-banner__detail">{{ errorMessage() }}</p>
          <div>
            <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="load()">
              {{ isThai() ? 'ลองใหม่อีกครั้ง' : 'Retry' }}
            </button>
          </div>
        </div>
      } @else {
        @if (overview(); as o) {
          <div class="sr-kpi-band sr-kpi-band--4">
            <app-kpi-card
              [label]="isThai() ? 'สวัสดิการที่เปิดใช้งาน' : 'Active benefits'"
              [value]="benefitsCount() + (isThai() ? ' รายการ' : '')"
              [meta]="isThai() ? 'ครอบคลุม ' + benefitCategoriesCount() + ' หมวดหมู่' : 'Across ' + benefitCategoriesCount() + ' categories'"
            />
            <app-kpi-card
              [label]="isThai() ? 'โควตาค่ารักษาคงเหลือ' : 'Medical quota left'"
              [value]="'฿' + fmtMoney(o.medicalRemaining)"
              [meta]="(isThai() ? 'ใช้ไปแล้ว ฿' : 'Used ฿') + fmtMoney(o.medicalUsed) + ' / ฿' + fmtMoney(o.medicalLimit)"
            />
            <app-kpi-card
              [label]="isThai() ? 'ยอดรออนุมัติ' : 'Pending claims'"
              [value]="'฿' + fmtMoney(o.pendingTotal)"
              [meta]="isThai() ? 'รอหัวหน้างานและฝ่ายบัญชีตรวจ' : 'Awaiting approval'"
            />
            <app-kpi-card
              [label]="isThai() ? 'อนุมัติแล้ว / โอนคืนแล้ว' : 'Approved & reimbursed'"
              [value]="'฿' + fmtMoney(o.approvedTotal)"
              [meta]="isThai() ? 'รวม ' + o.items.length + ' คำขอเบิกจ่าย' : o.items.length + ' total claims'"
            />
          </div>
        }

        <app-underline-tabs [tabs]="tabs()" [activeId]="statusFilter()" (tabSelect)="onFilter($event)" />

        @if (statusFilter() === 'BENEFITS') {
          <app-core-benefits-page [embedded]="true" />
        } @else {
        <div class="sr-table-panel">
          @if (isLoading() && !overview()) {
            <div style="padding: 16px; display: flex; flex-direction: column; gap: 8px;">
              <div class="skeleton-block skeleton-row"></div>
              <div class="skeleton-block skeleton-row"></div>
            </div>
          } @else if (!overview()?.items?.length) {
            <app-empty-state
              [title]="isThai() ? 'ยังไม่มีรายการเบิกจ่าย' : 'No expense claims found'"
              [actionLabel]="isThai() ? 'ยื่นเบิกค่าใช้จ่ายใหม่' : 'New Claim'"
              (action)="drawerOpen.set(true)"
            />
          } @else {
            <div class="sr-table-scroll">
              <table class="sr-table">
                <thead>
                  <tr>
                    <th>{{ isThai() ? 'เลขที่' : 'No.' }}</th>
                    <th>{{ isThai() ? 'รายการเบิก' : 'Title' }}</th>
                    <th>{{ isThai() ? 'หมวด' : 'Category' }}</th>
                    <th>{{ isThai() ? 'ใบเสร็จแนบ' : 'Receipt' }}</th>
                    <th class="col-numeric">{{ isThai() ? 'วันที่' : 'Date' }}</th>
                    <th class="col-numeric">{{ isThai() ? 'จำนวนเงิน (฿)' : 'Amount (THB)' }}</th>
                    <th>{{ isThai() ? 'สถานะ' : 'Status' }}</th>
                  </tr>
                </thead>
                <tbody>
                  @for (row of overview()!.items; track row.id) {
                    <tr>
                      <td><span class="sr-mono-id">{{ row.claimNumber }}</span></td>
                      <td>
                        <div style="font-weight: 500;">{{ row.title }}</div>
                        @if (row.note) { <div class="sr-text-muted" style="font-size: 0.75rem;">{{ row.note }}</div> }
                      </td>
                      <td>{{ row.category }}</td>
                      <td><span class="sr-mono-id">{{ row.receiptFileName ?? '—' }}</span></td>
                      <td class="col-numeric">{{ fmtDate(row.expenseDate) }}</td>
                      <td class="col-numeric">{{ fmtMoney(row.amount) }}</td>
                      <td><app-status-indicator [tone]="toneOf(row.status)" [label]="labelOf(row.status)" /></td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </div>
        }
      }

      <app-slide-over-drawer
        [open]="drawerOpen()"
        [title]="isThai() ? 'ยื่นเบิกค่าใช้จ่าย / สวัสดิการ' : 'Submit Expense Claim'"
        (close)="drawerOpen.set(false)"
      >
        <form class="sr-form-stack" (ngSubmit)="submit()">
          <div class="sr-form-grid-2">
            <div>
              <label class="sr-field-label">{{ isThai() ? 'หมวดหมู่' : 'Category' }}</label>
              <app-select-dropdown
                [options]="categoryOptions()"
                [value]="claimCategory"
                (valueChange)="claimCategory = $event"
                [ariaLabel]="isThai() ? 'หมวดหมู่' : 'Category'"
              />
            </div>
            <div>
              <label class="sr-field-label">{{ isThai() ? 'วันที่ใบเสร็จ' : 'Expense date' }}</label>
              <input class="sr-field-input" type="date" [(ngModel)]="claimDate" name="claimDate" required />
            </div>
          </div>
          <div>
            <label class="sr-field-label">{{ isThai() ? 'รายการเบิกจ่าย' : 'Title' }}</label>
            <input class="sr-field-input" type="text" [(ngModel)]="claimTitle" name="claimTitle" required />
          </div>
          <div>
            <label class="sr-field-label">{{ isThai() ? 'จำนวนเงิน (บาท)' : 'Amount (THB)' }}</label>
            <input class="sr-field-input tabular-nums" type="number" min="1" step="0.01" [(ngModel)]="claimAmount" name="claimAmount" required />
          </div>
          <div>
            <label class="sr-field-label">{{ isThai() ? 'แนบไฟล์ใบเสร็จ (PDF / PNG / JPG)' : 'Attach receipt' }}</label>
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
            <label class="sr-field-label">{{ isThai() ? 'หมายเหตุเพิ่มเติม' : 'Note' }}</label>
            <textarea class="sr-field-textarea" [(ngModel)]="claimNote" name="claimNote"></textarea>
          </div>
          <div class="sr-drawer-footer">
            <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="drawerOpen.set(false)">
              {{ isThai() ? 'ยกเลิก' : 'Cancel' }}
            </button>
            <button type="submit" class="sr-btn sr-btn--primary sr-btn--sm" [disabled]="isSaving()">
              {{ isSaving() ? (isThai() ? 'กำลังส่ง...' : 'Submitting...') : (isThai() ? 'ส่งคำขอเบิก' : 'Submit Claim') }}
            </button>
          </div>
        </form>
      </app-slide-over-drawer>
    </section>
  `,
})
export class CoreExpensesPageComponent implements OnInit {
  private readonly coreApi = inject(CoreApi);
  private readonly attachmentsApi = inject(AttachmentsApi);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly languageService = inject(LanguageService);

  protected readonly isThai = computed(() => this.languageService.language() === 'th');

  protected readonly categoryOptions = computed<ComboOption[]>(() => [
    { value: 'MEDICAL', label: this.isThai() ? 'ค่ารักษาพยาบาล' : 'Medical' },
    { value: 'TRAVEL', label: this.isThai() ? 'ค่าเดินทาง' : 'Travel' },
    { value: 'MEAL', label: this.isThai() ? 'ค่าอาหารรับรอง' : 'Meal' },
    { value: 'TRAINING', label: this.isThai() ? 'ค่าอบรมพัฒนา' : 'Training' },
    { value: 'EQUIPMENT', label: this.isThai() ? 'อุปกรณ์ทำงาน' : 'Equipment' },
  ]);
  protected readonly overview = signal<ExpensesOverviewDto | null>(null);
  protected readonly benefitsCount = signal(0);
  protected readonly benefitCategoriesCount = signal(0);
  protected readonly statusFilter = signal('ALL');
  protected readonly isLoading = signal(false);
  protected readonly isSaving = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly drawerOpen = signal(false);
  protected readonly receiptName = signal<string | null>(null);
  protected readonly receiptSize = signal<number | null>(null);
  protected readonly receiptFile = signal<File | null>(null);

  protected claimCategory = 'MEDICAL';
  protected claimTitle = '';
  protected claimDate = new Date().toISOString().slice(0, 10);
  protected claimAmount = 0;
  protected claimNote = '';

  protected readonly tabs = computed<UnderlineTabItem[]>(() => [
    { id: 'ALL', label: this.isThai() ? 'ทั้งหมด' : 'All' },
    { id: 'PENDING', label: this.isThai() ? 'รออนุมัติ' : 'Pending' },
    { id: 'APPROVED', label: this.isThai() ? 'อนุมัติแล้ว' : 'Approved' },
    { id: 'REIMBURSED', label: this.isThai() ? 'โอนคืนแล้ว' : 'Reimbursed' },
    { id: 'BENEFITS', label: this.isThai() ? 'สวัสดิการบริษัท' : 'Company Benefits' },
  ]);

  protected readonly fmtMoney = formatCurrencyThb;
  protected readonly fmtDate = formatDateShort;
  protected readonly toneOf = statusToneOf;
  protected readonly labelOf = statusLabelTh;

  ngOnInit(): void {
    const tabParam = this.route.snapshot.queryParamMap.get('tab');
    if (tabParam === 'benefits') {
      this.statusFilter.set('BENEFITS');
    }
    this.load();
  }

  protected onFilter(tabId: string): void {
    this.statusFilter.set(tabId);
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { tab: tabId === 'BENEFITS' ? 'benefits' : null },
      queryParamsHandling: 'merge',
    });
    if (tabId !== 'BENEFITS') {
      this.load();
    }
  }

  protected onFilePicked(event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;
    this.receiptFile.set(file);
    this.receiptName.set(file.name);
    this.receiptSize.set(file.size);
  }

  protected load(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);
    const queryStatus = this.statusFilter() === 'BENEFITS' ? 'ALL' : this.statusFilter();
    this.coreApi.getBenefits().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (list) => {
        this.benefitsCount.set(list.length);
        this.benefitCategoriesCount.set(new Set(list.map((b) => b.category)).size);
      },
      error: () => {
        this.benefitsCount.set(0);
        this.benefitCategoriesCount.set(0);
      },
    });
    this.coreApi.getExpenses(queryStatus).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (res) => { this.overview.set(res); this.isLoading.set(false); },
      error: (err) => {
        this.errorMessage.set(err?.error?.detail ?? err?.error?.title ?? 'Failed to load expenses');
        this.isLoading.set(false);
      },
    });
  }

  protected submit(): void {
    if (!this.claimTitle.trim() || this.claimAmount <= 0) return;
    this.isSaving.set(true);
    this.coreApi.createExpenseClaim({
      category: this.claimCategory,
      title: this.claimTitle.trim(),
      expenseDate: this.claimDate,
      amount: Number(this.claimAmount),
      receiptFileName: this.receiptName(),
      receiptSizeBytes: this.receiptSize(),
      note: this.claimNote.trim() || null,
    }).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (created) => {
        const pickedFile = this.receiptFile();
        const resetAndReload = () => {
          this.isSaving.set(false);
          this.drawerOpen.set(false);
          this.claimTitle = '';
          this.claimAmount = 0;
          this.claimNote = '';
          this.receiptFile.set(null);
          this.receiptName.set(null);
          this.receiptSize.set(null);
          this.load();
        };

        if (pickedFile && created?.id) {
          this.attachmentsApi
            .upload({
              entityType: 'EXPENSE_CLAIM',
              entityId: created.id,
              docKind: 'RECEIPT',
              purposeNote: this.claimNote.trim() || this.claimTitle.trim(),
              file: pickedFile,
            })
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe({
              next: resetAndReload,
              error: (err) => {
                this.errorMessage.set(err?.error?.detail ?? 'Expense saved, but receipt upload failed');
                resetAndReload();
              },
            });
          return;
        }

        resetAndReload();
      },
      error: (err) => { this.isSaving.set(false); this.errorMessage.set(err?.error?.detail ?? 'Submit failed'); },
    });
  }
}
