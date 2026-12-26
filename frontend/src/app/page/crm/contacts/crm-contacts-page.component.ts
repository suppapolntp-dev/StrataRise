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
import { forkJoin, of } from 'rxjs';
import { catchError, map, switchMap } from 'rxjs/operators';
import { ErpApi } from '../../../api/erp.api';
import { SlideOverDrawerComponent } from '../../../component/drawer/slide-over-drawer.component';
import { EmptyStateComponent } from '../../../component/empty-state/empty-state.component';
import { KpiCardComponent } from '../../../component/kpi-card/kpi-card.component';
import { ComboOption, SelectDropdownComponent } from '../../../component/select-dropdown/select-dropdown.component';
import { StatusIndicatorComponent } from '../../../component/status-indicator/status-indicator.component';
import { UnderlineTabItem, UnderlineTabsComponent } from '../../../component/underline-tabs/underline-tabs.component';
import { LanguageService } from '../../../core/i18n/language.service';
import { CrmPartnerContactDto, ErpBusinessPartnerDto } from '../../../types/erp/erp.types';

interface EnrichedContact extends CrmPartnerContactDto {
  companyName: string;
  partnerCode: string;
}

@Component({
  selector: 'app-crm-contacts-page',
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
          <h1 class="sr-page-title">{{ isThai() ? 'ผู้ติดต่อทั้งหมด (Contacts)' : 'Contacts Directory' }}</h1>
          <p class="sr-page-subtitle">{{ isThai() ? 'รวมรายชื่อผู้ติดต่อจากทุกบริษัทลูกค้า ค้นหาเบอร์ อีเมล และผู้มีอำนาจตัดสินใจได้จากที่เดียว' : 'Search decision makers, phone numbers, and emails across all customer accounts' }}</p>
        </div>
        <div class="sr-header-actions">
          <button type="button" class="sr-btn sr-btn--primary sr-btn--sm" [disabled]="customers().length === 0" (click)="openAdd()">{{ isThai() ? 'เพิ่มผู้ติดต่อ' : 'New Contact' }}</button>
        </div>
      </header>

      <div class="sr-kpi-band sr-kpi-band--4">
        <app-kpi-card [label]="isThai() ? 'ผู้ติดต่อทั้งหมด' : 'Total Contacts'" [value]="contacts().length.toString()" [meta]="customers().length + (isThai() ? ' บริษัท' : ' accounts')" />
        <app-kpi-card [label]="isThai() ? 'ผู้มีอำนาจตัดสินใจ' : 'Decision Makers'" [value]="decisionMakerCount().toString()" [meta]="'DECISION_MAKER'" />
        <app-kpi-card [label]="isThai() ? 'ผู้ติดต่อหลัก (Primary)' : 'Primary Contacts'" [value]="primaryCount().toString()" [meta]="isThai() ? 'ต่อบริษัท' : 'primary'" />
        <app-kpi-card [label]="isThai() ? 'มีอีเมลพร้อมส่ง' : 'With Email'" [value]="withEmailCount().toString()" [meta]="isThai() ? 'รายชื่อ' : 'contacts'" />
      </div>

      <app-underline-tabs [tabs]="tabs()" [activeId]="activeTab()" (tabSelect)="activeTab.set($event)" />

      <div class="sr-toolbar">
        <input type="search" class="sr-toolbar__search" [ngModel]="searchQuery()" (ngModelChange)="searchQuery.set($event)" [placeholder]="isThai() ? 'ค้นหาชื่อ บริษัท อีเมล หรือเบอร์โทร...' : 'Search name, company, email, phone...'" />
      </div>

      @if (toastMessage()) { <div class="sr-toast-inline" role="status">{{ toastMessage() }}</div> }

      @if (loading()) {
        <div class="sr-table-panel"><div class="sr-skeleton-stack"><div class="sr-skeleton-row"></div><div class="sr-skeleton-row"></div></div></div>
      } @else if (errorMessage()) {
        <div class="sr-error-banner" role="alert">
          <app-status-indicator tone="danger" [label]="isThai() ? 'โหลดรายชื่อผู้ติดต่อไม่สำเร็จ' : 'Failed to load contacts'" />
          <p class="sr-error-banner__detail">{{ errorMessage() }}</p>
          <div><button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="load()">{{ isThai() ? 'ลองใหม่' : 'Retry' }}</button></div>
        </div>
      } @else if (filtered().length === 0) {
        <div class="sr-table-panel"><app-empty-state [title]="isThai() ? 'ยังไม่มีรายชื่อผู้ติดต่อ' : 'No contacts found'" [actionLabel]="customers().length > 0 ? (isThai() ? 'เพิ่มผู้ติดต่อ' : 'New Contact') : ''" (action)="openAdd()" /></div>
      } @else {
        <div class="sr-table-panel">
          <div class="sr-table-scroll">
            <table class="sr-table">
              <thead>
                <tr>
                  <th>{{ isThai() ? 'ชื่อ / ตำแหน่ง' : 'Name / Title' }}</th>
                  <th>{{ isThai() ? 'บริษัทลูกค้า' : 'Company' }}</th>
                  <th>{{ isThai() ? 'บทบาท' : 'Decision Role' }}</th>
                  <th>{{ isThai() ? 'อีเมล' : 'Email' }}</th>
                  <th>{{ isThai() ? 'เบอร์โทร' : 'Phone' }}</th>
                  <th class="col-numeric">{{ isThai() ? 'จัดการ' : 'Actions' }}</th>
                </tr>
              </thead>
              <tbody>
                @for (c of filtered(); track c.id) {
                  <tr>
                    <td>
                      <div class="sr-cell-strong">
                        {{ c.fullName }}
                        @if (c.isPrimary) { <span class="sr-cell-sub"> · {{ isThai() ? 'หลัก' : 'Primary' }}</span> }
                      </div>
                      <div class="sr-cell-sub">{{ c.title || '—' }} {{ c.department ? '· ' + c.department : '' }}</div>
                    </td>
                    <td><a class="sr-link-btn" [routerLink]="['/crm/customers', c.partnerId]">{{ c.companyName }}</a></td>
                    <td class="sr-mono-id">{{ c.decisionRole }}</td>
                    <td>{{ c.email || '—' }}</td>
                    <td class="tabular-nums">{{ c.phone || '—' }}</td>
                    <td class="col-numeric">
                      <div class="sr-row-actions">
                        <a class="sr-link-btn" [routerLink]="['/crm/customers', c.partnerId]">{{ isThai() ? 'เปิดบริษัท' : 'Account' }}</a>
                        <button type="button" class="sr-link-btn sr-link-btn--danger" (click)="remove(c)">{{ isThai() ? 'ลบ' : 'Delete' }}</button>
                      </div>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      }

      <app-slide-over-drawer [open]="drawerOpen()" [title]="isThai() ? 'เพิ่มผู้ติดต่อใหม่' : 'New Contact'" (close)="drawerOpen.set(false)">
        <form class="sr-form-stack" (ngSubmit)="save()">
          <div class="sr-field">
            <label class="sr-field-label">{{ isThai() ? 'บริษัทลูกค้า' : 'Customer Company' }}</label>
            <app-select-dropdown [options]="customerOptions()" [value]="form.partnerId" (valueChange)="form.partnerId = $event" ariaLabel="Company" />
          </div>
          <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'ชื่อ-นามสกุล' : 'Full Name' }}</label><input class="sr-field-input" [(ngModel)]="form.fullName" name="fullName" required /></div>
          <div class="sr-form-grid-2">
            <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'ตำแหน่ง' : 'Title' }}</label><input class="sr-field-input" [(ngModel)]="form.title" name="title" /></div>
            <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'แผนก' : 'Department' }}</label><input class="sr-field-input" [(ngModel)]="form.department" name="department" /></div>
          </div>
          <div class="sr-form-grid-2">
            <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'อีเมล' : 'Email' }}</label><input class="sr-field-input" type="email" [(ngModel)]="form.email" name="email" /></div>
            <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'เบอร์โทร' : 'Phone' }}</label><input class="sr-field-input" [(ngModel)]="form.phone" name="phone" /></div>
          </div>
          <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'บทบาทการตัดสินใจ' : 'Decision Role' }}</label><app-select-dropdown [options]="roleOptions" [value]="form.decisionRole" (valueChange)="form.decisionRole = $event" ariaLabel="Role" /></div>
          <label style="display:flex;align-items:center;gap:8px;font-size:0.875rem;"><input type="checkbox" [(ngModel)]="form.isPrimary" name="isPrimary" /><span>{{ isThai() ? 'ตั้งเป็นผู้ติดต่อหลัก' : 'Primary contact' }}</span></label>
          <div class="sr-form-actions">
            <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="drawerOpen.set(false)">{{ isThai() ? 'ยกเลิก' : 'Cancel' }}</button>
            <button type="submit" class="sr-btn sr-btn--primary sr-btn--sm" [disabled]="saving() || !form.partnerId">{{ isThai() ? 'บันทึก' : 'Save' }}</button>
          </div>
        </form>
      </app-slide-over-drawer>
    </section>
  `,
})
export class CrmContactsPageComponent implements OnInit {
  private readonly erp = inject(ErpApi);
  private readonly language = inject(LanguageService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly isThai = computed(() => this.language.language() === 'th');
  protected readonly loading = signal(false);
  protected readonly saving = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly toastMessage = signal<string | null>(null);
  protected readonly customers = signal<ErpBusinessPartnerDto[]>([]);
  protected readonly contacts = signal<EnrichedContact[]>([]);
  protected readonly activeTab = signal('ALL');
  protected readonly searchQuery = signal('');
  protected readonly drawerOpen = signal(false);

  protected form = { partnerId: '', fullName: '', title: '', department: '', email: '', phone: '', decisionRole: 'DECISION_MAKER', isPrimary: false, notes: '' };
  protected readonly roleOptions: ComboOption[] = [
    { value: 'DECISION_MAKER', label: 'DECISION_MAKER' },
    { value: 'CHAMPION', label: 'CHAMPION' },
    { value: 'INFLUENCER', label: 'INFLUENCER' },
    { value: 'USER', label: 'USER' },
    { value: 'OTHER', label: 'OTHER' },
  ];

  protected readonly customerOptions = computed<ComboOption[]>(() =>
    this.customers().map((c) => ({ value: c.id, label: `${c.partnerCode} · ${c.name}` })),
  );

  protected readonly decisionMakerCount = computed(() => this.contacts().filter((c) => c.decisionRole === 'DECISION_MAKER').length);
  protected readonly primaryCount = computed(() => this.contacts().filter((c) => c.isPrimary).length);
  protected readonly withEmailCount = computed(() => this.contacts().filter((c) => !!c.email).length);

  protected readonly tabs = computed<UnderlineTabItem[]>(() => [
    { id: 'ALL', label: this.isThai() ? 'ทั้งหมด' : 'All', count: this.contacts().length },
    { id: 'DECISION_MAKER', label: this.isThai() ? 'ผู้ตัดสินใจ' : 'Decision Makers', count: this.decisionMakerCount() },
    { id: 'PRIMARY', label: this.isThai() ? 'ผู้ติดต่อหลัก' : 'Primary', count: this.primaryCount() },
  ]);

  protected readonly filtered = computed(() => {
    const tab = this.activeTab();
    const q = this.searchQuery().trim().toLowerCase();
    return this.contacts().filter((c) => {
      if (tab === 'DECISION_MAKER' && c.decisionRole !== 'DECISION_MAKER') return false;
      if (tab === 'PRIMARY' && !c.isPrimary) return false;
      if (!q) return true;
      return c.fullName.toLowerCase().includes(q) || c.companyName.toLowerCase().includes(q) || c.email.toLowerCase().includes(q) || c.phone.toLowerCase().includes(q);
    });
  });

  ngOnInit(): void {
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.errorMessage.set(null);
    this.erp
      .getPartners({ isCustomer: true })
      .pipe(
        switchMap((partners) => {
          this.customers.set(partners);
          if (partners.length === 0) return of([] as EnrichedContact[]);
          return forkJoin(
            partners.map((p) =>
              this.erp.getPartnerContacts(p.id).pipe(
                map((list) => list.map((c) => ({ ...c, companyName: p.name, partnerCode: p.partnerCode }))),
                catchError(() => of([] as EnrichedContact[])),
              ),
            ),
          ).pipe(map((arrays) => arrays.flat()));
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (rows) => { this.contacts.set(rows); this.loading.set(false); },
        error: () => { this.errorMessage.set(this.isThai() ? 'โหลดข้อมูลไม่สำเร็จ' : 'Unable to load contacts.'); this.loading.set(false); },
      });
  }

  protected openAdd(): void {
    this.form = { partnerId: this.customers()[0]?.id ?? '', fullName: '', title: '', department: '', email: '', phone: '', decisionRole: 'DECISION_MAKER', isPrimary: false, notes: '' };
    this.drawerOpen.set(true);
  }

  protected save(): void {
    if (!this.form.partnerId) return;
    this.saving.set(true);
    const { partnerId, ...payload } = this.form;
    this.erp.createPartnerContact(partnerId, payload).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => { this.saving.set(false); this.drawerOpen.set(false); this.showToast(this.isThai() ? 'เพิ่มผู้ติดต่อแล้ว' : 'Contact created.'); this.load(); },
      error: () => { this.saving.set(false); this.errorMessage.set(this.isThai() ? 'บันทึกไม่สำเร็จ' : 'Failed to save contact.'); },
    });
  }

  protected remove(c: EnrichedContact): void {
    this.erp.deletePartnerContact(c.partnerId, c.id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => { this.showToast(this.isThai() ? 'ลบผู้ติดต่อแล้ว' : 'Contact deleted.'); this.load(); },
      error: () => this.errorMessage.set(this.isThai() ? 'ลบไม่สำเร็จ' : 'Failed to delete.'),
    });
  }

  private showToast(m: string): void { this.toastMessage.set(m); setTimeout(() => this.toastMessage.set(null), 3000); }
}
