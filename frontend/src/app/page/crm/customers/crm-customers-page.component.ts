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
import { ErpApi } from '../../../api/erp.api';
import { SlideOverDrawerComponent } from '../../../component/drawer/slide-over-drawer.component';
import { EmptyStateComponent } from '../../../component/empty-state/empty-state.component';
import { ModalDialogComponent } from '../../../component/modal-dialog/modal-dialog.component';
import { ComboOption, SelectDropdownComponent } from '../../../component/select-dropdown/select-dropdown.component';
import { StatusIndicatorComponent } from '../../../component/status-indicator/status-indicator.component';
import { LanguageService } from '../../../core/i18n/language.service';
import { formatCurrencyThb, formatDateShort, statusToneOf } from '../../../core/utils/core-format';
import {
  CrmActivityDto,
  CrmPartnerContactDto,
  ErpBusinessPartnerDto,
  ErpDealLeadDto,
  ErpLedgerInvoiceDto,
  ErpSalesDocumentDto,
} from '../../../types/erp/erp.types';

type MainTab = 'EXISTING' | 'PROSPECTS';
type DrawerTab = 'SUMMARY' | 'ACTIVITIES' | 'TASKS' | 'CONTACTS' | 'DEALS' | 'DOCS' | 'INVOICES';
type TermsFilter = 'ALL' | 'CASH' | 'SHORT' | 'LONG';
type ReviewFilter = 'ALL' | 'HIGH' | 'MID' | 'LOW';
type EntityType = 'COMPANY' | 'INDIVIDUAL';

interface ExistingCustomerRow {
  partner: ErpBusinessPartnerDto;
  ownerName: string | null;
  relatedDeals: ErpDealLeadDto[];
}

interface ProspectRow {
  deal: ErpDealLeadDto;
  entityType: EntityType;
  contactChannel: string | null;
  stageLabelTh: string;
  stageLabelEn: string;
}

const COMPANY_HINT = /(บริษัท|จำกัด|หจก|ห้างหุ้นส่วน|บมจ|co\.?,?\s*ltd|ltd\.?|inc\.?|corp\.?|group|partners|holdings|plc)/i;

