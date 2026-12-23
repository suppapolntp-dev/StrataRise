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
import { ComboOption, SelectDropdownComponent } from '../../../component/select-dropdown/select-dropdown.component';
import { StatusIndicatorComponent } from '../../../component/status-indicator/status-indicator.component';
import { UnderlineTabItem, UnderlineTabsComponent } from '../../../component/underline-tabs/underline-tabs.component';
import { LanguageService } from '../../../core/i18n/language.service';
import { formatDateShort, initialsOf, statusLabelTh, statusToneOf } from '../../../core/utils/core-format';
import { DirectoryEmployeeDto } from '../../../types/core/core.types';
import { CoreOrgChartComponent } from './core-org-chart.component';

@Component({
  selector: 'app-core-directory-page',
  imports: [
    FormsModule,
    RouterLink,
    UnderlineTabsComponent,
    SelectDropdownComponent,
    StatusIndicatorComponent,
    EmptyStateComponent,
    SlideOverDrawerComponent,
    CoreOrgChartComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="sr-page">
      <header class="sr-page-header">
        <div class="sr-page-heading">
          <div class="sr-title-row">
            <h1 class="sr-page-title">{{ isThai() ? 'สมุดรายชื่อและผังองค์กร' : 'Employee Directory & Org Chart' }}</h1>
            <span class="sr-title-count">{{ employees().length }}</span>
          </div>
          <p class="sr-page-subtitle">
            {{ isThai() ? 'ค้นหาข้อมูลติดต่อเพื่อนร่วมงานและโครงสร้างสายบังคับบัญชา (ซ่อนข้อมูลเงินเดือนและ PII ลับ)' : 'Search colleagues and reporting hierarchy (salary and sensitive PII masked)' }}
          </p>
        </div>
        <div class="sr-header-actions">
          <a class="sr-btn sr-btn--secondary sr-btn--sm" routerLink="/core/goals">
            {{ isThai() ? 'เป้าหมาย KPI / OKR' : 'Goals & OKR' }}
          </a>
        </div>
      </header>

      <app-underline-tabs [tabs]="tabs()" [activeId]="activeTab()" (tabSelect)="activeTab.set($event)" />

      @if (errorMessage()) {
        <div class="sr-error-banner" role="alert">
          <app-status-indicator tone="danger" [label]="isThai() ? 'โหลดรายชื่อพนักงานไม่สำเร็จ' : 'Failed to load directory'" />
          <p class="sr-error-banner__detail">{{ errorMessage() }}</p>
          <div>
            <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="load()">
              {{ isThai() ? 'ลองใหม่อีกครั้ง' : 'Retry' }}
            </button>
          </div>
        </div>
      } @else if (activeTab() === 'directory') {
        <div class="sr-toolbar">
          <div class="sr-toolbar__left">
            <input
              type="search"
              class="sr-field-input sr-toolbar__search"
              [(ngModel)]="searchTerm"
              (ngModelChange)="load()"
              [placeholder]="isThai() ? 'ค้นหาชื่อ รหัสพนักงาน หรือตำแหน่ง...' : 'Search name, code, or role...'"
            />
            <div style="min-width: 190px;">
              <app-select-dropdown
                [options]="departmentOptions()"
                [value]="deptFilter"
                [ariaLabel]="isThai() ? 'กรองตามแผนก' : 'Filter by department'"
                (valueChange)="onDeptChange($event)"
              />
            </div>
          </div>

          <div class="sr-view-toggle" role="group" [attr.aria-label]="isThai() ? 'สลับมุมมองรายชื่อ' : 'Switch directory view'">
            <button
              type="button"
              class="sr-view-toggle-btn"
              [class.is-active]="viewMode() === 'list'"
              [attr.aria-pressed]="viewMode() === 'list'"
              (click)="viewMode.set('list')"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
                <path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" stroke-linecap="round" stroke-linejoin="round" />
              </svg>
              <span>{{ isThai() ? 'รายชื่อ' : 'List' }}</span>
            </button>
            <button
              type="button"
              class="sr-view-toggle-btn"
              [class.is-active]="viewMode() === 'cards'"
              [attr.aria-pressed]="viewMode() === 'cards'"
              (click)="viewMode.set('cards')"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
                <rect x="3" y="3" width="7" height="7" rx="1.5" />
                <rect x="14" y="3" width="7" height="7" rx="1.5" />
                <rect x="3" y="14" width="7" height="7" rx="1.5" />
                <rect x="14" y="14" width="7" height="7" rx="1.5" />
              </svg>
              <span>{{ isThai() ? 'การ์ด' : 'Cards' }}</span>
            </button>
          </div>
        </div>

        @if (isLoading() && employees().length === 0) {
          <div class="sr-panel" style="padding: 16px; display: flex; flex-direction: column; gap: 8px;">
            <div class="skeleton-block skeleton-row"></div>
            <div class="skeleton-block skeleton-row"></div>
          </div>
        } @else if (employees().length === 0) {
          <div class="sr-panel">
            <app-empty-state [title]="isThai() ? 'ไม่พบรายชื่อพนักงานที่ค้นหา' : 'No colleagues found'" />
          </div>
        } @else if (viewMode() === 'cards') {
          <div class="sr-card-grid">
            @for (emp of employees(); track emp.id) {
              <button type="button" class="sr-guide-card" (click)="selected.set(emp)">
                <div style="display: flex; align-items: center; justify-content: space-between; width: 100%; gap: 8px;">
                  <span class="sr-avatar" aria-hidden="true">{{ initials(emp.fullNameTh) }}</span>
                  <app-status-indicator [tone]="toneOf(emp.employmentStatus)" [label]="labelOf(emp.employmentStatus)" />
                </div>
                <div style="margin-top: 4px;">
                  <div style="font-size: 0.9375rem; font-weight: 600;">{{ isThai() ? emp.fullNameTh : emp.fullNameEn }}</div>
                  <div class="sr-text-muted" style="font-size: 0.8125rem;">{{ emp.positionTitle }}</div>
                  <div class="sr-text-muted" style="font-size: 0.75rem; margin-top: 2px;">{{ emp.workLocation }}</div>
                </div>
                <div style="display: flex; justify-content: space-between; width: 100%; padding-top: 8px; border-top: 1px solid var(--border-subtle); font-size: 0.75rem; color: var(--text-muted);">
                  <span class="sr-mono-id">{{ emp.employeeCode }}</span>
                  <span>{{ emp.departmentName }}</span>
                </div>
              </button>
            }
          </div>
        } @else {
          <div class="sr-panel">
            <div class="sr-entity-list">
              @for (emp of employees(); track emp.id) {
                <div class="sr-entity-row">
                  <span class="sr-avatar" aria-hidden="true">{{ initials(emp.fullNameTh) }}</span>
                  <div class="sr-entity-main">
                    <span class="sr-entity-title">{{ isThai() ? emp.fullNameTh : emp.fullNameEn }}</span>
                    <span class="sr-entity-meta">{{ emp.positionTitle }} · {{ emp.departmentName }} · {{ emp.workLocation }}</span>
                  </div>
                  <div class="sr-entity-right">
                    <span class="sr-mono-id">{{ emp.employeeCode }}</span>
                    <app-status-indicator [tone]="toneOf(emp.employmentStatus)" [label]="labelOf(emp.employmentStatus)" />
                    <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="selected.set(emp)">
                      {{ isThai() ? 'ดูข้อมูล' : 'View' }}
                    </button>
                  </div>
                </div>
              }
            </div>
          </div>
        }
      } @else {
        @if (isLoading() && employees().length === 0) {
          <div class="skeleton-block" style="height: 480px; border-radius: 12px;"></div>
        } @else {
          <app-core-org-chart
            [organizationName]="isThai() ? 'StrataRise · โครงสร้างองค์กร' : 'StrataRise Org Chart'"
            [employees]="employees()"
            [isThai]="isThai()"
            (selectEmployee)="selected.set($event)"
          />
        }
      }

      <app-slide-over-drawer
        [open]="selected() !== null"
        [title]="selected() ? (isThai() ? selected()!.fullNameTh : selected()!.fullNameEn) : ''"
        [subtitle]="selected()?.positionTitle ?? null"
        (close)="selected.set(null)"
      >
        @if (selected(); as e) {
          <dl class="sr-desc-grid">
            <div class="sr-desc-item">
              <dt>{{ isThai() ? 'รหัสพนักงาน' : 'Employee code' }}</dt>
              <dd class="sr-mono-id">{{ e.employeeCode }}</dd>
            </div>
            <div class="sr-desc-item">
              <dt>{{ isThai() ? 'สถานะ' : 'Status' }}</dt>
              <dd><app-status-indicator [tone]="toneOf(e.employmentStatus)" [label]="labelOf(e.employmentStatus)" /></dd>
            </div>
            <div class="sr-desc-item">
              <dt>{{ isThai() ? 'แผนก' : 'Department' }}</dt>
              <dd>{{ e.departmentName }}</dd>
            </div>
            <div class="sr-desc-item">
              <dt>{{ isThai() ? 'สถานที่ทำงาน' : 'Location' }}</dt>
              <dd>{{ e.workLocation }}</dd>
            </div>
            <div class="sr-desc-item">
              <dt>{{ isThai() ? 'อีเมล' : 'Email' }}</dt>
              <dd>{{ e.email }}</dd>
            </div>
            <div class="sr-desc-item">
              <dt>{{ isThai() ? 'โทรศัพท์' : 'Phone' }}</dt>
              <dd class="tabular-nums">{{ e.phone }}</dd>
            </div>
            <div class="sr-desc-item">
              <dt>{{ isThai() ? 'วันที่เริ่มงาน' : 'Joined date' }}</dt>
              <dd class="tabular-nums">{{ fmtDate(e.joinedDate) }}</dd>
            </div>
          </dl>
        }
      </app-slide-over-drawer>
    </section>
  `,
})
export class CoreDirectoryPageComponent implements OnInit {
  private readonly coreApi = inject(CoreApi);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly languageService = inject(LanguageService);

  protected readonly isThai = computed(() => this.languageService.language() === 'th');
  protected readonly activeTab = signal('directory');
  protected readonly viewMode = signal<'list' | 'cards'>('list');
  protected readonly employees = signal<DirectoryEmployeeDto[]>([]);
  protected readonly allDepts = signal<string[]>([]);
  protected readonly selected = signal<DirectoryEmployeeDto | null>(null);
  protected readonly isLoading = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected searchTerm = '';
  protected deptFilter = 'ALL';

  protected readonly departments = computed(() => this.allDepts());
  protected readonly departmentOptions = computed<ComboOption[]>(() => [
    { value: 'ALL', label: this.isThai() ? 'ทุกแผนก' : 'All departments' },
    ...this.allDepts().map((dept) => ({ value: dept, label: dept })),
  ]);

  protected readonly tabs = computed<UnderlineTabItem[]>(() => [
    { id: 'directory', label: this.isThai() ? 'ทำเนียบพนักงาน' : 'Directory', count: this.employees().length },
    { id: 'org', label: this.isThai() ? 'ผังองค์กร' : 'Org Chart' },
  ]);

  protected readonly initials = initialsOf;
  protected readonly fmtDate = formatDateShort;
  protected readonly toneOf = statusToneOf;
  protected readonly labelOf = statusLabelTh;

  ngOnInit(): void {
    this.load();
  }

  protected onDeptChange(dept: string): void {
    this.deptFilter = dept;
    this.load();
  }

  protected load(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);
    this.coreApi.getDirectory(this.searchTerm.trim() || undefined, this.deptFilter)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (rows) => {
          this.employees.set(rows);
          if (this.allDepts().length === 0) {
            this.allDepts.set([...new Set(rows.map((r) => r.departmentName))].sort());
          }
          this.isLoading.set(false);
        },
        error: (err) => {
          this.errorMessage.set(err?.error?.detail ?? err?.error?.title ?? 'Failed to load directory');
          this.isLoading.set(false);
        },
      });
  }
}
