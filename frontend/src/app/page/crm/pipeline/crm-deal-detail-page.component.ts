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
import { ModalDialogComponent } from '../../../component/modal-dialog/modal-dialog.component';
import { ComboOption, SelectDropdownComponent } from '../../../component/select-dropdown/select-dropdown.component';
import { StatusIndicatorComponent } from '../../../component/status-indicator/status-indicator.component';
import { LanguageService } from '../../../core/i18n/language.service';
import { formatCurrencyThb, formatDateShort, statusToneOf } from '../../../core/utils/core-format';
import { ErpDealLeadDto } from '../../../types/erp/erp.types';
import { CrmActivityTimelineComponent } from '../shared/crm-activity-timeline.component';

const STAGES = ['LEAD', 'QUALIFIED', 'PROPOSAL', 'NEGOTIATION', 'WON', 'LOST'] as const;
const LOSS_REASONS = ['PRICE', 'COMPETITOR', 'TIMING', 'NO_DECISION', 'MISSING_FEATURE', 'OTHER'] as const;

@Component({
  selector: 'app-crm-deal-detail-page',
  imports: [FormsModule, RouterLink, StatusIndicatorComponent, SelectDropdownComponent, ModalDialogComponent, CrmActivityTimelineComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="sr-page">
      <div style="margin-bottom: var(--space-2);">
        <a routerLink="/crm/pipeline" class="sr-link-btn">← {{ isThai() ? 'กลับไป Pipeline' : 'Back to Pipeline' }}</a>
      </div>

      @if (loading()) {
        <div class="sr-table-panel"><div class="sr-skeleton-stack"><div class="sr-skeleton-row"></div></div></div>
      } @else if (errorMessage()) {
        <div class="sr-error-banner" role="alert">
          <app-status-indicator tone="danger" [label]="isThai() ? 'โหลดดีลไม่สำเร็จ' : 'Failed to load deal'" />
          <p class="sr-error-banner__detail">{{ errorMessage() }}</p>
        </div>
      } @else if (deal(); as d) {
        <header class="sr-page-header">
          <div class="sr-page-heading">
            <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
              <h1 class="sr-page-title">{{ d.title }}</h1>
              <app-status-indicator [tone]="toneOf(d.stage)" [label]="d.stage" />
            </div>
            <p class="sr-page-subtitle"><span class="sr-mono-id">{{ d.dealCode }}</span> · {{ d.customerName }}</p>
          </div>
          <div class="sr-header-actions">
            <app-select-dropdown style="min-width:150px;" size="sm" [options]="stageOptions" [value]="d.stage" (valueChange)="onStageChange($event)" ariaLabel="Stage" />
            <button type="button" class="sr-btn sr-btn--primary sr-btn--sm" [disabled]="converting()" (click)="convertToQuote()">
              {{ isThai() ? 'สร้างใบเสนอราคา' : 'Convert to Quote' }}
            </button>
          </div>
        </header>

        <div class="crm-split">
          <aside class="sr-table-panel" style="padding: var(--space-4); align-self: start;">
            <h2 class="crm-section-heading">{{ isThai() ? 'รายละเอียดดีล' : 'Deal Summary' }}</h2>
            <div class="sr-form-stack">
              <div><span class="sr-detail-label">{{ isThai() ? 'ลูกค้า' : 'Customer' }}</span>
                <div class="sr-detail-val">
                  @if (d.partnerId) { <a class="sr-link-btn" [routerLink]="['/crm/customers', d.partnerId]">{{ d.customerName }}</a> }
                  @else { {{ d.customerName }} }
                </div>
              </div>
              <div><span class="sr-detail-label">{{ isThai() ? 'ผู้ดูแล' : 'Owner' }}</span><div class="sr-detail-val">{{ d.ownerName }}</div></div>
              <div><span class="sr-detail-label">{{ isThai() ? 'มูลค่าคาดการณ์' : 'Expected Value' }}</span><div class="sr-detail-val tabular-nums">฿{{ fmtMoney(d.expectedValue) }}</div></div>
              <div><span class="sr-detail-label">{{ isThai() ? 'คะแนนสุขภาพ' : 'Health Score' }}</span><div class="sr-detail-val tabular-nums">{{ d.healthScore }} / 100</div></div>
              <div><span class="sr-detail-label">{{ isThai() ? 'วันคาดปิดดีล' : 'Expected Close' }}</span><div class="sr-detail-val tabular-nums">{{ fmtDate(d.expectedCloseDate) }}</div></div>
              @if (d.stage === 'LOST') {
                <div><span class="sr-detail-label">{{ isThai() ? 'เหตุผลที่แพ้ดีล' : 'Loss Reason' }}</span><div class="sr-detail-val">{{ d.lossReason || '—' }}</div></div>
                @if (d.lossNote) { <div><span class="sr-detail-label">{{ isThai() ? 'บันทึกเพิ่มเติม' : 'Loss Note' }}</span><div class="sr-cell-sub">{{ d.lossNote }}</div></div> }
              }
            </div>
          </aside>

          <div>
            <h2 class="crm-section-heading">{{ isThai() ? 'ไทม์ไลน์การติดตามดีล' : 'Deal Activity Timeline' }}</h2>
            <app-crm-activity-timeline [dealId]="d.id" [partnerId]="d.partnerId ?? null" />
          </div>
        </div>
      }

      <app-modal-dialog [open]="lossModalOpen()" [title]="isThai() ? 'ระบุเหตุผลที่แพ้ดีล (Closed Lost)' : 'Loss Reason Required'" (close)="lossModalOpen.set(false)">
        <div class="sr-form-stack">
          <div class="sr-field">
            <label class="sr-field-label">{{ isThai() ? 'สาเหตุหลัก' : 'Reason' }}</label>
            <app-select-dropdown [options]="lossReasonOptions" [value]="lossReason" (valueChange)="lossReason = $event" ariaLabel="Loss Reason" />
          </div>
          <div class="sr-field">
            <label class="sr-field-label">{{ isThai() ? 'รายละเอียดเพิ่มเติม' : 'Notes' }}</label>
            <textarea class="sr-field-textarea" rows="3" [(ngModel)]="lossNote" name="lossNote"></textarea>
          </div>
          <div class="sr-form-actions">
            <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="lossModalOpen.set(false)">{{ isThai() ? 'ยกเลิก' : 'Cancel' }}</button>
            <button type="button" class="sr-btn sr-btn--primary sr-btn--sm" (click)="confirmLost()">{{ isThai() ? 'ยืนยันแพ้ดีล' : 'Confirm Lost' }}</button>
          </div>
        </div>
      </app-modal-dialog>
    </section>
  `,
  styles: `
    .crm-split { display: grid; grid-template-columns: minmax(260px, 320px) 1fr; gap: var(--space-4); }
    .crm-section-heading { margin: 0 0 var(--space-3); font-family: var(--font-sans); font-size: 0.9375rem; font-weight: 600; line-height: 1.4; color: var(--text-primary); }
    @media (max-width: 900px) { .crm-split { grid-template-columns: 1fr; } }
  `,
})
export class CrmDealDetailPageComponent implements OnInit {
  private readonly erp = inject(ErpApi);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly language = inject(LanguageService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly isThai = computed(() => this.language.language() === 'th');
  protected readonly stageOptions: ComboOption[] = STAGES.map((s) => ({ value: s, label: s }));
  protected readonly lossReasonOptions: ComboOption[] = LOSS_REASONS.map((r) => ({ value: r, label: r }));

  protected readonly loading = signal(false);
  protected readonly converting = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly deal = signal<ErpDealLeadDto | null>(null);
  protected readonly lossModalOpen = signal(false);
  protected lossReason = 'PRICE';
  protected lossNote = '';

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id') ?? '';
    this.loading.set(true);
    this.erp.getDealById(id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (d) => { this.deal.set(d); this.loading.set(false); },
      error: () => { this.errorMessage.set(this.isThai() ? 'ไม่พบข้อมูลดีล' : 'Deal not found.'); this.loading.set(false); },
    });
  }

  protected onStageChange(stage: string): void {
    const d = this.deal(); if (!d || d.stage === stage) return;
    if (stage === 'LOST') {
      this.lossReason = d.lossReason || 'PRICE';
      this.lossNote = d.lossNote || '';
      this.lossModalOpen.set(true);
      return;
    }
    this.erp.updateDealStage(d.id, stage).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (updated) => this.deal.set(updated),
      error: () => this.errorMessage.set(this.isThai() ? 'เปลี่ยนขั้นตอนไม่สำเร็จ' : 'Failed to update stage.'),
    });
  }

  protected confirmLost(): void {
    const d = this.deal(); if (!d) return;
    this.erp.updateDealStage(d.id, 'LOST', this.lossReason, this.lossNote).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (updated) => { this.deal.set(updated); this.lossModalOpen.set(false); },
      error: () => this.errorMessage.set(this.isThai() ? 'อัปเดตไม่สำเร็จ' : 'Failed to mark lost.'),
    });
  }

  protected convertToQuote(): void {
    const d = this.deal(); if (!d) return;
    this.converting.set(true);
    this.erp.convertDealToQuote(d.id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (qt) => {
        this.converting.set(false);
        void this.router.navigate(['/crm/quotations', qt.id]);
      },
      error: () => {
        this.converting.set(false);
        this.errorMessage.set(this.isThai() ? 'สร้างใบเสนอราคาไม่สำเร็จ' : 'Failed to convert deal to quotation.');
      },
    });
  }

  protected fmtMoney(v: number): string { return formatCurrencyThb(v); }
  protected fmtDate(v: string): string { return formatDateShort(v); }
  protected toneOf(s: string) { return statusToneOf(s); }
}
