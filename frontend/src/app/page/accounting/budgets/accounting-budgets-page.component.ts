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
import { formatCurrencyThb, statusToneOf } from '../../../core/utils/core-format';
import { ErpBudgetControlDto } from '../../../types/erp/erp.types';

@Component({
  selector: 'app-accounting-budgets-page',
  imports: [FormsModule, StatusIndicatorComponent, EmptyStateComponent, SlideOverDrawerComponent, ModalDialogComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="sr-page">
      <header class="sr-page-header">
        <div class="sr-page-heading">
          <h1 class="sr-page-title">{{ isThai() ? 'ควบคุมงบประมาณ (Budget Control)' : 'Budget Control' }}</h1>
          <p class="sr-page-subtitle">{{ isThai() ? 'ติดตามงบประมาณเทียบใช้จ่ายจริง แจ้งเตือนเมื่อใกล้เกิน % Threshold' : 'Monitor departmental budget vs actual spend with automated threshold status' }}</p>
        </div>
        <div class="sr-header-actions">
          <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" [disabled]="filtered().length === 0" (click)="exportCsv()">{{ isThai() ? 'ส่งออก CSV' : 'Export CSV' }}</button>
          <button type="button" class="sr-btn sr-btn--primary sr-btn--sm" (click)="openCreate()">{{ isThai() ? 'ตั้งงบประมาณใหม่' : 'Add Budget' }}</button>
        </div>
      </header>

      <div class="sr-kpi-band">
        <article class="sr-kpi-card"><div class="sr-kpi-card__body"><span class="sr-kpi-card__label">{{ isThai() ? 'งบรวมที่อนุมัติ' : 'Total Allocated' }}</span><span class="sr-kpi-card__value">฿{{ fmtMoney(totalAllocated()) }}</span></div></article>
        <article class="sr-kpi-card"><div class="sr-kpi-card__body"><span class="sr-kpi-card__label">{{ isThai() ? 'ใช้จ่ายจริง' : 'Total Spent' }}</span><span class="sr-kpi-card__value">฿{{ fmtMoney(totalSpent()) }}</span></div></article>
        <article class="sr-kpi-card"><div class="sr-kpi-card__body"><span class="sr-kpi-card__label">{{ isThai() ? 'ใกล้เต็ม/เกินงบ' : 'Warning / Exceeded' }}</span><span class="sr-kpi-card__value">{{ alertCount() }}</span></div></article>
      </div>

      <div class="sr-toolbar">
        <input type="search" class="sr-toolbar__search" [ngModel]="searchQuery()" (ngModelChange)="searchQuery.set($event)" [placeholder]="isThai() ? 'ค้นหารหัสงบ แผนก หรือโครงการ...' : 'Search budget code, department, project...'" />
      </div>

      @if (toastMessage()) { <div class="sr-toast-inline" role="status">{{ toastMessage() }}</div> }

      @if (loading()) {
        <div class="sr-table-panel"><div class="sr-skeleton-stack"><div class="sr-skeleton-row"></div><div class="sr-skeleton-row"></div></div></div>
      } @else if (errorMessage()) {
        <div class="sr-error-banner" role="alert"><app-status-indicator tone="danger" [label]="isThai() ? 'โหลดข้อมูลไม่สำเร็จ' : 'Failed to load budgets'" /><p class="sr-error-banner__detail">{{ errorMessage() }}</p><div><button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="load()">{{ isThai() ? 'ลองใหม่' : 'Retry' }}</button></div></div>
      } @else if (filtered().length === 0) {
        <div class="sr-table-panel"><app-empty-state [title]="isThai() ? 'ยังไม่มีรายการงบประมาณ' : 'No budget records'" [actionLabel]="isThai() ? 'ตั้งงบประมาณ' : 'Add Budget'" (action)="openCreate()" /></div>
      } @else {
        <div class="sr-table-panel">
          <div class="sr-table-scroll">
            <table class="sr-table">
              <thead><tr><th>{{ isThai() ? 'รหัส' : 'Code' }}</th><th>{{ isThai() ? 'ปีงบ' : 'FY' }}</th><th>{{ isThai() ? 'แผนก / โครงการ' : 'Dept / Project' }}</th><th class="col-numeric">{{ isThai() ? 'งบอนุมัติ' : 'Allocated' }}</th><th class="col-numeric">{{ isThai() ? 'ใช้จริง' : 'Spent' }}</th><th class="col-numeric">{{ isThai() ? 'ใช้ไป (%)' : 'Utilization' }}</th><th>{{ isThai() ? 'สถานะ' : 'Status' }}</th><th class="col-numeric">{{ isThai() ? 'จัดการ' : 'Actions' }}</th></tr></thead>
              <tbody>
                @for (b of filtered(); track b.id) {
                  <tr>
                    <td class="sr-mono-id">{{ b.budgetCode }}</td>
                    <td class="sr-mono-id">{{ b.fiscalYear }}</td>
                    <td><div class="sr-cell-strong">{{ b.departmentName }}</div><div class="sr-cell-sub">{{ b.projectName }}</div></td>
                    <td class="col-numeric">฿{{ fmtMoney(b.allocatedAmount) }}</td>
                    <td class="col-numeric">฿{{ fmtMoney(b.spentAmount) }}</td>
                    <td class="col-numeric">
                      <div style="display: inline-flex; align-items: center; gap: 8px; justify-content: flex-end;">
                        <div style="width: 64px; height: 4px; background: var(--surface-hover); border-radius: 2px; overflow: hidden;"><div [style.width.%]="b.utilizationPercent > 100 ? 100 : b.utilizationPercent" style="height: 100%; background: var(--text-primary);"></div></div>
                        <span>{{ b.utilizationPercent }}%</span>
                      </div>
                    </td>
                    <td><app-status-indicator [tone]="toneOf(b.status)" [label]="b.status" /></td>
                    <td class="col-numeric">
                      <div class="sr-row-actions">
                        <button type="button" class="sr-link-btn" (click)="openEdit(b)">{{ isThai() ? 'แก้ไข' : 'Edit' }}</button>
                        <button type="button" class="sr-link-btn sr-link-btn--danger" (click)="promptDelete(b)">{{ isThai() ? 'ลบ' : 'Delete' }}</button>
                      </div>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      }

      <app-slide-over-drawer [open]="drawerOpen()" [title]="editingItem() ? (isThai() ? 'แก้ไขงบประมาณ' : 'Edit Budget') : (isThai() ? 'ตั้งงบประมาณใหม่' : 'Add Budget')" (close)="drawerOpen.set(false)">
        <form class="sr-form-stack" (ngSubmit)="save()">
          <div class="sr-form-grid-2">
            @if (!editingItem()) { <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'รหัสงบ' : 'Budget Code' }}</label><input class="sr-field-input" [(ngModel)]="form.budgetCode" name="budgetCode" required placeholder="BG-2026-03" /></div> }
            <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'ปีงบประมาณ' : 'Fiscal Year' }}</label><input class="sr-field-input" [(ngModel)]="form.fiscalYear" name="fiscalYear" required /></div>
          </div>
          <div class="sr-form-grid-2">
            <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'แผนก' : 'Department' }}</label><input class="sr-field-input" [(ngModel)]="form.departmentName" name="departmentName" required /></div>
            <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'โครงการ' : 'Project' }}</label><input class="sr-field-input" [(ngModel)]="form.projectName" name="projectName" required /></div>
          </div>
          <div class="sr-form-grid-2">
            <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'งบอนุมัติ (บาท)' : 'Allocated' }}</label><input class="sr-field-input" type="number" [(ngModel)]="form.allocatedAmount" name="allocatedAmount" required /></div>
            <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'ใช้จ่ายจริง (บาท)' : 'Spent' }}</label><input class="sr-field-input" type="number" [(ngModel)]="form.spentAmount" name="spentAmount" /></div>
          </div>
          <div class="sr-field"><label class="sr-field-label">{{ isThai() ? 'เกณฑ์แจ้งเตือน (%)' : 'Threshold (%)' }}</label><input class="sr-field-input" type="number" min="1" max="100" [(ngModel)]="form.thresholdPercent" name="thresholdPercent" /></div>
          <div class="sr-form-actions">
            <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="drawerOpen.set(false)">{{ isThai() ? 'ยกเลิก' : 'Cancel' }}</button>
            <button type="submit" class="sr-btn sr-btn--primary sr-btn--sm" [disabled]="saving()">{{ isThai() ? 'บันทึก' : 'Save' }}</button>
          </div>
        </form>
      </app-slide-over-drawer>

      <app-modal-dialog [open]="deleteTarget() !== null" [title]="isThai() ? 'ยืนยันการลบ' : 'Confirm Delete'" (close)="deleteTarget.set(null)">
        @if (deleteTarget(); as t) {
          <div class="sr-form-stack">
            <p class="sr-page-subtitle">{{ isThai() ? 'พิมพ์ "' + t.budgetCode + '" เพื่อยืนยัน' : 'Type "' + t.budgetCode + '" to confirm.' }}</p>
            <input class="sr-field-input" [(ngModel)]="deleteConfirmText" [placeholder]="t.budgetCode" />
            <div class="sr-form-actions">
              <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="deleteTarget.set(null)">{{ isThai() ? 'ยกเลิก' : 'Cancel' }}</button>
              <button type="button" class="sr-btn sr-btn--primary sr-btn--sm" [disabled]="deleteConfirmText.trim().toUpperCase() !== t.budgetCode || saving()" (click)="confirmDelete()">{{ isThai() ? 'ยืนยันลบ' : 'Delete' }}</button>
            </div>
          </div>
        }
      </app-modal-dialog>
    </section>
  `,
})
export class AccountingBudgetsPageComponent implements OnInit {
  private readonly erp = inject(ErpApi);
  private readonly language = inject(LanguageService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly isThai = computed(() => this.language.language() === 'th');
  protected readonly loading = signal(false);
  protected readonly saving = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly toastMessage = signal<string | null>(null);
  protected readonly items = signal<ErpBudgetControlDto[]>([]);
  protected readonly searchQuery = signal('');
  protected readonly drawerOpen = signal(false);
  protected readonly editingItem = signal<ErpBudgetControlDto | null>(null);
  protected readonly deleteTarget = signal<ErpBudgetControlDto | null>(null);
  protected deleteConfirmText = '';

  protected form = { budgetCode: '', fiscalYear: '2026', departmentName: '', projectName: '', allocatedAmount: 100000, spentAmount: 0, thresholdPercent: 85 };

  protected readonly totalAllocated = computed(() => this.items().reduce((s, b) => s + b.allocatedAmount, 0));
  protected readonly totalSpent = computed(() => this.items().reduce((s, b) => s + b.spentAmount, 0));
  protected readonly alertCount = computed(() => this.items().filter((b) => b.status === 'WARNING' || b.status === 'EXCEEDED').length);
  protected readonly filtered = computed(() => {
    const q = this.searchQuery().trim().toLowerCase();
    return !q ? this.items() : this.items().filter((b) => b.budgetCode.toLowerCase().includes(q) || b.departmentName.toLowerCase().includes(q) || b.projectName.toLowerCase().includes(q));
  });

  ngOnInit(): void { this.load(); }
  protected load(): void {
    this.loading.set(true); this.errorMessage.set(null);
    this.erp.getBudgets().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (r) => { this.items.set(r); this.loading.set(false); },
      error: () => { this.errorMessage.set(this.isThai() ? 'โหลดข้อมูลไม่สำเร็จ' : 'Unable to load budgets.'); this.loading.set(false); },
    });
  }
  protected openCreate(): void { this.editingItem.set(null); this.form = { budgetCode: '', fiscalYear: '2026', departmentName: '', projectName: '', allocatedAmount: 100000, spentAmount: 0, thresholdPercent: 85 }; this.drawerOpen.set(true); }
  protected openEdit(b: ErpBudgetControlDto): void { this.editingItem.set(b); this.form = { budgetCode: b.budgetCode, fiscalYear: b.fiscalYear, departmentName: b.departmentName, projectName: b.projectName, allocatedAmount: b.allocatedAmount, spentAmount: b.spentAmount, thresholdPercent: b.thresholdPercent }; this.drawerOpen.set(true); }
  protected save(): void {
    this.saving.set(true);
    const e = this.editingItem();
    const payload = { fiscalYear: this.form.fiscalYear, departmentName: this.form.departmentName, projectName: this.form.projectName, allocatedAmount: Number(this.form.allocatedAmount), spentAmount: Number(this.form.spentAmount), thresholdPercent: Number(this.form.thresholdPercent) };
    const req = e ? this.erp.updateBudget(e.id, payload) : this.erp.createBudget({ budgetCode: this.form.budgetCode, ...payload });
    req.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => { this.saving.set(false); this.drawerOpen.set(false); this.showToast(this.isThai() ? 'บันทึกแล้ว' : 'Saved.'); this.load(); },
      error: () => { this.saving.set(false); this.errorMessage.set(this.isThai() ? 'บันทึกไม่สำเร็จ' : 'Failed to save.'); },
    });
  }
  protected promptDelete(b: ErpBudgetControlDto): void { this.deleteConfirmText = ''; this.deleteTarget.set(b); }
  protected confirmDelete(): void {
    const t = this.deleteTarget(); if (!t) return;
    this.saving.set(true);
    this.erp.deleteBudget(t.id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => { this.saving.set(false); this.deleteTarget.set(null); this.showToast(this.isThai() ? 'ลบแล้ว' : 'Deleted.'); this.load(); },
      error: () => { this.saving.set(false); this.errorMessage.set(this.isThai() ? 'ลบไม่สำเร็จ' : 'Failed to delete.'); },
    });
  }
  protected exportCsv(): void {
    const lines = this.filtered().map((b) => [b.budgetCode, b.fiscalYear, b.departmentName, b.projectName, b.allocatedAmount, b.spentAmount, b.utilizationPercent, b.status].join(','));
    const blob = new Blob([['Code,FY,Department,Project,Allocated,Spent,UtilizationPct,Status', ...lines].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'accounting-budgets.csv'; a.click(); URL.revokeObjectURL(a.href);
  }
  private showToast(m: string): void { this.toastMessage.set(m); setTimeout(() => this.toastMessage.set(null), 3000); }
  protected fmtMoney(v: number): string { return formatCurrencyThb(v); }
  protected toneOf(s: string) { return statusToneOf(s); }
}
