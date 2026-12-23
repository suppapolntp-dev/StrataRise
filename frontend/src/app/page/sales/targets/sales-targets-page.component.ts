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
import { ErpApi } from '../../../api/erp.api';
import { SlideOverDrawerComponent } from '../../../component/drawer/slide-over-drawer.component';
import { EmptyStateComponent } from '../../../component/empty-state/empty-state.component';
import { ModalDialogComponent } from '../../../component/modal-dialog/modal-dialog.component';
import { StatusIndicatorComponent } from '../../../component/status-indicator/status-indicator.component';
import { LanguageService } from '../../../core/i18n/language.service';
import { formatCurrencyThb } from '../../../core/utils/core-format';
import { ErpSalesTargetDto } from '../../../types/erp/erp.types';

@Component({
  selector: 'app-sales-targets-page',
  imports: [FormsModule, StatusIndicatorComponent, EmptyStateComponent, SlideOverDrawerComponent, ModalDialogComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="sr-page">
      <header class="sr-page-header">
        <div class="sr-page-heading">
          <h1 class="sr-page-title">{{ isThai() ? 'เป้าหมายการขาย & Churn Radar' : 'Sales Targets & Quota' }}</h1>
          <p class="sr-page-subtitle">{{ isThai() ? 'ติดตามยอดเป้าเทียบยอดจริง แก้ไข ลบ และคำนวณเปอร์เซ็นต์ความสำเร็จ' : 'Track sales quotas against actual performance with monochrome progress indicators' }}</p>
        </div>
        <div class="sr-header-actions">
          <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" [disabled]="filtered().length === 0" (click)="exportCsv()">{{ isThai() ? 'ส่งออก CSV' : 'Export CSV' }}</button>
          <button type="button" class="sr-btn sr-btn--primary sr-btn--sm" (click)="openCreate()">{{ isThai() ? 'ตั้งเป้าหมายใหม่' : 'Add Target' }}</button>
        </div>
      </header>

      <div class="sr-kpi-band">
        <article class="sr-kpi-card"><div class="sr-kpi-card__body"><span class="sr-kpi-card__label">{{ isThai() ? 'เป้ารวม' : 'Total Quota' }}</span><span class="sr-kpi-card__value">฿{{ fmtMoney(totalQuota()) }}</span></div></article>
        <article class="sr-kpi-card"><div class="sr-kpi-card__body"><span class="sr-kpi-card__label">{{ isThai() ? 'ยอดจริงรวม' : 'Total Actual' }}</span><span class="sr-kpi-card__value">฿{{ fmtMoney(totalActual()) }}</span></div></article>
        <article class="sr-kpi-card"><div class="sr-kpi-card__body"><span class="sr-kpi-card__label">{{ isThai() ? 'ความสำเร็จเฉลี่ย' : 'Attainment' }}</span><span class="sr-kpi-card__value">{{ overallPct() }}%</span></div></article>
      </div>

      <div class="sr-toolbar">
        <input type="search" class="sr-toolbar__search" [ngModel]="searchQuery()" (ngModelChange)="searchQuery.set($event)" [placeholder]="isThai() ? 'ค้นหาพนักงานขาย ทีม หรือรอบ...' : 'Search rep, team, period...'" />
      </div>

      @if (toastMessage()) { <div class="sr-toast-inline" role="status">{{ toastMessage() }}</div> }

      @if (loading()) {
        <div class="sr-table-panel"><div class="sr-skeleton-stack"><div class="sr-skeleton-row"></div><div class="sr-skeleton-row"></div></div></div>
      } @else if (errorMessage()) {
        <div class="sr-error-banner" role="alert"><app-status-indicator tone="danger" [label]="isThai() ? 'โหลดข้อมูลไม่สำเร็จ' : 'Failed to load targets'" /><p class="sr-error-banner__detail">{{ errorMessage() }}</p><div><button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="load()">{{ isThai() ? 'ลองใหม่' : 'Retry' }}</button></div></div>
      } @else if (filtered().length === 0) {
        <div class="sr-table-panel"><app-empty-state [title]="isThai() ? 'ยังไม่มีเป้าหมายการขาย' : 'No sales targets'" [actionLabel]="isThai() ? 'ตั้งเป้าหมาย' : 'Add Target'" (action)="openCreate()" /></div>
      } @else {
        <div class="sr-table-panel">
          <div class="sr-table-scroll">
            <table class="sr-table">
              <thead><tr><th>{{ isThai() ? 'รอบ' : 'Period' }}</th><th>{{ isThai() ? 'พนักงานขาย' : 'Sales Rep' }}</th><th>{{ isThai() ? 'ทีม' : 'Team' }}</th><th class="col-numeric">{{ isThai() ? 'เป้าหมาย' : 'Quota' }}</th><th class="col-numeric">{{ isThai() ? 'ยอดจริง' : 'Actual' }}</th><th class="col-numeric">{{ isThai() ? 'สำเร็จ (%)' : 'Attainment' }}</th><th class="col-numeric">{{ isThai() ? 'จัดการ' : 'Actions' }}</th></tr></thead>
              <tbody>
                @for (t of filtered(); track t.id) {
                  <tr>
                    <td class="sr-mono-id">{{ t.periodCode }}</td>
                    <td class="sr-cell-strong">{{ t.repName }}</td>
                    <td>{{ t.teamName }}</td>
                    <td class="col-numeric">฿{{ fmtMoney(t.quotaAmount) }}</td>
                    <td class="col-numeric">฿{{ fmtMoney(t.actualAmount) }}</td>
                    <td class="col-numeric">
                      <div style="display: inline-flex; align-items: center; gap: 8px; justify-content: flex-end;">
                        <div style="width: 64px; height: 4px; background: var(--surface-hover); border-radius: 2px; overflow: hidden;"><div [style.width.%]="t.achievementPercent > 100 ? 100 : t.achievementPercent" style="height: 100%; background: var(--text-primary);"></div></div>
                        <span>{{ t.achievementPercent }}%</span>
                      </div>
                    </td>
                    <td class="col-numeric">
                      <div class="sr-row-actions">
                        <button type="button" class="sr-link-btn" (click)="openEdit(t)">{{ isThai() ? 'แก้ไข' : 'Edit' }}</button>
                        <button type="button" class="sr-link-btn sr-link-btn--danger" (click)="promptDelete(t)">{{ isThai() ? 'ลบ' : 'Delete' }}</button>
                      </div>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      }

      <app-slide-over-drawer [open]="drawerOpen()" [title]="editingItem() ? (isThai() ? 'แก้ไขเป้าหมาย' : 'Edit Target') : (isThai() ? 'ตั้งเป้าหมายใหม่' : 'Add Target')" (close)="drawerOpen.set(false)">
        <form class="sr-form-stack" (ngSubmit)="save()">
          <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'รอบ (Period)' : 'Period Code' }}</label><input class="sr-field-input" [(ngModel)]="form.periodCode" name="periodCode" required placeholder="2026-Q4" /></div>
          <div class="sr-form-grid-2">
            <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'พนักงานขาย' : 'Rep Name' }}</label><input class="sr-field-input" [(ngModel)]="form.repName" name="repName" required /></div>
            <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'ทีม' : 'Team' }}</label><input class="sr-field-input" [(ngModel)]="form.teamName" name="teamName" required /></div>
          </div>
          <div class="sr-form-grid-2">
            <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'เป้าหมาย (บาท)' : 'Quota' }}</label><input class="sr-field-input" type="number" [(ngModel)]="form.quotaAmount" name="quotaAmount" required /></div>
            <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'ยอดจริง (บาท)' : 'Actual' }}</label><input class="sr-field-input" type="number" [(ngModel)]="form.actualAmount" name="actualAmount" required /></div>
          </div>
          <div class="sr-form-actions">
            <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="drawerOpen.set(false)">{{ isThai() ? 'ยกเลิก' : 'Cancel' }}</button>
            <button type="submit" class="sr-btn sr-btn--primary sr-btn--sm" [disabled]="saving()">{{ isThai() ? 'บันทึก' : 'Save' }}</button>
          </div>
        </form>
      </app-slide-over-drawer>

      <app-modal-dialog [open]="deleteTarget() !== null" [title]="isThai() ? 'ยืนยันการลบ' : 'Confirm Delete'" (close)="deleteTarget.set(null)">
        @if (deleteTarget(); as t) {
          <div class="sr-form-stack">
            <p class="sr-page-subtitle">{{ isThai() ? 'พิมพ์ชื่อ "' + t.repName + '" เพื่อยืนยัน' : 'Type "' + t.repName + '" to confirm.' }}</p>
            <input class="sr-field-input" [(ngModel)]="deleteConfirmText" [placeholder]="t.repName" />
            <div class="sr-form-actions">
              <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="deleteTarget.set(null)">{{ isThai() ? 'ยกเลิก' : 'Cancel' }}</button>
              <button type="button" class="sr-btn sr-btn--primary sr-btn--sm" [disabled]="deleteConfirmText.trim() !== t.repName || saving()" (click)="confirmDelete()">{{ isThai() ? 'ยืนยันลบ' : 'Delete' }}</button>
            </div>
          </div>
        }
      </app-modal-dialog>
    </section>
  `,
})
export class SalesTargetsPageComponent implements OnInit {
  private readonly erp = inject(ErpApi);
  private readonly language = inject(LanguageService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly isThai = computed(() => this.language.language() === 'th');
  protected readonly loading = signal(false);
  protected readonly saving = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly toastMessage = signal<string | null>(null);
  protected readonly items = signal<ErpSalesTargetDto[]>([]);
  protected readonly searchQuery = signal('');
  protected readonly drawerOpen = signal(false);
  protected readonly editingItem = signal<ErpSalesTargetDto | null>(null);
  protected readonly deleteTarget = signal<ErpSalesTargetDto | null>(null);
  protected deleteConfirmText = '';

  protected form = { periodCode: '2026-Q4', repName: '', teamName: 'Enterprise', quotaAmount: 500000, actualAmount: 0 };

  protected readonly totalQuota = computed(() => this.items().reduce((s, t) => s + t.quotaAmount, 0));
  protected readonly totalActual = computed(() => this.items().reduce((s, t) => s + t.actualAmount, 0));
  protected readonly overallPct = computed(() => (this.totalQuota() > 0 ? Math.round((this.totalActual() / this.totalQuota()) * 1000) / 10 : 0));
  protected readonly filtered = computed(() => {
    const q = this.searchQuery().trim().toLowerCase();
    return !q ? this.items() : this.items().filter((t) => t.repName.toLowerCase().includes(q) || t.teamName.toLowerCase().includes(q) || t.periodCode.toLowerCase().includes(q));
  });

  ngOnInit(): void { this.load(); }
  protected load(): void {
    this.loading.set(true); this.errorMessage.set(null);
    this.erp.getSalesTargets().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (r) => { this.items.set(r); this.loading.set(false); },
      error: () => { this.errorMessage.set(this.isThai() ? 'โหลดข้อมูลเป้าหมายไม่สำเร็จ' : 'Unable to load targets.'); this.loading.set(false); },
    });
  }
  protected openCreate(): void { this.editingItem.set(null); this.form = { periodCode: '2026-Q4', repName: '', teamName: 'Enterprise', quotaAmount: 500000, actualAmount: 0 }; this.drawerOpen.set(true); }
  protected openEdit(t: ErpSalesTargetDto): void { this.editingItem.set(t); this.form = { periodCode: t.periodCode, repName: t.repName, teamName: t.teamName, quotaAmount: t.quotaAmount, actualAmount: t.actualAmount }; this.drawerOpen.set(true); }
  protected save(): void {
    this.saving.set(true);
    const e = this.editingItem();
    const payload = { ...this.form, quotaAmount: Number(this.form.quotaAmount), actualAmount: Number(this.form.actualAmount) };
    const req = e ? this.erp.updateSalesTarget(e.id, payload) : this.erp.createSalesTarget(payload);
    req.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => { this.saving.set(false); this.drawerOpen.set(false); this.showToast(this.isThai() ? 'บันทึกแล้ว' : 'Saved.'); this.load(); },
      error: () => { this.saving.set(false); this.errorMessage.set(this.isThai() ? 'บันทึกไม่สำเร็จ' : 'Failed to save.'); },
    });
  }
  protected promptDelete(t: ErpSalesTargetDto): void { this.deleteConfirmText = ''; this.deleteTarget.set(t); }
  protected confirmDelete(): void {
    const t = this.deleteTarget(); if (!t) return;
    this.saving.set(true);
    this.erp.deleteSalesTarget(t.id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => { this.saving.set(false); this.deleteTarget.set(null); this.showToast(this.isThai() ? 'ลบแล้ว' : 'Deleted.'); this.load(); },
      error: () => { this.saving.set(false); this.errorMessage.set(this.isThai() ? 'ลบไม่สำเร็จ' : 'Failed to delete.'); },
    });
  }
  protected exportCsv(): void {
    const lines = this.filtered().map((t) => [t.periodCode, t.repName, t.teamName, t.quotaAmount, t.actualAmount, t.achievementPercent].join(','));
    const blob = new Blob([['Period,Rep,Team,Quota,Actual,AchievementPct', ...lines].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'sales-targets.csv'; a.click(); URL.revokeObjectURL(a.href);
  }
  private showToast(m: string): void { this.toastMessage.set(m); setTimeout(() => this.toastMessage.set(null), 3000); }
  protected fmtMoney(v: number): string { return formatCurrencyThb(v); }
}
