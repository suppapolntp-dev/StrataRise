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
import { RouterLink } from '@angular/router';
import { CoreApi } from '../../../api/core.api';
import { SlideOverDrawerComponent } from '../../../component/drawer/slide-over-drawer.component';
import { EmptyStateComponent } from '../../../component/empty-state/empty-state.component';
import { StatusIndicatorComponent } from '../../../component/status-indicator/status-indicator.component';
import { LanguageService } from '../../../core/i18n/language.service';
import { formatDateShort } from '../../../core/utils/core-format';
import { KnowledgeArticleDto } from '../../../types/core/core.types';

@Component({
  selector: 'app-core-knowledge-page',
  imports: [FormsModule, RouterLink, StatusIndicatorComponent, EmptyStateComponent, SlideOverDrawerComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="sr-page">
      <header class="sr-page-header">
        <div class="sr-page-heading">
          <div class="sr-title-row">
            <h1 class="sr-page-title">{{ isThai() ? 'คลังความรู้และคู่มือ SOP' : 'Knowledge Base & SOP Wiki' }}</h1>
            <span class="sr-title-count">{{ articles().length }}</span>
          </div>
          <p class="sr-page-subtitle">
            {{ isThai() ? 'ระเบียบปฏิบัติ ขั้นตอนการทำงาน และคู่มือแยกตามแผนก' : 'Standard operating procedures and department wiki' }}
          </p>
        </div>
        <div class="sr-header-actions">
          <a class="sr-btn sr-btn--secondary sr-btn--sm" routerLink="/core/requests">
            {{ isThai() ? 'ศูนย์คำร้องภายใน' : 'Service Portal' }}
          </a>
          <button type="button" class="sr-btn sr-btn--primary sr-btn--sm" (click)="openNew()">
            {{ isThai() ? 'เพิ่มบทความใหม่' : 'New Article' }}
          </button>
        </div>
      </header>

      @if (errorMessage()) {
        <div class="sr-error-banner" role="alert">
          <app-status-indicator tone="danger" [label]="isThai() ? 'โหลดคลังความรู้ไม่สำเร็จ' : 'Failed to load wiki'" />
          <p class="sr-error-banner__detail">{{ errorMessage() }}</p>
          <div>
            <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="load()">
              {{ isThai() ? 'ลองใหม่อีกครั้ง' : 'Retry' }}
            </button>
          </div>
        </div>
      } @else {
        <div class="sr-split-pane sr-split-pane--wiki">
          <div class="sr-split-list">
            <div style="padding: 12px; border-bottom: 1px solid var(--border-subtle);">
              <input
                type="search"
                class="sr-field-input"
                style="height: 36px;"
                [(ngModel)]="searchTerm"
                (ngModelChange)="load()"
                [placeholder]="isThai() ? 'ค้นหาคู่มือหรือ SOP...' : 'Search SOP articles...'"
              />
            </div>

            @if (isLoading() && articles().length === 0) {
              <div style="padding: 12px; display: flex; flex-direction: column; gap: 8px;">
                <div class="skeleton-block skeleton-row"></div>
                <div class="skeleton-block skeleton-row"></div>
              </div>
            } @else if (articles().length === 0) {
              <app-empty-state [title]="isThai() ? 'ยังไม่มีบทความในหมวดนี้' : 'No articles yet'" />
            } @else {
              <div class="sr-entity-list">
                @for (art of articles(); track art.id) {
                  <button
                    type="button"
                    class="sr-entity-row is-clickable"
                    [class.is-selected]="selectedArticle()?.id === art.id"
                    (click)="selectedId.set(art.id)"
                  >
                    <div class="sr-entity-main">
                      <span class="sr-entity-title">{{ art.title }}</span>
                      <span class="sr-entity-meta">{{ art.category }} · v{{ art.version }}</span>
                    </div>
                  </button>
                }
              </div>
            }
          </div>

          <div class="sr-split-detail">
            @if (selectedArticle(); as art) {
              <div class="sr-panel__header">
                <div>
                  <div class="sr-text-muted" style="font-size: 0.75rem; margin-bottom: 4px;">
                    {{ art.category }} · v{{ art.version }} · {{ isThai() ? 'อัปเดตโดย' : 'Updated by' }} {{ art.updatedByName }} · {{ fmtDate(art.updatedAt) }}
                  </div>
                  <h2 class="sr-panel__title" style="font-size: 1.25rem;">{{ art.title }}</h2>
                </div>
                <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="openEdit(art)">
                  {{ isThai() ? 'แก้ไข' : 'Edit' }}
                </button>
              </div>
              <div class="sr-split-detail__body sr-prose">
                <p style="color: var(--text-primary); font-weight: 500;">{{ art.summary }}</p>
                <div style="margin-top: 16px;">
                  @for (block of parsedBlocks(); track $index) {
                    @switch (block.kind) {
                      @case ('heading') {
                        <h2>{{ block.text }}</h2>
                      }
                      @case ('bullet') {
                        <div style="display: flex; gap: 10px; padding: 3px 0; font-size: 0.9375rem; line-height: 1.65; color: var(--text-secondary);">
                          <span style="color: var(--text-muted); user-select: none;">•</span>
                          <span>
                            @for (seg of block.segments; track $index) {
                              @if (seg.type === 'bold') { <strong style="color: var(--text-primary); font-weight: 600;">{{ seg.text }}</strong> }
                              @else if (seg.type === 'code') { <code class="sr-mono-id">{{ seg.text }}</code> }
                              @else { {{ seg.text }} }
                            }
                          </span>
                        </div>
                      }
                      @default {
                        <p style="margin: 8px 0;">
                          @for (seg of block.segments; track $index) {
                            @if (seg.type === 'bold') { <strong style="color: var(--text-primary); font-weight: 600;">{{ seg.text }}</strong> }
                            @else if (seg.type === 'code') { <code class="sr-mono-id">{{ seg.text }}</code> }
                            @else { {{ seg.text }} }
                          }
                        </p>
                      }
                    }
                  }
                </div>
              </div>
            } @else {
              <app-empty-state [title]="isThai() ? 'เลือกบทความเพื่อเปิดอ่าน' : 'Select an article to read'" />
            }
          </div>
        </div>
      }

      <app-slide-over-drawer
        [open]="drawerOpen()"
        [title]="editingId ? (isThai() ? 'แก้ไขบทความ SOP' : 'Edit Article') : (isThai() ? 'เพิ่มบทความ SOP ใหม่' : 'New Article')"
        width="640px"
        (close)="drawerOpen.set(false)"
      >
        <form class="sr-form-stack" (ngSubmit)="save()">
          <div>
            <label class="sr-field-label">{{ isThai() ? 'หมวดหมู่' : 'Category' }}</label>
            <input class="sr-field-input" type="text" [(ngModel)]="formCategory" name="formCategory" required />
          </div>
          <div>
            <label class="sr-field-label">{{ isThai() ? 'หัวข้อบทความ' : 'Title' }}</label>
            <input class="sr-field-input" type="text" [(ngModel)]="formTitle" name="formTitle" required />
          </div>
          <div>
            <label class="sr-field-label">{{ isThai() ? 'คำอธิบายสั้น' : 'Summary' }}</label>
            <input class="sr-field-input" type="text" [(ngModel)]="formSummary" name="formSummary" required />
          </div>
          <div>
            <label class="sr-field-label">{{ isThai() ? 'เนื้อหา (Markdown / ข้อความ)' : 'Body content' }}</label>
            <textarea class="sr-field-textarea" style="min-height: 220px;" [(ngModel)]="formBody" name="formBody" required></textarea>
          </div>
          <div class="sr-drawer-footer">
            <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="drawerOpen.set(false)">
              {{ isThai() ? 'ยกเลิก' : 'Cancel' }}
            </button>
            <button type="submit" class="sr-btn sr-btn--primary sr-btn--sm" [disabled]="isSaving()">
              {{ isSaving() ? (isThai() ? 'กำลังบันทึก...' : 'Saving...') : (isThai() ? 'บันทึกบทความ' : 'Save Article') }}
            </button>
          </div>
        </form>
      </app-slide-over-drawer>
    </section>
  `,
})
export class CoreKnowledgePageComponent implements OnInit {
  private readonly coreApi = inject(CoreApi);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly languageService = inject(LanguageService);

  protected readonly isThai = computed(() => this.languageService.language() === 'th');
  protected readonly articles = signal<KnowledgeArticleDto[]>([]);
  protected readonly selectedId = signal<string | null>(null);
  protected readonly isLoading = signal(false);
  protected readonly isSaving = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly drawerOpen = signal(false);

  protected searchTerm = '';
  protected editingId: string | null = null;
  protected formCategory = '';
  protected formTitle = '';
  protected formSummary = '';
  protected formBody = '';

  protected readonly selectedArticle = computed(() => {
    const list = this.articles();
    const id = this.selectedId();
    return list.find((a) => a.id === id) ?? list[0] ?? null;
  });

  protected readonly fmtDate = formatDateShort;

  protected readonly parsedBlocks = computed(() => {
    const body = this.selectedArticle()?.bodyMarkdown ?? '';
    const lines = body.split(/\r?\n/);
    const blocks: Array<{
      kind: 'heading' | 'bullet' | 'paragraph';
      text: string;
      segments: Array<{ type: 'text' | 'bold' | 'code'; text: string }>;
    }> = [];

    for (const raw of lines) {
      const line = raw.trim();
      if (!line) continue;
      if (line.startsWith('## ')) {
        blocks.push({ kind: 'heading', text: line.slice(3).trim(), segments: [] });
      } else if (line.startsWith('# ')) {
        blocks.push({ kind: 'heading', text: line.slice(2).trim(), segments: [] });
      } else if (line.startsWith('- ') || /^\d+\.\s+/.test(line)) {
        const cleaned = line.replace(/^(-|\d+\.)\s+/, '');
        blocks.push({ kind: 'bullet', text: cleaned, segments: this.parseInline(cleaned) });
      } else {
        blocks.push({ kind: 'paragraph', text: line, segments: this.parseInline(line) });
      }
    }
    return blocks;
  });

  private parseInline(input: string): Array<{ type: 'text' | 'bold' | 'code'; text: string }> {
    const segments: Array<{ type: 'text' | 'bold' | 'code'; text: string }> = [];
    const regex = /(\*\*[^*]+\*\*|`[^`]+`)/g;
    let lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = regex.exec(input)) !== null) {
      if (match.index > lastIndex) {
        segments.push({ type: 'text', text: input.slice(lastIndex, match.index) });
      }
      const token = match[0];
      if (token.startsWith('**')) {
        segments.push({ type: 'bold', text: token.slice(2, -2) });
      } else if (token.startsWith('`')) {
        segments.push({ type: 'code', text: token.slice(1, -1) });
      }
      lastIndex = regex.lastIndex;
    }
    if (lastIndex < input.length) {
      segments.push({ type: 'text', text: input.slice(lastIndex) });
    }
    return segments;
  }

  ngOnInit(): void {
    this.load();
  }

  protected load(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);
    this.coreApi.getKnowledgeArticles('ALL', this.searchTerm.trim() || undefined)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (rows) => {
          this.articles.set(rows);
          if (rows.length > 0 && !this.selectedId()) this.selectedId.set(rows[0].id);
          this.isLoading.set(false);
        },
        error: (err) => {
          this.errorMessage.set(err?.error?.detail ?? err?.error?.title ?? 'Failed to load articles');
          this.isLoading.set(false);
        },
      });
  }

  protected openNew(): void {
    this.editingId = null;
    this.formCategory = this.isThai() ? 'ทั่วไป' : 'General';
    this.formTitle = '';
    this.formSummary = '';
    this.formBody = '';
    this.drawerOpen.set(true);
  }

  protected openEdit(art: KnowledgeArticleDto): void {
    this.editingId = art.id;
    this.formCategory = art.category;
    this.formTitle = art.title;
    this.formSummary = art.summary;
    this.formBody = art.bodyMarkdown;
    this.drawerOpen.set(true);
  }

  protected save(): void {
    if (!this.formTitle.trim() || !this.formCategory.trim()) return;
    this.isSaving.set(true);
    const payload = {
      category: this.formCategory.trim(),
      title: this.formTitle.trim(),
      summary: this.formSummary.trim(),
      bodyMarkdown: this.formBody,
    };
    const obs = this.editingId
      ? this.coreApi.updateKnowledgeArticle(this.editingId, payload)
      : this.coreApi.createKnowledgeArticle(payload);

    obs.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (saved) => {
        this.isSaving.set(false);
        this.drawerOpen.set(false);
        this.selectedId.set(saved.id);
        this.load();
      },
      error: (err) => { this.isSaving.set(false); this.errorMessage.set(err?.error?.detail ?? 'Save failed'); },
    });
  }
}
