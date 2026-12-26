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
import { ErpApi } from '../../../api/erp.api';
import { SlideOverDrawerComponent } from '../../../component/drawer/slide-over-drawer.component';
import { EmptyStateComponent } from '../../../component/empty-state/empty-state.component';
import { ModalDialogComponent } from '../../../component/modal-dialog/modal-dialog.component';
import { ComboOption, SelectDropdownComponent } from '../../../component/select-dropdown/select-dropdown.component';
import { StatusIndicatorComponent } from '../../../component/status-indicator/status-indicator.component';
import { UnderlineTabItem, UnderlineTabsComponent } from '../../../component/underline-tabs/underline-tabs.component';
import { LanguageService } from '../../../core/i18n/language.service';
import { formatCurrencyThb, formatDateShort, statusToneOf } from '../../../core/utils/core-format';
import { ErpBusinessPartnerDto, ErpDealLeadDto } from '../../../types/erp/erp.types';

const STAGES = ['LEAD', 'QUALIFIED', 'PROPOSAL', 'NEGOTIATION', 'WON', 'LOST'] as const;
const LOSS_REASONS = ['PRICE', 'COMPETITOR', 'TIMING', 'NO_DECISION', 'MISSING_FEATURE', 'OTHER'] as const;

@Component({
  selector: 'app-sales-pipeline-page',
  imports: [FormsModule, RouterLink, StatusIndicatorComponent, EmptyStateComponent, SlideOverDrawerComponent, ModalDialogComponent, SelectDropdownComponent, UnderlineTabsComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="sr-page">
      <header class="sr-page-header">
        <div class="sr-page-heading">
          <h1 class="sr-page-title">{{ isThai() ? 'Pipeline การขาย & Leads' : 'Sales Pipeline & Leads' }}</h1>
          <p class="sr-page-subtitle">{{ isThai() ? 'จัดการดีลและลีดแบบตารางหรือ Board พร้อมมูลค่าคาดการณ์และคะแนนสุขภาพลูกค้า' : 'Track deals and leads in table or board view with expected value and health score' }}</p>
        </div>
        <div class="sr-header-actions">
          <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" [disabled]="filtered().length === 0" (click)="exportCsv()">{{ isThai() ? 'ส่งออก CSV' : 'Export CSV' }}</button>
          <button type="button" class="sr-btn sr-btn--primary sr-btn--sm" (click)="openCreate()">{{ isThai() ? 'เพิ่มดีลใหม่' : 'New Deal' }}</button>
        </div>
      </header>

      <div class="sr-kpi-band">
        <article class="sr-kpi-card"><div class="sr-kpi-card__body"><span class="sr-kpi-card__label">{{ isThai() ? 'มูลค่า Pipeline รวม' : 'Total Pipeline' }}</span><span class="sr-kpi-card__value">฿{{ fmtMoney(totalPipeline()) }}</span><span class="sr-kpi-card__meta">{{ deals().length }} {{ isThai() ? 'ดีล' : 'deals' }}</span></div></article>
        <article class="sr-kpi-card"><div class="sr-kpi-card__body"><span class="sr-kpi-card__label">{{ isThai() ? 'ปิดการขายได้ (WON)' : 'Won Value' }}</span><span class="sr-kpi-card__value">฿{{ fmtMoney(wonValue()) }}</span><span class="sr-kpi-card__meta">{{ wonCount() }} {{ isThai() ? 'ดีล' : 'deals' }}</span></div></article>
        <article class="sr-kpi-card"><div class="sr-kpi-card__body"><span class="sr-kpi-card__label">{{ isThai() ? 'ดีลความเสี่ยง (Health < 50)' : 'At-Risk Deals' }}</span><span class="sr-kpi-card__value">{{ atRiskCount() }}</span><span class="sr-kpi-card__meta">{{ isThai() ? 'ต้องติดตามด่วน' : 'needs follow-up' }}</span></div></article>
      </div>

      <div class="sr-toolbar">
        <input type="search" class="sr-toolbar__search" [ngModel]="searchQuery()" (ngModelChange)="onSearch($event)" [placeholder]="isThai() ? 'ค้นหารหัสดีล ชื่อลูกค้า หรือผู้ดูแล...' : 'Search deal code, customer, owner...'" />
        <div class="sr-toolbar__actions">
          <button type="button" class="sr-btn sr-btn--sm" [class.sr-btn--primary]="viewMode() === 'table'" [class.sr-btn--secondary]="viewMode() !== 'table'" (click)="setView('table')">{{ isThai() ? 'ตาราง' : 'Table' }}</button>
          <button type="button" class="sr-btn sr-btn--sm" [class.sr-btn--primary]="viewMode() === 'board'" [class.sr-btn--secondary]="viewMode() !== 'board'" (click)="setView('board')">Board</button>
          @if (searchQuery() || filterStage() !== 'ALL') {
            <button type="button" class="sr-link-btn" (click)="clearFilters()">{{ isThai() ? 'ล้างตัวกรอง' : 'Clear' }}</button>
          }
        </div>
      </div>

      <app-underline-tabs [tabs]="stageTabs()" [activeId]="filterStage()" (tabSelect)="setStage($event)" />

      @if (toastMessage()) { <div class="sr-toast-inline" role="status">{{ toastMessage() }}</div> }

      @if (loading()) {
        <div class="sr-table-panel"><div class="sr-skeleton-stack"><div class="sr-skeleton-row"></div><div class="sr-skeleton-row"></div><div class="sr-skeleton-row"></div></div></div>
      } @else if (errorMessage()) {
        <div class="sr-error-banner" role="alert"><app-status-indicator tone="danger" [label]="isThai() ? 'โหลดข้อมูลไม่สำเร็จ' : 'Failed to load pipeline'" /><p class="sr-error-banner__detail">{{ errorMessage() }}</p><div><button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="load()">{{ isThai() ? 'ลองใหม่' : 'Retry' }}</button></div></div>
      } @else if (filtered().length === 0) {
        <div class="sr-table-panel"><app-empty-state [title]="isThai() ? 'ไม่พบดีลตามเงื่อนไข' : 'No deals found'" [actionLabel]="isThai() ? 'เพิ่มดีลใหม่' : 'New Deal'" (action)="openCreate()" /></div>
      } @else if (viewMode() === 'board') {
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: var(--space-3);">
          @for (st of stages; track st) {
            <section
              class="sr-table-panel"
              style="padding: var(--space-3); transition: border-color 120ms ease;"
              [style.borderColor]="dragOverStage() === st ? 'var(--border-strong)' : null"
              (dragover)="onDragOver($event, st)"
              (dragleave)="onDragLeave(st)"
              (drop)="onDrop($event, st)"
            >
              <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: var(--space-2);">
                <app-status-indicator [tone]="toneOf(st)" [label]="st + ' (' + stageCount(st) + ')'" />
                <span class="sr-mono-id tabular-nums">฿{{ fmtMoney(stageTotal(st)) }}</span>
              </div>
              <div style="display: flex; flex-direction: column; gap: var(--space-2); min-height: 60px;">
                @for (d of dealsInStage(st); track d.id) {
                  <article
                    draggable="true"
                    (dragstart)="onDragStart(d)"
                    (dragend)="onDragEnd()"
                    style="border: 1px solid var(--border-subtle); border-radius: var(--radius-md); padding: var(--space-2) var(--space-3); cursor: grab; background: var(--bg-surface);"
                  >
                    <a class="sr-link-btn sr-cell-strong" [routerLink]="['/crm/pipeline', d.id]">{{ d.title }}</a>
                    <div class="sr-cell-sub">{{ d.customerName }}</div>
                    <div style="display: flex; justify-content: space-between; margin-top: var(--space-2); align-items: center;">
                      <span class="sr-mono-id tabular-nums">฿{{ fmtMoney(d.expectedValue) }}</span>
                      <button type="button" class="sr-link-btn" (click)="openEdit(d)">{{ isThai() ? 'แก้ไข' : 'Edit' }}</button>
                    </div>
                  </article>
                } @empty { <p class="sr-cell-sub">{{ isThai() ? 'ลากดีลมาวางที่นี่' : 'Drop deals here' }}</p> }
              </div>
            </section>
          }
        </div>
      } @else {
        <div class="sr-table-panel">
          <div class="sr-table-scroll">
            <table class="sr-table">
              <thead>
                <tr>
                  <th>{{ isThai() ? 'รหัส' : 'Code' }}</th>
                  <th>{{ isThai() ? 'ดีล / ลูกค้า' : 'Deal / Customer' }}</th>
                  <th>{{ isThai() ? 'ผู้ดูแล' : 'Owner' }}</th>
                  <th class="col-numeric">{{ isThai() ? 'มูลค่า' : 'Value' }}</th>
                  <th class="col-numeric">{{ isThai() ? 'สุขภาพ' : 'Health' }}</th>
                  <th class="col-numeric">{{ isThai() ? 'วันปิด' : 'Close Date' }}</th>
                  <th>{{ isThai() ? 'ขั้นตอน' : 'Stage' }}</th>
                  <th class="col-numeric">{{ isThai() ? 'จัดการ' : 'Actions' }}</th>
                </tr>
              </thead>
              <tbody>
                @for (d of paged(); track d.id) {
                  <tr>
                    <td class="sr-mono-id"><a class="sr-link-btn" [routerLink]="['/crm/pipeline', d.id]">{{ d.dealCode }}</a></td>
                    <td><div class="sr-cell-strong">{{ d.title }}</div><div class="sr-cell-sub">{{ d.customerName }}</div></td>
                    <td>{{ d.ownerName }}</td>
                    <td class="col-numeric">฿{{ fmtMoney(d.expectedValue) }}</td>
                    <td class="col-numeric">{{ d.healthScore }}%</td>
                    <td class="col-numeric">{{ fmtDate(d.expectedCloseDate) }}</td>
                    <td>
                      <app-select-dropdown style="min-width: 140px;" size="sm" [options]="stageOptions()" [value]="d.stage" (valueChange)="changeStage(d, $event)" ariaLabel="Deal Stage" />
                    </td>
                    <td class="col-numeric">
                      <div class="sr-row-actions">
                        <button type="button" class="sr-link-btn" (click)="openEdit(d)">{{ isThai() ? 'แก้ไข' : 'Edit' }}</button>
                        <button type="button" class="sr-link-btn sr-link-btn--danger" (click)="promptDelete(d)">{{ isThai() ? 'ลบ' : 'Delete' }}</button>
                      </div>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
          <div class="sr-pagination">
            <span class="sr-pagination__info">{{ isThai() ? 'หน้า' : 'Page' }} {{ page() }} / {{ totalPages() }} · {{ filtered().length }} {{ isThai() ? 'ดีล' : 'deals' }}</span>
            <div class="sr-pagination__controls">
              <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" [disabled]="page() <= 1" (click)="setPage(page() - 1)">{{ isThai() ? 'ก่อนหน้า' : 'Prev' }}</button>
              <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" [disabled]="page() >= totalPages()" (click)="setPage(page() + 1)">{{ isThai() ? 'ถัดไป' : 'Next' }}</button>
            </div>
          </div>
        </div>
      }

      <app-slide-over-drawer [open]="detailItem() !== null" [title]="isThai() ? 'รายละเอียดดีล' : 'Deal Inspector'" (close)="detailItem.set(null)">
        @if (detailItem(); as d) {
          <div class="sr-form-stack">
            <div class="sr-detail-grid">
              <div><span class="sr-detail-label">{{ isThai() ? 'รหัสดีล' : 'Deal Code' }}</span><div class="sr-detail-val sr-mono-id">{{ d.dealCode }}</div></div>
              <div><span class="sr-detail-label">{{ isThai() ? 'ขั้นตอน' : 'Stage' }}</span><app-status-indicator [tone]="toneOf(d.stage)" [label]="d.stage" /></div>
              <div><span class="sr-detail-label">{{ isThai() ? 'ลูกค้า' : 'Customer' }}</span><div class="sr-detail-val">{{ d.customerName }}</div></div>
              <div><span class="sr-detail-label">{{ isThai() ? 'ผู้ดูแล' : 'Owner' }}</span><div class="sr-detail-val">{{ d.ownerName }}</div></div>
              <div><span class="sr-detail-label">{{ isThai() ? 'มูลค่าคาดการณ์' : 'Expected Value' }}</span><div class="sr-detail-val">฿{{ fmtMoney(d.expectedValue) }}</div></div>
              <div><span class="sr-detail-label">{{ isThai() ? 'คะแนนสุขภาพ' : 'Health Score' }}</span><div class="sr-detail-val">{{ d.healthScore }} / 100</div></div>
              <div><span class="sr-detail-label">{{ isThai() ? 'วันคาดปิดดีล' : 'Expected Close' }}</span><div class="sr-detail-val">{{ fmtDate(d.expectedCloseDate) }}</div></div>
            </div>
            <div class="sr-form-actions">
              <a class="sr-btn sr-btn--secondary sr-btn--sm" [routerLink]="['/crm/pipeline', d.id]" (click)="detailItem.set(null)">{{ isThai() ? 'ไทม์ไลน์ & รายละเอียด' : 'Timeline & Detail' }}</a>
              <button type="button" class="sr-btn sr-btn--primary sr-btn--sm" (click)="convertToQuote(d)">{{ isThai() ? 'สร้างใบเสนอราคา' : 'Convert to Quote' }}</button>
              <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="openEdit(d); detailItem.set(null)">{{ isThai() ? 'แก้ไข' : 'Edit' }}</button>
              <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm sr-link-btn--danger" (click)="promptDelete(d); detailItem.set(null)">{{ isThai() ? 'ลบดีล' : 'Delete' }}</button>
            </div>
          </div>
        }
      </app-slide-over-drawer>

      <app-slide-over-drawer [open]="drawerOpen()" [title]="editingItem() ? (isThai() ? 'แก้ไขดีล' : 'Edit Deal') : (isThai() ? 'เพิ่มดีลใหม่' : 'New Deal')" (close)="drawerOpen.set(false)">
        <form class="sr-form-stack" (ngSubmit)="save()">
          @if (!editingItem()) {
            <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'รหัสดีล' : 'Deal Code' }}</label><input class="sr-field-input" [(ngModel)]="form.dealCode" name="dealCode" required placeholder="DL-2026-03" /></div>
          }
          <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'ชื่อดีล' : 'Title' }}</label><input class="sr-field-input" [(ngModel)]="form.title" name="title" required /></div>
          <div class="sr-form-grid-2">
            <div class="sr-field">
              <label class="sr-field-label">{{ isThai() ? 'เลือกลูกค้าจากทะเบียน' : 'Customer Account' }}</label>
              <app-select-dropdown [options]="customerOptions()" [value]="form.partnerId || 'CUSTOM'" (valueChange)="onCustomerPick($event)" ariaLabel="Customer" />
            </div>
            <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'ชื่อลูกค้า' : 'Customer Name' }}</label><input class="sr-field-input" [(ngModel)]="form.customerName" name="customerName" required /></div>
          </div>
          <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'ผู้ดูแล' : 'Owner' }}</label><input class="sr-field-input" [(ngModel)]="form.ownerName" name="ownerName" required /></div>
          <div class="sr-form-grid-2">
            <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'ขั้นตอน' : 'Stage' }}</label><app-select-dropdown [options]="stageOptions()" [value]="form.stage" (valueChange)="form.stage = $event" ariaLabel="Stage" /></div>
            <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'มูลค่า (บาท)' : 'Value (THB)' }}</label><input class="sr-field-input" type="number" [(ngModel)]="form.expectedValue" name="expectedValue" required /></div>
          </div>
          <div class="sr-form-grid-2">
            <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'คะแนนสุขภาพ (0-100)' : 'Health (0-100)' }}</label><input class="sr-field-input" type="number" min="0" max="100" [(ngModel)]="form.healthScore" name="healthScore" /></div>
            <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'วันคาดปิดดีล' : 'Close Date' }}</label><input class="sr-field-input" type="date" [(ngModel)]="form.expectedCloseDate" name="expectedCloseDate" required /></div>
          </div>
          <div class="sr-form-actions">
            <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="drawerOpen.set(false)">{{ isThai() ? 'ยกเลิก' : 'Cancel' }}</button>
            <button type="submit" class="sr-btn sr-btn--primary sr-btn--sm" [disabled]="saving()">{{ isThai() ? 'บันทึกดีล' : 'Save Deal' }}</button>
          </div>
        </form>
      </app-slide-over-drawer>

      <app-modal-dialog [open]="deleteTarget() !== null" [title]="isThai() ? 'ยืนยันการลบดีล' : 'Confirm Delete Deal'" (close)="deleteTarget.set(null)">
        @if (deleteTarget(); as t) {
          <div class="sr-form-stack">
            <p class="sr-page-subtitle">{{ isThai() ? 'พิมพ์รหัสดีล "' + t.dealCode + '" เพื่อยืนยัน' : 'Type "' + t.dealCode + '" to confirm deletion.' }}</p>
            <input class="sr-field-input" [(ngModel)]="deleteConfirmText" [placeholder]="t.dealCode" />
            <div class="sr-form-actions">
              <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="deleteTarget.set(null)">{{ isThai() ? 'ยกเลิก' : 'Cancel' }}</button>
              <button type="button" class="sr-btn sr-btn--primary sr-btn--sm" [disabled]="deleteConfirmText.trim().toUpperCase() !== t.dealCode || saving()" (click)="confirmDelete()">{{ isThai() ? 'ยืนยันลบ' : 'Delete' }}</button>
            </div>
          </div>
        }
      </app-modal-dialog>

      <app-modal-dialog [open]="lossTarget() !== null" [title]="isThai() ? 'ระบุเหตุผลที่แพ้ดีล (Closed Lost)' : 'Loss Reason Required'" (close)="lossTarget.set(null)">
        <div class="sr-form-stack">
          <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'สาเหตุหลัก' : 'Reason' }}</label><app-select-dropdown [options]="lossReasonOptions" [value]="lossReason" (valueChange)="lossReason = $event" ariaLabel="Loss Reason" /></div>
          <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'บันทึกเพิ่มเติม' : 'Notes' }}</label><textarea class="sr-field-textarea" rows="3" [(ngModel)]="lossNote" name="lossNote"></textarea></div>
          <div class="sr-form-actions">
            <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="lossTarget.set(null)">{{ isThai() ? 'ยกเลิก' : 'Cancel' }}</button>
            <button type="button" class="sr-btn sr-btn--primary sr-btn--sm" (click)="confirmLost()">{{ isThai() ? 'ยืนยันแพ้ดีล' : 'Confirm Lost' }}</button>
          </div>
        </div>
      </app-modal-dialog>
    </section>
  `,
})
export class SalesPipelinePageComponent implements OnInit {
  private readonly erp = inject(ErpApi);
  private readonly language = inject(LanguageService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly stages = STAGES;
  protected readonly isThai = computed(() => this.language.language() === 'th');

  protected readonly stageOptions = computed<ComboOption[]>(() =>
    this.stages.map((st) => ({ value: st, label: st })),
  );
  protected readonly stageTabs = computed<UnderlineTabItem[]>(() => [
    { id: 'ALL', label: this.isThai() ? 'ทั้งหมด' : 'All', count: this.deals().length },
    ...this.stages.map((st) => ({ id: st, label: st, count: this.stageCount(st) })),
  ]);
  protected readonly lossReasonOptions: ComboOption[] = LOSS_REASONS.map((r) => ({ value: r, label: r }));
  protected readonly customers = signal<ErpBusinessPartnerDto[]>([]);
  protected readonly customerOptions = computed<ComboOption[]>(() => [
    { value: 'CUSTOM', label: this.isThai() ? '— ระบุชื่อเอง —' : '— Manual Name —' },
    ...this.customers().map((c) => ({ value: c.id, label: `${c.partnerCode} · ${c.name}` })),
  ]);
  protected readonly draggedDeal = signal<ErpDealLeadDto | null>(null);
  protected readonly dragOverStage = signal<string | null>(null);
  protected readonly lossTarget = signal<ErpDealLeadDto | null>(null);
  protected lossReason = 'PRICE';
  protected lossNote = '';
  protected readonly viewMode = signal<'table' | 'board'>('table');
  protected readonly loading = signal(false);
  protected readonly saving = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly toastMessage = signal<string | null>(null);
  protected readonly deals = signal<ErpDealLeadDto[]>([]);
  protected readonly searchQuery = signal('');
  protected readonly filterStage = signal('ALL');
  protected readonly page = signal(1);
  protected readonly pageSize = 10;
  protected readonly detailItem = signal<ErpDealLeadDto | null>(null);
  protected readonly drawerOpen = signal(false);
  protected readonly editingItem = signal<ErpDealLeadDto | null>(null);
  protected readonly deleteTarget = signal<ErpDealLeadDto | null>(null);
  protected deleteConfirmText = '';

  protected form = { dealCode: '', title: '', partnerId: null as string | null, customerName: '', ownerName: '', stage: 'LEAD', expectedValue: 0, healthScore: 70, expectedCloseDate: new Date().toISOString().slice(0, 10) };

  protected readonly totalPipeline = computed(() => this.deals().reduce((s, d) => s + d.expectedValue, 0));
  protected readonly wonValue = computed(() => this.deals().filter((d) => d.stage === 'WON').reduce((s, d) => s + d.expectedValue, 0));
  protected readonly wonCount = computed(() => this.deals().filter((d) => d.stage === 'WON').length);
  protected readonly atRiskCount = computed(() => this.deals().filter((d) => d.healthScore < 50 && d.stage !== 'WON' && d.stage !== 'LOST').length);

  protected readonly filtered = computed(() => {
    const q = this.searchQuery().trim().toLowerCase();
    const st = this.filterStage();
    return this.deals().filter((d) => {
      if (st !== 'ALL' && d.stage !== st) return false;
      if (!q) return true;
      return d.dealCode.toLowerCase().includes(q) || d.title.toLowerCase().includes(q) || d.customerName.toLowerCase().includes(q) || d.ownerName.toLowerCase().includes(q);
    });
  });

  protected readonly totalPages = computed(() => Math.max(1, Math.ceil(this.filtered().length / this.pageSize)));
  protected readonly paged = computed(() => this.filtered().slice((this.page() - 1) * this.pageSize, this.page() * this.pageSize));

  ngOnInit(): void {
    const qp = this.route.snapshot.queryParamMap;
    if (qp.get('view') === 'board' || qp.get('view') === 'table') this.viewMode.set(qp.get('view') as 'table' | 'board');
    if (qp.get('stage')) this.filterStage.set(qp.get('stage') ?? 'ALL');
    if (qp.get('search')) this.searchQuery.set(qp.get('search') ?? '');
    const p = Number(qp.get('page')); if (Number.isFinite(p) && p >= 1) this.page.set(p);
    this.load();
  }

  protected load(): void {
    this.loading.set(true); this.errorMessage.set(null);
    this.erp.getDeals().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (r) => { this.deals.set(r); this.loading.set(false); },
      error: () => { this.errorMessage.set(this.isThai() ? 'โหลดข้อมูลดีลไม่สำเร็จ' : 'Unable to load deals.'); this.loading.set(false); },
    });
    this.erp.getPartners({ isCustomer: true }).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (c) => this.customers.set(c),
      error: () => {},
    });
  }

  protected stageCount(st: string): number { return this.deals().filter((d) => d.stage === st).length; }
  protected stageTotal(st: string): number { return this.deals().filter((d) => d.stage === st).reduce((s, d) => s + d.expectedValue, 0); }
  protected dealsInStage(st: string): ErpDealLeadDto[] { return this.filtered().filter((d) => d.stage === st); }
  protected setView(v: 'table' | 'board'): void { this.viewMode.set(v); this.syncUrl(); }
  protected setStage(s: string): void { this.filterStage.set(s); this.page.set(1); this.syncUrl(); }
  protected onSearch(v: string): void { this.searchQuery.set(v); this.page.set(1); this.syncUrl(); }
  protected setPage(p: number): void { this.page.set(Math.max(1, Math.min(this.totalPages(), p))); this.syncUrl(); }
  protected clearFilters(): void { this.searchQuery.set(''); this.filterStage.set('ALL'); this.page.set(1); this.syncUrl(); }

  protected openCreate(): void {
    this.editingItem.set(null);
    this.form = { dealCode: '', title: '', partnerId: null, customerName: '', ownerName: '', stage: 'LEAD', expectedValue: 0, healthScore: 70, expectedCloseDate: new Date().toISOString().slice(0, 10) };
    this.drawerOpen.set(true);
  }
  protected openEdit(d: ErpDealLeadDto): void {
    this.editingItem.set(d);
    this.form = { dealCode: d.dealCode, title: d.title, partnerId: d.partnerId ?? null, customerName: d.customerName, ownerName: d.ownerName, stage: d.stage, expectedValue: d.expectedValue, healthScore: d.healthScore, expectedCloseDate: d.expectedCloseDate };
    this.drawerOpen.set(true);
  }
  protected onCustomerPick(val: string): void {
    if (val === 'CUSTOM') { this.form.partnerId = null; return; }
    const found = this.customers().find((c) => c.id === val);
    this.form.partnerId = found?.id ?? null;
    if (found) this.form.customerName = found.name;
  }
  protected save(): void {
    this.saving.set(true);
    const e = this.editingItem();
    const req = e
      ? this.erp.updateDeal(e.id, { title: this.form.title, partnerId: this.form.partnerId, customerName: this.form.customerName, ownerName: this.form.ownerName, stage: this.form.stage, expectedValue: Number(this.form.expectedValue), healthScore: Number(this.form.healthScore), expectedCloseDate: this.form.expectedCloseDate })
      : this.erp.createDeal({ ...this.form, expectedValue: Number(this.form.expectedValue), healthScore: Number(this.form.healthScore) });
    req.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => { this.saving.set(false); this.drawerOpen.set(false); this.showToast(this.isThai() ? 'บันทึกดีลแล้ว' : 'Deal saved.'); this.load(); },
      error: () => { this.saving.set(false); this.errorMessage.set(this.isThai() ? 'บันทึกไม่สำเร็จ' : 'Failed to save deal.'); },
    });
  }
  protected changeStage(d: ErpDealLeadDto, stage: string): void {
    if (d.stage === stage) return;
    if (stage === 'LOST') {
      this.lossReason = d.lossReason || 'PRICE';
      this.lossNote = d.lossNote || '';
      this.lossTarget.set(d);
      return;
    }
    this.erp.updateDealStage(d.id, stage).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => { this.showToast(this.isThai() ? 'อัปเดตขั้นตอนแล้ว' : 'Stage updated.'); this.load(); },
      error: () => this.errorMessage.set(this.isThai() ? 'อัปเดตไม่สำเร็จ' : 'Failed to update stage.'),
    });
  }
  protected confirmLost(): void {
    const d = this.lossTarget(); if (!d) return;
    this.erp.updateDealStage(d.id, 'LOST', this.lossReason, this.lossNote).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => { this.lossTarget.set(null); this.showToast(this.isThai() ? 'บันทึกเหตุผลแพ้ดีลแล้ว' : 'Marked as Lost.'); this.load(); },
      error: () => this.errorMessage.set(this.isThai() ? 'อัปเดตไม่สำเร็จ' : 'Failed to mark lost.'),
    });
  }
  protected onDragStart(d: ErpDealLeadDto): void { this.draggedDeal.set(d); }
  protected onDragEnd(): void { this.draggedDeal.set(null); this.dragOverStage.set(null); }
  protected onDragOver(ev: DragEvent, stage: string): void { ev.preventDefault(); this.dragOverStage.set(stage); }
  protected onDragLeave(stage: string): void { if (this.dragOverStage() === stage) this.dragOverStage.set(null); }
  protected onDrop(ev: DragEvent, stage: string): void {
    ev.preventDefault();
    const d = this.draggedDeal();
    this.draggedDeal.set(null);
    this.dragOverStage.set(null);
    if (d && d.stage !== stage) this.changeStage(d, stage);
  }
  protected convertToQuote(d: ErpDealLeadDto): void {
    this.erp.convertDealToQuote(d.id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (qt) => { this.detailItem.set(null); void this.router.navigate(['/crm/quotations', qt.id]); },
      error: () => this.errorMessage.set(this.isThai() ? 'สร้างใบเสนอราคาไม่สำเร็จ' : 'Failed to convert deal.'),
    });
  }
  protected promptDelete(d: ErpDealLeadDto): void { this.deleteConfirmText = ''; this.deleteTarget.set(d); }
  protected confirmDelete(): void {
    const t = this.deleteTarget(); if (!t) return;
    this.saving.set(true);
    this.erp.deleteDeal(t.id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => { this.saving.set(false); this.deleteTarget.set(null); this.showToast(this.isThai() ? 'ลบดีลแล้ว' : 'Deal deleted.'); this.load(); },
      error: () => { this.saving.set(false); this.errorMessage.set(this.isThai() ? 'ลบไม่สำเร็จ' : 'Failed to delete deal.'); },
    });
  }
  protected exportCsv(): void {
    const lines = this.filtered().map((d) => [d.dealCode, d.title, d.customerName, d.ownerName, d.stage, d.expectedValue, d.healthScore, d.expectedCloseDate].map((v) => `"${String(v).replaceAll('"', '""')}"`).join(','));
    const blob = new Blob([['DealCode,Title,Customer,Owner,Stage,Value,Health,CloseDate', ...lines].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'sales-pipeline.csv'; a.click(); URL.revokeObjectURL(a.href);
  }
  private syncUrl(): void {
    void this.router.navigate([], { relativeTo: this.route, queryParams: { view: this.viewMode(), stage: this.filterStage() !== 'ALL' ? this.filterStage() : null, search: this.searchQuery() || null, page: this.page() > 1 ? this.page() : null }, queryParamsHandling: 'merge', replaceUrl: true });
  }
  private showToast(m: string): void { this.toastMessage.set(m); setTimeout(() => this.toastMessage.set(null), 3000); }
  protected fmtMoney(v: number): string { return formatCurrencyThb(v); }
  protected fmtDate(v: string): string { return formatDateShort(v); }
  protected toneOf(s: string) { return statusToneOf(s); }
}
