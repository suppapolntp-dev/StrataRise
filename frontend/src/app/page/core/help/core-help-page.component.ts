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
import { EmptyStateComponent } from '../../../component/empty-state/empty-state.component';
import { StatusIndicatorComponent } from '../../../component/status-indicator/status-indicator.component';
import { UnderlineTabItem, UnderlineTabsComponent } from '../../../component/underline-tabs/underline-tabs.component';
import { LanguageService } from '../../../core/i18n/language.service';
import { HelpGuideItemDto } from '../../../types/core/core.types';

@Component({
  selector: 'app-core-help-page',
  imports: [FormsModule, UnderlineTabsComponent, StatusIndicatorComponent, EmptyStateComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="sr-page">
      <header class="sr-page-header">
        <div class="sr-page-heading">
          <div class="sr-title-row">
            <h1 class="sr-page-title">{{ isThai() ? 'คู่มือการใช้งานและศูนย์ช่วยเหลือ' : 'StrataRise Help Center' }}</h1>
            <span class="sr-title-count">{{ items().length }}</span>
          </div>
          <p class="sr-page-subtitle">
            {{ isThai() ? 'รวมคู่มือการใช้งาน คำถามที่พบบ่อย และบันทึกการอัปเดตตามโมดูลที่คุณได้รับสิทธิ์' : 'Guides, FAQs, and changelog filtered by your entitled modules' }}
          </p>
        </div>
      </header>

      <div class="sr-table-panel" style="margin-bottom: 12px;">
        <div class="sr-table-toolbar">
          <input
            type="search"
            class="sr-field-input"
            style="min-width: 240px; max-width: 340px;"
            [(ngModel)]="searchTerm"
            (ngModelChange)="load()"
            [placeholder]="isThai() ? 'ค้นหาวิธีใช้งานหรือคำถาม...' : 'Search guides or FAQs...'"
          />
        </div>
      </div>

      <app-underline-tabs [tabs]="tabs()" [activeId]="typeFilter()" (tabSelect)="onFilter($event)" />

      @if (errorMessage()) {
        <div class="sr-error-banner" role="alert">
          <app-status-indicator tone="danger" [label]="isThai() ? 'โหลดคู่มือไม่สำเร็จ' : 'Failed to load help center'" />
          <p class="sr-error-banner__detail">{{ errorMessage() }}</p>
          <div>
            <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="load()">
              {{ isThai() ? 'ลองใหม่อีกครั้ง' : 'Retry' }}
            </button>
          </div>
        </div>
      } @else if (isLoading() && items().length === 0) {
        <div class="sr-card-grid">
          <div class="skeleton-block" style="height: 140px; border-radius: 12px;"></div>
          <div class="skeleton-block" style="height: 140px; border-radius: 12px;"></div>
        </div>
      } @else if (items().length === 0) {
        <app-empty-state [title]="isThai() ? 'ไม่พบคู่มือที่ตรงคำค้นหา' : 'No guides found'" />
      } @else {
        <div class="sr-card-grid">
          @for (item of items(); track item.id) {
            <article class="sr-guide-card">
              <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px;">
                <span class="sr-mono-id">{{ item.moduleKey }} · {{ item.itemType }}</span>
                @if (item.versionTag) {
                  <span class="sr-mono-id">{{ item.versionTag }}</span>
                }
              </div>
              <h2 style="margin: 0; font-size: 0.9375rem; font-weight: 600; color: var(--text-primary);">
                {{ isThai() ? item.titleTh : item.titleEn }}
              </h2>
              <p style="margin: 0; font-size: 0.8125rem; line-height: 1.6; color: var(--text-secondary);">
                {{ isThai() ? item.bodyTh : item.bodyEn }}
              </p>
            </article>
          }
        </div>
      }
    </section>
  `,
})
export class CoreHelpPageComponent implements OnInit {
  private readonly coreApi = inject(CoreApi);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly languageService = inject(LanguageService);

  protected readonly isThai = computed(() => this.languageService.language() === 'th');
  protected readonly items = signal<HelpGuideItemDto[]>([]);
  protected readonly typeFilter = signal('ALL');
  protected readonly isLoading = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected searchTerm = '';

  protected readonly tabs = computed<UnderlineTabItem[]>(() => [
    { id: 'ALL', label: this.isThai() ? 'ทั้งหมด' : 'All' },
    { id: 'GUIDE', label: this.isThai() ? 'คู่มือการใช้งาน' : 'Guides' },
    { id: 'FAQ', label: this.isThai() ? 'คำถามที่พบบ่อย' : 'FAQ' },
    { id: 'CHANGELOG', label: 'Changelog' },
  ]);

  ngOnInit(): void {
    this.load();
  }

  protected onFilter(tabId: string): void {
    this.typeFilter.set(tabId);
    this.load();
  }

  protected load(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);
    this.coreApi.getHelpGuides(this.typeFilter(), this.searchTerm.trim() || undefined)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (rows) => { this.items.set(rows); this.isLoading.set(false); },
        error: (err) => {
          this.errorMessage.set(err?.error?.detail ?? err?.error?.title ?? 'Failed to load help guides');
          this.isLoading.set(false);
        },
      });
  }
}
