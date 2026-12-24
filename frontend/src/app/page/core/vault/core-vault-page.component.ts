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
import { CoreApi } from '../../../api/core.api';
import { EmptyStateComponent } from '../../../component/empty-state/empty-state.component';
import { KpiCardComponent } from '../../../component/kpi-card/kpi-card.component';
import { StatusIndicatorComponent } from '../../../component/status-indicator/status-indicator.component';
import { UnderlineTabItem, UnderlineTabsComponent } from '../../../component/underline-tabs/underline-tabs.component';
import { LanguageService } from '../../../core/i18n/language.service';
import { formatCurrencyThb, formatDateShort } from '../../../core/utils/core-format';
import { EmployeePayslipDto, VaultDocumentDto } from '../../../types/core/core.types';

@Component({
  selector: 'app-core-vault-page',
  imports: [FormsModule, RouterLink, KpiCardComponent, UnderlineTabsComponent, StatusIndicatorComponent, EmptyStateComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="sr-page">
      <header class="sr-page-header">
        <div class="sr-page-heading">
          <div class="sr-title-row">
            <h1 class="sr-page-title">{{ isThai() ? 'คลังเอกสารสำคัญ & สลิปเงินเดือน' : 'Document Vault & Payslips' }}</h1>
            <span class="sr-title-count">{{ activeTab() === 'payslips' ? payslips().length : docs().length }}</span>
          </div>
          <p class="sr-page-subtitle">
            {{ isThai() ? 'อ่านและกดรับทราบนโยบายบริษัท (Read-Receipt) และตรวจสอบสลิปเงินเดือนส่วนตัว' : 'Acknowledge policies with timestamp/IP receipts and view personal payslips' }}
          </p>
        </div>
        <div class="sr-header-actions">
          @if (activeTab() === 'payslips') {
            <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="revealSalary.set(!revealSalary())">
              {{ revealSalary() ? (isThai() ? 'ซ่อนตัวเลข' : 'Hide amounts') : (isThai() ? 'แสดงตัวเลข' : 'Show amounts') }}
            </button>
          }
          <a class="sr-btn sr-btn--secondary sr-btn--sm" routerLink="/core/expenses">
            {{ isThai() ? 'ไปหน้าเบิกค่าใช้จ่าย' : 'Expenses' }}
          </a>
        </div>
      </header>

      <app-underline-tabs [tabs]="tabs()" [activeId]="activeTab()" (tabSelect)="selectTab($event)" />

      @if (errorMessage()) {
        <div class="sr-error-banner" role="alert">
          <app-status-indicator tone="danger" [label]="isThai() ? 'โหลดเอกสารไม่สำเร็จ' : 'Failed to load documents'" />
          <p class="sr-error-banner__detail">{{ errorMessage() }}</p>
          <div>
            <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="load()">
              {{ isThai() ? 'ลองใหม่อีกครั้ง' : 'Retry' }}
            </button>
          </div>
        </div>
      } @else if (activeTab() === 'payslips') {
        @if (latestPayslip(); as slip) {
          <div class="sr-kpi-band sr-kpi-band--3">
            <app-kpi-card
              [label]="isThai() ? 'เงินได้สุทธิ (งวดล่าสุด ' + slip.periodCode + ')' : 'Net pay (' + slip.periodCode + ')'"
              [value]="masked(slip.netPay)"
              [meta]="(isThai() ? 'จ่ายวันที่ ' : 'Pay date ') + fmtDate(slip.payDate)"
            />
            <app-kpi-card
              [label]="isThai() ? 'รายได้รวม (Gross)' : 'Gross income'"
              [value]="masked(slip.grossIncome)"
              [meta]="isThai() ? 'เงินเดือน + OT + ค่าตำแหน่ง' : 'Base + OT + Allowance'"
            />
            <app-kpi-card
              [label]="isThai() ? 'รายการหักรวม (Deductions)' : 'Total deductions'"
              [value]="masked(slip.totalDeductions)"
              [meta]="isThai() ? 'ภาษี + สปส. + กองทุนสำรองเลี้ยงชีพ' : 'Tax + SSO + PVD'"
            />
          </div>
        }

        <div class="sr-table-panel">
          @if (payslips().length === 0) {
            <app-empty-state [title]="isThai() ? 'ยังไม่มีข้อมูลสลิปเงินเดือน' : 'No payslips available'" />
          } @else {
            <div class="sr-table-scroll">
              <table class="sr-table">
                <thead>
                  <tr>
                    <th>{{ isThai() ? 'งวดเดือน' : 'Period' }}</th>
                    <th class="col-numeric">{{ isThai() ? 'วันที่จ่าย' : 'Pay Date' }}</th>
                    <th class="col-numeric">{{ isThai() ? 'ฐานเงินเดือน' : 'Base' }}</th>
                    <th class="col-numeric">OT</th>
                    <th class="col-numeric">{{ isThai() ? 'รายได้รวม' : 'Gross' }}</th>
                    <th class="col-numeric">{{ isThai() ? 'หักรวม' : 'Deductions' }}</th>
                    <th class="col-numeric">{{ isThai() ? 'สุทธิ' : 'Net Pay' }}</th>
                    <th>{{ isThai() ? 'สถานะ' : 'Status' }}</th>
                  </tr>
                </thead>
                <tbody>
                  @for (p of payslips(); track p.id) {
                    <tr>
                      <td><span class="sr-mono-id">{{ p.periodCode }}</span></td>
                      <td class="col-numeric">{{ fmtDate(p.payDate) }}</td>
                      <td class="col-numeric">{{ masked(p.baseSalary) }}</td>
                      <td class="col-numeric">{{ masked(p.overtimePay) }}</td>
                      <td class="col-numeric">{{ masked(p.grossIncome) }}</td>
                      <td class="col-numeric">{{ masked(p.totalDeductions) }}</td>
                      <td class="col-numeric" style="font-weight: 600;">{{ masked(p.netPay) }}</td>
                      <td>
                        <app-status-indicator
                          [tone]="p.isLocked ? 'success' : 'warning'"
                          [label]="p.isLocked ? (isThai() ? 'ปิดงวดแล้ว' : 'Locked') : (isThai() ? 'รอตรวจสอบ' : 'Draft')"
                        />
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </div>
      } @else {
        <div class="sr-split-pane">
          <div class="sr-split-list">
            <div style="padding: 12px; border-bottom: 1px solid var(--border-subtle);">
              <input
                type="search"
                class="sr-field-input"
                style="height: 36px;"
                [(ngModel)]="searchTerm"
                (ngModelChange)="load()"
                [placeholder]="isThai() ? 'ค้นหาชื่อเอกสารหรือรหัส...' : 'Search documents...'"
              />
            </div>

            @if (isLoading() && docs().length === 0) {
              <div style="padding: 12px; display: flex; flex-direction: column; gap: 8px;">
                <div class="skeleton-block skeleton-row"></div>
                <div class="skeleton-block skeleton-row"></div>
              </div>
            } @else if (docs().length === 0) {
              <app-empty-state [title]="isThai() ? 'ไม่พบเอกสาร' : 'No documents found'" />
            } @else {
              <div class="sr-entity-list">
                @for (doc of docs(); track doc.id) {
                  <button
                    type="button"
                    class="sr-entity-row is-clickable"
                    [class.is-selected]="selectedDoc()?.id === doc.id"
                    (click)="selectedId.set(doc.id)"
                  >
                    <div class="sr-entity-main">
                      <span class="sr-entity-title">{{ doc.title }}</span>
                      <span class="sr-entity-meta">
                        <span class="sr-mono-id">{{ doc.docCode }}</span> · v{{ doc.version }} · {{ fmtDate(doc.publishedAt) }}
                      </span>
                    </div>
                    @if (doc.requiresAck) {
                      <app-status-indicator
                        [tone]="doc.isAcknowledged ? 'success' : 'warning'"
                        [label]="doc.isAcknowledged ? (isThai() ? 'รับทราบแล้ว' : 'Ack') : (isThai() ? 'รอรับทราบ' : 'Pending')"
                      />
                    }
                  </button>
                }
              </div>
            }
          </div>

          <div class="sr-split-detail">
            @if (selectedDoc(); as doc) {
              <div class="sr-panel__header">
                <div>
                  <div class="sr-mono-id" style="margin-bottom: 4px;">{{ doc.docCode }} · {{ doc.category }} · v{{ doc.version }}</div>
                  <h2 class="sr-panel__title" style="font-size: 1.125rem;">{{ doc.title }}</h2>
                </div>
                @if (doc.requiresAck) {
                  <app-status-indicator
                    [tone]="doc.isAcknowledged ? 'success' : 'warning'"
                    [label]="doc.isAcknowledged ? (isThai() ? 'รับทราบแล้ว' : 'Acknowledged') : (isThai() ? 'รอการกดรับทราบ' : 'Pending acknowledgment')"
                  />
                }
              </div>

              <div class="sr-split-detail__body">
                <dl class="sr-desc-grid" style="margin-bottom: 24px;">
                  <div class="sr-desc-item">
                    <dt>{{ isThai() ? 'ประกาศโดย' : 'Published by' }}</dt>
                    <dd>{{ doc.publishedByName }}</dd>
                  </div>
                  <div class="sr-desc-item">
                    <dt>{{ isThai() ? 'วันที่ประกาศ' : 'Published date' }}</dt>
                    <dd class="tabular-nums">{{ fmtDate(doc.publishedAt) }}</dd>
                  </div>
                  <div class="sr-desc-item">
                    <dt>{{ isThai() ? 'ไฟล์เอกสาร' : 'File' }}</dt>
                    <dd class="sr-mono-id">{{ doc.fileName }}</dd>
                  </div>
                  <div class="sr-desc-item">
                    <dt>{{ isThai() ? 'เวอร์ชัน' : 'Version' }}</dt>
                    <dd class="tabular-nums">v{{ doc.version }}</dd>
                  </div>
                </dl>

                <div class="sr-panel">
                  <div class="sr-panel__body">
                    <div class="sr-kpi-card__label" style="margin-bottom: 8px;">{{ isThai() ? 'สรุปสาระสำคัญของเอกสาร' : 'Document summary' }}</div>
                    <p style="margin: 0; font-size: 0.9375rem; line-height: 1.7; color: var(--text-secondary);">
                      {{ doc.contentSummary }}
                    </p>
                  </div>
                </div>
              </div>

              <div class="sr-panel__footer">
                @if (doc.isAcknowledged) {
                  <span class="tabular-nums">
                    {{ isThai() ? 'กดรับทราบแล้วเมื่อ' : 'Acknowledged on' }}
                    {{ fmtDate(doc.acknowledgedAt) }} · IP {{ doc.acknowledgedIp }}
                  </span>
                } @else if (doc.requiresAck) {
                  <span>{{ isThai() ? 'ข้าพเจ้าได้อ่านและเข้าใจเนื้อหาเอกสารฉบับนี้แล้ว' : 'Confirm you have read and understood this document.' }}</span>
                  <button type="button" class="sr-btn sr-btn--primary sr-btn--sm" [disabled]="isAcking()" (click)="acknowledge(doc.id)">
                    {{ isAcking() ? (isThai() ? 'กำลังบันทึก...' : 'Saving...') : (isThai() ? 'รับทราบเอกสาร (Read-Receipt)' : 'Acknowledge Document') }}
                  </button>
                } @else {
                  <span>{{ isThai() ? 'เอกสารประกาศทั่วไป ไม่จำเป็นต้องกดรับทราบ' : 'Informational document — no receipt required.' }}</span>
                }
              </div>
            } @else {
              <app-empty-state [title]="isThai() ? 'เลือกเอกสารทางซ้ายเพื่อเปิดอ่าน' : 'Select a document to view'" />
            }
          </div>
        </div>
      }
    </section>
  `,
})
export class CoreVaultPageComponent implements OnInit {
  private readonly coreApi = inject(CoreApi);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly languageService = inject(LanguageService);

  protected readonly isThai = computed(() => this.languageService.language() === 'th');
  protected readonly activeTab = signal('docs');
  protected readonly docs = signal<VaultDocumentDto[]>([]);
  protected readonly payslips = signal<EmployeePayslipDto[]>([]);
  protected readonly revealSalary = signal(false);
  protected readonly selectedId = signal<string | null>(null);
  protected readonly isLoading = signal(false);
  protected readonly isAcking = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected searchTerm = '';

  protected readonly tabs = computed<UnderlineTabItem[]>(() => [
    { id: 'docs', label: this.isThai() ? 'เอกสารนโยบาย & Vault' : 'Policies & Vault', count: this.docs().length },
    { id: 'payslips', label: this.isThai() ? 'สลิปเงินเดือน' : 'Payslips', count: this.payslips().length },
  ]);

  protected readonly selectedDoc = computed(() => {
    const list = this.docs();
    const id = this.selectedId();
    return list.find((d) => d.id === id) ?? list[0] ?? null;
  });

  protected readonly latestPayslip = computed(() => this.payslips()[0] ?? null);
  protected readonly fmtDate = formatDateShort;

  ngOnInit(): void {
    const tabParam = this.route.snapshot.queryParamMap.get('tab');
    if (tabParam === 'payslips' || tabParam === 'docs') {
      this.activeTab.set(tabParam);
    }
    this.load();
  }

  protected selectTab(tabId: string): void {
    const next = tabId === 'payslips' ? 'payslips' : 'docs';
    this.activeTab.set(next);
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { tab: next },
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }

  protected masked(val: number): string {
    return this.revealSalary() ? '฿' + formatCurrencyThb(val) : '฿••••••';
  }

  protected load(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);
    this.coreApi.getVaultDocuments('ALL', this.searchTerm.trim() || undefined)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (rows) => {
          this.docs.set(rows);
          if (rows.length > 0 && !this.selectedId()) this.selectedId.set(rows[0].id);
          this.isLoading.set(false);
        },
        error: (err) => {
          this.errorMessage.set(err?.error?.detail ?? err?.error?.title ?? 'Failed to load vault documents');
          this.isLoading.set(false);
        },
      });
    this.coreApi.getPayslips().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (rows) => this.payslips.set(rows),
      error: () => void 0,
    });
  }

  protected acknowledge(id: string): void {
    this.isAcking.set(true);
    this.coreApi.acknowledgeVaultDocument(id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (updated) => {
        this.docs.update((list) => list.map((d) => (d.id === updated.id ? updated : d)));
        this.isAcking.set(false);
      },
      error: (err) => {
        this.isAcking.set(false);
        this.errorMessage.set(err?.error?.detail ?? 'Acknowledge failed');
      },
    });
  }
}
