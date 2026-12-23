import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { OpsApi } from '../../../api/ops.api';
import { SlideOverDrawerComponent } from '../../../component/drawer/slide-over-drawer.component';
import { EmptyStateComponent } from '../../../component/empty-state/empty-state.component';
import { ModalDialogComponent } from '../../../component/modal-dialog/modal-dialog.component';
import { ComboOption, SelectDropdownComponent } from '../../../component/select-dropdown/select-dropdown.component';
import { StatusIndicatorComponent } from '../../../component/status-indicator/status-indicator.component';
import { LanguageService } from '../../../core/i18n/language.service';
import { formatCurrencyThb, statusToneOf } from '../../../core/utils/core-format';
import { OpsMarketingItemDto } from '../../../types/ops/ops.types';

@Component({
  selector: 'app-marketing-campaigns-page',
  imports: [FormsModule, StatusIndicatorComponent, EmptyStateComponent, SlideOverDrawerComponent, ModalDialogComponent, SelectDropdownComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="sr-page">
      <header class="sr-page-header">
        <div class="sr-page-heading"><h1 class="sr-page-title">{{ isThai() ? 'แคมเปญการตลาด & ROI' : 'Marketing Campaigns & ROI' }}</h1><p class="sr-page-subtitle">{{ isThai() ? 'บริหารงบแคมเปญ ยอดขายที่สร้างได้ และ ROI % อัตโนมัติ' : 'Track campaign spend, generated revenue, and automated ROI %' }}</p></div>
        <div class="sr-header-actions"><button type="button" class="sr-btn sr-btn--primary sr-btn--sm" (click)="openCreate()">{{ isThai() ? 'สร้างแคมเปญ' : 'New Campaign' }}</button></div>
      </header>
      <div class="sr-kpi-band">
        <article class="sr-kpi-card"><div class="sr-kpi-card__body"><span class="sr-kpi-card__label">{{ isThai() ? 'งบรวม' : 'Total Spend' }}</span><span class="sr-kpi-card__value">฿{{ fmtMoney(totalBudget()) }}</span></div></article>
        <article class="sr-kpi-card"><div class="sr-kpi-card__body"><span class="sr-kpi-card__label">{{ isThai() ? 'รายได้จากแคมเปญ' : 'Attributed Revenue' }}</span><span class="sr-kpi-card__value">฿{{ fmtMoney(totalRevenue()) }}</span></div></article>
        <article class="sr-kpi-card"><div class="sr-kpi-card__body"><span class="sr-kpi-card__label">Blended ROI</span><span class="sr-kpi-card__value">{{ blendedRoi() }}%</span></div></article>
      </div>
      <div class="sr-toolbar"><input type="search" class="sr-toolbar__search" [ngModel]="searchQuery()" (ngModelChange)="searchQuery.set($event)" [placeholder]="isThai() ? 'ค้นหารหัสแคมเปญ ชื่อ หรือช่องทาง...' : 'Search code, title, channel...'" /></div>
      @if (toast()) { <div class="sr-toast-inline" role="status">{{ toast() }}</div> }
      @if (loading()) { <div class="sr-table-panel"><div class="sr-skeleton-stack"><div class="sr-skeleton-row"></div></div></div> }
      @else if (error()) { <div class="sr-error-banner" role="alert"><app-status-indicator tone="danger" [label]="'Load failed'" /><p class="sr-error-banner__detail">{{ error() }}</p><button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="load()">Retry</button></div> }
      @else if (filtered().length === 0) { <div class="sr-table-panel"><app-empty-state [title]="'No campaigns'" [actionLabel]="'New Campaign'" (action)="openCreate()" /></div> }
      @else {
        <div class="sr-table-panel"><div class="sr-table-scroll"><table class="sr-table">
          <thead><tr><th>Code</th><th>Campaign</th><th>Channel</th><th class="col-numeric">Budget</th><th class="col-numeric">Revenue</th><th class="col-numeric">ROI %</th><th>Status</th><th class="col-numeric">Actions</th></tr></thead>
          <tbody>
            @for (m of filtered(); track m.id) {
              <tr><td class="sr-mono-id">{{ m.code }}</td><td class="sr-cell-strong">{{ m.title }}</td><td>{{ m.channelOrRule }}</td><td class="col-numeric">฿{{ fmtMoney(m.budgetOrDiscount) }}</td><td class="col-numeric">฿{{ fmtMoney(m.revenueGenerated) }}</td><td class="col-numeric sr-cell-strong">{{ m.roiPercent }}%</td><td><app-status-indicator [tone]="toneOf(m.status)" [label]="m.status" /></td><td class="col-numeric"><div class="sr-row-actions"><button type="button" class="sr-link-btn" (click)="openEdit(m)">Edit</button><button type="button" class="sr-link-btn sr-link-btn--danger" (click)="promptDelete(m)">Delete</button></div></td></tr>
            }
          </tbody>
        </table></div></div>
      }
      <app-slide-over-drawer [open]="drawer()" [title]="editing() ? 'Edit Campaign' : 'New Campaign'" (close)="drawer.set(false)">
        <form class="sr-form-stack" (ngSubmit)="save()">
          @if (!editing()) { <div class="sr-field"><label class="sr-field-label">Code</label><input class="sr-field-input" [(ngModel)]="form.code" name="code" required placeholder="CMP-2026-02" /></div> }
          <div class="sr-field"><label class="sr-field-label">Title</label><input class="sr-field-input" [(ngModel)]="form.title" name="title" required /></div>
          <div class="sr-field"><label class="sr-field-label">Channel</label><input class="sr-field-input" [(ngModel)]="form.channelOrRule" name="channelOrRule" required /></div>
          <div class="sr-form-grid-2"><div class="sr-field"><label class="sr-field-label">Budget</label><input class="sr-field-input" type="number" [(ngModel)]="form.budgetOrDiscount" name="budgetOrDiscount" /></div><div class="sr-field"><label class="sr-field-label">Revenue</label><input class="sr-field-input" type="number" [(ngModel)]="form.revenueGenerated" name="revenueGenerated" /></div></div>
          @if (editing()) { <div class="sr-field"><label class="sr-field-label">Status</label><app-select-dropdown [options]="statusOptions" [value]="form.status" (valueChange)="form.status = $event" ariaLabel="Status" /></div> }
          <div class="sr-form-actions"><button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="drawer.set(false)">Cancel</button><button type="submit" class="sr-btn sr-btn--primary sr-btn--sm" [disabled]="saving()">Save</button></div>
        </form>
      </app-slide-over-drawer>
      <app-modal-dialog [open]="del() !== null" [title]="'Confirm Delete'" (close)="del.set(null)">
        @if (del(); as t) { <div class="sr-form-stack"><p class="sr-page-subtitle">Type "{{ t.code }}" to confirm.</p><input class="sr-field-input" [(ngModel)]="delText" [placeholder]="t.code" /><div class="sr-form-actions"><button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="del.set(null)">Cancel</button><button type="button" class="sr-btn sr-btn--primary sr-btn--sm" [disabled]="delText.trim().toUpperCase() !== t.code || saving()" (click)="confirmDelete()">Delete</button></div></div> }
      </app-modal-dialog>
    </section>
  `,
})
export class MarketingCampaignsPageComponent implements OnInit {
  private readonly ops = inject(OpsApi); private readonly language = inject(LanguageService); private readonly destroyRef = inject(DestroyRef);
  protected readonly isThai = computed(() => this.language.language() === 'th');
  protected readonly statusOptions: ComboOption[] = [
    { value: 'ACTIVE', label: 'ACTIVE' },
    { value: 'PAUSED', label: 'PAUSED' },
    { value: 'COMPLETED', label: 'COMPLETED' },
  ];
  protected readonly items = signal<OpsMarketingItemDto[]>([]); protected readonly loading = signal(false); protected readonly saving = signal(false);
  protected readonly error = signal<string | null>(null); protected readonly toast = signal<string | null>(null);
  protected readonly searchQuery = signal(''); protected readonly drawer = signal(false); protected readonly editing = signal<OpsMarketingItemDto | null>(null); protected readonly del = signal<OpsMarketingItemDto | null>(null); protected delText = '';
  protected form = { itemType: 'CAMPAIGN', code: '', title: '', channelOrRule: '', budgetOrDiscount: 0, revenueGenerated: 0, status: 'ACTIVE' };
  protected readonly totalBudget = computed(() => this.items().reduce((s, m) => s + m.budgetOrDiscount, 0));
  protected readonly totalRevenue = computed(() => this.items().reduce((s, m) => s + m.revenueGenerated, 0));
  protected readonly blendedRoi = computed(() => this.totalBudget() > 0 ? Math.round(((this.totalRevenue() - this.totalBudget()) / this.totalBudget()) * 1000) / 10 : 0);
  protected readonly filtered = computed(() => { const q = this.searchQuery().trim().toLowerCase(); return this.items().filter((x) => !q || x.code.toLowerCase().includes(q) || x.title.toLowerCase().includes(q) || x.channelOrRule.toLowerCase().includes(q)); });
  ngOnInit(): void { this.load(); }
  protected load(): void { this.loading.set(true); this.error.set(null); this.ops.getMarketing('CAMPAIGN').pipe(takeUntilDestroyed(this.destroyRef)).subscribe({ next: (r) => { this.items.set(r); this.loading.set(false); }, error: () => { this.error.set('Load failed.'); this.loading.set(false); } }); }
  protected openCreate(): void { this.editing.set(null); this.form = { itemType: 'CAMPAIGN', code: '', title: '', channelOrRule: '', budgetOrDiscount: 0, revenueGenerated: 0, status: 'ACTIVE' }; this.drawer.set(true); }
  protected openEdit(m: OpsMarketingItemDto): void { this.editing.set(m); this.form = { itemType: 'CAMPAIGN', code: m.code, title: m.title, channelOrRule: m.channelOrRule, budgetOrDiscount: m.budgetOrDiscount, revenueGenerated: m.revenueGenerated, status: m.status }; this.drawer.set(true); }
  protected save(): void {
    this.saving.set(true); const e = this.editing();
    const req = e ? this.ops.updateMarketing(e.id, { itemType: 'CAMPAIGN', title: this.form.title, channelOrRule: this.form.channelOrRule, budgetOrDiscount: Number(this.form.budgetOrDiscount), revenueGenerated: Number(this.form.revenueGenerated), status: this.form.status }) : this.ops.createMarketing({ ...this.form, budgetOrDiscount: Number(this.form.budgetOrDiscount), revenueGenerated: Number(this.form.revenueGenerated) });
    req.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({ next: () => { this.saving.set(false); this.drawer.set(false); this.showToast('Saved.'); this.load(); }, error: () => { this.saving.set(false); this.error.set('Save failed.'); } });
  }
  protected promptDelete(m: OpsMarketingItemDto): void { this.delText = ''; this.del.set(m); }
  protected confirmDelete(): void { const t = this.del(); if (!t) return; this.saving.set(true); this.ops.deleteMarketing(t.id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({ next: () => { this.saving.set(false); this.del.set(null); this.showToast('Deleted.'); this.load(); }, error: () => { this.saving.set(false); this.error.set('Delete failed.'); } }); }
  private showToast(m: string): void { this.toast.set(m); setTimeout(() => this.toast.set(null), 2500); }
  protected fmtMoney(v: number): string { return formatCurrencyThb(v); }
  protected toneOf(s: string) { return statusToneOf(s); }
}
