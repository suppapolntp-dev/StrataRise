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
import { KpiCardComponent } from '../../../component/kpi-card/kpi-card.component';
import { ModalDialogComponent } from '../../../component/modal-dialog/modal-dialog.component';
import { ComboOption, SelectDropdownComponent } from '../../../component/select-dropdown/select-dropdown.component';
import { StatusIndicatorComponent } from '../../../component/status-indicator/status-indicator.component';
import { LanguageService } from '../../../core/i18n/language.service';
import { formatCurrencyThb, statusToneOf } from '../../../core/utils/core-format';
import { ErpBusinessPartnerDto } from '../../../types/erp/erp.types';

@Component({
  selector: 'app-crm-customers-page',
  imports: [
    FormsModule,
    RouterLink,
    KpiCardComponent,
    StatusIndicatorComponent,
    EmptyStateComponent,
    SlideOverDrawerComponent,
    ModalDialogComponent,
    SelectDropdownComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="sr-page">
      <header class="sr-page-header">
        <div class="sr-page-heading">
          <h1 class="sr-page-title">{{ isThai() ? 'ทะเบียนลูกค้า B2B' : 'B2B Customers' }}</h1>
          <p class="sr-page-subtitle">{{ isThai() ? 'ศูนย์รวมข้อมูลบริษัทลูกค้า วงเงินเครดิต เงื่อนไขชำระ ผู้ติดต่อ และไทม์ไลน์กิจกรรม' : 'Centralize customer accounts, credit limits, payment terms, contacts, and activity history' }}</p>
        </div>
        <div class="sr-header-actions">
          <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" [disabled]="filtered().length === 0" (click)="exportCsv()">{{ isThai() ? 'ส่งออก CSV' : 'Export CSV' }}</button>
          <button type="button" class="sr-btn sr-btn--primary sr-btn--sm" (click)="openCreate()">{{ isThai() ? 'เพิ่มลูกค้าใหม่' : 'New Customer' }}</button>
        </div>
      </header>

      <div class="sr-kpi-band sr-kpi-band--4">
        <app-kpi-card [label]="isThai() ? 'ลูกค้าทั้งหมด' : 'Total Customers'" [value]="customers().length.toString()" [meta]="isThai() ? 'บัญชี B2B' : 'accounts'" />
        <app-kpi-card [label]="isThai() ? 'ใช้งานอยู่ (ACTIVE)' : 'Active Accounts'" [value]="activeCount().toString()" [meta]="isThai() ? 'พร้อมออกเอกสาร' : 'active'" />
        <app-kpi-card [label]="isThai() ? 'วงเงินเครดิตรวม' : 'Total Credit Limit'" [value]="'฿' + fmtMoney(totalCredit())" [meta]="isThai() ? 'บาท' : 'THB'" />
        <app-kpi-card [label]="isThai() ? 'เครดิตเฉลี่ย (วัน)' : 'Avg Payment Terms'" [value]="avgTerms().toString()" [meta]="isThai() ? 'วัน' : 'days'" />
      </div>

      <div class="sr-toolbar">
        <input type="search" class="sr-toolbar__search" [ngModel]="searchQuery()" (ngModelChange)="onSearch($event)" [placeholder]="isThai() ? 'ค้นหารหัสลูกค้า ชื่อบริษัท หรือเลขผู้เสียภาษี...' : 'Search code, company name, tax ID...'" />
        <div class="sr-toolbar__actions">
          <app-select-dropdown style="min-width: 160px;" size="sm" [options]="statusFilterOptions()" [value]="filterStatus()" (valueChange)="setStatus($event)" ariaLabel="Filter status" />
          @if (searchQuery() || filterStatus() !== 'ALL') {
            <button type="button" class="sr-link-btn" (click)="clearFilters()">{{ isThai() ? 'ล้างตัวกรอง' : 'Clear' }}</button>
          }
        </div>
      </div>

      @if (toastMessage()) { <div class="sr-toast-inline" role="status">{{ toastMessage() }}</div> }

      @if (loading()) {
        <div class="sr-table-panel"><div class="sr-skeleton-stack"><div class="sr-skeleton-row"></div><div class="sr-skeleton-row"></div><div class="sr-skeleton-row"></div></div></div>
      } @else if (errorMessage()) {
        <div class="sr-error-banner" role="alert">
          <app-status-indicator tone="danger" [label]="isThai() ? 'โหลดข้อมูลลูกค้าไม่สำเร็จ' : 'Failed to load customers'" />
          <p class="sr-error-banner__detail">{{ errorMessage() }}</p>
          <div><button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="load()">{{ isThai() ? 'ลองใหม่' : 'Retry' }}</button></div>
        </div>
      } @else if (filtered().length === 0) {
        <div class="sr-table-panel"><app-empty-state [title]="isThai() ? 'ไม่พบลูกค้าตามเงื่อนไข' : 'No customers found'" [actionLabel]="isThai() ? 'เพิ่มลูกค้าใหม่' : 'New Customer'" (action)="openCreate()" /></div>
      } @else {
        <div class="sr-table-panel">
          <div class="sr-table-scroll">
            <table class="sr-table">
              <thead>
                <tr>
                  <th>{{ isThai() ? 'รหัส' : 'Code' }}</th>
                  <th>{{ isThai() ? 'ชื่อบริษัท / เลขผู้เสียภาษี' : 'Company / Tax ID' }}</th>
                  <th class="col-numeric">{{ isThai() ? 'วงเงินเครดิต' : 'Credit Limit' }}</th>
                  <th class="col-numeric">{{ isThai() ? 'เครดิต (วัน)' : 'Terms' }}</th>
                  <th class="col-numeric">{{ isThai() ? 'คะแนน' : 'Rating' }}</th>
                  <th>{{ isThai() ? 'สถานะ' : 'Status' }}</th>
                  <th class="col-numeric">{{ isThai() ? 'จัดการ' : 'Actions' }}</th>
                </tr>
              </thead>
              <tbody>
                @for (c of paged(); track c.id) {
                  <tr>
                    <td class="sr-mono-id"><a class="sr-link-btn" [routerLink]="['/crm/customers', c.id]">{{ c.partnerCode }}</a></td>
                    <td>
                      <a class="sr-link-btn sr-cell-strong" [routerLink]="['/crm/customers', c.id]">{{ c.name }}</a>
                      <div class="sr-cell-sub tabular-nums">{{ c.taxId || '—' }}</div>
                    </td>
                    <td class="col-numeric tabular-nums">฿{{ fmtMoney(c.creditLimit) }}</td>
                    <td class="col-numeric tabular-nums">{{ c.paymentTermsDays }}</td>
                    <td class="col-numeric tabular-nums">{{ c.scorecardRating.toFixed(1) }}</td>
                    <td><app-status-indicator [tone]="toneOf(c.status)" [label]="c.status" /></td>
                    <td class="col-numeric">
                      <div class="sr-row-actions">
                        <a class="sr-link-btn" [routerLink]="['/crm/customers', c.id]">{{ isThai() ? 'เปิดดู' : 'Open' }}</a>
                        <button type="button" class="sr-link-btn" (click)="openEdit(c)">{{ isThai() ? 'แก้ไข' : 'Edit' }}</button>
                        <button type="button" class="sr-link-btn sr-link-btn--danger" (click)="promptDelete(c)">{{ isThai() ? 'ลบ' : 'Delete' }}</button>
                      </div>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
          <div class="sr-pagination">
            <span class="sr-pagination__info">{{ isThai() ? 'หน้า' : 'Page' }} {{ page() }} / {{ totalPages() }} · {{ filtered().length }} {{ isThai() ? 'ราย' : 'accounts' }}</span>
            <div class="sr-pagination__controls">
              <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" [disabled]="page() <= 1" (click)="setPage(page() - 1)">{{ isThai() ? 'ก่อนหน้า' : 'Prev' }}</button>
              <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" [disabled]="page() >= totalPages()" (click)="setPage(page() + 1)">{{ isThai() ? 'ถัดไป' : 'Next' }}</button>
            </div>
          </div>
        </div>
      }

      <app-slide-over-drawer [open]="drawerOpen()" [title]="editingItem() ? (isThai() ? 'แก้ไขข้อมูลลูกค้า' : 'Edit Customer') : (isThai() ? 'เพิ่มลูกค้าใหม่' : 'New Customer')" (close)="drawerOpen.set(false)">
        <form class="sr-form-stack" (ngSubmit)="save()">
          @if (!editingItem()) {
            <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'รหัสลูกค้า' : 'Customer Code' }}</label><input class="sr-field-input" [(ngModel)]="form.partnerCode" name="partnerCode" required placeholder="CUST-001" /></div>
          }
          <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'ชื่อบริษัท / ลูกค้า' : 'Company Name' }}</label><input class="sr-field-input" [(ngModel)]="form.name" name="name" required /></div>
          <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'เลขประจำตัวผู้เสียภาษี' : 'Tax ID' }}</label><input class="sr-field-input" [(ngModel)]="form.taxId" name="taxId" placeholder="01055XXXXXXXX" /></div>
          <div class="sr-form-grid-2">
            <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'วงเงินเครดิต (บาท)' : 'Credit Limit (THB)' }}</label><input class="sr-field-input" type="number" min="0" [(ngModel)]="form.creditLimit" name="creditLimit" /></div>
            <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'เครดิตเทอม (วัน)' : 'Payment Terms (days)' }}</label><input class="sr-field-input" type="number" min="0" [(ngModel)]="form.paymentTermsDays" name="paymentTermsDays" /></div>
          </div>
          <div class="sr-form-grid-2">
            <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'คะแนนลูกค้า (0-5)' : 'Rating (0-5)' }}</label><input class="sr-field-input" type="number" min="0" max="5" step="0.1" [(ngModel)]="form.scorecardRating" name="scorecardRating" /></div>
            <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'สถานะ' : 'Status' }}</label><app-select-dropdown [options]="statusOptions" [value]="form.status" (valueChange)="form.status = $event" ariaLabel="Status" /></div>
          </div>
          <label style="display:flex;align-items:center;gap:8px;font-size:0.875rem;">
            <input type="checkbox" [(ngModel)]="form.isVendor" name="isVendor" />
            <span>{{ isThai() ? 'เป็นคู่ค้าจัดซื้อ (Vendor) ด้วย' : 'Also a procurement vendor' }}</span>
          </label>
          <div class="sr-form-actions">
            <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="drawerOpen.set(false)">{{ isThai() ? 'ยกเลิก' : 'Cancel' }}</button>
            <button type="submit" class="sr-btn sr-btn--primary sr-btn--sm" [disabled]="saving()">{{ isThai() ? 'บันทึก' : 'Save' }}</button>
          </div>
        </form>
      </app-slide-over-drawer>

      <app-modal-dialog [open]="deleteTarget() !== null" [title]="isThai() ? 'ยืนยันการลบลูกค้า' : 'Confirm Delete Customer'" (close)="deleteTarget.set(null)">
        @if (deleteTarget(); as t) {
          <div class="sr-form-stack">
            <p class="sr-page-subtitle">{{ isThai() ? 'พิมพ์รหัส "' + t.partnerCode + '" เพื่อยืนยัน' : 'Type "' + t.partnerCode + '" to confirm deletion.' }}</p>
            <input class="sr-field-input" [(ngModel)]="deleteConfirmText" [placeholder]="t.partnerCode" />
            <div class="sr-form-actions">
              <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="deleteTarget.set(null)">{{ isThai() ? 'ยกเลิก' : 'Cancel' }}</button>
              <button type="button" class="sr-btn sr-btn--primary sr-btn--sm" [disabled]="deleteConfirmText.trim().toUpperCase() !== t.partnerCode || saving()" (click)="confirmDelete()">{{ isThai() ? 'ยืนยันลบ' : 'Delete' }}</button>
            </div>
          </div>
        }
      </app-modal-dialog>
    </section>
  `,
})
export class CrmCustomersPageComponent implements OnInit {
  private readonly erp = inject(ErpApi);
  private readonly language = inject(LanguageService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly isThai = computed(() => this.language.language() === 'th');
  protected readonly statusOptions: ComboOption[] = [
    { value: 'ACTIVE', label: 'ACTIVE' },
    { value: 'INACTIVE', label: 'INACTIVE' },
    { value: 'BLOCKED', label: 'BLOCKED' },
  ];
  protected readonly statusFilterOptions = computed<ComboOption[]>(() => [
    { value: 'ALL', label: this.isThai() ? 'ทุกสถานะ' : 'All Statuses' },
    ...this.statusOptions,
  ]);

  protected readonly loading = signal(false);
  protected readonly saving = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly toastMessage = signal<string | null>(null);
  protected readonly customers = signal<ErpBusinessPartnerDto[]>([]);
  protected readonly searchQuery = signal('');
  protected readonly filterStatus = signal('ALL');
  protected readonly page = signal(1);
  protected readonly pageSize = 10;
  protected readonly drawerOpen = signal(false);
  protected readonly editingItem = signal<ErpBusinessPartnerDto | null>(null);
  protected readonly deleteTarget = signal<ErpBusinessPartnerDto | null>(null);
  protected deleteConfirmText = '';

  protected form = { partnerCode: '', name: '', taxId: '', creditLimit: 0, scorecardRating: 4.0, paymentTermsDays: 30, isVendor: false, status: 'ACTIVE' };

  protected readonly activeCount = computed(() => this.customers().filter((c) => c.status === 'ACTIVE').length);
  protected readonly totalCredit = computed(() => this.customers().reduce((s, c) => s + c.creditLimit, 0));
  protected readonly avgTerms = computed(() => {
    const list = this.customers();
    if (list.length === 0) return 0;
    return Math.round(list.reduce((s, c) => s + c.paymentTermsDays, 0) / list.length);
  });

  protected readonly filtered = computed(() => {
    const q = this.searchQuery().trim().toLowerCase();
    const st = this.filterStatus();
    return this.customers().filter((c) => {
      if (st !== 'ALL' && c.status !== st) return false;
      if (!q) return true;
      return c.partnerCode.toLowerCase().includes(q) || c.name.toLowerCase().includes(q) || c.taxId.toLowerCase().includes(q);
    });
  });

  protected readonly totalPages = computed(() => Math.max(1, Math.ceil(this.filtered().length / this.pageSize)));
  protected readonly paged = computed(() => this.filtered().slice((this.page() - 1) * this.pageSize, this.page() * this.pageSize));

  ngOnInit(): void {
    const qp = this.route.snapshot.queryParamMap;
    if (qp.get('search')) this.searchQuery.set(qp.get('search') ?? '');
    if (qp.get('status')) this.filterStatus.set(qp.get('status') ?? 'ALL');
    const p = Number(qp.get('page')); if (Number.isFinite(p) && p >= 1) this.page.set(p);
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.errorMessage.set(null);
    this.erp.getPartners({ isCustomer: true }).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (rows) => { this.customers.set(rows); this.loading.set(false); },
      error: () => { this.errorMessage.set(this.isThai() ? 'โหลดข้อมูลลูกค้าไม่สำเร็จ' : 'Unable to load customers.'); this.loading.set(false); },
    });
  }

  protected onSearch(v: string): void { this.searchQuery.set(v); this.page.set(1); this.syncUrl(); }
  protected setStatus(v: string): void { this.filterStatus.set(v); this.page.set(1); this.syncUrl(); }
  protected clearFilters(): void { this.searchQuery.set(''); this.filterStatus.set('ALL'); this.page.set(1); this.syncUrl(); }
  protected setPage(p: number): void { this.page.set(Math.max(1, Math.min(this.totalPages(), p))); this.syncUrl(); }

  protected openCreate(): void {
    this.editingItem.set(null);
    this.form = { partnerCode: '', name: '', taxId: '', creditLimit: 0, scorecardRating: 4.0, paymentTermsDays: 30, isVendor: false, status: 'ACTIVE' };
    this.drawerOpen.set(true);
  }

  protected openEdit(c: ErpBusinessPartnerDto): void {
    this.editingItem.set(c);
    this.form = { partnerCode: c.partnerCode, name: c.name, taxId: c.taxId, creditLimit: c.creditLimit, scorecardRating: c.scorecardRating, paymentTermsDays: c.paymentTermsDays, isVendor: c.isVendor, status: c.status };
    this.drawerOpen.set(true);
  }

  protected save(): void {
    this.saving.set(true);
    const e = this.editingItem();
    const req = e
      ? this.erp.updatePartner(e.id, { name: this.form.name, taxId: this.form.taxId, isCustomer: true, isVendor: this.form.isVendor, creditLimit: Number(this.form.creditLimit), scorecardRating: Number(this.form.scorecardRating), paymentTermsDays: Number(this.form.paymentTermsDays), status: this.form.status })
      : this.erp.createPartner({ partnerCode: this.form.partnerCode, name: this.form.name, taxId: this.form.taxId, isCustomer: true, isVendor: this.form.isVendor, creditLimit: Number(this.form.creditLimit), scorecardRating: Number(this.form.scorecardRating), paymentTermsDays: Number(this.form.paymentTermsDays) });
    req.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => { this.saving.set(false); this.drawerOpen.set(false); this.showToast(this.isThai() ? 'บันทึกข้อมูลลูกค้าแล้ว' : 'Customer saved.'); this.load(); },
      error: () => { this.saving.set(false); this.errorMessage.set(this.isThai() ? 'บันทึกไม่สำเร็จ' : 'Failed to save customer.'); },
    });
  }

  protected promptDelete(c: ErpBusinessPartnerDto): void { this.deleteConfirmText = ''; this.deleteTarget.set(c); }
  protected confirmDelete(): void {
    const t = this.deleteTarget(); if (!t) return;
    this.saving.set(true);
    this.erp.deletePartner(t.id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => { this.saving.set(false); this.deleteTarget.set(null); this.showToast(this.isThai() ? 'ลบข้อมูลลูกค้าแล้ว' : 'Customer deleted.'); this.load(); },
      error: () => { this.saving.set(false); this.errorMessage.set(this.isThai() ? 'ลบไม่สำเร็จ' : 'Failed to delete.'); },
    });
  }

  protected exportCsv(): void {
    const lines = this.filtered().map((c) => [c.partnerCode, c.name, c.taxId, c.creditLimit, c.paymentTermsDays, c.scorecardRating, c.status].map((v) => `"${String(v).replaceAll('"', '""')}"`).join(','));
    const blob = new Blob([['Code,Name,TaxId,CreditLimit,PaymentTermsDays,Rating,Status', ...lines].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'crm-customers.csv'; a.click(); URL.revokeObjectURL(a.href);
  }

  private syncUrl(): void {
    void this.router.navigate([], { relativeTo: this.route, queryParams: { search: this.searchQuery() || null, status: this.filterStatus() !== 'ALL' ? this.filterStatus() : null, page: this.page() > 1 ? this.page() : null }, queryParamsHandling: 'merge', replaceUrl: true });
  }
  private showToast(m: string): void { this.toastMessage.set(m); setTimeout(() => this.toastMessage.set(null), 3000); }
  protected fmtMoney(v: number): string { return formatCurrencyThb(v); }
  protected toneOf(s: string) { return statusToneOf(s); }
}
