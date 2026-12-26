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
import { CoreApi } from '../../../api/core.api';
import { SlideOverDrawerComponent } from '../../../component/drawer/slide-over-drawer.component';
import { EmptyStateComponent } from '../../../component/empty-state/empty-state.component';
import { StatusIndicatorComponent } from '../../../component/status-indicator/status-indicator.component';
import { LanguageService } from '../../../core/i18n/language.service';
import { formatDateShort } from '../../../core/utils/core-format';
import { KnowledgeArticleDto } from '../../../types/core/core.types';

const ANNOUNCEMENT_CATEGORY = 'ANNOUNCEMENT';

@Component({
  selector: 'app-hrm-announcements-page',
  imports: [FormsModule, SlideOverDrawerComponent, EmptyStateComponent, StatusIndicatorComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="sr-page">
      <header class="sr-page-header">
        <div class="sr-page-heading">
          <div class="sr-title-row">
            <h1 class="sr-page-title">{{ isThai() ? 'ประกาศบริษัท & ข่าวสาร' : 'Company Announcements' }}</h1>
            <span class="sr-title-count">{{ announcements().length }}</span>
          </div>
          <p class="sr-page-subtitle">
            {{
              isThai()
                ? 'เผยแพร่ประกาศด่วน นโยบายใหม่ และข่าวสารสำคัญให้พนักงานทุกคนเห็นในคู่มือและหน้าข่าวสาร'
                : 'Publish company-wide announcements, policy updates, and news visible to all employees'
            }}
          </p>
        </div>
        <div class="sr-header-actions">
          <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="load()">
            {{ isThai() ? 'รีเฟรช' : 'Refresh' }}
          </button>
          <button type="button" class="sr-btn sr-btn--primary sr-btn--sm" (click)="openCreate()">
            {{ isThai() ? 'สร้างประกาศใหม่' : 'New Announcement' }}
          </button>
        </div>
      </header>

      @if (errorMessage()) {
        <div class="sr-error-banner" role="alert">
          <app-status-indicator tone="danger" [label]="errorMessage()!" />
          <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="load()">
            {{ isThai() ? 'ลองใหม่' : 'Retry' }}
          </button>
        </div>
      } @else {
        <div class="sr-table-panel">
          <div class="sr-table-toolbar">
            <input
              type="search"
              class="sr-field-input"
              style="min-width: 240px; max-width: 340px;"
              [ngModel]="search()"
              (ngModelChange)="search.set($event)"
              [placeholder]="isThai() ? 'ค้นหาหัวข้อหรือเนื้อหาประกาศ...' : 'Search announcement...'"
            />
            <span class="sr-cell-sub tabular-nums">{{ filtered().length }} {{ isThai() ? 'ประกาศ' : 'items' }}</span>
          </div>

          @if (isLoading() && announcements().length === 0) {
            <div style="padding: 16px; display: flex; flex-direction: column; gap: 8px;">
              <div class="skeleton-block skeleton-row"></div>
              <div class="skeleton-block skeleton-row"></div>
            </div>
          } @else if (filtered().length === 0) {
            <app-empty-state
              [title]="isThai() ? 'ยังไม่มีประกาศบริษัท' : 'No announcements yet'"
              [actionLabel]="isThai() ? 'สร้างประกาศแรก' : 'New Announcement'"
              (action)="openCreate()"
            />
          } @else {
            <div class="sr-table-scroll">
              <table class="sr-table">
                <thead>
                  <tr>
                    <th>{{ isThai() ? 'หัวข้อประกาศ' : 'Title' }}</th>
                    <th>{{ isThai() ? 'ผู้เผยแพร่' : 'Author' }}</th>
                    <th class="col-numeric">{{ isThai() ? 'เวอร์ชัน' : 'Version' }}</th>
                    <th class="col-date">{{ isThai() ? 'อัปเดตล่าสุด' : 'Updated' }}</th>
                    <th class="col-actions">{{ isThai() ? 'จัดการ' : 'Actions' }}</th>
                  </tr>
                </thead>
                <tbody>
                  @for (item of filtered(); track item.id) {
                    <tr>
                      <td>
                        <div style="font-weight: 500;">{{ item.title }}</div>
                        <div class="sr-cell-sub">{{ item.summary }}</div>
                      </td>
                      <td>{{ item.updatedByName }}</td>
                      <td class="col-numeric">v{{ item.version }}</td>
                      <td class="col-date">{{ fmtDate(item.updatedAt) }}</td>
                      <td class="col-actions">
                        <div class="sr-row-actions">
                          <button type="button" class="sr-link-btn" (click)="openEdit(item)">
                            {{ isThai() ? 'แก้ไข' : 'Edit' }}
                          </button>
                          <button type="button" class="sr-link-btn" (click)="remove(item)">
                            {{ isThai() ? 'ลบ' : 'Delete' }}
                          </button>
                        </div>
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </div>
      }

      <app-slide-over-drawer
        [open]="drawerOpen()"
        [title]="editingId() ? (isThai() ? 'แก้ไขประกาศบริษัท' : 'Edit Announcement') : (isThai() ? 'สร้างประกาศบริษัทใหม่' : 'New Company Announcement')"
        (close)="drawerOpen.set(false)"
      >
        <form class="sr-form-stack" (ngSubmit)="save()">
          <div>
            <label class="sr-field-label">{{ isThai() ? 'หัวข้อประกาศ *' : 'Title *' }}</label>
            <input
              type="text"
              class="sr-field-input"
              [(ngModel)]="formTitle"
              name="title"
              required
              [placeholder]="isThai() ? 'เช่น ประกาศวันหยุดเทศกาลปีใหม่ 2570' : 'e.g. New Year Holiday Schedule'"
            />
          </div>
          <div>
            <label class="sr-field-label">{{ isThai() ? 'สรุปสั้น *' : 'Summary *' }}</label>
            <input
              type="text"
              class="sr-field-input"
              [(ngModel)]="formSummary"
              name="summary"
              required
              [placeholder]="isThai() ? 'ข้อความสั้นแสดงใต้หัวข้อประกาศ' : 'Short preview line'"
            />
          </div>
          <div>
            <label class="sr-field-label">{{ isThai() ? 'รายละเอียดประกาศ *' : 'Body *' }}</label>
            <textarea
              class="sr-field-textarea"
              rows="7"
              [(ngModel)]="formBody"
              name="body"
              required
              [placeholder]="isThai() ? 'เขียนเนื้อหาประกาศเต็มรูปแบบ (รองรับ Markdown)...' : 'Full announcement text (Markdown supported)...'"
            ></textarea>
          </div>
          <div class="sr-header-actions" style="justify-content: flex-end;">
            <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="drawerOpen.set(false)">
              {{ isThai() ? 'ยกเลิก' : 'Cancel' }}
            </button>
            <button
              type="submit"
              class="sr-btn sr-btn--primary sr-btn--sm"
              [disabled]="isSaving() || !formTitle.trim() || !formSummary.trim() || !formBody.trim()"
            >
              {{ isSaving() ? (isThai() ? 'กำลังเผยแพร่...' : 'Publishing...') : (isThai() ? 'เผยแพร่ประกาศ' : 'Publish') }}
            </button>
          </div>
        </form>
      </app-slide-over-drawer>
    </section>
  `,
})
export class HrmAnnouncementsPageComponent implements OnInit {
  private readonly coreApi = inject(CoreApi);
  private readonly destroyRef = inject(DestroyRef);
  private readonly languageService = inject(LanguageService);
  protected readonly isThai = computed(() => this.languageService.language() === 'th');

  protected readonly announcements = signal<KnowledgeArticleDto[]>([]);
  protected readonly search = signal('');
  protected readonly isLoading = signal(false);
  protected readonly isSaving = signal(false);
  protected readonly errorMessage = signal<string | null>(null);

  protected readonly drawerOpen = signal(false);
  protected readonly editingId = signal<string | null>(null);
  protected formTitle = '';
  protected formSummary = '';
  protected formBody = '';
  protected readonly fmtDate = formatDateShort;

  protected readonly filtered = computed(() => {
    const q = this.search().trim().toLowerCase();
    if (!q) return this.announcements();
    return this.announcements().filter((a) =>
      `${a.title} ${a.summary} ${a.bodyMarkdown} ${a.updatedByName}`.toLowerCase().includes(q),
    );
  });

  ngOnInit(): void {
    this.load();
  }

  protected load(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);
    this.coreApi
      .getKnowledgeArticles(ANNOUNCEMENT_CATEGORY)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (rows) => {
          this.announcements.set(rows);
          this.isLoading.set(false);
        },
        error: (err) => {
          this.errorMessage.set(err?.error?.detail ?? err?.message ?? 'Load failed');
          this.isLoading.set(false);
        },
      });
  }

  protected openCreate(): void {
    this.editingId.set(null);
    this.formTitle = '';
    this.formSummary = '';
    this.formBody = '';
    this.drawerOpen.set(true);
  }

  protected openEdit(item: KnowledgeArticleDto): void {
    this.editingId.set(item.id);
    this.formTitle = item.title;
    this.formSummary = item.summary;
    this.formBody = item.bodyMarkdown;
    this.drawerOpen.set(true);
  }

  protected save(): void {
    if (!this.formTitle.trim() || !this.formSummary.trim() || !this.formBody.trim()) return;
    this.isSaving.set(true);
    const payload = {
      category: ANNOUNCEMENT_CATEGORY,
      title: this.formTitle.trim(),
      summary: this.formSummary.trim(),
      bodyMarkdown: this.formBody.trim(),
    };
    const id = this.editingId();
    const req$ = id
      ? this.coreApi.updateKnowledgeArticle(id, payload)
      : this.coreApi.createKnowledgeArticle(payload);

    req$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.isSaving.set(false);
        this.drawerOpen.set(false);
        this.load();
      },
      error: (err) => {
        this.errorMessage.set(err?.error?.detail ?? err?.message ?? 'Save failed');
        this.isSaving.set(false);
      },
    });
  }

  protected remove(item: KnowledgeArticleDto): void {
    const ok = window.confirm(
      this.isThai()
        ? `ยืนยันลบประกาศ "${item.title}" ?`
        : `Delete announcement "${item.title}"?`,
    );
    if (!ok) return;
    this.errorMessage.set(null);
    this.coreApi
      .deleteKnowledgeArticle(item.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => this.load(),
        error: (err) => {
          this.errorMessage.set(err?.error?.detail ?? err?.message ?? 'Delete failed');
        },
      });
  }
}
