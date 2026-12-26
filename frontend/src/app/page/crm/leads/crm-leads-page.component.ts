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
import { Router, RouterLink } from '@angular/router';
import { ErpApi } from '../../../api/erp.api';
import { SlideOverDrawerComponent } from '../../../component/drawer/slide-over-drawer.component';
import { EmptyStateComponent } from '../../../component/empty-state/empty-state.component';
import { KpiCardComponent } from '../../../component/kpi-card/kpi-card.component';
import { ComboOption, SelectDropdownComponent } from '../../../component/select-dropdown/select-dropdown.component';
import { StatusIndicatorComponent } from '../../../component/status-indicator/status-indicator.component';
import { UnderlineTabItem, UnderlineTabsComponent } from '../../../component/underline-tabs/underline-tabs.component';
import { LanguageService } from '../../../core/i18n/language.service';
import { formatCurrencyThb, formatDateShort, statusToneOf } from '../../../core/utils/core-format';
import { ErpBusinessPartnerDto, ErpDealLeadDto } from '../../../types/erp/erp.types';

@Component({
  selector: 'app-crm-leads-page',
  imports: [
    FormsModule,
    RouterLink,
    KpiCardComponent,
    StatusIndicatorComponent,
    EmptyStateComponent,
    SlideOverDrawerComponent,
    SelectDropdownComponent,
    UnderlineTabsComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="sr-page">
      <header class="sr-page-header">
        <div class="sr-page-heading">
          <h1 class="sr-page-title">{{ isThai() ? 'ผู้มุ่งหวัง (Leads)' : 'Leads Inbox' }}</h1>
          <p class="sr-page-subtitle">{{ isThai() ? 'คัดกรองรายชื่อผู้สนใจใหม่แล้วกดเลื่อนขั้นเข้าสู่ Pipeline การขายในคลิกเดียว' : 'Triage inbound prospects and promote qualified leads directly into the deal pipeline' }}</p>
        </div>
        <div class="sr-header-actions">
          <button type="button" class="sr-btn sr-btn--primary sr-btn--sm" (click)="openCreate()">{{ isThai() ? 'เพิ่ม Lead ใหม่' : 'New Lead' }}</button>
        </div>
      </header>

      <div class="sr-kpi-band sr-kpi-band--4">
        <app-kpi-card [label]="isThai() ? 'Leads รอคัดกรอง' : 'New Leads'" [value]="leadStageItems().length.toString()" [meta]="isThai() ? 'ขั้น LEAD' : 'stage LEAD'" />
        <app-kpi-card [label]="isThai() ? 'ผ่านเกณฑ์แล้ว (QUALIFIED)' : 'Qualified'" [value]="qualifiedItems().length.toString()" [meta]="isThai() ? 'พร้อมเปิดดีล' : 'ready for proposal'" />
        <app-kpi-card [label]="isThai() ? 'มูลค่าคาดการณ์รวม' : 'Total Est. Value'" [value]="'฿' + fmtMoney(totalLeadValue())" [meta]="isThai() ? 'บาท' : 'THB'" />
        <app-kpi-card [label]="isThai() ? 'ดีลความเสี่ยง' : 'At-Risk (<50)'" [value]="atRiskCount().toString()" [meta]="isThai() ? 'ควรติดตาม' : 'low health'" />
      </div>

      <app-underline-tabs [tabs]="tabs()" [activeId]="activeTab()" (tabSelect)="activeTab.set($event)" />

      <div class="sr-toolbar">
        <input type="search" class="sr-toolbar__search" [ngModel]="searchQuery()" (ngModelChange)="searchQuery.set($event)" [placeholder]="isThai() ? 'ค้นหารหัส ชื่อบริษัท หรือผู้ดูแล...' : 'Search code, title, customer, owner...'" />
      </div>

      @if (toastMessage()) { <div class="sr-toast-inline" role="status">{{ toastMessage() }}</div> }

      @if (loading()) {
        <div class="sr-table-panel"><div class="sr-skeleton-stack"><div class="sr-skeleton-row"></div><div class="sr-skeleton-row"></div></div></div>
      } @else if (errorMessage()) {
        <div class="sr-error-banner" role="alert">
          <app-status-indicator tone="danger" [label]="isThai() ? 'โหลดข้อมูลไม่สำเร็จ' : 'Failed to load leads'" />
          <p class="sr-error-banner__detail">{{ errorMessage() }}</p>
          <div><button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="load()">{{ isThai() ? 'ลองใหม่' : 'Retry' }}</button></div>
        </div>
      } @else if (filtered().length === 0) {
        <div class="sr-table-panel"><app-empty-state [title]="isThai() ? 'ไม่พบรายการ Lead' : 'No leads found'" [actionLabel]="isThai() ? 'เพิ่ม Lead ใหม่' : 'New Lead'" (action)="openCreate()" /></div>
      } @else {
        <div class="sr-table-panel">
          <div class="sr-table-scroll">
            <table class="sr-table">
              <thead>
                <tr>
                  <th>{{ isThai() ? 'รหัส' : 'Code' }}</th>
                  <th>{{ isThai() ? 'หัวข้อ / บริษัท' : 'Lead / Company' }}</th>
                  <th>{{ isThai() ? 'ผู้ดูแล' : 'Owner' }}</th>
                  <th class="col-numeric">{{ isThai() ? 'มูลค่าคาดการณ์' : 'Est. Value' }}</th>
                  <th class="col-numeric">{{ isThai() ? 'วันคาดปิด' : 'Target Date' }}</th>
                  <th>{{ isThai() ? 'สถานะ' : 'Stage' }}</th>
                  <th class="col-numeric">{{ isThai() ? 'จัดการ' : 'Actions' }}</th>
                </tr>
              </thead>
              <tbody>
                @for (l of filtered(); track l.id) {
                  <tr>
                    <td class="sr-mono-id"><a class="sr-link-btn" [routerLink]="['/crm/pipeline', l.id]">{{ l.dealCode }}</a></td>
                    <td>
                      <a class="sr-link-btn sr-cell-strong" [routerLink]="['/crm/pipeline', l.id]">{{ l.title }}</a>
                      <div class="sr-cell-sub">{{ l.customerName }}</div>
                    </td>
                    <td>{{ l.ownerName }}</td>
                    <td class="col-numeric tabular-nums">฿{{ fmtMoney(l.expectedValue) }}</td>
                    <td class="col-numeric tabular-nums">{{ fmtDate(l.expectedCloseDate) }}</td>
                    <td><app-status-indicator [tone]="toneOf(l.stage)" [label]="l.stage" /></td>
                    <td class="col-numeric">
                      <div class="sr-row-actions">
                        @if (l.stage === 'LEAD') {
                          <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="promote(l, 'QUALIFIED')">{{ isThai() ? 'ผ่านเกณฑ์ →' : 'Qualify →' }}</button>
                        } @else if (l.stage === 'QUALIFIED') {
                          <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="promote(l, 'PROPOSAL')">{{ isThai() ? 'เปิด Proposal →' : 'Proposal →' }}</button>
                        }
                        <a class="sr-link-btn" [routerLink]="['/crm/pipeline', l.id]">{{ isThai() ? 'เปิดดู' : 'Open' }}</a>
                      </div>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      }

      <app-slide-over-drawer [open]="drawerOpen()" [title]="isThai() ? 'เพิ่ม Lead ใหม่' : 'New Lead'" (close)="drawerOpen.set(false)">
        <form class="sr-form-stack" (ngSubmit)="save()">
          <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'รหัส Lead' : 'Code' }}</label><input class="sr-field-input" [(ngModel)]="form.dealCode" name="dealCode" required placeholder="LD-2026-01" /></div>
          <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'หัวข้อความต้องการ' : 'Title' }}</label><input class="sr-field-input" [(ngModel)]="form.title" name="title" required /></div>
          <div class="sr-form-grid-2">
            <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'เลือกจากลูกค้าที่มี' : 'Existing Account' }}</label><app-select-dropdown [options]="customerOptions()" [value]="form.partnerId || 'CUSTOM'" (valueChange)="onCustomerPick($event)" ariaLabel="Customer" /></div>
            <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'ชื่อบริษัท / ผู้สนใจ' : 'Company / Lead Name' }}</label><input class="sr-field-input" [(ngModel)]="form.customerName" name="customerName" required /></div>
          </div>
          <div class="sr-form-grid-2">
            <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'ผู้ดูแล' : 'Owner' }}</label><input class="sr-field-input" [(ngModel)]="form.ownerName" name="ownerName" required /></div>
            <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'มูลค่าคาดการณ์' : 'Est. Value' }}</label><input class="sr-field-input" type="number" min="0" [(ngModel)]="form.expectedValue" name="expectedValue" /></div>
          </div>
          <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'วันคาดปิดดีล' : 'Expected Close Date' }}</label><input class="sr-field-input" type="date" [(ngModel)]="form.expectedCloseDate" name="expectedCloseDate" required /></div>
          <div class="sr-form-actions">
            <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="drawerOpen.set(false)">{{ isThai() ? 'ยกเลิก' : 'Cancel' }}</button>
            <button type="submit" class="sr-btn sr-btn--primary sr-btn--sm" [disabled]="saving()">{{ isThai() ? 'บันทึก Lead' : 'Save Lead' }}</button>
          </div>
        </form>
      </app-slide-over-drawer>
    </section>
  `,
})
export class CrmLeadsPageComponent implements OnInit {
  private readonly erp = inject(ErpApi);
  private readonly router = inject(Router);
  private readonly language = inject(LanguageService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly isThai = computed(() => this.language.language() === 'th');
  protected readonly loading = signal(false);
  protected readonly saving = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly toastMessage = signal<string | null>(null);
  protected readonly deals = signal<ErpDealLeadDto[]>([]);
  protected readonly customers = signal<ErpBusinessPartnerDto[]>([]);
  protected readonly activeTab = signal('LEAD');
  protected readonly searchQuery = signal('');
  protected readonly drawerOpen = signal(false);

  protected form = { dealCode: '', title: '', partnerId: null as string | null, customerName: '', ownerName: '', expectedValue: 0, expectedCloseDate: new Date().toISOString().slice(0, 10) };

  protected readonly leadStageItems = computed(() => this.deals().filter((d) => d.stage === 'LEAD'));
  protected readonly qualifiedItems = computed(() => this.deals().filter((d) => d.stage === 'QUALIFIED'));
  protected readonly totalLeadValue = computed(() => [...this.leadStageItems(), ...this.qualifiedItems()].reduce((s, d) => s + d.expectedValue, 0));
  protected readonly atRiskCount = computed(() => [...this.leadStageItems(), ...this.qualifiedItems()].filter((d) => d.healthScore < 50).length);

  protected readonly tabs = computed<UnderlineTabItem[]>(() => [
    { id: 'LEAD', label: this.isThai() ? 'ใหม่ / รอคัดกรอง' : 'New / Inbox', count: this.leadStageItems().length },
    { id: 'QUALIFIED', label: this.isThai() ? 'ผ่านเกณฑ์แล้ว' : 'Qualified', count: this.qualifiedItems().length },
    { id: 'ALL', label: this.isThai() ? 'ทั้งหมด' : 'All', count: this.leadStageItems().length + this.qualifiedItems().length },
  ]);

  protected readonly customerOptions = computed<ComboOption[]>(() => [
    { value: 'CUSTOM', label: this.isThai() ? '— ผู้สนใจใหม่ —' : '— New Prospect —' },
    ...this.customers().map((c) => ({ value: c.id, label: `${c.partnerCode} · ${c.name}` })),
  ]);

  protected readonly filtered = computed(() => {
    const tab = this.activeTab();
    const q = this.searchQuery().trim().toLowerCase();
    return this.deals().filter((d) => {
      if (tab === 'LEAD' && d.stage !== 'LEAD') return false;
      if (tab === 'QUALIFIED' && d.stage !== 'QUALIFIED') return false;
      if (tab === 'ALL' && d.stage !== 'LEAD' && d.stage !== 'QUALIFIED') return false;
      if (!q) return true;
      return d.dealCode.toLowerCase().includes(q) || d.title.toLowerCase().includes(q) || d.customerName.toLowerCase().includes(q) || d.ownerName.toLowerCase().includes(q);
    });
  });

  ngOnInit(): void {
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.errorMessage.set(null);
    this.erp.getDeals().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (r) => { this.deals.set(r); this.loading.set(false); },
      error: () => { this.errorMessage.set(this.isThai() ? 'โหลดข้อมูลไม่สำเร็จ' : 'Unable to load leads.'); this.loading.set(false); },
    });
    this.erp.getPartners({ isCustomer: true }).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (c) => this.customers.set(c),
      error: () => {},
    });
  }

  protected openCreate(): void {
    this.form = { dealCode: '', title: '', partnerId: null, customerName: '', ownerName: '', expectedValue: 0, expectedCloseDate: new Date().toISOString().slice(0, 10) };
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
    this.erp.createDeal({ ...this.form, stage: 'LEAD', healthScore: 60, expectedValue: Number(this.form.expectedValue) }).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.saving.set(false);
        this.drawerOpen.set(false);
        this.showToast(this.isThai() ? 'เพิ่ม Lead ใหม่แล้ว' : 'Lead created.');
        this.load();
      },
      error: () => { this.saving.set(false); this.errorMessage.set(this.isThai() ? 'บันทึกไม่สำเร็จ' : 'Failed to create lead.'); },
    });
  }

  protected promote(l: ErpDealLeadDto, nextStage: 'QUALIFIED' | 'PROPOSAL'): void {
    this.erp.updateDealStage(l.id, nextStage).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.showToast(nextStage === 'PROPOSAL' ? (this.isThai() ? 'ส่งเข้า Pipeline Proposal แล้ว' : 'Promoted to Proposal.') : (this.isThai() ? 'ปรับเป็น Qualified แล้ว' : 'Lead qualified.'));
        if (nextStage === 'PROPOSAL') void this.router.navigate(['/crm/pipeline']);
        else this.load();
      },
      error: () => this.errorMessage.set(this.isThai() ? 'อัปเดตไม่สำเร็จ' : 'Failed to promote lead.'),
    });
  }

  private showToast(m: string): void { this.toastMessage.set(m); setTimeout(() => this.toastMessage.set(null), 3000); }
  protected fmtMoney(v: number): string { return formatCurrencyThb(v); }
  protected fmtDate(v: string): string { return formatDateShort(v); }
  protected toneOf(s: string) { return statusToneOf(s); }
}