@Component({
  selector: 'app-crm-customers-page',
  imports: [
    FormsModule,
    RouterLink,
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
          <h1 class="sr-page-title">{{ isThai() ? 'ลูกค้า & หาลูกค้าใหม่' : 'Customers & Prospects' }}</h1>
          <p class="sr-page-subtitle">{{ isThai() ? 'แยกดูแลลูกค้าปัจจุบัน (เช็ครีวิว/เครดิต) และติดตามหาลูกค้าใหม่ครบทุกขั้นตอนการขาย' : 'Manage existing accounts with review tracking and run new-customer outreach.' }}</p>
        </div>
        <div class="sr-header-actions">
          <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="sidebarOpen.set(!sidebarOpen())">
            {{ sidebarOpen() ? (isThai() ? 'ซ่อนตัวกรอง' : 'Hide Filters') : (isThai() ? 'แสดงตัวกรอง' : 'Show Filters') }}
          </button>
          <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" [disabled]="activeCount() === 0" (click)="exportCsv()">{{ isThai() ? 'ส่งออก CSV' : 'Export CSV' }}</button>
          <button type="button" class="sr-btn sr-btn--primary sr-btn--sm" (click)="openCreate()">{{ isThai() ? 'เพิ่มลูกค้าใหม่' : 'New Customer' }}</button>
        </div>
      </header>

      <!-- 2 MAIN TABS -->
      <div class="crm-tabs-bar" role="tablist">
        <button type="button" role="tab" class="crm-tabs-bar__btn" [class.is-active]="mainTab() === 'EXISTING'" [attr.aria-selected]="mainTab() === 'EXISTING'" (click)="setMainTab('EXISTING')">
          <span>{{ isThai() ? 'ลูกค้าปัจจุบัน' : 'Existing Customers' }}</span>
          <span class="crm-tabs-bar__count tabular-nums">{{ customers().length }}</span>
        </button>
        <button type="button" role="tab" class="crm-tabs-bar__btn" [class.is-active]="mainTab() === 'PROSPECTS'" [attr.aria-selected]="mainTab() === 'PROSPECTS'" (click)="setMainTab('PROSPECTS')">
          <span>{{ isThai() ? 'หาลูกค้าใหม่' : 'New Prospects' }}</span>
          <span class="crm-tabs-bar__count tabular-nums">{{ prospectRows().length }}</span>
        </button>
      </div>

      <div class="crm-split" [class.crm-split--collapsed]="!sidebarOpen()">
        @if (sidebarOpen()) {
          <aside class="crm-sidebar" [attr.aria-label]="isThai() ? 'ตัวกรองลูกค้า' : 'Customer filters'">
            <div class="crm-sidebar__head">
              <strong class="sr-cell-strong">{{ isThai() ? 'ตัวกรอง' : 'Filters' }}</strong>
              <div style="display:flex;gap:8px;align-items:center;">
                @if (hasActiveFilters()) {
                  <button type="button" class="sr-link-btn" (click)="clearFilters()">{{ isThai() ? 'ล้าง' : 'Clear' }}</button>
                }
                <button type="button" class="sr-link-btn" (click)="sidebarOpen.set(false)" [attr.aria-label]="isThai() ? 'พับเก็บตัวกรอง' : 'Collapse filters'">«</button>
              </div>
            </div>

            <!-- Accordion: Owner -->
            <div class="crm-filter-group">
              <button type="button" class="crm-accordion-btn" (click)="toggleSection('owner')" [attr.aria-expanded]="openSections().owner">
                <span>{{ isThai() ? 'ผู้ดูแล (Owner)' : 'Owner' }}</span>
                <span class="crm-accordion-btn__icon" [class.is-open]="openSections().owner">▾</span>
              </button>
              @if (openSections().owner) {
                @for (opt of ownerFilterList(); track opt.value) {
                  <button type="button" class="crm-filter-opt" [class.is-active]="ownerFilter() === opt.value" (click)="setOwner(opt.value)">
                    <span>{{ opt.label }}</span>
                    <span class="tabular-nums">{{ opt.count }}</span>
                  </button>
                }
              }
            </div>

            @if (mainTab() === 'EXISTING') {
              <!-- Accordion: Review Score -->
              <div class="crm-filter-group">
                <button type="button" class="crm-accordion-btn" (click)="toggleSection('review')" [attr.aria-expanded]="openSections().review">
                  <span>{{ isThai() ? 'คะแนนรีวิว' : 'Review Score' }}</span>
                  <span class="crm-accordion-btn__icon" [class.is-open]="openSections().review">▾</span>
                </button>
                @if (openSections().review) {
                  @for (opt of reviewFilterList(); track opt.value) {
                    <button type="button" class="crm-filter-opt" [class.is-active]="reviewFilter() === opt.value" (click)="setReview(opt.value)">
                      <span>{{ opt.label }}</span>
                      @if (reviewFilter() === opt.value) { <span>✓</span> }
                    </button>
                  }
                }
              </div>

              <!-- Accordion: Payment Terms -->
              <div class="crm-filter-group">
                <button type="button" class="crm-accordion-btn" (click)="toggleSection('terms')" [attr.aria-expanded]="openSections().terms">
                  <span>{{ isThai() ? 'เงื่อนไขเครดิต' : 'Payment Terms' }}</span>
                  <span class="crm-accordion-btn__icon" [class.is-open]="openSections().terms">▾</span>
                </button>
                @if (openSections().terms) {
                  @for (opt of termsFilterList(); track opt.value) {
                    <button type="button" class="crm-filter-opt" [class.is-active]="termsFilter() === opt.value" (click)="setTerms(opt.value)">
                      <span>{{ opt.label }}</span>
                      @if (termsFilter() === opt.value) { <span>✓</span> }
                    </button>
                  }
                }
              </div>
            } @else {
              <!-- Accordion: Sales Stage -->
              <div class="crm-filter-group">
                <button type="button" class="crm-accordion-btn" (click)="toggleSection('stage')" [attr.aria-expanded]="openSections().stage">
                  <span>{{ isThai() ? 'ลำดับการขาย' : 'Sales Stage' }}</span>
                  <span class="crm-accordion-btn__icon" [class.is-open]="openSections().stage">▾</span>
                </button>
                @if (openSections().stage) {
                  @for (opt of stageFilterList(); track opt.value) {
                    <button type="button" class="crm-filter-opt" [class.is-active]="stageFilter() === opt.value" (click)="setStage(opt.value)">
                      <span>{{ opt.label }}</span>
                      <span class="tabular-nums">{{ opt.count }}</span>
                    </button>
                  }
                }
              </div>

              <!-- Accordion: Entity Type -->
              <div class="crm-filter-group">
                <button type="button" class="crm-accordion-btn" (click)="toggleSection('entity')" [attr.aria-expanded]="openSections().entity">
                  <span>{{ isThai() ? 'ประเภท' : 'Entity Type' }}</span>
                  <span class="crm-accordion-btn__icon" [class.is-open]="openSections().entity">▾</span>
                </button>
                @if (openSections().entity) {
                  <button type="button" class="crm-filter-opt" [class.is-active]="entityFilter() === 'ALL'" (click)="setEntity('ALL')">
                    <span>{{ isThai() ? 'ทั้งหมด' : 'All' }}</span>@if (entityFilter() === 'ALL') { <span>✓</span> }
                  </button>
                  <button type="button" class="crm-filter-opt" [class.is-active]="entityFilter() === 'COMPANY'" (click)="setEntity('COMPANY')">
                    <span>{{ isThai() ? 'บริษัท' : 'Company' }}</span>@if (entityFilter() === 'COMPANY') { <span>✓</span> }
                  </button>
                  <button type="button" class="crm-filter-opt" [class.is-active]="entityFilter() === 'INDIVIDUAL'" (click)="setEntity('INDIVIDUAL')">
                    <span>{{ isThai() ? 'บุคคล' : 'Individual' }}</span>@if (entityFilter() === 'INDIVIDUAL') { <span>✓</span> }
                  </button>
                }
              </div>
            }
          </aside>
        }

        <div class="crm-main">
          <div class="sr-toolbar">
            <input type="search" class="sr-toolbar__search" [ngModel]="searchQuery()" (ngModelChange)="onSearch($event)" [placeholder]="mainTab() === 'EXISTING' ? (isThai() ? 'ค้นหาชื่อบริษัท รหัส หรือผู้ดูแล...' : 'Search company, code, or owner...') : (isThai() ? 'ค้นหาชื่อลูกค้า สินค้าที่สนใจ หรือผู้ดูแล...' : 'Search prospect, interest, or owner...')" />
          </div>

          @if (toastMessage()) { <div class="sr-toast-inline" role="status">{{ toastMessage() }}</div> }

          @if (loading()) {
            <div class="sr-table-panel"><div class="sr-skeleton-stack"><div class="sr-skeleton-row"></div><div class="sr-skeleton-row"></div><div class="sr-skeleton-row"></div></div></div>
          } @else if (errorMessage()) {
            <div class="sr-error-banner" role="alert">
              <app-status-indicator tone="danger" [label]="isThai() ? 'โหลดข้อมูลไม่สำเร็จ' : 'Failed to load data'" />
              <p class="sr-error-banner__detail">{{ errorMessage() }}</p>
              <div><button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="load()">{{ isThai() ? 'ลองใหม่' : 'Retry' }}</button></div>
            </div>
          } @else if (mainTab() === 'EXISTING') {
            @if (filteredExisting().length === 0) {
              <div class="sr-table-panel"><app-empty-state [title]="isThai() ? 'ไม่พบลูกค้าปัจจุบันตามเงื่อนไข' : 'No existing customers found'" [actionLabel]="isThai() ? 'เพิ่มลูกค้าใหม่' : 'New Customer'" (action)="openCreate()" /></div>
            } @else {
              <div class="sr-table-panel">
                <div class="sr-table-scroll">
                  <table class="sr-table">
                    <thead>
                      <tr>
                        <th>{{ isThai() ? 'ชื่อบริษัท / รหัส' : 'Company / Code' }}</th>
                        <th class="col-numeric">{{ isThai() ? 'คะแนนรีวิว' : 'Review' }}</th>
                        <th class="col-numeric">{{ isThai() ? 'วงเงินเครดิต' : 'Credit Limit' }}</th>
                        <th class="col-numeric">{{ isThai() ? 'เครดิต (วัน)' : 'Terms' }}</th>
                        <th>{{ isThai() ? 'สถานะ' : 'Status' }}</th>
                        <th>{{ isThai() ? 'ผู้ดูแล' : 'Owner' }}</th>
                      </tr>
                    </thead>
                    <tbody>
                      @for (row of pagedExisting(); track row.partner.id) {
                        <tr class="crm-row-click" tabindex="0" (click)="openExistingDetail(row)" (keydown.enter)="openExistingDetail(row)">
                          <td>
                            <div class="sr-cell-strong">{{ row.partner.name }}</div>
                            <div class="sr-cell-sub tabular-nums">{{ row.partner.partnerCode }} · {{ row.partner.taxId || '—' }}</div>
                          </td>
                          <td class="col-numeric tabular-nums">
                            <div>{{ row.partner.scorecardRating.toFixed(1) }} / 5.0</div>
                            <div class="sr-cell-sub">{{ reviewLabel(row.partner.scorecardRating) }}</div>
                          </td>
                          <td class="col-numeric tabular-nums">฿{{ fmtMoney(row.partner.creditLimit) }}</td>
                          <td class="col-numeric tabular-nums">{{ row.partner.paymentTermsDays }}</td>
                          <td><app-status-indicator [tone]="toneOf(row.partner.status)" [label]="row.partner.status" /></td>
                          <td>
                            @if (row.ownerName) {
                              <span class="crm-owner-cell"><span class="crm-owner-dot">{{ initialsOf(row.ownerName) }}</span><span>{{ row.ownerName }}</span></span>
                            } @else {
                              <span class="sr-cell-sub">{{ isThai() ? 'ยังไม่ระบุ' : 'Unassigned' }}</span>
                            }
                          </td>
                        </tr>
                      }
                    </tbody>
                  </table>
                </div>
                <div class="sr-pagination">
                  <span class="sr-pagination__info">{{ isThai() ? 'หน้า' : 'Page' }} {{ page() }} / {{ totalPages() }} · {{ filteredExisting().length }} {{ isThai() ? 'ราย' : 'accounts' }}</span>
                  <div class="sr-pagination__controls">
                    <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" [disabled]="page() <= 1" (click)="setPage(page() - 1)">{{ isThai() ? 'ก่อนหน้า' : 'Prev' }}</button>
                    <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" [disabled]="page() >= totalPages()" (click)="setPage(page() + 1)">{{ isThai() ? 'ถัดไป' : 'Next' }}</button>
                  </div>
                </div>
              </div>
            }
          } @else {
            @if (filteredProspects().length === 0) {
              <div class="sr-table-panel"><app-empty-state [title]="isThai() ? 'ไม่พบรายการหาลูกค้าใหม่' : 'No prospects found'" [actionLabel]="isThai() ? 'ไปหน้าไปป์ไลน์' : 'Open Pipeline'" (action)="goToPipeline()" /></div>
            } @else {
              <div class="sr-table-panel">
                <div class="sr-table-scroll">
                  <table class="sr-table">
                    <thead>
                      <tr>
                        <th>{{ isThai() ? 'ชื่อ' : 'Name' }}</th>
                        <th>{{ isThai() ? 'ประเภท' : 'Type' }}</th>
                        <th>{{ isThai() ? 'การติดต่อ' : 'Channel' }}</th>
                        <th>{{ isThai() ? 'ลำดับการขาย' : 'Sales Stage' }}</th>
                        <th>{{ isThai() ? 'สนใจสินค้าอะไร' : 'Interest' }}</th>
                        <th>{{ isThai() ? 'ใครดูแล' : 'Owner' }}</th>
                      </tr>
                    </thead>
                    <tbody>
                      @for (p of pagedProspects(); track p.deal.id) {
                        <tr class="crm-row-click" tabindex="0" (click)="openProspectDetail(p)" (keydown.enter)="openProspectDetail(p)">
                          <td>
                            <div class="sr-cell-strong">{{ p.deal.customerName || p.deal.title }}</div>
                            <div class="sr-cell-sub tabular-nums">{{ p.deal.dealCode }}@if (p.deal.contactPhone) { · {{ p.deal.contactPhone }} }</div>
                          </td>
                          <td class="sr-cell-sub">{{ p.entityType === 'COMPANY' ? (isThai() ? 'บริษัท' : 'Company') : (isThai() ? 'บุคคล' : 'Individual') }}</td>
                          <td class="sr-cell-sub">{{ p.contactChannel || (isThai() ? 'ยังไม่ระบุ' : 'Not logged') }}</td>
                          <td><app-status-indicator [tone]="toneOf(p.deal.stage)" [label]="isThai() ? p.stageLabelTh : p.stageLabelEn" /></td>
                          <td>
                            <div>{{ p.deal.interestedProduct || p.deal.title }}</div>
                            <div class="sr-cell-sub tabular-nums">฿{{ fmtMoney(p.deal.expectedValue) }}</div>
                          </td>
                          <td>
                            @if (p.deal.ownerName) {
                              <span class="crm-owner-cell"><span class="crm-owner-dot">{{ initialsOf(p.deal.ownerName) }}</span><span>{{ p.deal.ownerName }}</span></span>
                            } @else {
                              <span class="sr-cell-sub">{{ isThai() ? 'ยังไม่ระบุ' : 'Unassigned' }}</span>
                            }
                          </td>
                        </tr>
                      }
                    </tbody>
                  </table>
                </div>
                <div class="sr-pagination">
                  <span class="sr-pagination__info">{{ isThai() ? 'หน้า' : 'Page' }} {{ page() }} / {{ totalPages() }} · {{ filteredProspects().length }} {{ isThai() ? 'รายการ' : 'prospects' }}</span>
                  <div class="sr-pagination__controls">
                    <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" [disabled]="page() <= 1" (click)="setPage(page() - 1)">{{ isThai() ? 'ก่อนหน้า' : 'Prev' }}</button>
                    <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" [disabled]="page() >= totalPages()" (click)="setPage(page() + 1)">{{ isThai() ? 'ถัดไป' : 'Next' }}</button>
                  </div>
                </div>
              </div>
            }
          }
        </div>
      </div>

      <!-- SLIDE-OVER DRAWER (Attio / Linear Clean Workspace) -->
      <app-slide-over-drawer [open]="drawerOpen()" [title]="drawerTitle()" (close)="drawerOpen.set(false)">
        @if (drawerMode() === 'EXISTING_DETAIL' && selectedExisting(); as row) {
          <div class="sr-form-stack" style="gap: 0;">
            <div class="crm-d-hero">
              <div class="crm-d-avatar" aria-hidden="true">{{ initialsOf(row.partner.name) }}</div>
              <div class="crm-d-head">
                <div class="crm-d-title-row">
                  <h2 class="crm-d-title">{{ row.partner.name }}</h2>
                  <button type="button" class="crm-d-icon-btn" (click)="openEdit(row.partner)" [title]="isThai() ? 'แก้ไข' : 'Edit'" [attr.aria-label]="isThai() ? 'แก้ไข' : 'Edit'">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>
                  </button>
                </div>
                <div class="crm-d-sub">
                  <span class="tabular-nums">{{ row.partner.partnerCode }}</span>
                  <span>·</span>
                  <app-status-indicator [tone]="toneOf(row.partner.status)" [label]="row.partner.status" />
                  @if (row.partner.industry) { <span>·</span><span>{{ row.partner.industry }}</span> }
                </div>
                <div class="crm-d-actions">
                  <a class="crm-d-action-btn" [class.is-disabled]="!(row.partner.phone || primaryContact()?.phone)" [attr.href]="(row.partner.phone || primaryContact()?.phone) ? 'tel:' + (row.partner.phone || primaryContact()!.phone) : null">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.8 19.8 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.8 19.8 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
                    <span>{{ isThai() ? 'โทร' : 'Call' }}</span>
                  </a>
                  <a class="crm-d-action-btn" [class.is-disabled]="!(row.partner.email || primaryContact()?.email)" [attr.href]="(row.partner.email || primaryContact()?.email) ? 'mailto:' + (row.partner.email || primaryContact()!.email) : null">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>
                    <span>{{ isThai() ? 'อีเมล' : 'Email' }}</span>
                  </a>
                  @if (row.partner.address) {
                    <a class="crm-d-action-btn" [href]="'https://www.google.com/maps/search/?api=1&query=' + encodeQuery(row.partner.address + ' ' + (row.partner.province || ''))" target="_blank" rel="noopener">
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
                      <span>{{ isThai() ? 'แผนที่' : 'Map' }}</span>
                    </a>
                  }
                  <a class="crm-d-action-btn" [routerLink]="['/crm/customers', row.partner.id]">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><path d="M15 3h6v6"/><path d="M10 14 21 3"/></svg>
                    <span>{{ isThai() ? 'หน้าเต็ม' : 'Open' }}</span>
                  </a>
                </div>
              </div>
            </div>

            <div class="crm-d-tabs" role="tablist">
              <button type="button" class="crm-d-tab" [class.is-active]="drawerTab() === 'SUMMARY'" (click)="drawerTab.set('SUMMARY')">{{ isThai() ? 'หน้าหลัก' : 'Overview' }}</button>
              <button type="button" class="crm-d-tab" [class.is-active]="drawerTab() === 'ACTIVITIES'" (click)="drawerTab.set('ACTIVITIES')">{{ isThai() ? 'กิจกรรม' : 'Activity' }}<span class="crm-d-count tabular-nums">{{ drawerActivities().length }}</span></button>
              <button type="button" class="crm-d-tab" [class.is-active]="drawerTab() === 'TASKS'" (click)="drawerTab.set('TASKS')">{{ isThai() ? 'งาน' : 'Tasks' }}<span class="crm-d-count tabular-nums">{{ drawerTasks().length }}</span></button>
              <button type="button" class="crm-d-tab" [class.is-active]="drawerTab() === 'CONTACTS'" (click)="drawerTab.set('CONTACTS')">{{ isThai() ? 'ผู้ติดต่อ' : 'People' }}<span class="crm-d-count tabular-nums">{{ drawerContacts().length }}</span></button>
              <button type="button" class="crm-d-tab" [class.is-active]="drawerTab() === 'DEALS'" (click)="drawerTab.set('DEALS')">{{ isThai() ? 'ดีล' : 'Deals' }}<span class="crm-d-count tabular-nums">{{ row.relatedDeals.length }}</span></button>
              <button type="button" class="crm-d-tab" [class.is-active]="drawerTab() === 'DOCS'" (click)="drawerTab.set('DOCS')">{{ isThai() ? 'เอกสาร' : 'Docs' }}<span class="crm-d-count tabular-nums">{{ drawerDocs().length }}</span></button>
              <button type="button" class="crm-d-tab" [class.is-active]="drawerTab() === 'INVOICES'" (click)="drawerTab.set('INVOICES')">{{ isThai() ? 'บิล' : 'AR' }}<span class="crm-d-count tabular-nums">{{ drawerInvoices().length }}</span></button>
            </div>

            @switch (drawerTab()) {
              @case ('SUMMARY') {
                <div class="crm-d-kpi-strip">
                  <div>
                    <div class="crm-d-kpi__label">{{ isThai() ? 'คะแนนรีวิว' : 'Review' }}</div>
                    <div class="crm-d-kpi__val tabular-nums">{{ row.partner.scorecardRating.toFixed(1) }} / 5.0</div>
                  </div>
                  <div>
                    <div class="crm-d-kpi__label">{{ isThai() ? 'วงเงินเครดิต' : 'Credit' }}</div>
                    <div class="crm-d-kpi__val tabular-nums">฿{{ fmtMoney(row.partner.creditLimit) }}</div>
                  </div>
                  <div>
                    <div class="crm-d-kpi__label">{{ isThai() ? 'เครดิตเทอม' : 'Terms' }}</div>
                    <div class="crm-d-kpi__val tabular-nums">{{ row.partner.paymentTermsDays }} {{ isThai() ? 'วัน' : 'd' }}</div>
                  </div>
                  <div>
                    <div class="crm-d-kpi__label">{{ isThai() ? 'ผู้ดูแล' : 'Owner' }}</div>
                    <div class="crm-d-kpi__val">{{ row.ownerName || '—' }}</div>
                  </div>
                </div>

                <div class="crm-d-section">
                  <div class="crm-d-section__title">{{ isThai() ? 'ข้อมูลติดต่อ' : 'Contact Details' }}</div>
                  <div class="crm-d-props">
                    <div class="crm-d-prop"><span class="crm-d-prop__k">{{ isThai() ? 'โทรศัพท์' : 'Phone' }}</span><span class="crm-d-prop__v tabular-nums">{{ row.partner.phone || '—' }}</span></div>
                    <div class="crm-d-prop"><span class="crm-d-prop__k">{{ isThai() ? 'อีเมล' : 'Email' }}</span><span class="crm-d-prop__v">{{ row.partner.email || '—' }}</span></div>
                    <div class="crm-d-prop"><span class="crm-d-prop__k">{{ isThai() ? 'เว็บไซต์' : 'Website' }}</span><span class="crm-d-prop__v">{{ row.partner.website || '—' }}</span></div>
                    <div class="crm-d-prop">
                      <span class="crm-d-prop__k">{{ isThai() ? 'ที่อยู่' : 'Address' }}</span>
                      <span class="crm-d-prop__v">{{ row.partner.address || '—' }} @if (row.partner.province) { {{ row.partner.province }} }</span>
                    </div>
                  </div>
                </div>

                <div class="crm-d-section">
                  <div class="crm-d-section__title">{{ isThai() ? 'ข้อมูลธุรกิจ' : 'Business Details' }}</div>
                  <div class="crm-d-props">
                    <div class="crm-d-prop"><span class="crm-d-prop__k">{{ isThai() ? 'ประเภท' : 'Type' }}</span><span class="crm-d-prop__v">{{ row.partner.entityType === 'INDIVIDUAL' ? (isThai() ? 'บุคคล' : 'Individual') : (isThai() ? 'บริษัท' : 'Company') }}</span></div>
                    <div class="crm-d-prop"><span class="crm-d-prop__k">{{ isThai() ? 'อุตสาหกรรม' : 'Industry' }}</span><span class="crm-d-prop__v">{{ row.partner.industry || '—' }}</span></div>
                    <div class="crm-d-prop"><span class="crm-d-prop__k">{{ isThai() ? 'แหล่งที่มา' : 'Source' }}</span><span class="crm-d-prop__v">{{ row.partner.source || '—' }}</span></div>
                    <div class="crm-d-prop"><span class="crm-d-prop__k">{{ isThai() ? 'เลขผู้เสียภาษี' : 'Tax ID' }}</span><span class="crm-d-prop__v tabular-nums">{{ row.partner.taxId || '—' }}</span></div>
                    @if (splitTags(row.partner.tags).length > 0) {
                      <div class="crm-d-prop">
                        <span class="crm-d-prop__k">Tags</span>
                        <span class="crm-d-tags">
                          @for (tag of splitTags(row.partner.tags); track tag) { <span class="crm-d-tag">{{ tag }}</span> }
                        </span>
                      </div>
                    }
                  </div>
                </div>

                @if (row.partner.notes) {
                  <div class="crm-d-section">
                    <div class="crm-d-section__title">{{ isThai() ? 'บันทึกภายใน' : 'Internal Note' }}</div>
                    <p class="crm-d-note">{{ row.partner.notes }}</p>
                  </div>
                }

                <div class="crm-d-section">
                  <div class="crm-d-section__title">
                    <span>{{ isThai() ? 'กิจกรรมล่าสุด' : 'Recent Activity' }}</span>
                    <button type="button" class="sr-link-btn" (click)="drawerTab.set('ACTIVITIES')">{{ isThai() ? 'ดูทั้งหมด' : 'View all' }}</button>
                  </div>
                  @if (drawerActivities().length === 0) {
                    <div class="sr-cell-sub">{{ isThai() ? 'ยังไม่มีบันทึกกิจกรรม' : 'No activities logged yet.' }}</div>
                  } @else {
                    <ul class="crm-d-tl">
                      @for (a of drawerActivities().slice(0, 4); track a.id) {
                        <li class="crm-d-tl__item">
                          <span class="crm-owner-dot" aria-hidden="true">{{ initialsOf(a.ownerName || 'SR') }}</span>
                          <div class="crm-d-tl__body">
                            <div class="crm-d-tl__row">
                              <span class="crm-d-tl__title">{{ a.subject }}</span>
                              <span class="crm-d-tl__meta tabular-nums">{{ fmtDate(a.createdAt) }}</span>
                            </div>
                            <div class="crm-d-tl__row">
                              <span class="crm-d-tl__desc">{{ a.ownerName || '—' }} · {{ a.activityType }}@if (a.description) { · {{ a.description }} }</span>
                              <app-status-indicator [tone]="toneOf(a.status)" [label]="a.status" />
                            </div>
                          </div>
                        </li>
                      }
                    </ul>
                  }
                </div>
              }
              @case ('ACTIVITIES') {
                <form class="sr-form-stack" (ngSubmit)="addDrawerActivity()">
                  <div class="sr-form-grid-2">
                    <app-select-dropdown size="sm" [options]="activityTypeOptions" [value]="actForm.activityType" (valueChange)="actForm.activityType = $event" ariaLabel="Activity type" />
                    <input class="sr-field-input" [(ngModel)]="actForm.subject" name="actSubject" required [placeholder]="isThai() ? 'หัวข้อกิจกรรม...' : 'Activity subject...'" />
                  </div>
                  <div class="sr-form-actions">
                    <button type="submit" class="sr-btn sr-btn--primary sr-btn--sm" [disabled]="saving() || !actForm.subject.trim()">{{ isThai() ? 'บันทึกกิจกรรม' : 'Log Activity' }}</button>
                  </div>
                </form>
                @if (drawerActivities().length === 0) {
                  <div class="sr-cell-sub">{{ isThai() ? 'ยังไม่มีกิจกรรม' : 'No activities yet.' }}</div>
                } @else {
                  <ul class="crm-d-tl">
                    @for (a of drawerActivities(); track a.id) {
                      <li class="crm-d-tl__item">
                        <span class="crm-owner-dot" aria-hidden="true">{{ initialsOf(a.ownerName || 'SR') }}</span>
                        <div class="crm-d-tl__body">
                          <div class="crm-d-tl__meta"><strong>{{ a.ownerName || '—' }}</strong> · {{ a.activityType }} · <span class="tabular-nums">{{ fmtDate(a.createdAt) }}</span></div>
                          <div class="crm-d-tl__card">
                            <div class="crm-feed__top"><strong class="sr-cell-strong">{{ a.subject }}</strong><app-status-indicator [tone]="toneOf(a.status)" [label]="a.status" /></div>
                            @if (a.description) { <div class="sr-cell-sub">{{ a.description }}</div> }
                          </div>
                        </div>
                      </li>
                    }
                  </ul>
                }
              }
              @case ('CONTACTS') {
                @if (contactsLoading()) {
                  <div class="sr-cell-sub">{{ isThai() ? 'กำลังโหลดผู้ติดต่อ...' : 'Loading contacts...' }}</div>
                } @else if (drawerContacts().length === 0) {
                  <div class="sr-cell-sub">{{ isThai() ? 'ยังไม่มีรายชื่อผู้ติดต่อ' : 'No contacts yet.' }}</div>
                } @else {
                  <ul class="crm-drawer-list">
                    @for (ct of drawerContacts(); track ct.id) {
                      <li>
                        <div>
                          <strong class="sr-cell-strong">{{ ct.fullName }}</strong>
                          <div class="sr-cell-sub">{{ ct.title || ct.decisionRole || '—' }} · {{ ct.phone || '—' }} · {{ ct.email || '—' }}</div>
                        </div>
                      </li>
                    }
                  </ul>
                }
              }
              @case ('TASKS') {
                <form class="sr-form-stack" (ngSubmit)="addQuickTask()">
                  <div class="sr-field"><input class="sr-field-input" [(ngModel)]="taskSubject" name="taskSubject" required [placeholder]="isThai() ? 'เพิ่มงานติดตามใหม่...' : 'Add follow-up task...'" /></div>
                  <div class="sr-form-actions"><button type="submit" class="sr-btn sr-btn--primary sr-btn--sm" [disabled]="saving() || !taskSubject.trim()">{{ isThai() ? 'เพิ่มงาน' : 'Add Task' }}</button></div>
                </form>
                @if (drawerTasks().length === 0) {
                  <div class="sr-cell-sub">{{ isThai() ? 'ยังไม่มีงานติดตาม' : 'No tasks yet.' }}</div>
                } @else {
                  <ul class="crm-drawer-list">
                    @for (t of drawerTasks(); track t.id) {
                      <li>
                        <div>
                          <strong class="sr-cell-strong">{{ t.subject }}</strong>
                          <div class="sr-cell-sub">{{ t.ownerName || '—' }} · <span class="tabular-nums">{{ t.dueAt ? fmtDate(t.dueAt) : '—' }}</span></div>
                        </div>
                        @if (t.status !== 'COMPLETED') {
                          <button type="button" class="sr-link-btn" (click)="completeDrawerTask(t)">{{ isThai() ? 'เสร็จสิ้น' : 'Done' }}</button>
                        } @else {
                          <app-status-indicator tone="success" [label]="t.status" />
                        }
                      </li>
                    }
                  </ul>
                }
              }
              @case ('DOCS') {
                @if (drawerDocs().length === 0) {
                  <div class="sr-cell-sub">{{ isThai() ? 'ยังไม่มีใบเสนอราคาหรือใบสั่งขาย' : 'No quotations or sales orders yet.' }}</div>
                } @else {
                  <ul class="crm-drawer-list">
                    @for (doc of drawerDocs(); track doc.id) {
                      <li>
                        <div>
                          <a class="sr-link-btn sr-cell-strong" [routerLink]="['/crm/quotations', doc.id]">{{ doc.docNumber }}</a>
                          <div class="sr-cell-sub">{{ doc.docType }} · <span class="tabular-nums">{{ fmtDate(doc.issueDate) }}</span></div>
                        </div>
                        <div style="text-align:right;">
                          <strong class="tabular-nums">฿{{ fmtMoney(doc.totalAmount) }}</strong>
                          <div><app-status-indicator [tone]="toneOf(doc.status)" [label]="doc.status" /></div>
                        </div>
                      </li>
                    }
                  </ul>
                }
              }
              @case ('INVOICES') {
                @if (drawerInvoices().length === 0) {
                  <div class="sr-cell-sub">{{ isThai() ? 'ยังไม่มีใบแจ้งหนี้ลูกหนี้ (AR)' : 'No AR invoices yet.' }}</div>
                } @else {
                  <div class="crm-drawer-kv">
                    <div><div class="crm-drawer-kv__label">{{ isThai() ? 'ยอดรวมทั้งหมด' : 'Total Billed' }}</div><div class="crm-drawer-kv__val tabular-nums">฿{{ fmtMoney(drawerInvoiceTotals().total) }}</div></div>
                    <div><div class="crm-drawer-kv__label">{{ isThai() ? 'ยอดค้างชำระ' : 'Outstanding' }}</div><div class="crm-drawer-kv__val tabular-nums">฿{{ fmtMoney(drawerInvoiceTotals().balance) }}</div></div>
                  </div>
                  <ul class="crm-drawer-list">
                    @for (inv of drawerInvoices(); track inv.id) {
                      <li>
                        <div>
                          <strong class="sr-cell-strong tabular-nums">{{ inv.invoiceNumber }}</strong>
                          <div class="sr-cell-sub">{{ isThai() ? 'ครบกำหนด' : 'Due' }} <span class="tabular-nums">{{ fmtDate(inv.dueDate) }}</span></div>
                        </div>
                        <div style="text-align:right;">
                          <strong class="tabular-nums">฿{{ fmtMoney(inv.balance) }}</strong>
                          <div><app-status-indicator [tone]="toneOf(inv.status)" [label]="inv.status" /></div>
                        </div>
                      </li>
                    }
                  </ul>
                }
              }
              @case ('DEALS') {
                @if (row.relatedDeals.length === 0) {
                  <div class="sr-cell-sub">{{ isThai() ? 'ยังไม่มีดีลที่ผูกกับลูกค้านี้' : 'No related deals.' }}</div>
                } @else {
                  <ul class="crm-drawer-list">
                    @for (d of row.relatedDeals; track d.id) {
                      <li>
                        <div><a class="sr-link-btn sr-cell-strong" [routerLink]="['/crm/pipeline', d.id]">{{ d.title }}</a><div class="sr-cell-sub">{{ stageLabel(d.stage) }} · {{ d.ownerName || '—' }}</div></div>
                        <strong class="tabular-nums">฿{{ fmtMoney(d.expectedValue) }}</strong>
                      </li>
                    }
                  </ul>
                }
              }
            }

            <div class="sr-form-actions">
              <button type="button" class="sr-link-btn sr-link-btn--danger" (click)="promptDelete(row.partner)">{{ isThai() ? 'ลบ' : 'Delete' }}</button>
              <a class="sr-btn sr-btn--secondary sr-btn--sm" [routerLink]="['/crm/customers', row.partner.id]">{{ isThai() ? 'เปิดหน้าเต็ม' : 'Full Page' }}</a>
              <button type="button" class="sr-btn sr-btn--primary sr-btn--sm" (click)="openEdit(row.partner)">{{ isThai() ? 'แก้ไข / อัปเดตรีวิว' : 'Edit / Review' }}</button>
            </div>
          </div>
        } @else if (drawerMode() === 'PROSPECT_DETAIL' && selectedProspect(); as p) {
          <div class="sr-form-stack">
            <div class="crm-d-hero">
              <div class="crm-d-avatar" aria-hidden="true">{{ initialsOf(p.deal.customerName || p.deal.title) }}</div>
              <div class="crm-d-head">
                <div class="crm-d-title-row">
                  <app-status-indicator [tone]="toneOf(p.deal.stage)" [label]="''" />
                  <h2 class="crm-d-title">{{ p.deal.customerName || p.deal.title }}</h2>
                </div>
                <div class="crm-d-sub tabular-nums">{{ p.deal.dealCode }} · {{ isThai() ? p.stageLabelTh : p.stageLabelEn }}</div>
                <div class="crm-d-icons">
                  <a class="crm-d-icon-btn" [attr.href]="p.deal.contactPhone ? 'tel:' + p.deal.contactPhone : null" [style.pointer-events]="p.deal.contactPhone ? 'auto' : 'none'" [style.opacity]="p.deal.contactPhone ? 1 : 0.4" [title]="p.deal.contactPhone || (isThai() ? 'ยังไม่มีเบอร์โทร' : 'No phone')">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.8 19.8 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.8 19.8 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
                  </a>
                  <a class="crm-d-icon-btn" [attr.href]="p.deal.contactEmail ? 'mailto:' + p.deal.contactEmail : null" [style.pointer-events]="p.deal.contactEmail ? 'auto' : 'none'" [style.opacity]="p.deal.contactEmail ? 1 : 0.4" [title]="p.deal.contactEmail || (isThai() ? 'ยังไม่มีอีเมล' : 'No email')">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>
                  </a>
                  <a class="crm-d-icon-btn" [routerLink]="['/crm/pipeline', p.deal.id]" [title]="isThai() ? 'เปิดดีล' : 'Open deal'">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><path d="M15 3h6v6"/><path d="M10 14 21 3"/></svg>
                  </a>
                </div>
              </div>
            </div>

            <div class="crm-d-tabs" role="tablist">
              <button type="button" class="crm-d-tab" [class.is-active]="drawerTab() === 'SUMMARY'" (click)="drawerTab.set('SUMMARY')">{{ isThai() ? 'หน้าหลัก' : 'Overview' }}</button>
              <button type="button" class="crm-d-tab" [class.is-active]="drawerTab() === 'ACTIVITIES'" (click)="drawerTab.set('ACTIVITIES')">{{ isThai() ? 'กิจกรรม' : 'Activities' }} ({{ drawerActivities().length }})</button>
              <button type="button" class="crm-d-tab" [class.is-active]="drawerTab() === 'TASKS'" (click)="drawerTab.set('TASKS')">{{ isThai() ? 'งาน' : 'Tasks' }} ({{ drawerTasks().length }})</button>
              <button type="button" class="crm-d-tab" [class.is-active]="drawerTab() === 'DOCS'" (click)="drawerTab.set('DOCS')">{{ isThai() ? 'ใบเสนอราคา' : 'Quotes' }} ({{ drawerDocs().length }})</button>
            </div>

            @switch (drawerTab()) {
              @case ('SUMMARY') {
              <div class="crm-drawer-kv">
                <div><div class="crm-drawer-kv__label">{{ isThai() ? 'ประเภท' : 'Type' }}</div><div class="crm-drawer-kv__val">{{ p.entityType === 'COMPANY' ? (isThai() ? 'บริษัท' : 'Company') : (isThai() ? 'บุคคล' : 'Individual') }}</div></div>
                <div><div class="crm-drawer-kv__label">{{ isThai() ? 'ช่องทางติดต่อ' : 'Channel' }}</div><div class="crm-drawer-kv__val">{{ p.contactChannel || (isThai() ? 'ยังไม่ระบุ' : 'Not logged') }}</div></div>
                <div><div class="crm-drawer-kv__label">{{ isThai() ? 'เบอร์โทรศัพท์' : 'Phone' }}</div><div class="crm-drawer-kv__val tabular-nums">{{ p.deal.contactPhone || '—' }}</div></div>
                <div><div class="crm-drawer-kv__label">{{ isThai() ? 'อีเมล' : 'Email' }}</div><div class="crm-drawer-kv__val">{{ p.deal.contactEmail || '—' }}</div></div>
                <div><div class="crm-drawer-kv__label">{{ isThai() ? 'สนใจสินค้า / บริการ' : 'Interested Product' }}</div><div class="crm-drawer-kv__val">{{ p.deal.interestedProduct || p.deal.title }}</div></div>
                <div><div class="crm-drawer-kv__label">{{ isThai() ? 'มูลค่าคาดหวัง' : 'Expected Value' }}</div><div class="crm-drawer-kv__val tabular-nums">฿{{ fmtMoney(p.deal.expectedValue) }}</div></div>
                <div><div class="crm-drawer-kv__label">{{ isThai() ? 'แหล่งที่มา' : 'Source' }}</div><div class="crm-drawer-kv__val">{{ p.deal.source || '—' }}</div></div>
                <div><div class="crm-drawer-kv__label">Health Score</div><div class="crm-drawer-kv__val tabular-nums">{{ p.deal.healthScore }}%</div></div>
                <div><div class="crm-drawer-kv__label">{{ isThai() ? 'ผู้ดูแล' : 'Owner' }}</div><div class="crm-drawer-kv__val">{{ p.deal.ownerName || (isThai() ? 'ยังไม่ระบุ' : 'Unassigned') }}</div></div>
                <div><div class="crm-drawer-kv__label">{{ isThai() ? 'คาดปิดดีล' : 'Expected Close' }}</div><div class="crm-drawer-kv__val tabular-nums">{{ p.deal.expectedCloseDate ? fmtDate(p.deal.expectedCloseDate) : '—' }}</div></div>
              </div>
              @if (p.deal.notes) {
                <div class="crm-target__note">{{ p.deal.notes }}</div>
              }
              <div class="crm-filter-group__title">{{ isThai() ? 'กิจกรรมล่าสุด' : 'Recent Activity' }}</div>
              @if (drawerActivities().length === 0) {
                <div class="sr-cell-sub">{{ isThai() ? 'ยังไม่มีบันทึกกิจกรรมสำหรับดีลนี้' : 'No activities logged yet.' }}</div>
              } @else {
                <ul class="crm-d-tl">
                  @for (a of drawerActivities().slice(0, 5); track a.id) {
                    <li class="crm-d-tl__item">
                      <span class="crm-owner-dot" aria-hidden="true">{{ initialsOf(a.ownerName || 'SR') }}</span>
                      <div class="crm-d-tl__body">
                        <div class="crm-d-tl__meta"><strong>{{ a.ownerName || '—' }}</strong> · {{ a.activityType }} · <span class="tabular-nums">{{ fmtDate(a.createdAt) }}</span></div>
                        <div class="crm-d-tl__card">
                          <div class="crm-feed__top"><strong class="sr-cell-strong">{{ a.subject }}</strong><app-status-indicator [tone]="toneOf(a.status)" [label]="a.status" /></div>
                          @if (a.description) { <div class="sr-cell-sub">{{ a.description }}</div> }
                        </div>
                      </div>
                    </li>
                  }
                </ul>
              }
              }
              @case ('ACTIVITIES') {
              <form class="sr-form-stack" (ngSubmit)="addDrawerActivity()">
                <div class="sr-form-grid-2">
                  <app-select-dropdown size="sm" [options]="activityTypeOptions" [value]="actForm.activityType" (valueChange)="actForm.activityType = $event" ariaLabel="Activity type" />
                  <input class="sr-field-input" [(ngModel)]="actForm.subject" name="actSubjectP" required [placeholder]="isThai() ? 'หัวข้อกิจกรรม...' : 'Activity subject...'" />
                </div>
                <div class="sr-form-actions">
                  <button type="submit" class="sr-btn sr-btn--primary sr-btn--sm" [disabled]="saving() || !actForm.subject.trim()">{{ isThai() ? 'บันทึกกิจกรรม' : 'Log Activity' }}</button>
                </div>
              </form>
              @if (drawerActivities().length === 0) {
                <div class="sr-cell-sub">{{ isThai() ? 'ยังไม่มีกิจกรรม' : 'No activities yet.' }}</div>
              } @else {
                <ul class="crm-d-tl">
                  @for (a of drawerActivities(); track a.id) {
                    <li class="crm-d-tl__item">
                      <span class="crm-owner-dot" aria-hidden="true">{{ initialsOf(a.ownerName || 'SR') }}</span>
                      <div class="crm-d-tl__body">
                        <div class="crm-d-tl__meta"><strong>{{ a.ownerName || '—' }}</strong> · {{ a.activityType }} · <span class="tabular-nums">{{ fmtDate(a.createdAt) }}</span></div>
                        <div class="crm-d-tl__card">
                          <div class="crm-feed__top"><strong class="sr-cell-strong">{{ a.subject }}</strong><app-status-indicator [tone]="toneOf(a.status)" [label]="a.status" /></div>
                          @if (a.description) { <div class="sr-cell-sub">{{ a.description }}</div> }
                        </div>
                      </div>
                    </li>
                  }
                </ul>
              }
              }
              @case ('TASKS') {
                <form class="sr-form-stack" (ngSubmit)="addQuickTask()">
                  <div class="sr-field"><input class="sr-field-input" [(ngModel)]="taskSubject" name="taskSubjectP" required [placeholder]="isThai() ? 'เพิ่มงานติดตามใหม่...' : 'Add follow-up task...'" /></div>
                  <div class="sr-form-actions"><button type="submit" class="sr-btn sr-btn--primary sr-btn--sm" [disabled]="saving() || !taskSubject.trim()">{{ isThai() ? 'เพิ่มงาน' : 'Add Task' }}</button></div>
                </form>
                @if (drawerTasks().length === 0) {
                  <div class="sr-cell-sub">{{ isThai() ? 'ยังไม่มีงานติดตาม' : 'No tasks yet.' }}</div>
                } @else {
                  <ul class="crm-drawer-list">
                    @for (t of drawerTasks(); track t.id) {
                      <li>
                        <div>
                          <strong class="sr-cell-strong">{{ t.subject }}</strong>
                          <div class="sr-cell-sub">{{ t.ownerName || '—' }} · <span class="tabular-nums">{{ t.dueAt ? fmtDate(t.dueAt) : '—' }}</span></div>
                        </div>
                        @if (t.status !== 'COMPLETED') {
                          <button type="button" class="sr-link-btn" (click)="completeDrawerTask(t)">{{ isThai() ? 'เสร็จสิ้น' : 'Done' }}</button>
                        } @else {
                          <app-status-indicator tone="success" [label]="t.status" />
                        }
                      </li>
                    }
                  </ul>
                }
              }
              @case ('DOCS') {
                <div class="sr-form-actions" style="justify-content:flex-start;">
                  <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" [disabled]="saving()" (click)="convertDealToQuote(p.deal)">{{ isThai() ? 'สร้างใบเสนอราคาจากดีลนี้' : 'Create Quote from Deal' }}</button>
                </div>
                @if (drawerDocs().length === 0) {
                  <div class="sr-cell-sub">{{ isThai() ? 'ยังไม่มีใบเสนอราคาสำหรับดีลนี้' : 'No quotations yet.' }}</div>
                } @else {
                  <ul class="crm-drawer-list">
                    @for (doc of drawerDocs(); track doc.id) {
                      <li>
                        <div>
                          <a class="sr-link-btn sr-cell-strong" [routerLink]="['/crm/quotations', doc.id]">{{ doc.docNumber }}</a>
                          <div class="sr-cell-sub">{{ doc.docType }} · <span class="tabular-nums">{{ fmtDate(doc.issueDate) }}</span></div>
                        </div>
                        <div style="text-align:right;">
                          <strong class="tabular-nums">฿{{ fmtMoney(doc.totalAmount) }}</strong>
                          <div><app-status-indicator [tone]="toneOf(doc.status)" [label]="doc.status" /></div>
                        </div>
                      </li>
                    }
                  </ul>
                }
              }
            }

            <div class="sr-form-actions">
              <a class="sr-btn sr-btn--secondary sr-btn--sm" [routerLink]="['/crm/pipeline', p.deal.id]">{{ isThai() ? 'เปิดดีล' : 'Open Deal' }}</a>
              <button type="button" class="sr-btn sr-btn--primary sr-btn--sm" (click)="convertProspectToCustomer(p.deal)">{{ isThai() ? 'ย้ายเป็นลูกค้าปัจจุบัน' : 'Convert to Customer' }}</button>
            </div>
          </div>
        } @else {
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
              <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'คะแนนรีวิว (0-5)' : 'Review Score (0-5)' }}</label><input class="sr-field-input" type="number" min="0" max="5" step="0.1" [(ngModel)]="form.scorecardRating" name="scorecardRating" /></div>
              <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'สถานะ' : 'Status' }}</label><app-select-dropdown [options]="statusOptions" [value]="form.status" (valueChange)="form.status = $event" ariaLabel="Status" /></div>
            </div>
            <div class="sr-form-grid-2">
              <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'ประเภท' : 'Entity Type' }}</label><app-select-dropdown [options]="entityTypeOptions" [value]="form.entityType" (valueChange)="form.entityType = $event" ariaLabel="Entity Type" /></div>
              <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'ผู้ดูแลหลัก' : 'Owner' }}</label><input class="sr-field-input" [(ngModel)]="form.ownerName" name="ownerName" placeholder="Narin S." /></div>
            </div>
            <div class="sr-form-grid-2">
              <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'เบอร์โทรศัพท์' : 'Phone' }}</label><input class="sr-field-input" [(ngModel)]="form.phone" name="phone" placeholder="02-XXX-XXXX" /></div>
              <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'อีเมล' : 'Email' }}</label><input class="sr-field-input" type="email" [(ngModel)]="form.email" name="email" placeholder="contact@company.co.th" /></div>
            </div>
            <div class="sr-form-grid-2">
              <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'อุตสาหกรรม' : 'Industry' }}</label><input class="sr-field-input" [(ngModel)]="form.industry" name="industry" /></div>
              <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'แหล่งที่มา' : 'Source' }}</label><input class="sr-field-input" [(ngModel)]="form.source" name="source" placeholder="REFERRAL / WEBSITE / EVENT" /></div>
            </div>
            <div class="sr-form-grid-2">
              <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'จังหวัด' : 'Province' }}</label><input class="sr-field-input" [(ngModel)]="form.province" name="province" /></div>
              <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'เว็บไซต์' : 'Website' }}</label><input class="sr-field-input" [(ngModel)]="form.website" name="website" placeholder="https://" /></div>
            </div>
            <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'ที่อยู่' : 'Address' }}</label><input class="sr-field-input" [(ngModel)]="form.address" name="address" /></div>
            <div class="sr-field"><label class="sr-field-label">Tags</label><input class="sr-field-input" [(ngModel)]="form.tags" name="tags" placeholder="VIP,Enterprise" /></div>
            <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'หมายเหตุ / สรุปรีวิว' : 'Notes / Review Summary' }}</label><textarea class="sr-field-input" rows="2" [(ngModel)]="form.notes" name="notes"></textarea></div>
            <label style="display:flex;align-items:center;gap:8px;font-size:0.875rem;">
              <input type="checkbox" [(ngModel)]="form.isVendor" name="isVendor" />
              <span>{{ isThai() ? 'เป็นคู่ค้าจัดซื้อ (Vendor) ด้วย' : 'Also a procurement vendor' }}</span>
            </label>
            <div class="sr-form-actions">
              <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="drawerOpen.set(false)">{{ isThai() ? 'ยกเลิก' : 'Cancel' }}</button>
              <button type="submit" class="sr-btn sr-btn--primary sr-btn--sm" [disabled]="saving()">{{ isThai() ? 'บันทึก' : 'Save' }}</button>
            </div>
          </form>
        }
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

  protected readonly loading = signal(false);
  protected readonly saving = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly toastMessage = signal<string | null>(null);
  protected readonly customers = signal<ErpBusinessPartnerDto[]>([]);
  protected readonly deals = signal<ErpDealLeadDto[]>([]);
  protected readonly activities = signal<CrmActivityDto[]>([]);
  protected readonly salesDocs = signal<ErpSalesDocumentDto[]>([]);
  protected readonly arInvoices = signal<ErpLedgerInvoiceDto[]>([]);
  protected taskSubject = '';

  protected readonly mainTab = signal<MainTab>('EXISTING');
  protected readonly sidebarOpen = signal(true);
  protected readonly openSections = signal({ owner: true, review: true, terms: true, stage: true, entity: true });

  protected readonly ownerFilter = signal('ALL');
  protected readonly reviewFilter = signal<ReviewFilter>('ALL');
  protected readonly termsFilter = signal<TermsFilter>('ALL');
  protected readonly stageFilter = signal('ALL');
  protected readonly entityFilter = signal<'ALL' | EntityType>('ALL');
  protected readonly searchQuery = signal('');
  protected readonly page = signal(1);
  protected readonly pageSize = 15;

  protected readonly drawerOpen = signal(false);
  protected readonly drawerMode = signal<'EXISTING_DETAIL' | 'PROSPECT_DETAIL' | 'FORM'>('EXISTING_DETAIL');
  protected readonly drawerTab = signal<DrawerTab>('SUMMARY');
  protected readonly selectedExisting = signal<ExistingCustomerRow | null>(null);
  protected readonly selectedProspect = signal<ProspectRow | null>(null);
  protected readonly drawerContacts = signal<CrmPartnerContactDto[]>([]);
  protected readonly contactsLoading = signal(false);
  protected readonly editingItem = signal<ErpBusinessPartnerDto | null>(null);
  protected readonly deleteTarget = signal<ErpBusinessPartnerDto | null>(null);
  protected deleteConfirmText = '';

  protected readonly activityTypeOptions: ComboOption[] = [
    { value: 'CALL', label: 'CALL' },
    { value: 'MEETING', label: 'MEETING' },
    { value: 'VISIT', label: 'VISIT' },
    { value: 'NOTE', label: 'NOTE' },
    { value: 'TASK', label: 'TASK' },
  ];
  protected actForm = { activityType: 'CALL', subject: '' };

  protected readonly primaryContact = computed(() => {
    const list = this.drawerContacts();
    return list.find((c) => c.isPrimary) ?? list[0] ?? null;
  });

  protected readonly drawerActivities = computed(() => {
    const mode = this.drawerMode();
    if (mode === 'EXISTING_DETAIL') {
      const pid = this.selectedExisting()?.partner.id;
      return pid ? this.activities().filter((a) => a.partnerId === pid) : [];
    }
    if (mode === 'PROSPECT_DETAIL') {
      const did = this.selectedProspect()?.deal.id;
      return did ? this.activities().filter((a) => a.dealId === did) : [];
    }
    return [];
  });

  protected readonly drawerTasks = computed(() => this.drawerActivities().filter((a) => a.activityType === 'TASK'));

  protected readonly drawerDocs = computed(() => {
    const mode = this.drawerMode();
    if (mode === 'EXISTING_DETAIL') {
      const p = this.selectedExisting()?.partner;
      if (!p) return [];
      const name = p.name.trim().toLowerCase();
      return this.salesDocs().filter((d) => d.partnerId === p.id || d.customerName.trim().toLowerCase() === name);
    }
    if (mode === 'PROSPECT_DETAIL') {
      const deal = this.selectedProspect()?.deal;
      if (!deal) return [];
      const name = deal.customerName.trim().toLowerCase();
      return this.salesDocs().filter((d) => d.sourceDealId === deal.id || (name.length > 0 && d.customerName.trim().toLowerCase() === name));
    }
    return [];
  });

  protected readonly drawerInvoices = computed(() => {
    if (this.drawerMode() !== 'EXISTING_DETAIL') return [];
    const p = this.selectedExisting()?.partner;
    if (!p) return [];
    const name = p.name.trim().toLowerCase();
    return this.arInvoices().filter((i) => i.partnerName.trim().toLowerCase() === name);
  });

  protected readonly drawerInvoiceTotals = computed(() => {
    const list = this.drawerInvoices();
    return {
      total: list.reduce((s, i) => s + i.amount, 0),
      balance: list.reduce((s, i) => s + i.balance, 0),
    };
  });

  protected readonly entityTypeOptions: ComboOption[] = [
    { value: 'COMPANY', label: 'COMPANY' },
    { value: 'INDIVIDUAL', label: 'INDIVIDUAL' },
  ];

  protected form = {
    partnerCode: '', name: '', taxId: '', creditLimit: 0, scorecardRating: 4.0,
    paymentTermsDays: 30, isVendor: false, status: 'ACTIVE',
    entityType: 'COMPANY', phone: '', email: '', website: '',
    address: '', province: '', industry: '', source: '', ownerName: '', tags: '', notes: '',
  };

  protected readonly drawerTitle = computed(() => {
    const mode = this.drawerMode();
    if (mode === 'EXISTING_DETAIL') return this.isThai() ? 'ข้อมูลลูกค้าปัจจุบัน' : 'Customer Account';
    if (mode === 'PROSPECT_DETAIL') return this.isThai() ? 'ข้อมูลผู้มุ่งหวัง' : 'New Prospect';
    return this.editingItem()
      ? (this.isThai() ? 'แก้ไขข้อมูลลูกค้า / รีวิว' : 'Edit Customer / Review')
      : (this.isThai() ? 'เพิ่มลูกค้าใหม่' : 'New Customer');
  });

  protected readonly existingRows = computed<ExistingCustomerRow[]>(() => {
    const deals = this.deals();
    const activities = this.activities();
    return this.customers().map((c) => {
      const related = deals.filter((d) => d.partnerId === c.id || d.customerName.trim().toLowerCase() === c.name.trim().toLowerCase());
      const actOwner = activities.find((a) => a.partnerId === c.id && a.ownerName)?.ownerName ?? null;
      const dealOwner = related.find((d) => d.ownerName)?.ownerName ?? null;
      return { partner: c, ownerName: c.ownerName || dealOwner || actOwner, relatedDeals: related };
    });
  });

  protected readonly prospectRows = computed<ProspectRow[]>(() => {
    const activities = this.activities();
    return this.deals()
      .filter((d) => d.stage !== 'WON' && d.stage !== 'LOST')
      .map((d) => {
        const lastAct = activities.find((a) => a.dealId === d.id);
        const entityType: EntityType = d.entityType === 'INDIVIDUAL'
          ? 'INDIVIDUAL'
          : d.entityType === 'COMPANY'
            ? 'COMPANY'
            : (COMPANY_HINT.test(d.customerName || d.title) ? 'COMPANY' : 'INDIVIDUAL');
        return {
          deal: d,
          entityType,
          contactChannel: d.contactChannel || (lastAct ? lastAct.activityType : null),
          stageLabelTh: this.stageLabelTh(d.stage),
          stageLabelEn: d.stage,
        };
      });
  });

  protected readonly ownerFilterList = computed(() => {
    const owners = this.mainTab() === 'EXISTING'
      ? this.existingRows().map((r) => r.ownerName)
      : this.prospectRows().map((p) => p.deal.ownerName || null);
    const counts = new Map<string, number>();
    let unassigned = 0;
    for (const o of owners) {
      if (!o) { unassigned += 1; continue; }
      counts.set(o, (counts.get(o) ?? 0) + 1);
    }
    const items = [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([name, count]) => ({ value: name, label: name, count }));
    if (unassigned > 0) items.push({ value: '__NONE__', label: this.isThai() ? 'ยังไม่ระบุ' : 'Unassigned', count: unassigned });
    return [{ value: 'ALL', label: this.isThai() ? 'ทั้งหมด' : 'All', count: owners.length }, ...items];
  });

  protected readonly reviewFilterList = computed<{ value: ReviewFilter; label: string }[]>(() => [
    { value: 'ALL', label: this.isThai() ? 'ทั้งหมด' : 'All' },
    { value: 'HIGH', label: this.isThai() ? 'ดีเยี่ยม (4.5+)' : 'Excellent (4.5+)' },
    { value: 'MID', label: this.isThai() ? 'ปกติ (3.5–4.4)' : 'Good (3.5–4.4)' },
    { value: 'LOW', label: this.isThai() ? 'ต้องปรับปรุง (<3.5)' : 'Needs review (<3.5)' },
  ]);

  protected readonly termsFilterList = computed<{ value: TermsFilter; label: string }[]>(() => [
    { value: 'ALL', label: this.isThai() ? 'ทั้งหมด' : 'All' },
    { value: 'CASH', label: this.isThai() ? 'เงินสด (0 วัน)' : 'Cash (0 days)' },
    { value: 'SHORT', label: this.isThai() ? '1–30 วัน' : '1–30 days' },
    { value: 'LONG', label: this.isThai() ? 'มากกว่า 30 วัน' : '> 30 days' },
  ]);

  protected readonly stageFilterList = computed(() => {
    const list = this.prospectRows();
    const stages = ['LEAD', 'QUALIFIED', 'PROPOSAL', 'NEGOTIATION'];
    return [
      { value: 'ALL', label: this.isThai() ? 'ทั้งหมด' : 'All', count: list.length },
      ...stages.map((s) => ({
        value: s,
        label: this.isThai() ? this.stageLabelTh(s) : s,
        count: list.filter((p) => p.deal.stage === s).length,
      })),
    ];
  });

  protected readonly hasActiveFilters = computed(
    () =>
      this.searchQuery().trim().length > 0 ||
      this.ownerFilter() !== 'ALL' ||
      this.reviewFilter() !== 'ALL' ||
      this.termsFilter() !== 'ALL' ||
      this.stageFilter() !== 'ALL' ||
      this.entityFilter() !== 'ALL',
  );

  protected readonly filteredExisting = computed(() => {
    const q = this.searchQuery().trim().toLowerCase();
    const owner = this.ownerFilter();
    const rv = this.reviewFilter();
    const tm = this.termsFilter();
    return this.existingRows().filter((r) => {
      if (owner === '__NONE__' && r.ownerName !== null) return false;
      if (owner !== 'ALL' && owner !== '__NONE__' && r.ownerName !== owner) return false;
      if (rv === 'HIGH' && r.partner.scorecardRating < 4.5) return false;
      if (rv === 'MID' && (r.partner.scorecardRating < 3.5 || r.partner.scorecardRating >= 4.5)) return false;
      if (rv === 'LOW' && r.partner.scorecardRating >= 3.5) return false;
      if (tm === 'CASH' && r.partner.paymentTermsDays !== 0) return false;
      if (tm === 'SHORT' && (r.partner.paymentTermsDays < 1 || r.partner.paymentTermsDays > 30)) return false;
      if (tm === 'LONG' && r.partner.paymentTermsDays <= 30) return false;
      if (!q) return true;
      return r.partner.name.toLowerCase().includes(q) || r.partner.partnerCode.toLowerCase().includes(q) || (r.ownerName?.toLowerCase().includes(q) ?? false);
    });
  });

  protected readonly filteredProspects = computed(() => {
    const q = this.searchQuery().trim().toLowerCase();
    const owner = this.ownerFilter();
    const st = this.stageFilter();
    const et = this.entityFilter();
    return this.prospectRows().filter((p) => {
      if (owner === '__NONE__' && p.deal.ownerName) return false;
      if (owner !== 'ALL' && owner !== '__NONE__' && p.deal.ownerName !== owner) return false;
      if (st !== 'ALL' && p.deal.stage !== st) return false;
      if (et !== 'ALL' && p.entityType !== et) return false;
      if (!q) return true;
      return p.deal.customerName.toLowerCase().includes(q) || p.deal.title.toLowerCase().includes(q) || (p.deal.ownerName?.toLowerCase().includes(q) ?? false);
    });
  });

  protected readonly activeCount = computed(() => this.mainTab() === 'EXISTING' ? this.filteredExisting().length : this.filteredProspects().length);
  protected readonly totalPages = computed(() => Math.max(1, Math.ceil(this.activeCount() / this.pageSize)));
  protected readonly pagedExisting = computed(() => this.filteredExisting().slice((this.page() - 1) * this.pageSize, this.page() * this.pageSize));
  protected readonly pagedProspects = computed(() => this.filteredProspects().slice((this.page() - 1) * this.pageSize, this.page() * this.pageSize));

  ngOnInit(): void {
    const qp = this.route.snapshot.queryParamMap;
    if (qp.get('tab') === 'prospects') this.mainTab.set('PROSPECTS');
    if (qp.get('search')) this.searchQuery.set(qp.get('search') ?? '');
    if (qp.get('owner')) this.ownerFilter.set(qp.get('owner') ?? 'ALL');
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.errorMessage.set(null);
    forkJoin({
      customers: this.erp.getPartners({ isCustomer: true }),
      deals: this.erp.getDeals(),
      activities: this.erp.getActivities().pipe(catchError(() => of([] as CrmActivityDto[]))),
      salesDocs: this.erp.getSalesDocs().pipe(catchError(() => of([] as ErpSalesDocumentDto[]))),
      arInvoices: this.erp.getLedgerInvoices('AR').pipe(catchError(() => of([] as ErpLedgerInvoiceDto[]))),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          this.customers.set(res.customers);
          this.deals.set(res.deals);
          this.activities.set(res.activities);
          this.salesDocs.set(res.salesDocs);
          this.arInvoices.set(res.arInvoices);
          this.loading.set(false);
        },
        error: () => {
          this.errorMessage.set(this.isThai() ? 'โหลดข้อมูลไม่สำเร็จ' : 'Unable to load customers.');
          this.loading.set(false);
        },
      });
  }

  protected toggleSection(key: 'owner' | 'review' | 'terms' | 'stage' | 'entity'): void {
    const cur = this.openSections();
    this.openSections.set({ ...cur, [key]: !cur[key] });
  }

  protected setMainTab(tab: MainTab): void {
    this.mainTab.set(tab);
    this.ownerFilter.set('ALL');
    this.page.set(1);
    this.syncUrl();
  }

  protected onSearch(v: string): void { this.searchQuery.set(v); this.page.set(1); this.syncUrl(); }
  protected setOwner(v: string): void { this.ownerFilter.set(v); this.page.set(1); this.syncUrl(); }
  protected setReview(v: ReviewFilter): void { this.reviewFilter.set(v); this.page.set(1); }
  protected setTerms(v: TermsFilter): void { this.termsFilter.set(v); this.page.set(1); }
  protected setStage(v: string): void { this.stageFilter.set(v); this.page.set(1); }
  protected setEntity(v: 'ALL' | EntityType): void { this.entityFilter.set(v); this.page.set(1); }
  protected setPage(p: number): void { this.page.set(Math.max(1, Math.min(this.totalPages(), p))); }

  protected clearFilters(): void {
    this.searchQuery.set('');
    this.ownerFilter.set('ALL');
    this.reviewFilter.set('ALL');
    this.termsFilter.set('ALL');
    this.stageFilter.set('ALL');
    this.entityFilter.set('ALL');
    this.page.set(1);
    this.syncUrl();
  }

  protected openExistingDetail(row: ExistingCustomerRow): void {
    this.selectedExisting.set(row);
    this.drawerTab.set('SUMMARY');
    this.drawerMode.set('EXISTING_DETAIL');
    this.drawerOpen.set(true);
    this.drawerContacts.set([]);
    this.contactsLoading.set(true);
    this.erp
      .getPartnerContacts(row.partner.id)
      .pipe(catchError(() => of([] as CrmPartnerContactDto[])), takeUntilDestroyed(this.destroyRef))
      .subscribe((list) => {
        this.drawerContacts.set(list);
        this.contactsLoading.set(false);
      });
  }

  protected openProspectDetail(row: ProspectRow): void {
    this.selectedProspect.set(row);
    this.drawerTab.set('SUMMARY');
    this.drawerMode.set('PROSPECT_DETAIL');
    this.drawerOpen.set(true);
  }

  protected addQuickTask(): void {
    const subject = this.taskSubject.trim();
    if (!subject) return;
    const mode = this.drawerMode();
    this.saving.set(true);
    this.erp
      .createActivity({
        activityType: 'TASK',
        subject,
        description: '',
        partnerId: mode === 'EXISTING_DETAIL' ? this.selectedExisting()?.partner.id ?? null : null,
        dealId: mode === 'PROSPECT_DETAIL' ? this.selectedProspect()?.deal.id ?? null : null,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (created) => {
          this.activities.update((prev) => [created, ...prev]);
          this.taskSubject = '';
          this.saving.set(false);
          this.showToast(this.isThai() ? 'เพิ่มงานติดตามแล้ว' : 'Task added.');
        },
        error: () => {
          this.saving.set(false);
          this.errorMessage.set(this.isThai() ? 'เพิ่มงานไม่สำเร็จ' : 'Failed to add task.');
        },
      });
  }

  protected completeDrawerTask(t: CrmActivityDto): void {
    this.erp.completeActivity(t.id, '').pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (updated) => {
        this.activities.update((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
        this.showToast(this.isThai() ? 'ปิดงานเรียบร้อย' : 'Task completed.');
      },
      error: () => this.errorMessage.set(this.isThai() ? 'อัปเดตงานไม่สำเร็จ' : 'Failed to update task.'),
    });
  }

  protected convertDealToQuote(d: ErpDealLeadDto): void {
    this.saving.set(true);
    this.erp.convertDealToQuote(d.id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (doc) => {
        this.salesDocs.update((prev) => [doc, ...prev]);
        this.saving.set(false);
        this.showToast(this.isThai() ? `สร้างใบเสนอราคา ${doc.docNumber} แล้ว` : `Created quotation ${doc.docNumber}.`);
      },
      error: () => {
        this.saving.set(false);
        this.errorMessage.set(this.isThai() ? 'สร้างใบเสนอราคาไม่สำเร็จ' : 'Failed to create quotation.');
      },
    });
  }

  protected encodeQuery(q: string): string {
    return encodeURIComponent(q.trim());
  }

  protected splitTags(raw: string | null | undefined): string[] {
    if (!raw) return [];
    return raw.split(',').map((t) => t.trim()).filter(Boolean);
  }

  protected addDrawerActivity(): void {
    const subject = this.actForm.subject.trim();
    if (!subject) return;
    const mode = this.drawerMode();
    const payload: Record<string, unknown> = {
      activityType: this.actForm.activityType,
      subject,
      description: '',
      partnerId: mode === 'EXISTING_DETAIL' ? this.selectedExisting()?.partner.id ?? null : null,
      dealId: mode === 'PROSPECT_DETAIL' ? this.selectedProspect()?.deal.id ?? null : null,
    };
    this.saving.set(true);
    this.erp.createActivity(payload).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (created) => {
        this.activities.update((prev) => [created, ...prev]);
        this.actForm = { activityType: this.actForm.activityType, subject: '' };
        this.saving.set(false);
        this.showToast(this.isThai() ? 'บันทึกกิจกรรมแล้ว' : 'Activity logged.');
      },
      error: () => {
        this.saving.set(false);
        this.errorMessage.set(this.isThai() ? 'บันทึกกิจกรรมไม่สำเร็จ' : 'Failed to log activity.');
      },
    });
  }

  protected openCreate(): void {
    this.editingItem.set(null);
    this.form = {
      partnerCode: '', name: '', taxId: '', creditLimit: 0, scorecardRating: 4.0,
      paymentTermsDays: 30, isVendor: false, status: 'ACTIVE',
      entityType: 'COMPANY', phone: '', email: '', website: '',
      address: '', province: '', industry: '', source: '', ownerName: '', tags: '', notes: '',
    };
    this.drawerMode.set('FORM');
    this.drawerOpen.set(true);
  }

  protected openEdit(c: ErpBusinessPartnerDto): void {
    this.editingItem.set(c);
    this.form = {
      partnerCode: c.partnerCode, name: c.name, taxId: c.taxId, creditLimit: c.creditLimit,
      scorecardRating: c.scorecardRating, paymentTermsDays: c.paymentTermsDays, isVendor: c.isVendor, status: c.status,
      entityType: c.entityType || 'COMPANY', phone: c.phone || '', email: c.email || '', website: c.website || '',
      address: c.address || '', province: c.province || '', industry: c.industry || '', source: c.source || '',
      ownerName: c.ownerName || '', tags: c.tags || '', notes: c.notes || '',
    };
    this.drawerMode.set('FORM');
    this.drawerOpen.set(true);
  }

  protected convertProspectToCustomer(d: ErpDealLeadDto): void {
    this.editingItem.set(null);
    this.form = {
      partnerCode: '', name: d.customerName || d.title, taxId: '',
      creditLimit: Math.max(0, Math.round(d.expectedValue)), scorecardRating: 4.0,
      paymentTermsDays: 30, isVendor: false, status: 'ACTIVE',
      entityType: d.entityType || 'COMPANY', phone: d.contactPhone || '', email: d.contactEmail || '',
      website: '', address: '', province: '', industry: '', source: d.source || '',
      ownerName: d.ownerName || '', tags: '', notes: d.notes || '',
    };
    this.drawerMode.set('FORM');
  }

  protected save(): void {
    this.saving.set(true);
    const e = this.editingItem();
    const richPayload = {
      entityType: this.form.entityType,
      phone: this.form.phone || null,
      email: this.form.email || null,
      website: this.form.website || null,
      address: this.form.address || null,
      province: this.form.province || null,
      industry: this.form.industry || null,
      source: this.form.source || null,
      ownerName: this.form.ownerName || null,
      tags: this.form.tags || null,
      notes: this.form.notes || null,
    };
    const req = e
      ? this.erp.updatePartner(e.id, { name: this.form.name, taxId: this.form.taxId, isCustomer: true, isVendor: this.form.isVendor, creditLimit: Number(this.form.creditLimit), scorecardRating: Number(this.form.scorecardRating), paymentTermsDays: Number(this.form.paymentTermsDays), status: this.form.status, ...richPayload })
      : this.erp.createPartner({ partnerCode: this.form.partnerCode, name: this.form.name, taxId: this.form.taxId, isCustomer: true, isVendor: this.form.isVendor, creditLimit: Number(this.form.creditLimit), scorecardRating: Number(this.form.scorecardRating), paymentTermsDays: Number(this.form.paymentTermsDays), ...richPayload });
    req.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => { this.saving.set(false); this.drawerOpen.set(false); this.showToast(this.isThai() ? 'บันทึกข้อมูลลูกค้าแล้ว' : 'Customer saved.'); this.load(); },
      error: () => { this.saving.set(false); this.errorMessage.set(this.isThai() ? 'บันทึกไม่สำเร็จ' : 'Failed to save customer.'); },
    });
  }

  protected promptDelete(c: ErpBusinessPartnerDto): void { this.deleteConfirmText = ''; this.deleteTarget.set(c); }
  protected confirmDelete(): void {
    const t = this.deleteTarget();
    if (!t) return;
    this.saving.set(true);
    this.erp.deletePartner(t.id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => { this.saving.set(false); this.deleteTarget.set(null); this.drawerOpen.set(false); this.showToast(this.isThai() ? 'ลบข้อมูลลูกค้าแล้ว' : 'Customer deleted.'); this.load(); },
      error: () => { this.saving.set(false); this.errorMessage.set(this.isThai() ? 'ลบไม่สำเร็จ' : 'Failed to delete.'); },
    });
  }

  protected goToPipeline(): void { void this.router.navigate(['/crm/pipeline']); }

  protected exportCsv(): void {
    const isExisting = this.mainTab() === 'EXISTING';
    const rows = isExisting
      ? ['Code,Name,ReviewScore,CreditLimit,Terms,Status,Owner', ...this.filteredExisting().map((r) => [r.partner.partnerCode, r.partner.name, r.partner.scorecardRating, r.partner.creditLimit, r.partner.paymentTermsDays, r.partner.status, r.ownerName ?? ''].map((v) => `"${String(v).replaceAll('"', '""')}"`).join(','))]
      : ['DealCode,Name,Type,Channel,Stage,Interest,ExpectedValue,Owner', ...this.filteredProspects().map((p) => [p.deal.dealCode, p.deal.customerName, p.entityType, p.contactChannel ?? '', p.deal.stage, p.deal.title, p.deal.expectedValue, p.deal.ownerName].map((v) => `"${String(v).replaceAll('"', '""')}"`).join(','))];
    const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = isExisting ? 'crm-existing-customers.csv' : 'crm-prospects.csv';
    a.click();
    URL.revokeObjectURL(a.href);
  }

  protected reviewLabel(score: number): string {
    if (score >= 4.5) return this.isThai() ? 'ดีเยี่ยม' : 'Excellent';
    if (score >= 3.5) return this.isThai() ? 'ปกติ' : 'Good';
    return this.isThai() ? 'ต้องปรับปรุง' : 'Needs review';
  }

  protected stageLabelTh(stage: string): string {
    const map: Record<string, string> = {
      LEAD: 'รอการติดต่อ',
      QUALIFIED: 'เปิดดีล',
      PROPOSAL: 'ส่งข้อเสนอ',
      NEGOTIATION: 'นัดปิดดีล / เซ็นสัญญา',
      WON: 'ปิดการขายแล้ว',
      LOST: 'พลาดดีล',
    };
    return map[stage] ?? stage;
  }

  protected stageLabel(stage: string): string {
    return this.isThai() ? this.stageLabelTh(stage) : stage;
  }

  protected initialsOf(name: string): string {
    const parts = name.trim().split(/\s+/).filter(Boolean);
    return (parts.length >= 2 ? parts[0][0] + parts[1][0] : name.slice(0, 2)).toUpperCase();
  }

  private syncUrl(): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: {
        tab: this.mainTab() === 'PROSPECTS' ? 'prospects' : null,
        search: this.searchQuery() || null,
        owner: this.ownerFilter() !== 'ALL' ? this.ownerFilter() : null,
      },
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }

  private showToast(m: string): void { this.toastMessage.set(m); setTimeout(() => this.toastMessage.set(null), 3000); }
  protected fmtMoney(v: number): string { return formatCurrencyThb(v); }
  protected fmtDate(v: string): string { return formatDateShort(v); }
  protected toneOf(s: string) { return statusToneOf(s); }
}
