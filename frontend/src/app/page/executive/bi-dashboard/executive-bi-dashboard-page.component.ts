import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { OpsApi } from '../../../api/ops.api';
import { StatusIndicatorComponent } from '../../../component/status-indicator/status-indicator.component';
import { LanguageService } from '../../../core/i18n/language.service';
import { formatCurrencyThb } from '../../../core/utils/core-format';
import { ExecutiveBiSummaryDto } from '../../../types/ops/ops.types';

@Component({
  selector: 'app-executive-bi-dashboard-page',
  imports: [FormsModule, StatusIndicatorComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="sr-page">
      <header class="sr-page-header">
        <div class="sr-page-heading"><h1 class="sr-page-title">{{ isThai() ? 'ศูนย์บัญชาการผู้บริหาร (BI & What-If)' : 'Executive BI Dashboard' }}</h1><p class="sr-page-subtitle">{{ isThai() ? 'สรุปตัวเลขจริงข้ามโมดูล Sales · POS · AR/AP · Stock · Payroll พร้อมจำลองสถานการณ์ What-If' : 'Live cross-module executive summary with interactive What-If scenario simulator' }}</p></div>
        <div class="sr-header-actions"><button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="load()">{{ isThai() ? 'รีเฟรชข้อมูล' : 'Refresh' }}</button></div>
      </header>

      @if (loading()) { <div class="sr-table-panel"><div class="sr-skeleton-stack"><div class="sr-skeleton-row"></div><div class="sr-skeleton-row"></div></div></div> }
      @else if (error()) { <div class="sr-error-banner" role="alert"><app-status-indicator tone="danger" [label]="'Load failed'" /><p class="sr-error-banner__detail">{{ error() }}</p><button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="load()">Retry</button></div> }
      @else if (summary(); as s) {
        <div class="sr-kpi-band">
          <article class="sr-kpi-card"><div class="sr-kpi-card__body"><span class="sr-kpi-card__label">{{ isThai() ? 'รายได้รวม (Sales + POS)' : 'Total Revenue' }}</span><span class="sr-kpi-card__value">฿{{ fmtMoney(s.totalSalesRevenue + s.totalPosRevenue) }}</span><span class="sr-kpi-card__meta">Sales ฿{{ fmtMoney(s.totalSalesRevenue) }} · POS ฿{{ fmtMoney(s.totalPosRevenue) }}</span></div></article>
          <article class="sr-kpi-card"><div class="sr-kpi-card__body"><span class="sr-kpi-card__label">{{ isThai() ? 'ลูกหนี้ / เจ้าหนี้คงค้าง' : 'AR / AP Balance' }}</span><span class="sr-kpi-card__value">฿{{ fmtMoney(s.outstandingAr - s.outstandingAp) }}</span><span class="sr-kpi-card__meta">AR ฿{{ fmtMoney(s.outstandingAr) }} · AP ฿{{ fmtMoney(s.outstandingAp) }}</span></div></article>
          <article class="sr-kpi-card"><div class="sr-kpi-card__body"><span class="sr-kpi-card__label">{{ isThai() ? 'มูลค่าคงคลัง FIFO' : 'Inventory (FIFO)' }}</span><span class="sr-kpi-card__value">฿{{ fmtMoney(s.inventoryValueFifo) }}</span><span class="sr-kpi-card__meta">{{ s.lowStockSkuCount }} {{ isThai() ? 'SKU ต่ำกว่า ROP' : 'SKUs below ROP' }}</span></div></article>
          <article class="sr-kpi-card"><div class="sr-kpi-card__body"><span class="sr-kpi-card__label">{{ isThai() ? 'Cash Runway & Payroll%' : 'Runway & Payroll %' }}</span><span class="sr-kpi-card__value">{{ s.cashRunwayMonths }}m</span><span class="sr-kpi-card__meta">Payroll {{ s.payrollToRevenuePercent }}% of rev · {{ s.openQualityAlerts }} QC open</span></div></article>
        </div>

        <div class="sr-table-panel" style="padding: var(--space-4);">
          <h2 class="sr-section-title" style="margin-bottom: var(--space-3);">{{ isThai() ? 'จำลองสถานการณ์ (What-If Simulator)' : 'Interactive What-If Simulator' }}</h2>
          <div class="sr-form-grid-2" style="margin-bottom: var(--space-3);">
            <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'ปรับรายได้ (%)' : 'Revenue Δ (%)' }}</label><input class="sr-field-input" type="number" [(ngModel)]="revDelta" /></div>
            <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'ปรับต้นทุนเงินเดือน (%)' : 'Payroll Δ (%)' }}</label><input class="sr-field-input" type="number" [(ngModel)]="payrollDelta" /></div>
          </div>
          <div class="sr-kpi-band">
            <article class="sr-kpi-card"><div class="sr-kpi-card__body"><span class="sr-kpi-card__label">{{ isThai() ? 'รายได้จำลอง' : 'Projected Revenue' }}</span><span class="sr-kpi-card__value">฿{{ fmtMoney(projectedRevenue()) }}</span></div></article>
            <article class="sr-kpi-card"><div class="sr-kpi-card__body"><span class="sr-kpi-card__label">{{ isThai() ? 'เงินเดือนจำลอง' : 'Projected Payroll' }}</span><span class="sr-kpi-card__value">฿{{ fmtMoney(projectedPayroll()) }}</span></div></article>
            <article class="sr-kpi-card"><div class="sr-kpi-card__body"><span class="sr-kpi-card__label">{{ isThai() ? 'สัดส่วน Payroll / Rev' : 'Projected Payroll %' }}</span><span class="sr-kpi-card__value">{{ projectedPayrollPct() }}%</span></div></article>
          </div>
        </div>
      }
    </section>
  `,
})
export class ExecutiveBiDashboardPageComponent implements OnInit {
  private readonly ops = inject(OpsApi); private readonly language = inject(LanguageService); private readonly destroyRef = inject(DestroyRef);
  protected readonly isThai = computed(() => this.language.language() === 'th');
  protected readonly summary = signal<ExecutiveBiSummaryDto | null>(null);
  protected readonly loading = signal(false); protected readonly error = signal<string | null>(null);
  protected revDelta = 0; protected payrollDelta = 0;
  ngOnInit(): void { this.load(); }
  protected load(): void { this.loading.set(true); this.error.set(null); this.ops.getExecutiveSummary().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({ next: (s) => { this.summary.set(s); this.loading.set(false); }, error: () => { this.error.set('Unable to load executive summary.'); this.loading.set(false); } }); }
  protected projectedRevenue(): number { const s = this.summary(); if (!s) return 0; return (s.totalSalesRevenue + s.totalPosRevenue) * (1 + Number(this.revDelta || 0) / 100); }
  protected projectedPayroll(): number { const s = this.summary(); if (!s) return 0; return s.latestPayrollGross * (1 + Number(this.payrollDelta || 0) / 100); }
  protected projectedPayrollPct(): string { const rev = this.projectedRevenue(); return rev <= 0 ? '0.0' : ((this.projectedPayroll() / rev) * 100).toFixed(1); }
  protected fmtMoney(v: number): string { return formatCurrencyThb(v); }
}
