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
import { RouterLink } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { CoreApi } from '../../../api/core.api';
import { ErpApi } from '../../../api/erp.api';
import { EmptyStateComponent } from '../../../component/empty-state/empty-state.component';
import { StatusIndicatorComponent } from '../../../component/status-indicator/status-indicator.component';
import { AuthSessionStore } from '../../../core/auth/auth-session.store';
import { LanguageService } from '../../../core/i18n/language.service';
import { formatCurrencyThb, formatDateShort, statusToneOf } from '../../../core/utils/core-format';
import {
  CrmActivityDto,
  ErpBusinessPartnerDto,
  ErpDealLeadDto,
  ErpSalesDocumentDto,
  ErpSalesTargetDto,
} from '../../../types/erp/erp.types';

interface QuickShortcut {
  labelTh: string;
  labelEn: string;
  route: string;
  icon: 'users' | 'contact' | 'lead' | 'pipeline' | 'quote' | 'order' | 'target' | 'calendar';
}

interface LeaderboardRow {
  key: string;
  name: string;
  subtitle: string;
  actualAmount: number;
  quotaAmount: number;
  percent: number;
  isCurrentUser: boolean;
}

@Component({
  selector: 'app-crm-dashboard-page',
  imports: [RouterLink, StatusIndicatorComponent, EmptyStateComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="sr-page">
      <header class="sr-page-header">
        <div class="sr-page-heading">
          <h1 class="sr-page-title">{{ isThai() ? 'ภาพรวมฝ่ายขาย & CRM' : 'CRM Dashboard' }}</h1>
          <p class="sr-page-subtitle">{{ isThai() ? 'ศูนย์รวมเป้าขาย งานวันนี้ กิจกรรมทีม อันดับผลงาน และลูกค้าที่ดูแล' : 'Sales target, daily follow-ups, team feed, leaderboard, and accounts' }}</p>
        </div>
        <div class="sr-header-actions">
          <a class="sr-btn sr-btn--secondary sr-btn--sm" routerLink="/crm/activities">{{ isThai() ? 'กิจกรรมทั้งหมด' : 'Activities' }}</a>
          <a class="sr-btn sr-btn--primary sr-btn--sm" routerLink="/crm/pipeline">{{ isThai() ? 'เปิดไปป์ไลน์' : 'Open Pipeline' }}</a>
        </div>
      </header>

      @if (loading()) {
        <div class="crm-bento">
          <div class="sr-table-panel crm-skel-col"><div class="sr-skeleton-row"></div><div class="sr-skeleton-row"></div><div class="sr-skeleton-row"></div></div>
          <div class="sr-table-panel crm-skel-col"><div class="sr-skeleton-row"></div><div class="sr-skeleton-row"></div><div class="sr-skeleton-row"></div></div>
          <div class="sr-table-panel crm-skel-col"><div class="sr-skeleton-row"></div><div class="sr-skeleton-row"></div><div class="sr-skeleton-row"></div></div>
        </div>
      } @else if (errorMessage()) {
        <div class="sr-error-banner" role="alert">
          <app-status-indicator tone="danger" [label]="isThai() ? 'โหลดภาพรวมไม่สำเร็จ' : 'Failed to load dashboard'" />
          <p class="sr-error-banner__detail">{{ errorMessage() }}</p>
          <div><button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="load()">{{ isThai() ? 'ลองใหม่' : 'Retry' }}</button></div>
        </div>
      } @else {
        <div class="crm-bento">
          <!-- LEFT COLUMN: Profile + Mini KPIs + Today's Tasks -->
          <div class="crm-col">
            <section class="crm-card crm-profile">
              <div class="crm-avatar" aria-hidden="true">{{ userInitials() }}</div>
              <div class="crm-profile__name">{{ currentUser()?.displayName || (isThai() ? 'ผู้ใช้งาน' : 'User') }}</div>
              <div class="crm-profile__role">{{ currentUser()?.userType || 'Sales' }}</div>
              <div class="crm-profile__details">
                <div class="crm-profile__row">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>
                  <span [title]="currentUser()?.email || ''">{{ currentUser()?.email || '—' }}</span>
                </div>
                <div class="crm-profile__row">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
                  <span class="tabular-nums">{{ profilePhone() || (isThai() ? 'ยังไม่ได้ระบุเบอร์โทร' : 'No phone on profile') }}</span>
                </div>
              </div>
            </section>

            <section class="crm-card">
              <div class="crm-card__head">
                <strong class="sr-cell-strong">{{ isThai() ? 'ภาพรวม' : 'Overview' }}</strong>
              </div>
              <div class="crm-mini-kpis">
                <div class="crm-mini-kpi">
                  <span class="crm-mini-kpi__label">{{ isThai() ? 'ดีลเปิด' : 'Open' }}</span>
                  <strong class="crm-mini-kpi__val tabular-nums">{{ openDealsCount() }}</strong>
                </div>
                <div class="crm-mini-kpi">
                  <span class="crm-mini-kpi__label">{{ isThai() ? 'ปิดชนะ' : 'Won' }}</span>
                  <strong class="crm-mini-kpi__val tabular-nums">{{ wonCount() }}</strong>
                </div>
                <div class="crm-mini-kpi">
                  <span class="crm-mini-kpi__label">{{ isThai() ? 'ลูกค้า' : 'Accounts' }}</span>
                  <strong class="crm-mini-kpi__val tabular-nums">{{ customers().length }}</strong>
                </div>
              </div>
            </section>

            <section class="crm-card">
              <div class="crm-card__head">
                <strong class="sr-cell-strong">{{ isThai() ? 'งานในวันนี้' : 'Today Queue' }}</strong>
                <a class="sr-link-btn" routerLink="/crm/activities">{{ isThai() ? 'ดูทั้งหมด' : 'View all' }}</a>
              </div>
              @if (todayActivities().length === 0) {
                <div class="crm-pad"><app-empty-state [title]="isThai() ? 'ไม่มีงานค้าง' : 'All caught up'" /></div>
              } @else {
                <ul class="crm-list">
                  @for (a of todayActivities(); track a.id) {
                    <li class="crm-list__item">
                      <div class="crm-list__main">
                        <div class="crm-list__title">{{ a.subject }}</div>
                        <div class="crm-list__sub">
                          <span>{{ a.activityType }}</span>
                          <span>·</span>
                          <span class="tabular-nums">{{ a.dueAt ? fmtDate(a.dueAt) : (isThai() ? 'ไม่ระบุกำหนด' : 'No due') }}</span>
                        </div>
                      </div>
                      <button type="button" class="sr-link-btn" (click)="completeActivity(a)">{{ isThai() ? 'เสร็จ' : 'Done' }}</button>
                    </li>
                  }
                </ul>
              }
            </section>
          </div>

          <!-- CENTER COLUMN: Shortcuts + Sales Target Progress + Activity Feed -->
          <div class="crm-col">
            <section class="crm-card">
              <div class="crm-shortcuts">
                @for (s of shortcuts; track s.route) {
                  <a class="crm-shortcut" [routerLink]="s.route">
                    <span class="crm-shortcut__icon" aria-hidden="true">
                      @switch (s.icon) {
                        @case ('users') { <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg> }
                        @case ('contact') { <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M15 8h2"/><path d="M15 12h2"/><path d="M7 16h10"/></svg> }
                        @case ('lead') { <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2v4"/><path d="M12 18v4"/><path d="m4.93 4.93 2.83 2.83"/><path d="m16.24 16.24 2.83 2.83"/><path d="M2 12h4"/><path d="M18 12h4"/><circle cx="12" cy="12" r="4"/></svg> }
                        @case ('pipeline') { <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="6" height="18" rx="1"/><rect x="10" y="3" width="5" height="12" rx="1"/><rect x="16" y="3" width="5" height="8" rx="1"/></svg> }
                        @case ('quote') { <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M8 13h8"/><path d="M8 17h5"/></svg> }
                        @case ('order') { <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg> }
                        @case ('target') { <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg> }
                        @default { <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4"/><path d="M8 2v4"/><path d="M3 10h18"/></svg> }
                      }
                    </span>
                    <span>{{ isThai() ? s.labelTh : s.labelEn }}</span>
                  </a>
                }
              </div>
            </section>

            <section class="crm-card">
              <div class="crm-card__head">
                <strong class="sr-cell-strong">{{ isThai() ? 'ภาพรวมเป้าขาย' : 'Sales Target Progress' }}</strong>
                <a class="sr-link-btn" routerLink="/crm/targets">{{ isThai() ? 'รายละเอียด' : 'Details' }}</a>
              </div>
              <div class="crm-target">
                <div class="crm-target__row">
                  <span class="crm-target__pct tabular-nums">{{ targetSummary().percent.toFixed(1) }}%</span>
                  <span class="sr-cell-sub">{{ isThai() ? 'เทียบเป้าหมายรวมทุกทีม' : 'vs total team quota' }}</span>
                </div>
                <div class="crm-progress" role="progressbar" [attr.aria-valuenow]="targetSummary().percent" aria-valuemin="0" aria-valuemax="100">
                  <div class="crm-progress__bar" [style.width.%]="targetSummary().barWidth"></div>
                </div>
                <div class="crm-target__figures">
                  <div>
                    <div class="sr-cell-sub">{{ isThai() ? 'ยอดขายจริง' : 'Actual' }}</div>
                    <strong class="tabular-nums">฿{{ fmtMoney(targetSummary().actual) }}</strong>
                  </div>
                  <div class="crm-right">
                    <div class="sr-cell-sub">{{ isThai() ? 'เป้าหมายรวม' : 'Quota' }}</div>
                    <strong class="tabular-nums">฿{{ fmtMoney(targetSummary().quota) }}</strong>
                  </div>
                </div>
                <p class="crm-target__note">
                  {{ targetSummary().quota > 0
                    ? (isThai()
                      ? 'มูลค่า Pipeline ที่เปิดอยู่อีก ฿' + fmtMoney(openPipeline()) + ' (' + openDealsCount() + ' ดีล) และดีลที่ต้องจับตา ' + atRiskDeals().length + ' ดีล'
                      : 'Open pipeline: ฿' + fmtMoney(openPipeline()) + ' (' + openDealsCount() + ' deals), ' + atRiskDeals().length + ' at risk.')
                    : (isThai()
                      ? 'ยังไม่ได้ตั้งเป้าการขายในรอบนี้ ไปที่หน้าเป้าการขายเพื่อเพิ่ม Quota'
                      : 'No sales targets set yet. Visit Targets to add quotas.') }}
                </p>
              </div>
            </section>

            <section class="crm-card">
              <div class="crm-card__head">
                <strong class="sr-cell-strong">{{ isThai() ? 'ฟีดกิจกรรมทีม' : 'Team Activity Feed' }}</strong>
                <div class="crm-filter-tabs" role="tablist" [attr.aria-label]="isThai() ? 'กรองประเภทกิจกรรม' : 'Filter activity type'">
                  @for (t of feedTypes; track t) {
                    <button type="button" class="crm-tab" [class.is-active]="feedFilter() === t" (click)="feedFilter.set(t)">
                      {{ t === 'ALL' ? (isThai() ? 'ทั้งหมด' : 'All') : t }}
                    </button>
                  }
                </div>
              </div>
              @if (filteredFeed().length === 0) {
                <div class="crm-pad"><app-empty-state [title]="isThai() ? 'ยังไม่มีกิจกรรมในหมวดนี้' : 'No activities in this filter'" /></div>
              } @else {
                <ul class="crm-feed">
                  @for (a of filteredFeed(); track a.id) {
                    <li class="crm-feed__item">
                      <div class="crm-feed__top">
                        <strong class="sr-cell-strong">{{ a.subject }}</strong>
                        <app-status-indicator [tone]="toneOf(a.status)" [label]="a.status" />
                      </div>
                      <div class="crm-list__sub">
                        <span class="sr-mono-id">{{ a.activityType }}</span>
                        <span>·</span>
                        <span>{{ a.ownerName || '—' }}</span>
                        <span>·</span>
                        <span class="tabular-nums">{{ fmtDate(a.createdAt) }}</span>
                      </div>
                      @if (a.description) {
                        <p class="crm-feed__desc">{{ a.description }}</p>
                      }
                      <div class="crm-feed__actions">
                        @if (a.dealId) {
                          <a class="sr-link-btn" [routerLink]="['/crm/pipeline', a.dealId]">{{ isThai() ? 'เปิดดีล' : 'Open deal' }}</a>
                        }
                        @if (a.partnerId) {
                          <a class="sr-link-btn" [routerLink]="['/crm/customers', a.partnerId]">{{ isThai() ? 'เปิดลูกค้า' : 'Open account' }}</a>
                        }
                      </div>
                    </li>
                  }
                </ul>
              }
            </section>
          </div>

          <!-- RIGHT COLUMN: Pending Approvals + Performance + Leaderboard + Customers -->
          <div class="crm-col">
            <section class="crm-card">
              <div class="crm-card__head">
                <strong class="sr-cell-strong">{{ isThai() ? 'รอดำเนินการ / อนุมัติ' : 'Pending Queue' }}</strong>
              </div>
              <ul class="crm-metric-list">
                <li>
                  <a class="crm-metric-row" routerLink="/crm/activities">
                    <span>{{ isThai() ? 'งานเกินกำหนด' : 'Overdue follow-ups' }}</span>
                    <strong class="tabular-nums">{{ overdueCount() }}</strong>
                  </a>
                </li>
                <li>
                  <a class="crm-metric-row" routerLink="/crm/quotations">
                    <span>{{ isThai() ? 'ใบเสนอราคารออนุมัติ' : 'Pending quotations' }}</span>
                    <strong class="tabular-nums">{{ pendingQuotes().length }}</strong>
                  </a>
                </li>
                <li>
                  <a class="crm-metric-row" routerLink="/crm/pipeline">
                    <span>{{ isThai() ? 'ดีลความเสี่ยง (Health < 50)' : 'At-risk deals' }}</span>
                    <strong class="tabular-nums">{{ atRiskDeals().length }}</strong>
                  </a>
                </li>
              </ul>
            </section>

            <section class="crm-card">
              <div class="crm-card__head">
                <strong class="sr-cell-strong">{{ isThai() ? 'สรุปผลงานช่วงนี้' : 'Performance Snapshot' }}</strong>
              </div>
              <ul class="crm-metric-list crm-metric-list--static">
                <li><span>{{ isThai() ? 'กิจกรรมทั้งหมด' : 'Activities' }}</span><strong class="tabular-nums">{{ activities().length }}</strong></li>
                <li><span>{{ isThai() ? 'นัดเข้าพบ / ประชุม' : 'Meetings & Visits' }}</span><strong class="tabular-nums">{{ meetingVisitCount() }}</strong></li>
                <li><span>{{ isThai() ? 'ลูกค้าทั้งหมด' : 'Customers' }}</span><strong class="tabular-nums">{{ customers().length }}</strong></li>
                <li><span>{{ isThai() ? 'มูลค่า Pipeline' : 'Open Pipeline' }}</span><strong class="tabular-nums">฿{{ fmtMoney(openPipeline()) }}</strong></li>
                <li><span>{{ isThai() ? 'ปิดการขาย (WON)' : 'Won Value' }}</span><strong class="tabular-nums">฿{{ fmtMoney(wonValue()) }}</strong></li>
              </ul>
            </section>

            <section class="crm-card">
              <div class="crm-card__head">
                <strong class="sr-cell-strong">{{ isThai() ? 'อันดับผลงาน (Leaderboard)' : 'Leaderboard' }}</strong>
                <a class="sr-link-btn" routerLink="/crm/targets">{{ isThai() ? 'ดูทั้งหมด' : 'View all' }}</a>
              </div>
              <div class="crm-seg">
                <button type="button" class="crm-tab" [class.is-active]="leaderMode() === 'REP'" (click)="leaderMode.set('REP')">{{ isThai() ? 'รายบุคคล' : 'Individual' }}</button>
                <button type="button" class="crm-tab" [class.is-active]="leaderMode() === 'TEAM'" (click)="leaderMode.set('TEAM')">{{ isThai() ? 'รายทีม' : 'Team' }}</button>
              </div>
              @if (leaderboard().length === 0) {
                <div class="crm-pad sr-cell-sub">{{ isThai() ? 'ยังไม่มีข้อมูลเป้าการขาย' : 'No target records yet.' }}</div>
              } @else {
                <ul class="crm-list">
                  @for (row of leaderboard(); track row.key; let i = $index) {
                    <li class="crm-list__item" [class.is-self]="row.isCurrentUser">
                      <span class="crm-rank tabular-nums">{{ i + 1 }}</span>
                      <div class="crm-list__main">
                        <div class="crm-list__title">{{ row.name }}</div>
                        <div class="crm-list__sub">{{ row.subtitle }}</div>
                      </div>
                      <strong class="tabular-nums">{{ row.percent.toFixed(1) }}%</strong>
                    </li>
                  }
                </ul>
              }
            </section>

            <section class="crm-card">
              <div class="crm-card__head">
                <strong class="sr-cell-strong">{{ isThai() ? 'ลูกค้าที่ดูแลอยู่' : 'Customers' }}</strong>
                <a class="sr-link-btn" routerLink="/crm/customers">{{ isThai() ? 'ดูทั้งหมด' : 'View all' }}</a>
              </div>
              @if (customers().length === 0) {
                <div class="crm-pad sr-cell-sub">{{ isThai() ? 'ยังไม่มีรายชื่อลูกค้า' : 'No customers yet.' }}</div>
              } @else {
                <div class="crm-chips">
                  @for (c of customers().slice(0, 8); track c.id) {
                    <a class="crm-chip" [routerLink]="['/crm/customers', c.id]">{{ c.name }}</a>
                  }
                </div>
              }
            </section>
          </div>
        </div>
      }
    </section>
  `,
})
export class CrmDashboardPageComponent implements OnInit {
  private readonly erp = inject(ErpApi);
  private readonly core = inject(CoreApi);
  private readonly auth = inject(AuthSessionStore);
  private readonly language = inject(LanguageService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly isThai = computed(() => this.language.language() === 'th');
  protected readonly currentUser = this.auth.user;
  protected readonly profilePhone = signal<string | null>(null);
  protected readonly loading = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly deals = signal<ErpDealLeadDto[]>([]);
  protected readonly quotes = signal<ErpSalesDocumentDto[]>([]);
  protected readonly activities = signal<CrmActivityDto[]>([]);
  protected readonly targets = signal<ErpSalesTargetDto[]>([]);
  protected readonly customers = signal<ErpBusinessPartnerDto[]>([]);
  protected readonly feedFilter = signal<string>('ALL');
  protected readonly leaderMode = signal<'REP' | 'TEAM'>('REP');

  protected readonly feedTypes = ['ALL', 'CALL', 'MEETING', 'VISIT', 'NOTE', 'TASK'];

  protected readonly shortcuts: QuickShortcut[] = [
    { labelTh: 'ลูกค้า', labelEn: 'Customers', route: '/crm/customers', icon: 'users' },
    { labelTh: 'ผู้ติดต่อ', labelEn: 'Contacts', route: '/crm/contacts', icon: 'contact' },
    { labelTh: 'ลีด', labelEn: 'Leads', route: '/crm/leads', icon: 'lead' },
    { labelTh: 'ไปป์ไลน์', labelEn: 'Pipeline', route: '/crm/pipeline', icon: 'pipeline' },
    { labelTh: 'ใบเสนอราคา', labelEn: 'Quotations', route: '/crm/quotations', icon: 'quote' },
    { labelTh: 'ใบสั่งขาย', labelEn: 'Orders', route: '/crm/orders', icon: 'order' },
    { labelTh: 'เป้าขาย', labelEn: 'Targets', route: '/crm/targets', icon: 'target' },
    { labelTh: 'กิจกรรม', labelEn: 'Activities', route: '/crm/activities', icon: 'calendar' },
  ];

  protected readonly userInitials = computed(() => {
    const name = this.currentUser()?.displayName?.trim() || 'SR';
    const parts = name.split(/\s+/).filter(Boolean);
    return (parts.length >= 2 ? parts[0][0] + parts[1][0] : name.slice(0, 2)).toUpperCase();
  });

  protected readonly openDealsCount = computed(() => this.deals().filter((d) => d.stage !== 'WON' && d.stage !== 'LOST').length);
  protected readonly openPipeline = computed(() => this.deals().filter((d) => d.stage !== 'WON' && d.stage !== 'LOST').reduce((s, d) => s + d.expectedValue, 0));
  protected readonly wonCount = computed(() => this.deals().filter((d) => d.stage === 'WON').length);
  protected readonly wonValue = computed(() => this.deals().filter((d) => d.stage === 'WON').reduce((s, d) => s + d.expectedValue, 0));
  protected readonly atRiskDeals = computed(() => this.deals().filter((d) => d.healthScore < 50 && d.stage !== 'WON' && d.stage !== 'LOST'));
  protected readonly pendingQuotes = computed(() => this.quotes().filter((q) => q.status === 'DRAFT' || q.status === 'SENT'));
  protected readonly openActivities = computed(() => this.activities().filter((a) => a.status === 'OPEN'));
  protected readonly todayActivities = computed(() => this.openActivities().slice(0, 6));
  protected readonly meetingVisitCount = computed(() => this.activities().filter((a) => a.activityType === 'MEETING' || a.activityType === 'VISIT').length);
  protected readonly overdueCount = computed(() => {
    const now = Date.now();
    return this.openActivities().filter((a) => a.dueAt && new Date(a.dueAt).getTime() < now).length;
  });

  protected readonly targetSummary = computed(() => {
    const list = this.targets();
    const quota = list.reduce((s, t) => s + t.quotaAmount, 0);
    const actual = list.reduce((s, t) => s + t.actualAmount, 0);
    const percent = quota > 0 ? (actual / quota) * 100 : 0;
    return { quota, actual, percent, barWidth: Math.min(100, Math.max(0, percent)) };
  });

  protected readonly filteredFeed = computed(() => {
    const filter = this.feedFilter();
    const list = filter === 'ALL' ? this.activities() : this.activities().filter((a) => a.activityType === filter);
    return list.slice(0, 8);
  });

  protected readonly leaderboard = computed<LeaderboardRow[]>(() => {
    const me = (this.currentUser()?.displayName || '').trim().toLowerCase();
    const list = this.targets();
    if (this.leaderMode() === 'REP') {
      return [...list]
        .sort((a, b) => b.achievementPercent - a.achievementPercent)
        .slice(0, 6)
        .map((t) => ({
          key: t.id,
          name: t.repName,
          subtitle: t.teamName,
          actualAmount: t.actualAmount,
          quotaAmount: t.quotaAmount,
          percent: t.achievementPercent,
          isCurrentUser: me.length > 0 && t.repName.trim().toLowerCase() === me,
        }));
    }
    const teams = new Map<string, { actual: number; quota: number; count: number }>();
    for (const t of list) {
      const prev = teams.get(t.teamName) ?? { actual: 0, quota: 0, count: 0 };
      prev.actual += t.actualAmount;
      prev.quota += t.quotaAmount;
      prev.count += 1;
      teams.set(t.teamName, prev);
    }
    return [...teams.entries()]
      .map(([name, agg]) => ({
        key: name,
        name,
        subtitle: this.isThai() ? `${agg.count} คน` : `${agg.count} reps`,
        actualAmount: agg.actual,
        quotaAmount: agg.quota,
        percent: agg.quota > 0 ? (agg.actual / agg.quota) * 100 : 0,
        isCurrentUser: false,
      }))
      .sort((a, b) => b.percent - a.percent)
      .slice(0, 6);
  });

  ngOnInit(): void {
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.errorMessage.set(null);
    forkJoin({
      deals: this.erp.getDeals(),
      quotes: this.erp.getSalesDocs('QUOTATION'),
      activities: this.erp.getActivities(),
      targets: this.erp.getSalesTargets(),
      customers: this.erp.getPartners({ isCustomer: true }),
      settings: this.currentUser()?.tenantId ? this.core.getSettings().pipe(catchError(() => of(null))) : of(null),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          this.deals.set(res.deals);
          this.quotes.set(res.quotes);
          this.activities.set(res.activities);
          this.targets.set(res.targets);
          this.customers.set(res.customers);
          this.profilePhone.set(res.settings?.phone?.trim() || null);
          this.loading.set(false);
        },
        error: () => {
          this.errorMessage.set(this.isThai() ? 'โหลดข้อมูลภาพรวมไม่สำเร็จ' : 'Unable to load CRM overview.');
          this.loading.set(false);
        },
      });
  }

  protected completeActivity(a: CrmActivityDto): void {
    this.erp.completeActivity(a.id, '').pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => this.load(),
      error: () => this.errorMessage.set(this.isThai() ? 'อัปเดตไม่สำเร็จ' : 'Failed to update activity.'),
    });
  }

  protected fmtMoney(v: number): string { return formatCurrencyThb(v); }
  protected fmtDate(v: string): string { return formatDateShort(v); }
  protected toneOf(s: string) { return statusToneOf(s); }
}
