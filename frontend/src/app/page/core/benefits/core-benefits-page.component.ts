import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { CoreApi } from '../../../api/core.api';
import { EmptyStateComponent } from '../../../component/empty-state/empty-state.component';
import { StatusIndicatorComponent } from '../../../component/status-indicator/status-indicator.component';
import {
  UnderlineTabItem,
  UnderlineTabsComponent,
} from '../../../component/underline-tabs/underline-tabs.component';
import { LanguageService } from '../../../core/i18n/language.service';
import { HrmBenefitItemDto } from '../../../types/hrm/hrm.types';

const CATEGORIES = ['ALL', 'HEALTH', 'FINANCIAL', 'ALLOWANCE', 'LEAVE', 'WELLNESS', 'OTHER'] as const;

@Component({
  selector: 'app-core-benefits-page',
  imports: [FormsModule, EmptyStateComponent, StatusIndicatorComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section [class.sr-page]="!embedded()">
      @if (!embedded()) {
        <header class="sr-page-header">
          <div class="sr-page-heading">
            <div class="sr-title-row">
              <h1 class="sr-page-title">{{ isThai() ? 'สวัสดิการของฉัน' : 'My Company Benefits' }}</h1>
              <span class="sr-title-count tabular-nums">{{ filteredItems().length }}</span>
            </div>
            <p class="sr-page-subtitle">
              {{
                isThai()
                  ? 'รายการสวัสดิการและสิทธิประโยชน์ที่บริษัทมอบให้พนักงานทั้งหมด'
                  : 'View all active benefits and perks provided by the company'
              }}
            </p>
          </div>
        </header>
      }

      <div class="bn-split-layout">
        <nav class="bn-sidebar" [attr.aria-label]="isThai() ? 'หมวดสวัสดิการ' : 'Benefit categories'">
          <div class="bn-sidebar__label">{{ isThai() ? 'หมวดสวัสดิการ' : 'Categories' }}</div>
          @for (tab of categoryTabs(); track tab.id) {
            <button
              type="button"
              class="bn-sidebar__item"
              [class.is-active]="selectedCategory() === tab.id"
              (click)="selectedCategory.set(tab.id)"
            >
              <span>{{ tab.label }}</span>
              <span class="bn-sidebar__count">{{ tab.count ?? 0 }}</span>
            </button>
          }
        </nav>

        <div class="bn-content">
          <div class="bn-content__toolbar">
            <span class="bn-cat-label tabular-nums">
              {{ filteredItems().length }} {{ isThai() ? 'รายการ' : 'benefits' }}
            </span>
            <input
              type="search"
              class="sr-field-input"
              style="width: 240px; min-height: 34px; padding: 6px 12px; font-size: 0.8125rem;"
              [placeholder]="isThai() ? 'ค้นหาสวัสดิการ...' : 'Search benefits...'"
              [ngModel]="searchQuery()"
              (ngModelChange)="searchQuery.set($event)"
            />
          </div>

          <div class="bn-content__body">
      @if (errorMessage()) {
        <div class="sr-error-banner" role="alert">
          <app-status-indicator
            tone="danger"
            [label]="isThai() ? 'ไม่สามารถโหลดข้อมูลสวัสดิการได้' : 'Failed to load benefits'"
          />
          <p class="sr-error-banner__detail">{{ errorMessage() }}</p>
          <div>
            <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="load()">
              {{ isThai() ? 'ลองใหม่อีกครั้ง' : 'Retry' }}
            </button>
          </div>
        </div>
      } @else if (loading()) {
        <div class="bn-grid">
          <div class="skeleton-block" style="height: 196px; border-radius: 12px;"></div>
          <div class="skeleton-block" style="height: 196px; border-radius: 12px;"></div>
          <div class="skeleton-block" style="height: 196px; border-radius: 12px;"></div>
        </div>
      } @else if (filteredItems().length === 0) {
        <div style="padding: 32px 16px;">
          <app-empty-state
            [title]="isThai() ? 'ยังไม่มีรายการสวัสดิการในหมวดนี้' : 'No benefits available in this category'"
            [description]="
              isThai()
                ? 'เมื่อฝ่ายบุคคลเปิดใช้งานสวัสดิการแล้ว รายการจะแสดงที่นี่'
                : 'Active benefits configured by HR will appear here.'
            "
          />
        </div>
      } @else {
        <div class="bn-grid">
          @for (item of filteredItems(); track item.id) {
            <article class="bn-card">
              <div class="bn-card-top">
                <div class="bn-icon-box" aria-hidden="true">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
                    @switch (item.category) {
                      @case ('HEALTH') {
                        <path d="M12 21s-7-4.5-9-9a5.5 5.5 0 0 1 9-6 5.5 5.5 0 0 1 9 6c-2 4.5-9 9-9 9Z" />
                      }
                      @case ('FINANCIAL') {
                        <rect x="3" y="6" width="18" height="12" rx="2" />
                        <circle cx="12" cy="12" r="2.5" />
                      }
                      @case ('LEAVE') {
                        <rect x="3" y="4" width="18" height="18" rx="2" />
                        <path d="M16 2v4M8 2v4M3 10h18" />
                      }
                      @case ('ALLOWANCE') {
                        <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
                      }
                      @case ('WELLNESS') {
                        <path d="M12 3l2.6 5.3L20 9l-4 3.9.9 5.6L12 16l-4.9 2.5.9-5.6L4 9l5.4-.7L12 3Z" />
                      }
                      @default {
                        <rect x="4" y="4" width="16" height="16" rx="3" />
                        <path d="M9 12h6M12 9v6" />
                      }
                    }
                  </svg>
                </div>
                <app-status-indicator tone="success" [label]="categoryLabel(item.category)" />
              </div>

              <div>
                <h2 class="bn-title">{{ item.title }}</h2>
                @if (item.amountText) {
                  <div class="bn-amount tabular-nums" style="margin-top: 6px;">{{ item.amountText }}</div>
                }
              </div>

              @if (item.description) {
                <p class="bn-desc">{{ item.description }}</p>
              }

              <div class="bn-meta-row">
                <span>{{ isThai() ? 'สิทธิ์:' : 'Eligibility:' }} {{ item.eligibilityText || (isThai() ? 'พนักงานทุกคน' : 'All employees') }}</span>
                <span class="sr-mono-id">{{ item.benefitCode }}</span>
              </div>
            </article>
          }
        </div>
        }
          </div>
        </div>
      </div>
    </section>
  `,
})
export class CoreBenefitsPageComponent implements OnInit {
  readonly embedded = input(false);
  private readonly coreApi = inject(CoreApi);
  private readonly language = inject(LanguageService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly isThai = computed(() => this.language.language() === 'th');
  protected readonly categories = CATEGORIES;
  protected readonly items = signal<HrmBenefitItemDto[]>([]);
  protected readonly loading = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly selectedCategory = signal<string>('ALL');
  protected readonly searchQuery = signal('');

  protected readonly categoryTabs = computed<UnderlineTabItem[]>(() =>
    this.categories.map((cat) => ({
      id: cat,
      label: this.categoryLabel(cat),
      count:
        cat === 'ALL'
          ? this.items().length
          : this.items().filter((i) => i.category === cat).length,
    })),
  );

  protected readonly filteredItems = computed(() => {
    const cat = this.selectedCategory();
    const q = this.searchQuery().trim().toLowerCase();
    return this.items().filter((item) => {
      if (cat !== 'ALL' && item.category !== cat) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.amountText.toLowerCase().includes(q) ||
        item.eligibilityText.toLowerCase().includes(q)
      );
    });
  });

  ngOnInit(): void {
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.errorMessage.set(null);
    this.coreApi
      .getBenefits()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (rows) => {
          this.items.set(rows);
          this.loading.set(false);
        },
        error: (err) => {
          this.errorMessage.set(
            err?.error?.detail ?? err?.error?.title ?? (this.isThai() ? 'โหลดข้อมูลไม่สำเร็จ' : 'Failed to load benefits'),
          );
          this.loading.set(false);
        },
      });
  }

  protected categoryLabel(cat: string): string {
    switch (cat) {
      case 'ALL':
        return this.isThai() ? 'ทั้งหมด' : 'All';
      case 'HEALTH':
        return this.isThai() ? 'สุขภาพ & ประกัน' : 'Health';
      case 'FINANCIAL':
        return this.isThai() ? 'การเงิน & PVD' : 'Financial';
      case 'ALLOWANCE':
        return this.isThai() ? 'เบี้ยเลี้ยง & อุปกรณ์' : 'Allowance';
      case 'LEAVE':
        return this.isThai() ? 'วันหยุดพิเศษ' : 'Special Leave';
      case 'WELLNESS':
        return this.isThai() ? 'พัฒนา & ไลฟ์สไตล์' : 'Wellness';
      default:
        return this.isThai() ? 'อื่นๆ' : 'Other';
    }
  }
}
