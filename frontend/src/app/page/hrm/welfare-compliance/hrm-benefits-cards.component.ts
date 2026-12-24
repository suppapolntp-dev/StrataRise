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
import { HrmApi } from '../../../api/hrm.api';
import { ConfirmDialogComponent } from '../../../component/confirm-dialog/confirm-dialog.component';
import { SlideOverDrawerComponent } from '../../../component/drawer/slide-over-drawer.component';
import { EmptyStateComponent } from '../../../component/empty-state/empty-state.component';
import { ComboOption, SelectDropdownComponent } from '../../../component/select-dropdown/select-dropdown.component';
import { StatusIndicatorComponent } from '../../../component/status-indicator/status-indicator.component';
import {
  UnderlineTabItem,
} from '../../../component/underline-tabs/underline-tabs.component';
import { LanguageService } from '../../../core/i18n/language.service';
import { HrmBenefitItemDto } from '../../../types/hrm/hrm.types';

const CATEGORIES = ['ALL', 'HEALTH', 'FINANCIAL', 'ALLOWANCE', 'LEAVE', 'WELLNESS', 'OTHER'] as const;

@Component({
  selector: 'app-hrm-benefits-cards',
  imports: [
    FormsModule,
    EmptyStateComponent,
    StatusIndicatorComponent,
    SelectDropdownComponent,
    SlideOverDrawerComponent,
    ConfirmDialogComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="bn-layout">
      <nav class="bn-sidebar" [attr.aria-label]="isThai() ? 'หมวดหมู่สวัสดิการ' : 'Benefit categories'">
        @for (tab of categoryTabs(); track tab.id) {
          <button
            type="button"
            class="bn-sidebar-item"
            [class.is-active]="selectedCategory() === tab.id"
            (click)="selectedCategory.set(tab.id)"
          >
            <span>{{ tab.label }}</span>
            <span class="bn-sidebar-count">{{ tab.count ?? 0 }}</span>
          </button>
        }
      </nav>

      <div class="bn-content">
        <div class="sr-table-panel">
          <div class="sr-table-toolbar">
            <input
              type="search"
              class="sr-field-input"
              style="min-width: 220px; max-width: 340px;"
              [placeholder]="isThai() ? 'ค้นหาชื่อหรือรหัส...' : 'Search benefit...'"
              [ngModel]="searchQuery()"
              (ngModelChange)="searchQuery.set($event)"
            />
            <div class="sr-toolbar__right">
              <span class="bn-cat-label tabular-nums">
                {{ filteredItems().length }} {{ isThai() ? 'รายการ' : 'benefits' }}
              </span>
              <button type="button" class="sr-btn sr-btn--primary sr-btn--sm" (click)="openCreate()">
                + {{ isThai() ? 'เพิ่มสวัสดิการ' : 'Add Benefit' }}
              </button>
            </div>
          </div>
        </div>

      @if (errorMessage()) {
        <div class="sr-error-banner" role="alert">
          <app-status-indicator tone="danger" [label]="isThai() ? 'โหลดรายการสวัสดิการไม่สำเร็จ' : 'Failed to load benefits'" />
          <p class="sr-error-banner__detail">{{ errorMessage() }}</p>
          <div>
            <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="load()">
              {{ isThai() ? 'ลองใหม่' : 'Retry' }}
            </button>
          </div>
        </div>
      } @else if (loading()) {
        <div class="bn-grid">
          <div class="skeleton-block" style="height: 210px; border-radius: 12px;"></div>
          <div class="skeleton-block" style="height: 210px; border-radius: 12px;"></div>
          <div class="skeleton-block" style="height: 210px; border-radius: 12px;"></div>
        </div>
      } @else if (filteredItems().length === 0) {
        <div class="sr-panel" style="padding: 32px;">
          <app-empty-state
            [title]="isThai() ? 'ยังไม่มีรายการสวัสดิการบริษัท' : 'No company benefits configured'"
            [description]="
              isThai()
                ? 'เพิ่มรายการสวัสดิการเพื่อให้พนักงานมองเห็นในหน้าสวัสดิการของ Core Portal'
                : 'Add benefits so employees can see them in Core Portal.'
            "
            [actionLabel]="isThai() ? 'เพิ่มสวัสดิการแรก' : 'Add First Benefit'"
            (action)="openCreate()"
          />
        </div>
      } @else {
        <div class="bn-grid">
          @for (item of filteredItems(); track item.id) {
            <article class="bn-card" [class.is-inactive]="!item.isActive">
              <div class="bn-card-top">
                <span class="bn-cat-label">{{ categoryLabel(item.category) }} · <span class="sr-mono-id">{{ item.benefitCode }}</span></span>
                <app-status-indicator
                  [tone]="item.isActive ? 'success' : 'neutral'"
                  [label]="item.isActive ? (isThai() ? 'เปิดใช้งาน' : 'Active') : (isThai() ? 'ซ่อนอยู่' : 'Hidden')"
                />
              </div>

              <div>
                <h3 class="bn-title">{{ item.title }}</h3>
                @if (item.amountText) {
                  <div class="bn-amount tabular-nums" style="margin-top: 6px;">{{ item.amountText }}</div>
                }
              </div>

              @if (item.description) {
                <p class="bn-desc">{{ item.description }}</p>
              }

              <div class="bn-meta-row">
                <span>{{ isThai() ? 'สิทธิ์:' : 'Eligibility:' }} {{ item.eligibilityText || '-' }}</span>
              </div>

              <div class="bn-actions">
                <button type="button" class="sr-link-btn" (click)="toggleActive(item)">
                  {{ item.isActive ? (isThai() ? 'ปิดแสดงผล' : 'Hide') : (isThai() ? 'เปิดแสดงผล' : 'Show') }}
                </button>
                <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="openEdit(item)">
                  {{ isThai() ? 'แก้ไข' : 'Edit' }}
                </button>
                <button type="button" class="sr-link-btn" style="color: var(--status-danger);" (click)="deleteTarget.set(item)">
                  {{ isThai() ? 'ลบ' : 'Delete' }}
                </button>
              </div>
            </article>
          }
        </div>
      }
      </div>

      <app-slide-over-drawer
        [open]="drawerOpen()"
        [title]="editingId() ? (isThai() ? 'แก้ไขสวัสดิการ' : 'Edit Benefit') : (isThai() ? 'เพิ่มสวัสดิการบริษัท' : 'Add Company Benefit')"
        [subtitle]="isThai() ? 'รายการที่เปิดใช้งานจะไปแสดงเป็นการ์ดในหน้าสวัสดิการของ Core ทันที' : 'Active items appear as cards in Core Portal'"
        (close)="drawerOpen.set(false)"
      >
        <form class="sr-form-stack" (ngSubmit)="save()">
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px;">
            <div>
              <label class="sr-field-label">{{ isThai() ? 'รหัสสวัสดิการ' : 'Benefit code' }}</label>
              <input class="sr-field-input" [(ngModel)]="form.benefitCode" name="benefitCode" [disabled]="!!editingId()" placeholder="BEN-HEALTH" />
            </div>
            <div>
              <label class="sr-field-label">{{ isThai() ? 'หมวดหมู่' : 'Category' }}</label>
              <app-select-dropdown
                [options]="categoryOptions()"
                [value]="form.category"
                (valueChange)="form.category = $event"
                ariaLabel="Category"
              />
            </div>
          </div>
          <div>
            <label class="sr-field-label">{{ isThai() ? 'ชื่อสวัสดิการ' : 'Title' }}</label>
            <input class="sr-field-input" [(ngModel)]="form.title" name="title" required [placeholder]="isThai() ? 'เช่น ประกันสุขภาพกลุ่ม OPD/IPD' : 'e.g. Group Health Insurance'" />
          </div>
          <div>
            <label class="sr-field-label">{{ isThai() ? 'มูลค่า / วงเงินที่ได้รับ' : 'Amount / Value' }}</label>
            <input class="sr-field-input" [(ngModel)]="form.amountText" name="amountText" [placeholder]="isThai() ? 'เช่น ฿15,000 / ปี หรือ IPD 500,000' : 'e.g. ฿15,000 / year'" />
          </div>
          <div>
            <label class="sr-field-label">{{ isThai() ? 'เงื่อนไขผู้มีสิทธิ์' : 'Eligibility' }}</label>
            <input class="sr-field-input" [(ngModel)]="form.eligibilityText" name="eligibilityText" [placeholder]="isThai() ? 'เช่น พนักงานประจำหลังผ่านทดลองงาน' : 'e.g. Permanent staff after probation'" />
          </div>
          <div>
            <label class="sr-field-label">{{ isThai() ? 'รายละเอียดเพิ่มเติม' : 'Description' }}</label>
            <textarea class="sr-field-textarea" [(ngModel)]="form.description" name="description" rows="3"></textarea>
          </div>
          <label style="display: inline-flex; align-items: center; gap: 8px; font-size: 0.875rem;">
            <input type="checkbox" [(ngModel)]="form.isActive" name="isActive" />
            <span>{{ isThai() ? 'เปิดแสดงผลใน Core Portal' : 'Visible in Core Portal' }}</span>
          </label>
          <div class="sr-drawer-footer">
            <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="drawerOpen.set(false)">
              {{ isThai() ? 'ยกเลิก' : 'Cancel' }}
            </button>
            <button type="submit" class="sr-btn sr-btn--primary sr-btn--sm" [disabled]="saving()">
              {{ saving() ? (isThai() ? 'กำลังบันทึก...' : 'Saving...') : (isThai() ? 'บันทึก' : 'Save') }}
            </button>
          </div>
        </form>
      </app-slide-over-drawer>

      <app-confirm-dialog
        [isOpen]="deleteTarget() !== null"
        [title]="isThai() ? 'ยืนยันการลบสวัสดิการ' : 'Delete benefit?'"
        [message]="deleteTarget()?.title ?? ''"
        [confirmLabel]="isThai() ? 'ลบรายการ' : 'Delete'"
        [cancelLabel]="isThai() ? 'ยกเลิก' : 'Cancel'"
        tone="danger"
        [isSubmitting]="saving()"
        (confirmed)="confirmDelete()"
        (cancelled)="deleteTarget.set(null)"
      />
    </div>
  `,
})
export class HrmBenefitsCardsComponent implements OnInit {
  private readonly hrmApi = inject(HrmApi);
  private readonly language = inject(LanguageService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly isThai = computed(() => this.language.language() === 'th');

  protected readonly categoryOptions = computed<ComboOption[]>(() =>
    ['HEALTH', 'FINANCIAL', 'ALLOWANCE', 'LEAVE', 'WELLNESS', 'OTHER'].map((c) => ({
      value: c,
      label: this.categoryLabel(c),
    })),
  );
  protected readonly categories = CATEGORIES;
  protected readonly items = signal<HrmBenefitItemDto[]>([]);
  protected readonly loading = signal(false);
  protected readonly saving = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly selectedCategory = signal('ALL');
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

  protected readonly drawerOpen = signal(false);
  protected readonly editingId = signal<string | null>(null);
  protected readonly deleteTarget = signal<HrmBenefitItemDto | null>(null);

  protected form = {
    benefitCode: '',
    title: '',
    category: 'HEALTH',
    amountText: '',
    eligibilityText: '',
    description: '',
    isActive: true,
  };

  protected readonly filteredItems = computed(() => {
    const cat = this.selectedCategory();
    const q = this.searchQuery().trim().toLowerCase();
    return this.items().filter((item) => {
      if (cat !== 'ALL' && item.category !== cat) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.benefitCode.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q)
      );
    });
  });

  ngOnInit(): void {
    this.load();
  }

  openCreate(): void {
    this.editingId.set(null);
    this.form = {
      benefitCode: '',
      title: '',
      category: 'HEALTH',
      amountText: '',
      eligibilityText: '',
      description: '',
      isActive: true,
    };
    this.drawerOpen.set(true);
  }

  protected openEdit(item: HrmBenefitItemDto): void {
    this.editingId.set(item.id);
    this.form = {
      benefitCode: item.benefitCode,
      title: item.title,
      category: item.category,
      amountText: item.amountText,
      eligibilityText: item.eligibilityText,
      description: item.description,
      isActive: item.isActive,
    };
    this.drawerOpen.set(true);
  }

  protected load(): void {
    this.loading.set(true);
    this.errorMessage.set(null);
    this.hrmApi
      .getBenefits()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (rows) => {
          this.items.set(rows);
          this.loading.set(false);
        },
        error: (err) => {
          this.errorMessage.set(
            err?.error?.detail ?? err?.error?.title ?? (this.isThai() ? 'โหลดไม่สำเร็จ' : 'Failed to load'),
          );
          this.loading.set(false);
        },
      });
  }

  protected save(): void {
    if (!this.form.title.trim()) return;
    this.saving.set(true);
    const id = this.editingId();
    const obs = id
      ? this.hrmApi.updateBenefit(id, {
          title: this.form.title.trim(),
          category: this.form.category,
          amountText: this.form.amountText.trim(),
          eligibilityText: this.form.eligibilityText.trim(),
          description: this.form.description.trim(),
          isActive: this.form.isActive,
        })
      : this.hrmApi.createBenefit({
          benefitCode: this.form.benefitCode.trim(),
          title: this.form.title.trim(),
          category: this.form.category,
          amountText: this.form.amountText.trim(),
          eligibilityText: this.form.eligibilityText.trim(),
          description: this.form.description.trim(),
          isActive: this.form.isActive,
        });

    obs.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.saving.set(false);
        this.drawerOpen.set(false);
        this.load();
      },
      error: (err) => {
        this.saving.set(false);
        this.errorMessage.set(err?.error?.detail ?? 'Save failed');
      },
    });
  }

  protected toggleActive(item: HrmBenefitItemDto): void {
    this.hrmApi
      .updateBenefit(item.id, {
        title: item.title,
        category: item.category,
        amountText: item.amountText,
        eligibilityText: item.eligibilityText,
        description: item.description,
        isActive: !item.isActive,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => this.load(),
        error: (err) => this.errorMessage.set(err?.error?.detail ?? 'Update failed'),
      });
  }

  protected confirmDelete(): void {
    const target = this.deleteTarget();
    if (!target) return;
    this.saving.set(true);
    this.hrmApi
      .deleteBenefit(target.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.saving.set(false);
          this.deleteTarget.set(null);
          this.load();
        },
        error: (err) => {
          this.saving.set(false);
          this.deleteTarget.set(null);
          this.errorMessage.set(err?.error?.detail ?? 'Delete failed');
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
