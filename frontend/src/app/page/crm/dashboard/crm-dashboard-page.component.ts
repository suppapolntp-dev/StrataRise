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
import { forkJoin } from 'rxjs';
import { ErpApi } from '../../../api/erp.api';
import { EmptyStateComponent } from '../../../component/empty-state/empty-state.component';
import { KpiCardComponent } from '../../../component/kpi-card/kpi-card.component';
import { StatusIndicatorComponent } from '../../../component/status-indicator/status-indicator.component';
import { LanguageService } from '../../../core/i18n/language.service';
import { formatCurrencyThb, formatDateShort, statusToneOf } from '../../../core/utils/core-format';
import { CrmActivityDto, ErpDealLeadDto, ErpSalesDocumentDto } from '../../../types/erp/erp.types';

@Component({
  selector: 'app-crm-dashboard-page',
  imports: [RouterLink, KpiCardComponent, StatusIndicatorComponent, EmptyStateComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="sr-page">
      <header class="sr-page-header">
        <div class="sr-page-heading">
          <h1 class="sr-page-title">{{ isThai() ? 'ภาพรวมฝ่ายขาย & CRM' : 'CRM Overview' }}</h1>
          <p class="sr-page-subtitle">{{ isThai() ? 'สรุปยอดไปป์ไลน์ งานติดตามที่ต้องทำ ดีลความเสี่ยง และใบเสนอราคารออนุมัติ' : 'Pipeline snapshot, follow-up queue, at-risk deals, and pending quotations' }}</p>
        </div>
        <div class="sr-header-actions">
          <a class="sr-btn sr-btn--secondary sr-btn--sm" routerLink="/crm/activities">{{ isThai() ? 'กิจกรรมทั้งหมด' : 'All Activities' }}</a>
          <a class="sr-btn sr-btn--primary sr-btn--sm" routerLink="/crm/pipeline">{{ isThai() ? 'ไปที่ไปป์ไลน์' : 'Open Pipeline' }}</a>
        </div>
      </header>

      <div class="sr-kpi-band sr-kpi-band--4">
        <app-kpi-card [label]="isThai() ? 'มูลค่า Pipeline เปิดอยู่' : 'Open Pipeline'" [value]="'฿' + fmtMoney(openPipeline())" [meta]="openDealsCount() + (isThai() ? ' ดีล' : ' deals')" />
        <app-kpi-card [label]="isThai() ? 'ปิดการขายแล้ว (WON)' : 'Won Value'" [value]="'฿' + fmtMoney(wonValue())" [meta]="wonCount() + (isThai() ? ' ดีล' : ' deals')" />
        <app-kpi-card [label]="isThai() ? 'ดีลความเสี่ยง (Health < 50)' : 'At-Risk Deals'" [value]="atRiskDeals().length.toString()" [meta]="isThai() ? 'ต้องรีบติดตาม' : 'needs attention'" />
        <app-kpi-card [label]="isThai() ? 'งานติดตามค้างอยู่' : 'Open Follow-ups'" [value]="openActivities().length.toString()" [meta]="overdueCount() + (isThai() ? ' เกินกำหนด' : ' overdue')" />
      </div>

      @if (loading()) {
        <div class="sr-table-panel"><div class="sr-skeleton-stack"><div class="sr-skeleton-row"></div><div class="sr-skeleton-row"></div><div class="sr-skeleton-row"></div></div></div>
      } @else if (errorMessage()) {
        <div class="sr-error-banner" role="alert">
          <app-status-indicator tone="danger" [label]="isThai() ? 'โหลดภาพรวมไม่สำเร็จ' : 'Failed to load dashboard'" />
          <p class="sr-error-banner__detail">{{ errorMessage() }}</p>
          <div><button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="load()">{{ isThai() ? 'ลองใหม่' : 'Retry' }}</button></div>
        </div>
      } @else {
        <div class="crm-dash-grid">
          <div class="sr-form-stack">
            <section class="sr-table-panel">
              <div class="crm-panel-head">
                <strong class="sr-cell-strong">{{ isThai() ? 'งาน & นัดติดตามล่าสุด' : 'Follow-up Queue' }}</strong>
                <a class="sr-link-btn" routerLink="/crm/activities">{{ isThai() ? 'ดูทั้งหมด →' : 'View all →' }}</a>
              </div>
              @if (openActivities().length === 0) {
                <div style="padding: var(--space-3);"><app-empty-state [title]="isThai() ? 'ไม่มีงานค้าง' : 'All caught up'" /></div>
              } @else {
                <div class="sr-table-scroll">
                  <table class="sr-table">
                    <thead><tr><th>{{ isThai() ? 'ประเภท' : 'Type' }}</th><th>{{ isThai() ? 'หัวข้อ' : 'Subject' }}</th><th>{{ isThai() ? 'ผู้ดูแล' : 'Owner' }}</th><th class="col-numeric">{{ isThai() ? 'กำหนด' : 'Due' }}</th><th class="col-numeric"></th></tr></thead>
                    <tbody>
                      @for (a of openActivities().slice(0, 6); track a.id) {
                        <tr>
                          <td class="sr-mono-id">{{ a.activityType }}</td>
                          <td class="sr-cell-strong">{{ a.subject }}</td>
                          <td>{{ a.ownerName || '—' }}</td>
                          <td class="col-numeric tabular-nums">{{ a.dueAt ? fmtDate(a.dueAt) : '—' }}</td>
                          <td class="col-numeric"><button type="button" class="sr-link-btn" (click)="completeActivity(a)">{{ isThai() ? 'เสร็จสิ้น' : 'Done' }}</button></td>
                        </tr>
                      }
                    </tbody>
                  </table>
                </div>
              }
            </section>

            <section class="sr-table-panel">
              <div class="crm-panel-head">
                <strong class="sr-cell-strong">{{ isThai() ? 'ใบเสนอราคารอดำเนินการ' : 'Pending Quotations' }}</strong>
                <a class="sr-link-btn" routerLink="/crm/quotations">{{ isThai() ? 'ดูทั้งหมด →' : 'View all →' }}</a>
              </div>
              @if (pendingQuotes().length === 0) {
                <div style="padding: var(--space-3);" class="sr-cell-sub">{{ isThai() ? 'ไม่มีใบเสนอราคารออนุมัติ' : 'No pending quotations.' }}</div>
              } @else {
                <div class="sr-table-scroll">
                  <table class="sr-table">
                    <thead><tr><th>{{ isThai() ? 'เลขที่' : 'Quote No.' }}</th><th>{{ isThai() ? 'ลูกค้า' : 'Customer' }}</th><th class="col-numeric">{{ isThai() ? 'ยอดรวม' : 'Total' }}</th><th>{{ isThai() ? 'สถานะ' : 'Status' }}</th></tr></thead>
                    <tbody>
                      @for (q of pendingQuotes().slice(0, 6); track q.id) {
                        <tr>
                          <td class="sr-mono-id"><a class="sr-link-btn" [routerLink]="['/crm/quotations', q.id]">{{ q.docNumber }}</a></td>
                          <td>{{ q.customerName }}</td>
                          <td class="col-numeric tabular-nums">฿{{ fmtMoney(q.totalAmount) }}</td>
                          <td><app-status-indicator [tone]="toneOf(q.status)" [label]="q.status" /></td>
                        </tr>
                      }
                    </tbody>
                  </table>
                </div>
              }
            </section>
          </div>

          <section class="sr-table-panel" style="align-self: start;">
            <div class="crm-panel-head">
              <strong class="sr-cell-strong">{{ isThai() ? 'ดีลที่ต้องจับตา (Health < 50)' : 'Deals at Risk' }}</strong>
              <a class="sr-link-btn" routerLink="/crm/pipeline">{{ isThai() ? 'Pipeline →' : 'Pipeline →' }}</a>
            </div>
            @if (atRiskDeals().length === 0) {
              <div style="padding: var(--space-3);" class="sr-cell-sub">{{ isThai() ? 'ยังไม่มีดีลความเสี่ยง' : 'No at-risk deals right now.' }}</div>
            } @else {
              <div class="sr-table-scroll">
                <table class="sr-table">
                  <thead><tr><th>{{ isThai() ? 'ดีล' : 'Deal' }}</th><th class="col-numeric">{{ isThai() ? 'มูลค่า' : 'Value' }}</th><th class="col-numeric">Health</th></tr></thead>
                  <tbody>
                    @for (d of atRiskDeals(); track d.id) {
                      <tr>
                        <td>
                          <a class="sr-link-btn sr-cell-strong" [routerLink]="['/crm/pipeline', d.id]">{{ d.title }}</a>
                          <div class="sr-cell-sub">{{ d.customerName }} · {{ d.stage }}</div>
                        </td>
                        <td class="col-numeric tabular-nums">฿{{ fmtMoney(d.expectedValue) }}</td>
                        <td class="col-numeric tabular-nums">{{ d.healthScore }}%</td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            }
          </section>
        </div>
      }
    </section>
  `,
  styles: `
    .crm-dash-grid { display: grid; grid-template-columns: 1.45fr 1fr; gap: var(--space-4); }
    .crm-panel-head { display: flex; justify-content: space-between; align-items: center; padding: var(--space-3); border-bottom: 1px solid var(--border-subtle); }
    @media (max-width: 960px) { .crm-dash-grid { grid-template-columns: 1fr; } }
  `,
})
export class CrmDashboardPageComponent implements OnInit {
  private readonly erp = inject(ErpApi);
  private readonly language = inject(LanguageService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly isThai = computed(() => this.language.language() === 'th');
  protected readonly loading = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly deals = signal<ErpDealLeadDto[]>([]);
  protected readonly quotes = signal<ErpSalesDocumentDto[]>([]);
  protected readonly activities = signal<CrmActivityDto[]>([]);

  protected readonly openDealsCount = computed(() => this.deals().filter((d) => d.stage !== 'WON' && d.stage !== 'LOST').length);
  protected readonly openPipeline = computed(() => this.deals().filter((d) => d.stage !== 'WON' && d.stage !== 'LOST').reduce((s, d) => s + d.expectedValue, 0));
  protected readonly wonCount = computed(() => this.deals().filter((d) => d.stage === 'WON').length);
  protected readonly wonValue = computed(() => this.deals().filter((d) => d.stage === 'WON').reduce((s, d) => s + d.expectedValue, 0));
  protected readonly atRiskDeals = computed(() => this.deals().filter((d) => d.healthScore < 50 && d.stage !== 'WON' && d.stage !== 'LOST'));
  protected readonly pendingQuotes = computed(() => this.quotes().filter((q) => q.status === 'DRAFT' || q.status === 'SENT'));
  protected readonly openActivities = computed(() => this.activities().filter((a) => a.status === 'OPEN'));
  protected readonly overdueCount = computed(() => {
    const now = Date.now();
    return this.openActivities().filter((a) => a.dueAt && new Date(a.dueAt).getTime() < now).length;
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
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          this.deals.set(res.deals);
          this.quotes.set(res.quotes);
          this.activities.set(res.activities);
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
