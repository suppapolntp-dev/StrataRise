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
import { statusToneOf } from '../../../core/utils/core-format';
import { OpsCreativeItemDto } from '../../../types/ops/ops.types';

const CREATIVE_STAGES = ['BRIEF', 'DESIGN', 'REVIEW', 'APPROVED'] as const;

@Component({
  selector: 'app-creative-board-page',
  imports: [FormsModule, StatusIndicatorComponent, EmptyStateComponent, SlideOverDrawerComponent, ModalDialogComponent, SelectDropdownComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="sr-page">
      <header class="sr-page-header">
        <div class="sr-page-heading"><h1 class="sr-page-title">{{ isThai() ? 'กระดานงานครีเอทีฟ (Artwork Board)' : 'Creative Kanban Board' }}</h1><p class="sr-page-subtitle">{{ isThai() ? 'สลับมุมมอง Board / Table เพื่อรีวิวและอนุมัติงานอาร์ตเวิร์ก' : 'Toggle between monochrome board and table views to review creative tasks' }}</p></div>
        <div class="sr-header-actions"><button type="button" class="sr-btn sr-btn--primary sr-btn--sm" (click)="openCreate()">{{ isThai() ? 'เพิ่มงานครีเอทีฟ' : 'New Task' }}</button></div>
      </header>
      <div class="sr-toolbar">
        <input type="search" class="sr-toolbar__search" [ngModel]="searchQuery()" (ngModelChange)="searchQuery.set($event)" [placeholder]="isThai() ? 'ค้นหารหัส ชื่องาน ผู้รับผิดชอบ...' : 'Search code, title, assignee...'" />
        <div class="sr-toolbar__actions">
          <button type="button" class="sr-btn sr-btn--sm" [class.sr-btn--primary]="view() === 'board'" [class.sr-btn--secondary]="view() !== 'board'" (click)="view.set('board')">Board</button>
          <button type="button" class="sr-btn sr-btn--sm" [class.sr-btn--primary]="view() === 'table'" [class.sr-btn--secondary]="view() !== 'table'" (click)="view.set('table')">Table</button>
        </div>
      </div>
      @if (toast()) { <div class="sr-toast-inline" role="status">{{ toast() }}</div> }
      @if (loading()) { <div class="sr-table-panel"><div class="sr-skeleton-stack"><div class="sr-skeleton-row"></div></div></div> }
      @else if (error()) { <div class="sr-error-banner" role="alert"><app-status-indicator tone="danger" [label]="'Load failed'" /><p class="sr-error-banner__detail">{{ error() }}</p><button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="load()">Retry</button></div> }
      @else if (filtered().length === 0) { <div class="sr-table-panel"><app-empty-state [title]="'No creative tasks'" [actionLabel]="'New Task'" (action)="openCreate()" /></div> }
      @else if (view() === 'board') {
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: var(--space-3);">
          @for (st of stages; track st) {
            <section class="sr-table-panel" style="padding: var(--space-3);">
              <div style="display: flex; justify-content: space-between; margin-bottom: var(--space-2);"><app-status-indicator [tone]="toneOf(st)" [label]="st" /><span class="sr-mono-id">{{ inStage(st).length }}</span></div>
              <div style="display: flex; flex-direction: column; gap: var(--space-2);">
                @for (c of inStage(st); track c.id) {
                  <article style="border: 1px solid var(--border-subtle); border-radius: var(--radius-md); padding: var(--space-2) var(--space-3);">
                    <div class="sr-cell-strong">{{ c.title }}</div><div class="sr-cell-sub">{{ c.assigneeOrCreator }}</div>
                    <div style="display: flex; justify-content: space-between; margin-top: var(--space-2);"><button type="button" class="sr-link-btn" (click)="openEdit(c)">Edit</button><button type="button" class="sr-link-btn sr-link-btn--danger" (click)="promptDelete(c)">Delete</button></div>
                  </article>
                } @empty { <span class="sr-cell-sub">—</span> }
              </div>
            </section>
          }
        </div>
      } @else {
        <div class="sr-table-panel"><div class="sr-table-scroll"><table class="sr-table">
          <thead><tr><th>Code</th><th>Title</th><th>Assignee</th><th>Stage</th><th>Status</th><th class="col-numeric">Actions</th></tr></thead>
          <tbody>
            @for (c of filtered(); track c.id) {
              <tr><td class="sr-mono-id">{{ c.code }}</td><td class="sr-cell-strong">{{ c.title }}</td><td>{{ c.assigneeOrCreator }}</td><td><app-select-dropdown style="min-width: 140px;" size="sm" [options]="stageOptions()" [value]="c.stageOrCategory" (valueChange)="changeStage(c, $event)" ariaLabel="Stage" /></td><td><app-status-indicator [tone]="toneOf(c.status)" [label]="c.status" /></td><td class="col-numeric"><div class="sr-row-actions"><button type="button" class="sr-link-btn" (click)="openEdit(c)">Edit</button><button type="button" class="sr-link-btn sr-link-btn--danger" (click)="promptDelete(c)">Delete</button></div></td></tr>
            }
          </tbody>
        </table></div></div>
      }
      <app-slide-over-drawer [open]="drawer()" [title]="editing() ? 'Edit Task' : 'New Creative Task'" (close)="drawer.set(false)">
        <form class="sr-form-stack" (ngSubmit)="save()">
          @if (!editing()) { <div class="sr-field"><label class="sr-field-label">Code</label><input class="sr-field-input" [(ngModel)]="form.code" name="code" required placeholder="ART-002" /></div> }
          <div class="sr-field"><label class="sr-field-label">Title</label><input class="sr-field-input" [(ngModel)]="form.title" name="title" required /></div>
          <div class="sr-form-grid-2"><div class="sr-field"><label class="sr-field-label">Assignee</label><input class="sr-field-input" [(ngModel)]="form.assigneeOrCreator" name="assigneeOrCreator" required /></div><div class="sr-field"><label class="sr-field-label">Stage</label><app-select-dropdown [options]="stageOptions()" [value]="form.stageOrCategory" (valueChange)="form.stageOrCategory = $event" ariaLabel="Stage" /></div></div>
          <div class="sr-form-actions"><button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="drawer.set(false)">Cancel</button><button type="submit" class="sr-btn sr-btn--primary sr-btn--sm" [disabled]="saving()">Save</button></div>
        </form>
      </app-slide-over-drawer>
      <app-modal-dialog [open]="del() !== null" [title]="'Confirm Delete'" (close)="del.set(null)">
        @if (del(); as t) { <div class="sr-form-stack"><p class="sr-page-subtitle">Type "{{ t.code }}" to confirm.</p><input class="sr-field-input" [(ngModel)]="delText" [placeholder]="t.code" /><div class="sr-form-actions"><button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="del.set(null)">Cancel</button><button type="button" class="sr-btn sr-btn--primary sr-btn--sm" [disabled]="delText.trim().toUpperCase() !== t.code || saving()" (click)="confirmDelete()">Delete</button></div></div> }
      </app-modal-dialog>
    </section>
  `,
})
export class CreativeBoardPageComponent implements OnInit {
  private readonly ops = inject(OpsApi); private readonly language = inject(LanguageService); private readonly destroyRef = inject(DestroyRef);
  protected readonly stages = CREATIVE_STAGES;
  protected readonly isThai = computed(() => this.language.language() === 'th');
  protected readonly stageOptions = computed<ComboOption[]>(() =>
    this.stages.map((st) => ({ value: st, label: st })),
  );
  protected readonly view = signal<'board' | 'table'>('board');
  protected readonly items = signal<OpsCreativeItemDto[]>([]); protected readonly loading = signal(false); protected readonly saving = signal(false);
  protected readonly error = signal<string | null>(null); protected readonly toast = signal<string | null>(null);
  protected readonly searchQuery = signal(''); protected readonly drawer = signal(false); protected readonly editing = signal<OpsCreativeItemDto | null>(null); protected readonly del = signal<OpsCreativeItemDto | null>(null); protected delText = '';
  protected form = { itemType: 'KANBAN', code: '', title: '', assigneeOrCreator: '', stageOrCategory: 'BRIEF', amount: 0, status: 'ACTIVE' };
  protected readonly filtered = computed(() => { const q = this.searchQuery().trim().toLowerCase(); return this.items().filter((x) => !q || x.code.toLowerCase().includes(q) || x.title.toLowerCase().includes(q) || x.assigneeOrCreator.toLowerCase().includes(q)); });
  ngOnInit(): void { this.load(); }
  protected load(): void { this.loading.set(true); this.error.set(null); this.ops.getCreative('KANBAN').pipe(takeUntilDestroyed(this.destroyRef)).subscribe({ next: (r) => { this.items.set(r); this.loading.set(false); }, error: () => { this.error.set('Load failed.'); this.loading.set(false); } }); }
  protected inStage(st: string): OpsCreativeItemDto[] { return this.filtered().filter((c) => c.stageOrCategory === st); }
  protected changeStage(c: OpsCreativeItemDto, stage: string): void { this.ops.updateCreativeStage(c.id, stage).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({ next: () => this.load(), error: () => this.error.set('Update failed.') }); }
  protected openCreate(): void { this.editing.set(null); this.form = { itemType: 'KANBAN', code: '', title: '', assigneeOrCreator: '', stageOrCategory: 'BRIEF', amount: 0, status: 'ACTIVE' }; this.drawer.set(true); }
  protected openEdit(c: OpsCreativeItemDto): void { this.editing.set(c); this.form = { itemType: 'KANBAN', code: c.code, title: c.title, assigneeOrCreator: c.assigneeOrCreator, stageOrCategory: c.stageOrCategory, amount: c.amount, status: c.status }; this.drawer.set(true); }
  protected save(): void {
    this.saving.set(true); const e = this.editing();
    const req = e ? this.ops.updateCreative(e.id, { itemType: 'KANBAN', title: this.form.title, assigneeOrCreator: this.form.assigneeOrCreator, stageOrCategory: this.form.stageOrCategory, amount: Number(this.form.amount), status: this.form.status }) : this.ops.createCreative({ ...this.form, amount: Number(this.form.amount) });
    req.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({ next: () => { this.saving.set(false); this.drawer.set(false); this.showToast('Saved.'); this.load(); }, error: () => { this.saving.set(false); this.error.set('Save failed.'); } });
  }
  protected promptDelete(c: OpsCreativeItemDto): void { this.delText = ''; this.del.set(c); }
  protected confirmDelete(): void { const t = this.del(); if (!t) return; this.saving.set(true); this.ops.deleteCreative(t.id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({ next: () => { this.saving.set(false); this.del.set(null); this.showToast('Deleted.'); this.load(); }, error: () => { this.saving.set(false); this.error.set('Delete failed.'); } }); }
  private showToast(m: string): void { this.toast.set(m); setTimeout(() => this.toast.set(null), 2500); }
  protected toneOf(s: string) { return statusToneOf(s); }
}
