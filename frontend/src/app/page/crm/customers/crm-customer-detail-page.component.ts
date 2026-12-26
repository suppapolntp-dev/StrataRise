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
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ErpApi } from '../../../api/erp.api';
import { SlideOverDrawerComponent } from '../../../component/drawer/slide-over-drawer.component';
import { EmptyStateComponent } from '../../../component/empty-state/empty-state.component';
import { ComboOption, SelectDropdownComponent } from '../../../component/select-dropdown/select-dropdown.component';
import { StatusIndicatorComponent } from '../../../component/status-indicator/status-indicator.component';
import { UnderlineTabItem, UnderlineTabsComponent } from '../../../component/underline-tabs/underline-tabs.component';
import { LanguageService } from '../../../core/i18n/language.service';
import { formatCurrencyThb, formatDateShort, statusToneOf } from '../../../core/utils/core-format';
import {
  CrmPartnerContactDto,
  ErpBusinessPartnerDto,
  ErpDealLeadDto,
  ErpSalesDocumentDto,
} from '../../../types/erp/erp.types';
import { CrmActivityTimelineComponent } from '../shared/crm-activity-timeline.component';

@Component({
  selector: 'app-crm-customer-detail-page',
  imports: [
    FormsModule,
    RouterLink,
    StatusIndicatorComponent,
    EmptyStateComponent,
    SlideOverDrawerComponent,
    SelectDropdownComponent,
    UnderlineTabsComponent,
    CrmActivityTimelineComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="sr-page">
      <div style="margin-bottom: var(--space-2);">
        <a routerLink="/crm/customers" class="sr-link-btn">← {{ isThai() ? 'กลับไปทะเบียนลูกค้า' : 'Back to Customers' }}</a>
      </div>

      @if (loading()) {
        <div class="sr-table-panel"><div class="sr-skeleton-stack"><div class="sr-skeleton-row"></div><div class="sr-skeleton-row"></div></div></div>
      } @else if (errorMessage()) {
        <div class="sr-error-banner" role="alert">
          <app-status-indicator tone="danger" [label]="isThai() ? 'โหลดข้อมูลลูกค้าไม่สำเร็จ' : 'Failed to load customer'" />
          <p class="sr-error-banner__detail">{{ errorMessage() }}</p>
          <div><button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="loadAll()">{{ isThai() ? 'ลองใหม่' : 'Retry' }}</button></div>
        </div>
      } @else if (partner(); as p) {
        <header class="sr-page-header">
          <div class="sr-page-heading">
            <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
              <h1 class="sr-page-title">{{ p.name }}</h1>
              <app-status-indicator [tone]="toneOf(p.status)" [label]="p.status" />
            </div>
            <p class="sr-page-subtitle sr-mono-id">{{ p.partnerCode }} · Tax ID: {{ p.taxId || '—' }}</p>
          </div>
          <div class="sr-header-actions">
            <button type="button" class="sr-btn sr-btn--primary sr-btn--sm" (click)="openAddContact()">
              {{ isThai() ? 'เพิ่มผู้ติดต่อ' : 'Add Contact' }}
            </button>
          </div>
        </header>

        <div class="crm-split">
          <aside class="sr-table-panel" style="padding: var(--space-4); align-self: start;">
            <h2 class="sr-cell-strong" style="margin:0 0 var(--space-3);">{{ isThai() ? 'ข้อมูลบัญชีลูกค้า' : 'Account Details' }}</h2>
            <div class="sr-form-stack">
              <div><span class="sr-detail-label">{{ isThai() ? 'วงเงินเครดิต' : 'Credit Limit' }}</span><div class="sr-detail-val tabular-nums">฿{{ fmtMoney(p.creditLimit) }}</div></div>
              <div><span class="sr-detail-label">{{ isThai() ? 'เครดิตเทอม' : 'Payment Terms' }}</span><div class="sr-detail-val tabular-nums">{{ p.paymentTermsDays }} {{ isThai() ? 'วัน' : 'days' }}</div></div>
              <div><span class="sr-detail-label">{{ isThai() ? 'คะแนนประเมิน' : 'Scorecard' }}</span><div class="sr-detail-val tabular-nums">{{ p.scorecardRating.toFixed(1) }} / 5.0</div></div>
              <div><span class="sr-detail-label">{{ isThai() ? 'ผู้ติดต่อหลัก' : 'Primary Contact' }}</span><div class="sr-detail-val">{{ primaryContact()?.fullName || '—' }}</div></div>
              <div><span class="sr-detail-label">{{ isThai() ? 'ดีลที่เกี่ยวข้อง' : 'Related Deals' }}</span><div class="sr-detail-val tabular-nums">{{ relatedDeals().length }}</div></div>
              <div><span class="sr-detail-label">{{ isThai() ? 'เอกสารขาย' : 'Sales Docs' }}</span><div class="sr-detail-val tabular-nums">{{ relatedDocs().length }}</div></div>
            </div>
          </aside>

          <div>
            <app-underline-tabs [tabs]="tabs()" [activeId]="activeTab()" (tabSelect)="activeTab.set($event)" />

            @if (activeTab() === 'timeline') {
              <app-crm-activity-timeline [partnerId]="partnerId()" />
            } @else if (activeTab() === 'contacts') {
              @if (contacts().length === 0) {
                <div class="sr-table-panel"><app-empty-state [title]="isThai() ? 'ยังไม่มีรายชื่อผู้ติดต่อ' : 'No contacts yet'" [actionLabel]="isThai() ? 'เพิ่มผู้ติดต่อ' : 'Add Contact'" (action)="openAddContact()" /></div>
              } @else {
                <div class="sr-table-panel">
                  <div class="sr-table-scroll">
                    <table class="sr-table">
                      <thead>
                        <tr>
                          <th>{{ isThai() ? 'ชื่อ / ตำแหน่ง' : 'Name / Title' }}</th>
                          <th>{{ isThai() ? 'บทบาท' : 'Role' }}</th>
                          <th>{{ isThai() ? 'ติดต่อ' : 'Contact' }}</th>
                          <th class="col-numeric">{{ isThai() ? 'จัดการ' : 'Actions' }}</th>
                        </tr>
                      </thead>
                      <tbody>
                        @for (ct of contacts(); track ct.id) {
                          <tr>
                            <td>
                              <div class="sr-cell-strong">
                                {{ ct.fullName }}
                                @if (ct.isPrimary) { <span class="sr-cell-sub"> · {{ isThai() ? 'หลัก' : 'Primary' }}</span> }
                              </div>
                              <div class="sr-cell-sub">{{ ct.title || '—' }} {{ ct.department ? '· ' + ct.department : '' }}</div>
                            </td>
                            <td><span class="sr-mono-id">{{ ct.decisionRole }}</span></td>
                            <td>
                              <div>{{ ct.email || '—' }}</div>
                              <div class="sr-cell-sub tabular-nums">{{ ct.phone || '—' }}</div>
                            </td>
                            <td class="col-numeric">
                              <div class="sr-row-actions">
                                <button type="button" class="sr-link-btn" (click)="openEditContact(ct)">{{ isThai() ? 'แก้ไข' : 'Edit' }}</button>
                                <button type="button" class="sr-link-btn sr-link-btn--danger" (click)="deleteContact(ct)">{{ isThai() ? 'ลบ' : 'Delete' }}</button>
                              </div>
                            </td>
                          </tr>
                        }
                      </tbody>
                    </table>
                  </div>
                </div>
              }
            } @else {
              <div class="sr-form-stack">
                <section class="sr-table-panel">
                  <div style="padding: var(--space-3); border-bottom: 1px solid var(--border-subtle);"><strong class="sr-cell-strong">{{ isThai() ? 'ดีลการขาย (Deals)' : 'Deals' }}</strong></div>
                  @if (relatedDeals().length === 0) {
                    <div style="padding: var(--space-3);" class="sr-cell-sub">{{ isThai() ? 'ยังไม่มีดีล' : 'No deals linked.' }}</div>
                  } @else {
                    <div class="sr-table-scroll">
                      <table class="sr-table">
                        <thead><tr><th>{{ isThai() ? 'รหัส' : 'Code' }}</th><th>{{ isThai() ? 'ชื่อดีล' : 'Title' }}</th><th class="col-numeric">{{ isThai() ? 'มูลค่า' : 'Value' }}</th><th>{{ isThai() ? 'ขั้นตอน' : 'Stage' }}</th></tr></thead>
                        <tbody>
                          @for (d of relatedDeals(); track d.id) {
                            <tr>
                              <td class="sr-mono-id"><a class="sr-link-btn" [routerLink]="['/crm/pipeline', d.id]">{{ d.dealCode }}</a></td>
                              <td>{{ d.title }}</td>
                              <td class="col-numeric tabular-nums">฿{{ fmtMoney(d.expectedValue) }}</td>
                              <td><app-status-indicator [tone]="toneOf(d.stage)" [label]="d.stage" /></td>
                            </tr>
                          }
                        </tbody>
                      </table>
                    </div>
                  }
                </section>

                <section class="sr-table-panel">
                  <div style="padding: var(--space-3); border-bottom: 1px solid var(--border-subtle);"><strong class="sr-cell-strong">{{ isThai() ? 'ใบเสนอราคา & ใบสั่งขาย' : 'Quotations & Orders' }}</strong></div>
                  @if (relatedDocs().length === 0) {
                    <div style="padding: var(--space-3);" class="sr-cell-sub">{{ isThai() ? 'ยังไม่มีเอกสาร' : 'No sales documents linked.' }}</div>
                  } @else {
                    <div class="sr-table-scroll">
                      <table class="sr-table">
                        <thead><tr><th>{{ isThai() ? 'เลขที่' : 'Doc No.' }}</th><th>{{ isThai() ? 'ประเภท' : 'Type' }}</th><th class="col-numeric">{{ isThai() ? 'วันที่' : 'Date' }}</th><th class="col-numeric">{{ isThai() ? 'ยอดรวม' : 'Total' }}</th><th>{{ isThai() ? 'สถานะ' : 'Status' }}</th></tr></thead>
                        <tbody>
                          @for (doc of relatedDocs(); track doc.id) {
                            <tr>
                              <td class="sr-mono-id">
                                @if (doc.docType === 'QUOTATION') {
                                  <a class="sr-link-btn" [routerLink]="['/crm/quotations', doc.id]">{{ doc.docNumber }}</a>
                                } @else {
                                  {{ doc.docNumber }}
                                }
                              </td>
                              <td>{{ doc.docType }}</td>
                              <td class="col-numeric tabular-nums">{{ fmtDate(doc.issueDate) }}</td>
                              <td class="col-numeric tabular-nums">฿{{ fmtMoney(doc.totalAmount) }}</td>
                              <td><app-status-indicator [tone]="toneOf(doc.status)" [label]="doc.status" /></td>
                            </tr>
                          }
                        </tbody>
                      </table>
                    </div>
                  }
                </section>
              </div>
            }
          </div>
        </div>

        <app-slide-over-drawer [open]="contactDrawerOpen()" [title]="editingContact() ? (isThai() ? 'แก้ไขผู้ติดต่อ' : 'Edit Contact') : (isThai() ? 'เพิ่มผู้ติดต่อ' : 'Add Contact')" (close)="contactDrawerOpen.set(false)">
          <form class="sr-form-stack" (ngSubmit)="saveContact()">
            <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'ชื่อ-นามสกุล' : 'Full Name' }}</label><input class="sr-field-input" [(ngModel)]="contactForm.fullName" name="fullName" required /></div>
            <div class="sr-form-grid-2">
              <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'ตำแหน่ง' : 'Title' }}</label><input class="sr-field-input" [(ngModel)]="contactForm.title" name="title" /></div>
              <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'แผนก' : 'Department' }}</label><input class="sr-field-input" [(ngModel)]="contactForm.department" name="department" /></div>
            </div>
            <div class="sr-form-grid-2">
              <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'อีเมล' : 'Email' }}</label><input class="sr-field-input" type="email" [(ngModel)]="contactForm.email" name="email" /></div>
              <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'เบอร์โทร' : 'Phone' }}</label><input class="sr-field-input" [(ngModel)]="contactForm.phone" name="phone" /></div>
            </div>
            <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'บทบาทการตัดสินใจ' : 'Decision Role' }}</label><app-select-dropdown [options]="roleOptions" [value]="contactForm.decisionRole" (valueChange)="contactForm.decisionRole = $event" ariaLabel="Role" /></div>
            <label style="display:flex;align-items:center;gap:8px;font-size:0.875rem;">
              <input type="checkbox" [(ngModel)]="contactForm.isPrimary" name="isPrimary" />
              <span>{{ isThai() ? 'ตั้งเป็นผู้ติดต่อหลัก' : 'Set as primary contact' }}</span>
            </label>
            <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'หมายเหตุ' : 'Notes' }}</label><textarea class="sr-field-textarea" rows="2" [(ngModel)]="contactForm.notes" name="notes"></textarea></div>
            <div class="sr-form-actions">
              <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="contactDrawerOpen.set(false)">{{ isThai() ? 'ยกเลิก' : 'Cancel' }}</button>
              <button type="submit" class="sr-btn sr-btn--primary sr-btn--sm" [disabled]="saving()">{{ isThai() ? 'บันทึก' : 'Save' }}</button>
            </div>
          </form>
        </app-slide-over-drawer>
      }
    </section>
  `,
  styles: `
    .crm-split { display: grid; grid-template-columns: minmax(260px, 320px) 1fr; gap: var(--space-4); }
    @media (max-width: 900px) { .crm-split { grid-template-columns: 1fr; } }
  `,
})
export class CrmCustomerDetailPageComponent implements OnInit {
  private readonly erp = inject(ErpApi);
  private readonly route = inject(ActivatedRoute);
  private readonly language = inject(LanguageService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly isThai = computed(() => this.language.language() === 'th');
  protected readonly partnerId = signal('');
  protected readonly loading = signal(false);
  protected readonly saving = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly partner = signal<ErpBusinessPartnerDto | null>(null);
  protected readonly contacts = signal<CrmPartnerContactDto[]>([]);
  protected readonly deals = signal<ErpDealLeadDto[]>([]);
  protected readonly docs = signal<ErpSalesDocumentDto[]>([]);
  protected readonly activeTab = signal('timeline');

  protected readonly contactDrawerOpen = signal(false);
  protected readonly editingContact = signal<CrmPartnerContactDto | null>(null);
  protected contactForm = { fullName: '', title: '', department: '', email: '', phone: '', decisionRole: 'DECISION_MAKER', isPrimary: false, notes: '' };

  protected readonly roleOptions: ComboOption[] = [
    { value: 'DECISION_MAKER', label: 'DECISION_MAKER' },
    { value: 'CHAMPION', label: 'CHAMPION' },
    { value: 'INFLUENCER', label: 'INFLUENCER' },
    { value: 'USER', label: 'USER' },
    { value: 'OTHER', label: 'OTHER' },
  ];

  protected readonly primaryContact = computed(() => this.contacts().find((c) => c.isPrimary) ?? this.contacts()[0] ?? null);
  protected readonly relatedDeals = computed(() => {
    const p = this.partner(); if (!p) return [];
    const name = p.name.toLowerCase();
    return this.deals().filter((d) => d.partnerId === p.id || d.customerName.toLowerCase() === name);
  });
  protected readonly relatedDocs = computed(() => {
    const p = this.partner(); if (!p) return [];
    const name = p.name.toLowerCase();
    return this.docs().filter((d) => d.partnerId === p.id || d.customerName.toLowerCase() === name);
  });

  protected readonly tabs = computed<UnderlineTabItem[]>(() => [
    { id: 'timeline', label: this.isThai() ? 'ไทม์ไลน์กิจกรรม' : 'Activity Timeline' },
    { id: 'contacts', label: this.isThai() ? 'ผู้ติดต่อ' : 'Contacts', count: this.contacts().length },
    { id: 'records', label: this.isThai() ? 'ดีล & เอกสารขาย' : 'Deals & Docs', count: this.relatedDeals().length + this.relatedDocs().length },
  ]);

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id') ?? '';
    this.partnerId.set(id);
    this.loadAll();
  }

  protected loadAll(): void {
    const id = this.partnerId(); if (!id) return;
    this.loading.set(true); this.errorMessage.set(null);
    this.erp.getPartnerById(id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (p) => { this.partner.set(p); this.loading.set(false); },
      error: () => { this.errorMessage.set(this.isThai() ? 'ไม่พบข้อมูลลูกค้า' : 'Customer not found.'); this.loading.set(false); },
    });
    this.loadContacts();
    this.erp.getDeals().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({ next: (d) => this.deals.set(d), error: () => {} });
    this.erp.getSalesDocs().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({ next: (d) => this.docs.set(d), error: () => {} });
  }

  private loadContacts(): void {
    this.erp.getPartnerContacts(this.partnerId()).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (c) => this.contacts.set(c),
      error: () => {},
    });
  }

  protected openAddContact(): void {
    this.editingContact.set(null);
    this.contactForm = { fullName: '', title: '', department: '', email: '', phone: '', decisionRole: 'DECISION_MAKER', isPrimary: this.contacts().length === 0, notes: '' };
    this.contactDrawerOpen.set(true);
  }

  protected openEditContact(ct: CrmPartnerContactDto): void {
    this.editingContact.set(ct);
    this.contactForm = { fullName: ct.fullName, title: ct.title, department: ct.department, email: ct.email, phone: ct.phone, decisionRole: ct.decisionRole, isPrimary: ct.isPrimary, notes: ct.notes };
    this.contactDrawerOpen.set(true);
  }

  protected saveContact(): void {
    this.saving.set(true);
    const e = this.editingContact();
    const req = e
      ? this.erp.updatePartnerContact(this.partnerId(), e.id, { ...this.contactForm })
      : this.erp.createPartnerContact(this.partnerId(), { ...this.contactForm });
    req.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => { this.saving.set(false); this.contactDrawerOpen.set(false); this.loadContacts(); },
      error: () => { this.saving.set(false); this.errorMessage.set(this.isThai() ? 'บันทึกผู้ติดต่อไม่สำเร็จ' : 'Failed to save contact.'); },
    });
  }

  protected deleteContact(ct: CrmPartnerContactDto): void {
    this.erp.deletePartnerContact(this.partnerId(), ct.id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => this.loadContacts(),
      error: () => this.errorMessage.set(this.isThai() ? 'ลบผู้ติดต่อไม่สำเร็จ' : 'Failed to delete contact.'),
    });
  }

  protected fmtMoney(v: number): string { return formatCurrencyThb(v); }
  protected fmtDate(v: string): string { return formatDateShort(v); }
  protected toneOf(s: string) { return statusToneOf(s); }
}
