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
import { ComboOption, SelectDropdownComponent } from '../../../component/select-dropdown/select-dropdown.component';
import { StatusIndicatorComponent } from '../../../component/status-indicator/status-indicator.component';
import { LanguageService } from '../../../core/i18n/language.service';
import { formatCurrencyThb, formatDateShort, statusToneOf } from '../../../core/utils/core-format';
import { CrmActivityDto, ErpBusinessPartnerDto, ErpDealLeadDto } from '../../../types/erp/erp.types';

type LeadViewMode = 'split' | 'table';
type LeadSortMode = 'closeAsc' | 'valueDesc' | 'healthAsc' | 'codeDesc';

@Component({
  selector: 'app-crm-leads-page',
  imports: [
    FormsModule,
    RouterLink,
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
          <h1 class="sr-page-title">{{ isThai() ? 'ผู้มุ่งหวัง (Leads)' : 'Leads Inbox' }}</h1>
          <p class="sr-page-subtitle">
            {{ isThai()
              ? 'คัดกรองผู้สนใจใหม่ ตรวจข้อมูลติดต่อ บันทึกโน้ตติดตาม และส่งเข้า Pipeline ได้ทันที'
              : 'Triage inbound prospects, review contact details, log follow-ups, and promote into Pipeline' }}
          </p>
        </div>
        <div class="sr-header-actions">
          <a class="sr-btn sr-btn--secondary sr-btn--sm" routerLink="/crm/pipeline">
            {{ isThai() ? 'เปิด Pipeline' : 'Open Pipeline' }}
          </a>
          <button type="button" class="sr-btn sr-btn--primary sr-btn--sm" (click)="openCreate()">
            {{ isThai() ? '+ เพิ่ม Lead ใหม่' : '+ New Lead' }}
          </button>
        </div>
      </header>

      <!-- Compact Horizontal Metric Strip (replaces bulky 108px KPI cards) -->
      <div class="crm-lead-metrics" role="region" [attr.aria-label]="isThai() ? 'สรุปผู้มุ่งหวัง' : 'Leads summary'">
        <div class="crm-lead-metric">
          <span class="crm-lead-metric__label">
            <span class="crm-lead-metric__dot crm-lead-metric__dot--info" aria-hidden="true"></span>
            {{ isThai() ? 'รอคัดกรอง' : 'New / Inbox' }}
          </span>
          <span class="crm-lead-metric__value">{{ leadStageItems().length }}</span>
        </div>
        <div class="crm-lead-metric">
          <span class="crm-lead-metric__label">
            <span class="crm-lead-metric__dot crm-lead-metric__dot--success" aria-hidden="true"></span>
            {{ isThai() ? 'ผ่านเกณฑ์แล้ว' : 'Qualified' }}
          </span>
          <span class="crm-lead-metric__value">{{ qualifiedItems().length }}</span>
        </div>
        <div class="crm-lead-metric">
          <span class="crm-lead-metric__label">
            <span class="crm-lead-metric__dot" aria-hidden="true"></span>
            {{ isThai() ? 'มูลค่าคาดการณ์รวม' : 'Est. Pipeline Value' }}
          </span>
          <span class="crm-lead-metric__value">฿{{ fmtMoney(totalLeadValue()) }}</span>
        </div>
        <div class="crm-lead-metric">
          <span class="crm-lead-metric__label">
            <span
              class="crm-lead-metric__dot"
              [class.crm-lead-metric__dot--danger]="atRiskCount() > 0"
              [class.crm-lead-metric__dot--success]="atRiskCount() === 0"
              aria-hidden="true"
            ></span>
            {{ isThai() ? 'ความเสี่ยง' : 'At-Risk' }}
          </span>
          <span class="crm-lead-metric__value">{{ atRiskCount() }}</span>
        </div>
      </div>

      @if (toastMessage()) {
        <div class="sr-toast-inline" role="status">{{ toastMessage() }}</div>
      }

      @if (errorMessage()) {
        <div class="sr-error-banner" role="alert">
          <app-status-indicator tone="danger" [label]="isThai() ? 'โหลดข้อมูลไม่สำเร็จ' : 'Failed to load leads'" />
          <p class="sr-error-banner__detail">{{ errorMessage() }}</p>
          <div>
            <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="load()">
              {{ isThai() ? 'ลองใหม่' : 'Retry' }}
            </button>
          </div>
        </div>
      } @else {
        <!-- Unified Attio / Linear Surface Frame -->
        <div class="crm-lead-frame">
          <div class="crm-lead-headbar">
            <nav class="crm-lead-tabs" role="tablist" [attr.aria-label]="isThai() ? 'สถานะ Lead' : 'Lead status'">
              <button
                type="button"
                role="tab"
                class="crm-lead-tab"
                [class.is-active]="activeTab() === 'LEAD'"
                [attr.aria-selected]="activeTab() === 'LEAD'"
                (click)="setTab('LEAD')"
              >
                {{ isThai() ? 'รอคัดกรอง' : 'Inbox' }}
                <span class="crm-lead-count">{{ leadStageItems().length }}</span>
              </button>
              <button
                type="button"
                role="tab"
                class="crm-lead-tab"
                [class.is-active]="activeTab() === 'QUALIFIED'"
                [attr.aria-selected]="activeTab() === 'QUALIFIED'"
                (click)="setTab('QUALIFIED')"
              >
                {{ isThai() ? 'ผ่านเกณฑ์แล้ว' : 'Qualified' }}
                <span class="crm-lead-count">{{ qualifiedItems().length }}</span>
              </button>
              <button
                type="button"
                role="tab"
                class="crm-lead-tab"
                [class.is-active]="activeTab() === 'ALL'"
                [attr.aria-selected]="activeTab() === 'ALL'"
                (click)="setTab('ALL')"
              >
                {{ isThai() ? 'ทั้งหมด' : 'All Leads' }}
                <span class="crm-lead-count">{{ leadStageItems().length + qualifiedItems().length }}</span>
              </button>
            </nav>

            <div class="crm-lead-view-switch" role="group" [attr.aria-label]="isThai() ? 'มุมมองแสดงผล' : 'View mode'">
              <button
                type="button"
                class="crm-lead-view-btn"
                [class.is-active]="viewMode() === 'split'"
                (click)="setView('split')"
              >
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                  <rect x="3" y="4" width="18" height="16" rx="2"/><line x1="10" y1="4" x2="10" y2="20"/>
                </svg>
                {{ isThai() ? 'แยกหน้าต่าง' : 'Split' }}
              </button>
              <button
                type="button"
                class="crm-lead-view-btn"
                [class.is-active]="viewMode() === 'table'"
                (click)="setView('table')"
              >
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                  <line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/>
                </svg>
                {{ isThai() ? 'ตาราง' : 'Table' }}
              </button>
            </div>
          </div>

          <div class="crm-lead-toolbar">
            <input
              type="search"
              class="crm-lead-search"
              [ngModel]="searchQuery()"
              (ngModelChange)="searchQuery.set($event)"
              [placeholder]="isThai() ? 'ค้นหารหัส ชื่อดีล บริษัท หรือผู้ดูแล...' : 'Search code, title, company, owner...'"
            />
            <div class="crm-lead-filter-ctrl">
              <app-select-dropdown
                [options]="ownerOptions()"
                [value]="ownerFilter()"
                (valueChange)="ownerFilter.set($event)"
                [ariaLabel]="isThai() ? 'กรองผู้ดูแล' : 'Filter owner'"
              />
            </div>
            <div class="crm-lead-filter-ctrl">
              <app-select-dropdown
                [options]="sortOptions()"
                [value]="sortMode()"
                (valueChange)="onSortChange($event)"
                [ariaLabel]="isThai() ? 'เรียงลำดับ' : 'Sort leads'"
              />
            </div>
            @if (searchQuery() || ownerFilter() !== 'ALL') {
              <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="clearFilters()">
                {{ isThai() ? 'ล้างตัวกรอง' : 'Clear' }}
              </button>
            }
          </div>

          @if (loading()) {
            <div style="padding: 20px;" class="sr-skeleton-stack">
              <div class="sr-skeleton-row"></div>
              <div class="sr-skeleton-row"></div>
              <div class="sr-skeleton-row"></div>
            </div>
          } @else if (filtered().length === 0) {
            <div style="padding: 40px 16px;">
              <app-empty-state
                [title]="isThai() ? 'ไม่พบรายการ Lead ตามเงื่อนไข' : 'No matching leads'"
                [actionLabel]="isThai() ? 'เพิ่ม Lead ใหม่' : 'New Lead'"
                (action)="openCreate()"
              />
            </div>
          } @else if (viewMode() === 'split') {
            <!-- Linear-style Split Inbox: looks balanced even with 1–2 rows -->
            <div class="crm-lead-split">
              <div class="crm-lead-queue" role="list">
                @for (l of filtered(); track l.id) {
                  <button
                    type="button"
                    class="crm-lead-qitem"
                    [class.is-selected]="selectedLead()?.id === l.id"
                    (click)="selectLead(l)"
                  >
                    <div class="crm-lead-qitem__top">
                      <span class="crm-lead-avatar" aria-hidden="true">{{ initialsOf(l.customerName) }}</span>
                      <div class="crm-lead-qitem__main">
                        <div class="crm-lead-qitem__title">{{ l.title }}</div>
                        <div class="crm-lead-qitem__sub">{{ l.customerName }}</div>
                      </div>
                      <app-status-indicator
                        [tone]="l.stage === 'QUALIFIED' ? 'success' : 'info'"
                        [label]="l.stage"
                      />
                    </div>
                    <div class="crm-lead-qitem__meta">
                      <span style="display: inline-flex; align-items: center; gap: 6px; min-width: 0;">
                        <span class="sr-mono-id">{{ l.dealCode }}</span>
                        @if (l.source || l.contactChannel) {
                          <span class="crm-lead-chip">{{ l.source || l.contactChannel }}</span>
                        }
                      </span>
                      <strong class="tabular-nums" style="color: var(--text-primary); font-weight: 600;">
                        ฿{{ fmtMoney(l.expectedValue) }}
                      </strong>
                    </div>
                    <div class="crm-lead-qitem__meta">
                      <span class="crm-lead-owner-chip">
                        <span class="crm-lead-owner-dot" aria-hidden="true">{{ initialsOf(l.ownerName) }}</span>
                        <span>{{ l.ownerName }}</span>
                      </span>
                      <span class="tabular-nums">{{ fmtDate(l.expectedCloseDate) }}</span>
                    </div>
                  </button>
                }
                <div class="crm-lead-queue-footer">
                  {{ isThai() ? 'แสดง ' + filtered().length + ' รายการ · คลิกเพื่อดูและคัดกรองด้านขวา' : 'Showing ' + filtered().length + ' lead(s) · Click to triage' }}
                </div>
              </div>

              <!-- Live Triage Inspector Pane -->
              @if (selectedLead(); as lead) {
                <div class="crm-lead-inspector">
                  <div class="crm-lead-insp-head">
                    <div class="crm-lead-insp-title-row">
                      <span class="crm-lead-insp-avatar" aria-hidden="true">{{ initialsOf(lead.customerName) }}</span>
                      <div style="min-width: 0;">
                        <h2 class="crm-lead-insp-title">{{ lead.title }}</h2>
                        <div class="crm-lead-insp-sub">
                          <span class="sr-mono-id">{{ lead.dealCode }}</span>
                          <span>·</span>
                          <span>{{ lead.customerName }}</span>
                          <app-status-indicator
                            [tone]="lead.stage === 'QUALIFIED' ? 'success' : 'info'"
                            [label]="lead.stage"
                          />
                        </div>
                      </div>
                    </div>

                    <div class="crm-lead-insp-actions">
                      @if (lead.stage === 'LEAD') {
                        <button
                          type="button"
                          class="sr-btn sr-btn--primary sr-btn--sm"
                          [disabled]="promotingId() === lead.id"
                          (click)="promote(lead, 'QUALIFIED')"
                        >
                          {{ isThai() ? 'ผ่านเกณฑ์ (Qualify) →' : 'Qualify Lead →' }}
                        </button>
                      } @else if (lead.stage === 'QUALIFIED') {
                        <button
                          type="button"
                          class="sr-btn sr-btn--primary sr-btn--sm"
                          [disabled]="promotingId() === lead.id"
                          (click)="promote(lead, 'PROPOSAL')"
                        >
                          {{ isThai() ? 'ส่งเข้า Proposal →' : 'Move to Proposal →' }}
                        </button>
                      }
                      <a class="sr-btn sr-btn--secondary sr-btn--sm" [routerLink]="['/crm/pipeline', lead.id]">
                        {{ isThai() ? 'เปิดหน้าเต็ม' : 'Full View' }}
                      </a>
                    </div>
                  </div>

                  <div class="crm-lead-insp-kpi">
                    <div class="crm-lead-insp-stat">
                      <span class="crm-lead-insp-stat__k">{{ isThai() ? 'มูลค่าคาดการณ์' : 'Est. Value' }}</span>
                      <span class="crm-lead-insp-stat__v">฿{{ fmtMoney(lead.expectedValue) }}</span>
                    </div>
                    <div class="crm-lead-insp-stat">
                      <span class="crm-lead-insp-stat__k">{{ isThai() ? 'วันคาดปิดดีล' : 'Target Close' }}</span>
                      <span class="crm-lead-insp-stat__v">{{ fmtDate(lead.expectedCloseDate) }}</span>
                    </div>
                    <div class="crm-lead-insp-stat">
                      <span class="crm-lead-insp-stat__k">{{ isThai() ? 'ผู้ดูแล' : 'Owner' }}</span>
                      <span class="crm-lead-insp-stat__v" style="font-size: 0.875rem;">
                        <span class="crm-lead-owner-chip">
                          <span class="crm-lead-owner-dot" aria-hidden="true">{{ initialsOf(lead.ownerName) }}</span>
                          <span>{{ lead.ownerName }}</span>
                        </span>
                      </span>
                    </div>
                    <div class="crm-lead-insp-stat">
                      <span class="crm-lead-insp-stat__k">{{ isThai() ? 'คะแนนสุขภาพดีล' : 'Health Score' }}</span>
                      <span class="crm-lead-insp-stat__v">{{ lead.healthScore }}/100</span>
                      <div class="crm-lead-health-bar" aria-hidden="true">
                        <div
                          class="crm-lead-health-bar__fill"
                          [class.crm-lead-health-bar__fill--high]="lead.healthScore >= 70"
                          [class.crm-lead-health-bar__fill--low]="lead.healthScore < 50"
                          [style.width.%]="lead.healthScore"
                        ></div>
                      </div>
                    </div>
                  </div>

                  <div class="crm-lead-insp-body">
                    <div>
                      <h3 class="crm-lead-section-title">{{ isThai() ? 'ข้อมูลผู้มุ่งหวัง' : 'Lead Details' }}</h3>
                      <dl class="crm-lead-dl">
                        <dt>{{ isThai() ? 'บริษัท / ผู้สนใจ' : 'Company' }}</dt>
                        <dd>
                          @if (lead.partnerId) {
                            <a [routerLink]="['/crm/customers', lead.partnerId]" class="sr-link-btn">{{ lead.customerName }}</a>
                          } @else {
                            {{ lead.customerName }}
                          }
                        </dd>
                        <dt>{{ isThai() ? 'เบอร์โทร' : 'Phone' }}</dt>
                        <dd class="tabular-nums">{{ lead.contactPhone || '—' }}</dd>
                        <dt>{{ isThai() ? 'อีเมล' : 'Email' }}</dt>
                        <dd>{{ lead.contactEmail || '—' }}</dd>
                        <dt>{{ isThai() ? 'ช่องทางติดต่อ' : 'Channel' }}</dt>
                        <dd>{{ lead.contactChannel || '—' }}</dd>
                        <dt>{{ isThai() ? 'แหล่งที่มา' : 'Source' }}</dt>
                        <dd>{{ lead.source || '—' }}</dd>
                        <dt>{{ isThai() ? 'สินค้าที่สนใจ' : 'Interest' }}</dt>
                        <dd>{{ lead.interestedProduct || '—' }}</dd>
                        <dt>{{ isThai() ? 'หมายเหตุ' : 'Notes' }}</dt>
                        <dd style="white-space: pre-wrap;">{{ lead.notes || '—' }}</dd>
                      </dl>
                    </div>

                    <div>
                      <h3 class="crm-lead-section-title">
                        {{ isThai() ? 'กิจกรรม & โน้ตติดตาม (' + leadActivities().length + ')' : 'Follow-ups & Notes (' + leadActivities().length + ')' }}
                      </h3>

                      <form class="crm-lead-note-box" (ngSubmit)="addQuickNote(lead)">
                        <input
                          type="text"
                          class="crm-lead-search"
                          style="max-width: none;"
                          [(ngModel)]="quickNote"
                          name="quickNote"
                          [placeholder]="isThai() ? 'บันทึกผลการโทรหรือโน้ตติดตาม...' : 'Log a quick call note or follow-up...'"
                        />
                        <button
                          type="submit"
                          class="sr-btn sr-btn--secondary sr-btn--sm"
                          [disabled]="savingNote() || !quickNote.trim()"
                        >
                          {{ isThai() ? 'บันทึก' : 'Log' }}
                        </button>
                      </form>

                      @if (activitiesLoading()) {
                        <div class="sr-skeleton-stack">
                          <div class="sr-skeleton-row"></div>
                        </div>
                      } @else if (leadActivities().length === 0) {
                        <p class="sr-text-muted" style="font-size: 0.8125rem; margin: 8px 0 0;">
                          {{ isThai() ? 'ยังไม่มีบันทึกการติดตามสำหรับ Lead นี้' : 'No follow-up notes logged yet.' }}
                        </p>
                      } @else {
                        <ul class="crm-lead-note-list">
                          @for (act of leadActivities(); track act.id) {
                            <li class="crm-lead-note-item">
                              <div class="crm-lead-note-item__top">
                                <span><strong style="color: var(--text-primary);">{{ act.activityType }}</strong> · {{ act.ownerName || '—' }}</span>
                                <span class="tabular-nums">{{ fmtDate(act.createdAt) }}</span>
                              </div>
                              <div>{{ act.subject }}</div>
                              @if (act.description) {
                                <div class="sr-text-muted" style="margin-top: 2px; font-size: 0.75rem;">{{ act.description }}</div>
                              }
                            </li>
                          }
                        </ul>
                      }
                    </div>
                  </div>
                </div>
              }
            </div>
          } @else {
            <!-- High-Signal Table View -->
            <div class="sr-table-scroll">
              <table class="sr-table">
                <thead>
                  <tr>
                    <th>{{ isThai() ? 'หัวข้อ / บริษัท' : 'Lead / Company' }}</th>
                    <th>{{ isThai() ? 'แหล่งที่มา' : 'Source' }}</th>
                    <th>{{ isThai() ? 'ผู้ดูแล' : 'Owner' }}</th>
                    <th class="col-numeric">{{ isThai() ? 'มูลค่าคาดการณ์' : 'Est. Value' }}</th>
                    <th class="col-numeric">{{ isThai() ? 'สุขภาพดีล' : 'Health' }}</th>
                    <th class="col-numeric">{{ isThai() ? 'วันคาดปิด' : 'Target Date' }}</th>
                    <th>{{ isThai() ? 'สถานะ' : 'Stage' }}</th>
                    <th class="col-numeric">{{ isThai() ? 'จัดการ' : 'Actions' }}</th>
                  </tr>
                </thead>
                <tbody>
                  @for (l of filtered(); track l.id) {
                    <tr style="cursor: pointer;" (click)="openFromTable(l)">
                      <td>
                        <div style="display: flex; align-items: center; gap: 10px;">
                          <span class="crm-lead-avatar" aria-hidden="true">{{ initialsOf(l.customerName) }}</span>
                          <div style="min-width: 0;">
                            <div class="sr-cell-strong">{{ l.title }}</div>
                            <div class="sr-cell-sub">
                              <span class="sr-mono-id">{{ l.dealCode }}</span> · {{ l.customerName }}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td>
                        @if (l.source || l.contactChannel) {
                          <span class="crm-lead-chip">{{ l.source || l.contactChannel }}</span>
                        } @else {
                          <span class="sr-text-muted">—</span>
                        }
                      </td>
                      <td>
                        <span class="crm-lead-owner-chip">
                          <span class="crm-lead-owner-dot" aria-hidden="true">{{ initialsOf(l.ownerName) }}</span>
                          <span>{{ l.ownerName }}</span>
                        </span>
                      </td>
                      <td class="col-numeric tabular-nums" style="font-weight: 500;">฿{{ fmtMoney(l.expectedValue) }}</td>
                      <td class="col-numeric tabular-nums">{{ l.healthScore }}%</td>
                      <td class="col-numeric tabular-nums">{{ fmtDate(l.expectedCloseDate) }}</td>
                      <td>
                        <app-status-indicator
                          [tone]="l.stage === 'QUALIFIED' ? 'success' : 'info'"
                          [label]="l.stage"
                        />
                      </td>
                      <td class="col-numeric" (click)="$event.stopPropagation()">
                        <div class="sr-row-actions" style="justify-content: flex-end;">
                          @if (l.stage === 'LEAD') {
                            <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="promote(l, 'QUALIFIED')">
                              {{ isThai() ? 'ผ่านเกณฑ์ →' : 'Qualify →' }}
                            </button>
                          } @else if (l.stage === 'QUALIFIED') {
                            <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="promote(l, 'PROPOSAL')">
                              {{ isThai() ? 'Proposal →' : 'Proposal →' }}
                            </button>
                          }
                          <a class="sr-link-btn" [routerLink]="['/crm/pipeline', l.id]">{{ isThai() ? 'เปิดดู' : 'Open' }}</a>
                        </div>
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
            <div class="crm-lead-frame-footer">
              <span>{{ isThai() ? 'แสดง ' + filtered().length + ' รายการ' : 'Showing ' + filtered().length + ' item(s)' }}</span>
              <span>{{ isThai() ? 'คลิกแถวเพื่อเปิดในมุมมองแยกหน้าต่าง' : 'Click a row to inspect in Split view' }}</span>
            </div>
          }
        </div>
      }

      <!-- Create Lead Drawer -->
      <app-slide-over-drawer [open]="drawerOpen()" [title]="isThai() ? 'เพิ่ม Lead ใหม่' : 'New Lead'" (close)="drawerOpen.set(false)">
        <form class="sr-form-stack" (ngSubmit)="save()">
          <div class="sr-form-grid-2">
            <div class="sr-field">
              <label class="sr-field-label">{{ isThai() ? 'รหัส Lead' : 'Code' }}</label>
              <input class="sr-field-input" [(ngModel)]="form.dealCode" name="dealCode" required placeholder="LD-2026-01" />
            </div>
            <div class="sr-field">
              <label class="sr-field-label">{{ isThai() ? 'วันคาดปิดดีล' : 'Expected Close Date' }}</label>
              <input class="sr-field-input" type="date" [(ngModel)]="form.expectedCloseDate" name="expectedCloseDate" required />
            </div>
          </div>

          <div class="sr-field">
            <label class="sr-field-label">{{ isThai() ? 'หัวข้อความต้องการ' : 'Title' }}</label>
            <input class="sr-field-input" [(ngModel)]="form.title" name="title" required [placeholder]="isThai() ? 'เช่น ระบบ HRM + Payroll 80 คน' : 'e.g. Enterprise CRM rollout'" />
          </div>

          <div class="sr-form-grid-2">
            <div class="sr-field">
              <label class="sr-field-label">{{ isThai() ? 'เลือกจากลูกค้าที่มี' : 'Existing Account' }}</label>
              <app-select-dropdown [options]="customerOptions()" [value]="form.partnerId || 'CUSTOM'" (valueChange)="onCustomerPick($event)" ariaLabel="Customer" />
            </div>
            <div class="sr-field">
              <label class="sr-field-label">{{ isThai() ? 'ชื่อบริษัท / ผู้สนใจ' : 'Company / Lead Name' }}</label>
              <input class="sr-field-input" [(ngModel)]="form.customerName" name="customerName" required />
            </div>
          </div>

          <div class="sr-form-grid-2">
            <div class="sr-field">
              <label class="sr-field-label">{{ isThai() ? 'ผู้ดูแล' : 'Owner' }}</label>
              <input class="sr-field-input" [(ngModel)]="form.ownerName" name="ownerName" required />
            </div>
            <div class="sr-field">
              <label class="sr-field-label">{{ isThai() ? 'มูลค่าคาดการณ์ (฿)' : 'Est. Value (THB)' }}</label>
              <input class="sr-field-input tabular-nums" type="number" min="0" [(ngModel)]="form.expectedValue" name="expectedValue" />
            </div>
          </div>

          <div class="sr-form-grid-2">
            <div class="sr-field">
              <label class="sr-field-label">{{ isThai() ? 'เบอร์โทรติดต่อ' : 'Phone' }}</label>
              <input class="sr-field-input" [(ngModel)]="form.contactPhone" name="contactPhone" />
            </div>
            <div class="sr-field">
              <label class="sr-field-label">{{ isThai() ? 'อีเมลติดต่อ' : 'Email' }}</label>
              <input class="sr-field-input" type="email" [(ngModel)]="form.contactEmail" name="contactEmail" />
            </div>
          </div>

          <div class="sr-form-grid-2">
            <div class="sr-field">
              <label class="sr-field-label">{{ isThai() ? 'แหล่งที่มา (Source)' : 'Source' }}</label>
              <input class="sr-field-input" [(ngModel)]="form.source" name="source" [placeholder]="isThai() ? 'LINE OA / Website / Referral' : 'Web / Referral / LINE'" />
            </div>
            <div class="sr-field">
              <label class="sr-field-label">{{ isThai() ? 'สินค้าที่สนใจ' : 'Interested Product' }}</label>
              <input class="sr-field-input" [(ngModel)]="form.interestedProduct" name="interestedProduct" />
            </div>
          </div>

          <div class="sr-field">
            <label class="sr-field-label">{{ isThai() ? 'หมายเหตุเพิ่มเติม' : 'Notes' }}</label>
            <textarea class="sr-field-textarea" [(ngModel)]="form.notes" name="notes"></textarea>
          </div>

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
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly language = inject(LanguageService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly isThai = computed(() => this.language.language() === 'th');
  protected readonly loading = signal(false);
  protected readonly saving = signal(false);
  protected readonly savingNote = signal(false);
  protected readonly activitiesLoading = signal(false);
  protected readonly promotingId = signal<string | null>(null);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly toastMessage = signal<string | null>(null);

  protected readonly deals = signal<ErpDealLeadDto[]>([]);
  protected readonly customers = signal<ErpBusinessPartnerDto[]>([]);
  protected readonly leadActivities = signal<CrmActivityDto[]>([]);

  protected readonly activeTab = signal('LEAD');
  protected readonly viewMode = signal<LeadViewMode>('split');
  protected readonly sortMode = signal<LeadSortMode>('closeAsc');
  protected readonly ownerFilter = signal('ALL');
  protected readonly searchQuery = signal('');
  protected readonly selectedLeadId = signal<string | null>(null);
  protected readonly drawerOpen = signal(false);
  protected quickNote = '';

  protected form = this.emptyForm();

  protected readonly leadStageItems = computed(() => this.deals().filter((d) => d.stage === 'LEAD'));
  protected readonly qualifiedItems = computed(() => this.deals().filter((d) => d.stage === 'QUALIFIED'));
  protected readonly totalLeadValue = computed(() =>
    [...this.leadStageItems(), ...this.qualifiedItems()].reduce((s, d) => s + d.expectedValue, 0),
  );
  protected readonly atRiskCount = computed(() =>
    [...this.leadStageItems(), ...this.qualifiedItems()].filter((d) => d.healthScore < 50).length,
  );

  protected readonly ownerOptions = computed<ComboOption[]>(() => {
    const owners = Array.from(
      new Set([...this.leadStageItems(), ...this.qualifiedItems()].map((d) => d.ownerName).filter(Boolean)),
    ).sort();
    return [
      { value: 'ALL', label: this.isThai() ? 'ผู้ดูแลทุกคน' : 'All owners' },
      ...owners.map((o) => ({ value: o, label: o })),
    ];
  });

  protected readonly sortOptions = computed<ComboOption[]>(() => [
    { value: 'closeAsc', label: this.isThai() ? 'ใกล้ปิดมากสุด' : 'Closest target date' },
    { value: 'valueDesc', label: this.isThai() ? 'มูลค่าสูงสุด' : 'Highest value' },
    { value: 'healthAsc', label: this.isThai() ? 'ความเสี่ยงสูงสุด' : 'Lowest health' },
    { value: 'codeDesc', label: this.isThai() ? 'รหัสล่าสุด' : 'Latest code' },
  ]);

  protected readonly customerOptions = computed<ComboOption[]>(() => [
    { value: 'CUSTOM', label: this.isThai() ? 'ผู้สนใจใหม่' : 'New Prospect' },
    ...this.customers().map((c) => ({ value: c.id, label: `${c.partnerCode} · ${c.name}` })),
  ]);

  protected readonly filtered = computed(() => {
    const tab = this.activeTab();
    const owner = this.ownerFilter();
    const q = this.searchQuery().trim().toLowerCase();
    const sort = this.sortMode();

    const list = this.deals().filter((d) => {
      if (tab === 'LEAD' && d.stage !== 'LEAD') return false;
      if (tab === 'QUALIFIED' && d.stage !== 'QUALIFIED') return false;
      if (tab === 'ALL' && d.stage !== 'LEAD' && d.stage !== 'QUALIFIED') return false;
      if (owner !== 'ALL' && d.ownerName !== owner) return false;
      if (!q) return true;
      return (
        d.dealCode.toLowerCase().includes(q)
        || d.title.toLowerCase().includes(q)
        || d.customerName.toLowerCase().includes(q)
        || d.ownerName.toLowerCase().includes(q)
        || (d.source ?? '').toLowerCase().includes(q)
      );
    });

    return [...list].sort((a, b) => {
      if (sort === 'valueDesc') return b.expectedValue - a.expectedValue;
      if (sort === 'healthAsc') return a.healthScore - b.healthScore;
      if (sort === 'codeDesc') return b.dealCode.localeCompare(a.dealCode);
      return a.expectedCloseDate.localeCompare(b.expectedCloseDate);
    });
  });

  protected readonly selectedLead = computed<ErpDealLeadDto | null>(() => {
    const list = this.filtered();
    if (list.length === 0) return null;
    const id = this.selectedLeadId();
    return list.find((d) => d.id === id) ?? list[0];
  });

  ngOnInit(): void {
    const qp = this.route.snapshot.queryParamMap;
    const tab = qp.get('tab')?.toUpperCase();
    if (tab && ['LEAD', 'QUALIFIED', 'ALL'].includes(tab)) this.activeTab.set(tab);
    const view = qp.get('view');
    if (view === 'split' || view === 'table') this.viewMode.set(view);
    const leadId = qp.get('lead');
    if (leadId) this.selectedLeadId.set(leadId);
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.errorMessage.set(null);
    this.erp.getDeals().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (r) => {
        this.deals.set(r);
        this.loading.set(false);
        const sel = this.selectedLead();
        if (sel) this.loadActivities(sel.id);
      },
      error: () => {
        this.errorMessage.set(this.isThai() ? 'โหลดข้อมูลไม่สำเร็จ' : 'Unable to load leads.');
        this.loading.set(false);
      },
    });
    this.erp.getPartners({ isCustomer: true }).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (c) => this.customers.set(c),
      error: () => {},
    });
  }

  protected setTab(tab: string): void {
    this.activeTab.set(tab);
    this.syncQuery({ tab: tab === 'LEAD' ? null : tab.toLowerCase() });
    const next = this.selectedLead();
    if (next) this.loadActivities(next.id);
    else this.leadActivities.set([]);
  }

  protected setView(mode: LeadViewMode): void {
    this.viewMode.set(mode);
    this.syncQuery({ view: mode === 'split' ? null : mode });
  }

  protected onSortChange(val: string): void {
    this.sortMode.set(val as LeadSortMode);
  }

  protected clearFilters(): void {
    this.searchQuery.set('');
    this.ownerFilter.set('ALL');
  }

  protected selectLead(lead: ErpDealLeadDto): void {
    this.selectedLeadId.set(lead.id);
    this.quickNote = '';
    this.syncQuery({ lead: lead.id });
    this.loadActivities(lead.id);
  }

  protected openFromTable(lead: ErpDealLeadDto): void {
    this.viewMode.set('split');
    this.selectLead(lead);
    this.syncQuery({ view: null, lead: lead.id });
  }

  protected addQuickNote(lead: ErpDealLeadDto): void {
    const text = this.quickNote.trim();
    if (!text) return;
    this.savingNote.set(true);
    this.erp
      .createActivity({
        activityType: 'NOTE',
        subject: text,
        description: '',
        partnerId: lead.partnerId ?? null,
        dealId: lead.id,
        ownerName: lead.ownerName,
        status: 'DONE',
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.quickNote = '';
          this.savingNote.set(false);
          this.loadActivities(lead.id);
        },
        error: () => {
          this.savingNote.set(false);
          this.errorMessage.set(this.isThai() ? 'บันทึกโน้ตไม่สำเร็จ' : 'Failed to save note.');
        },
      });
  }

  protected openCreate(): void {
    this.form = this.emptyForm();
    this.drawerOpen.set(true);
  }

  protected onCustomerPick(val: string): void {
    if (val === 'CUSTOM') {
      this.form.partnerId = null;
      return;
    }
    const found = this.customers().find((c) => c.id === val);
    this.form.partnerId = found?.id ?? null;
    if (found) {
      this.form.customerName = found.name;
      if (!this.form.contactPhone && found.phone) this.form.contactPhone = found.phone;
      if (!this.form.contactEmail && found.email) this.form.contactEmail = found.email;
    }
  }

  protected save(): void {
    this.saving.set(true);
    this.erp
      .createDeal({
        ...this.form,
        stage: 'LEAD',
        healthScore: 60,
        expectedValue: Number(this.form.expectedValue),
        contactPhone: this.form.contactPhone || null,
        contactEmail: this.form.contactEmail || null,
        source: this.form.source || null,
        interestedProduct: this.form.interestedProduct || null,
        notes: this.form.notes || null,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (created) => {
          this.saving.set(false);
          this.drawerOpen.set(false);
          this.selectedLeadId.set(created.id);
          this.showToast(this.isThai() ? 'เพิ่ม Lead ใหม่แล้ว' : 'Lead created.');
          this.load();
        },
        error: () => {
          this.saving.set(false);
          this.errorMessage.set(this.isThai() ? 'บันทึกไม่สำเร็จ' : 'Failed to create lead.');
        },
      });
  }

  protected promote(l: ErpDealLeadDto, nextStage: 'QUALIFIED' | 'PROPOSAL'): void {
    this.promotingId.set(l.id);
    this.erp.updateDealStage(l.id, nextStage).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.promotingId.set(null);
        this.showToast(
          nextStage === 'PROPOSAL'
            ? (this.isThai() ? 'ส่งเข้า Pipeline Proposal แล้ว' : 'Promoted to Proposal.')
            : (this.isThai() ? 'ปรับเป็น Qualified แล้ว' : 'Lead qualified.'),
        );
        if (nextStage === 'PROPOSAL') void this.router.navigate(['/crm/pipeline']);
        else this.load();
      },
      error: () => {
        this.promotingId.set(null);
        this.errorMessage.set(this.isThai() ? 'อัปเดตไม่สำเร็จ' : 'Failed to promote lead.');
      },
    });
  }

  private loadActivities(dealId: string): void {
    this.activitiesLoading.set(true);
    this.erp.getActivities({ dealId }).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (list) => {
        this.leadActivities.set(list);
        this.activitiesLoading.set(false);
      },
      error: () => {
        this.leadActivities.set([]);
        this.activitiesLoading.set(false);
      },
    });
  }

  private syncQuery(patch: Record<string, string | null>): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: patch,
      queryParamsHandling: 'merge',
    });
  }

  private emptyForm() {
    return {
      dealCode: '',
      title: '',
      partnerId: null as string | null,
      customerName: '',
      ownerName: '',
      expectedValue: 0,
      expectedCloseDate: new Date().toISOString().slice(0, 10),
      contactPhone: '',
      contactEmail: '',
      source: '',
      interestedProduct: '',
      notes: '',
    };
  }

  protected initialsOf(name: string): string {
    const clean = (name || '?').replace(/^บริษัท\s*/i, '').trim();
    const parts = clean.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
    return clean.slice(0, 2).toUpperCase();
  }

  private showToast(m: string): void {
    this.toastMessage.set(m);
    setTimeout(() => this.toastMessage.set(null), 3000);
  }

  protected fmtMoney(v: number): string { return formatCurrencyThb(v); }
  protected fmtDate(v: string): string { return formatDateShort(v); }
  protected toneOf(s: string) { return statusToneOf(s); }
}
