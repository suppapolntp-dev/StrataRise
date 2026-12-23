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
import { AttachmentPanelComponent } from '../../../component/attachment-panel/attachment-panel.component';
import { SlideOverDrawerComponent } from '../../../component/drawer/slide-over-drawer.component';
import { EmptyStateComponent } from '../../../component/empty-state/empty-state.component';
import { ComboOption, SelectDropdownComponent } from '../../../component/select-dropdown/select-dropdown.component';
import { StatusIndicatorComponent } from '../../../component/status-indicator/status-indicator.component';
import { UnderlineTabItem, UnderlineTabsComponent } from '../../../component/underline-tabs/underline-tabs.component';
import { AuthSessionStore } from '../../../core/auth/auth-session.store';
import { LanguageService } from '../../../core/i18n/language.service';
import { formatDateShort, statusLabelTh, statusToneOf } from '../../../core/utils/core-format';
import { ServiceRequestDto, ServiceResourceItemDto } from '../../../types/core/core.types';

@Component({
  selector: 'app-core-requests-page',
  imports: [
    FormsModule,
    RouterLink,
    UnderlineTabsComponent,
    SelectDropdownComponent,
    StatusIndicatorComponent,
    EmptyStateComponent,
    SlideOverDrawerComponent,
    AttachmentPanelComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="sr-page">
      <header class="sr-page-header">
        <div class="sr-page-heading">
          <div class="sr-title-row">
            <h1 class="sr-page-title">{{ isThai() ? 'ศูนย์คำร้องภายในองค์กร' : 'Internal Service Portal' }}</h1>
            <span class="sr-title-count">{{ filteredItems().length }}</span>
          </div>
          <p class="sr-page-subtitle">
            {{ isThai() ? 'ค้นหา แจ้งซ่อม จองห้องประชุม รถบริษัท และยืมอุปกรณ์ได้ครบในหน้าเดียว' : 'Search, report issues, book rooms or vehicles, and borrow equipment in one view' }}
          </p>
        </div>
        <div class="sr-header-actions">
          @if (canManageCatalog()) {
            <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="openCatalogDrawer()">
              {{ isThai() ? 'จัดการรายการยืม/จอง' : 'Manage Catalog' }}
            </button>
          }
          <a class="sr-btn sr-btn--secondary sr-btn--sm" routerLink="/core/knowledge">
            {{ isThai() ? 'คลังคู่มือ SOP' : 'SOP Wiki' }}
          </a>
          <button type="button" class="sr-btn sr-btn--primary sr-btn--sm" (click)="openNew(defaultNewCategory())">
            {{ isThai() ? 'สร้างคำร้องใหม่' : 'New Request' }}
          </button>
        </div>
      </header>

      <!-- Spotlight Inline Search Bar (searches BOTH requests & borrowable catalog) -->
      <div class="req-search-shell">
        <svg class="req-search-icon" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
          <circle cx="11" cy="11" r="7" />
          <path d="M20 20l-3.5-3.5" stroke-linecap="round" />
        </svg>
        <input
          type="search"
          class="req-search-input"
          [value]="searchTerm()"
          (input)="searchTerm.set($any($event.target).value)"
          [placeholder]="isThai() ? 'ค้นหาคำร้องหรือของที่เปิดให้ยืม/จอง... เช่น TV, MacBook, ห้องประชุม, รถตู้' : 'Search requests or catalog items... e.g. TV, MacBook, Room, Van'"
          [attr.aria-label]="isThai() ? 'ค้นหาคำร้องและคลังอุปกรณ์' : 'Search requests and catalog'"
        />
      </div>

      <app-underline-tabs [tabs]="tabs()" [activeId]="activeTab()" (tabSelect)="onTab($event)" />

      @if (errorMessage()) {
        <div class="sr-error-banner" role="alert">
          <app-status-indicator tone="danger" [label]="isThai() ? 'โหลดข้อมูลไม่สำเร็จ' : 'Failed to load data'" />
          <p class="sr-error-banner__detail">{{ errorMessage() }}</p>
          <div>
            <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="load(); loadResources()">
              {{ isThai() ? 'ลองใหม่อีกครั้ง' : 'Retry' }}
            </button>
          </div>
        </div>
      } @else {
        <!-- Asymmetric Linear Split-View: Requests List (Left) + Live Borrow/Book Catalog (Right) -->
        <div class="req-split-grid">
          <article class="sr-panel">
            <div class="sr-panel__header">
              <div>
                <h2 class="sr-panel__title">{{ isThai() ? 'คำร้องของฉัน' : 'My Requests' }}</h2>
                <p class="sr-panel__subtitle">{{ isThai() ? 'กดที่รายการเพื่อดูรายละเอียดและหมายเหตุ' : 'Select an item to inspect details' }}</p>
              </div>
              <span class="sr-title-count">{{ filteredItems().length }}</span>
            </div>

            @if (isLoading() && items().length === 0) {
              <div style="padding: 16px; display: flex; flex-direction: column; gap: 8px;">
                <div class="skeleton-block skeleton-row"></div>
                <div class="skeleton-block skeleton-row"></div>
                <div class="skeleton-block skeleton-row"></div>
              </div>
            } @else if (filteredItems().length === 0) {
              <app-empty-state
                [title]="searchTerm().trim() ? (isThai() ? 'ไม่พบคำร้องที่ค้นหา' : 'No matching requests') : (isThai() ? 'ยังไม่มีคำร้องในหมวดนี้' : 'No requests in this category')"
                [description]="isThai() ? 'เลือกของจากคลังด้านขวาเพื่อขอยืม/จอง หรือกดสร้างคำร้องใหม่ได้เลย' : 'Pick an item from the catalog rail or create a new request.'"
                [actionLabel]="isThai() ? 'สร้างคำร้องใหม่' : 'New Request'"
                (action)="openNew(defaultNewCategory())"
              />
            } @else {
              <div>
                @for (row of filteredItems(); track row.id) {
                  <button type="button" class="req-issue-row" (click)="selectedRequest.set(row)">
                    <div class="req-issue-main">
                      <div class="req-issue-top">
                        <span class="sr-mono-id">{{ row.requestNumber }}</span>
                        <span class="req-issue-title">{{ row.title }}</span>
                      </div>
                      <span class="req-issue-desc">{{ row.description }}</span>
                    </div>
                    <div class="req-issue-meta">
                      <span class="tabular-nums">{{ fmtDate(row.neededDate) }}</span>
                      <app-status-indicator [tone]="toneOf(row.status)" [label]="labelOf(row.status)" />
                    </div>
                  </button>
                }
              </div>
            }
          </article>

          <article class="sr-panel">
            <div class="sr-panel__header">
              <div>
                <h2 class="sr-panel__title">{{ isThai() ? 'คลังยืม/จองพร้อมใช้' : 'Available to Borrow & Book' }}</h2>
                <p class="sr-panel__subtitle">{{ isThai() ? 'กดปุ่มยืม/จองเพื่อกรอกคำร้องทันที' : 'One-click pre-filled request' }}</p>
              </div>
              @if (canManageCatalog()) {
                <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="openCatalogDrawer()">
                  + {{ isThai() ? 'เพิ่มของ' : 'Add' }}
                </button>
              }
            </div>

            @if (filteredCatalog().length === 0) {
              <app-empty-state
                [title]="isThai() ? 'ไม่พบรายการในคลัง' : 'No matching items'"
                [description]="canManageCatalog() ? (isThai() ? 'กดเพิ่มของเพื่อใส่ TV โน้ตบุ๊ก หรือห้องประชุมใหม่ได้เลย' : 'Click Add to publish new borrowable items.') : null"
              />
            } @else {
              <div>
                @for (res of filteredCatalog(); track res.id) {
                  <div class="req-catalog-row">
                    <span class="req-cat-icon" aria-hidden="true">
                      @switch (res.category) {
                        @case ('IT') {
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7">
                            <rect x="3" y="4" width="18" height="12" rx="2" />
                            <path d="M2 20h20" stroke-linecap="round" />
                          </svg>
                        }
                        @case ('ROOM') {
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7">
                            <rect x="4" y="3" width="16" height="18" rx="2" />
                            <path d="M14 12h.01" stroke-linecap="round" stroke-width="2.5" />
                          </svg>
                        }
                        @case ('VEHICLE') {
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7">
                            <path d="M5 17h14M5 17a2 2 0 0 1-2-2v-3l2-5h14l2 5v3a2 2 0 0 1-2 2M7 17v2M17 17v2" stroke-linecap="round" stroke-linejoin="round" />
                          </svg>
                        }
                        @default {
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7">
                            <rect x="4" y="3" width="16" height="18" rx="2" />
                            <path d="M9 8h6M9 12h6M9 16h3" stroke-linecap="round" />
                          </svg>
                        }
                      }
                    </span>
                    <div class="req-catalog-copy">
                      <span class="req-catalog-name">{{ res.name }}</span>
                      <span class="req-catalog-meta">
                        <span class="sr-mono-id">{{ res.code }}</span> · {{ isThai() ? 'จำนวน' : 'Qty' }} <span class="tabular-nums">{{ res.quantityTotal }}</span>
                      </span>
                    </div>
                    <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="borrowResource(res)">
                      {{ isThai() ? 'ยืม/จอง' : 'Request' }}
                    </button>
                  </div>
                }
              </div>
            }
          </article>
        </div>
      }

      <!-- Request Detail Drawer -->
      <app-slide-over-drawer
        [open]="selectedRequest() !== null"
        [title]="selectedRequest()?.title ?? ''"
        [subtitle]="selectedRequest()?.requestNumber ?? null"
        (close)="selectedRequest.set(null)"
      >
        @if (selectedRequest(); as req) {
          <div class="sr-form-stack">
            <dl class="sr-desc-grid">
              <div class="sr-desc-item">
                <dt>{{ isThai() ? 'หมวดหมู่' : 'Category' }}</dt>
                <dd>{{ categoryLabel(req.category) }}</dd>
              </div>
              <div class="sr-desc-item">
                <dt>{{ isThai() ? 'ความสำคัญ' : 'Priority' }}</dt>
                <dd class="sr-mono-id">{{ req.priority }}</dd>
              </div>
              <div class="sr-desc-item">
                <dt>{{ isThai() ? 'วันที่ต้องการใช้' : 'Needed date' }}</dt>
                <dd class="tabular-nums">{{ fmtDate(req.neededDate) }}</dd>
              </div>
              <div class="sr-desc-item">
                <dt>{{ isThai() ? 'สถานะ' : 'Status' }}</dt>
                <dd><app-status-indicator [tone]="toneOf(req.status)" [label]="labelOf(req.status)" /></dd>
              </div>
            </dl>

            <div class="sr-panel">
              <div class="sr-panel__body">
                <div class="sr-kpi-card__label" style="margin-bottom: 6px;">{{ isThai() ? 'รายละเอียดคำร้อง' : 'Details' }}</div>
                <p style="margin: 0; font-size: 0.875rem; line-height: 1.6; color: var(--text-secondary);">
                  {{ req.description }}
                </p>
              </div>
            </div>

            @if (req.reviewComment) {
              <div class="sr-panel">
                <div class="sr-panel__body">
                  <div class="sr-kpi-card__label" style="margin-bottom: 6px;">{{ isThai() ? 'หมายเหตุจากผู้อนุมัติ' : 'Reviewer comment' }}</div>
                  <p style="margin: 0; font-size: 0.875rem; line-height: 1.6; color: var(--text-primary);">
                    {{ req.reviewComment }}
                  </p>
                </div>
              </div>
            }

            <div class="sr-panel">
              <div class="sr-panel__header">
                <div>
                  <h3 class="sr-panel__title">{{ isThai() ? 'เอกสารรับรองการยืม / ใช้งาน / คืน' : 'Borrow & Usage Evidence' }}</h3>
                  <p class="sr-panel__subtitle">{{ isThai() ? 'แนบไฟล์ใบยืม รูปสภาพของ หรือใบรับรองการใช้งานจริง' : 'Attach signed borrow forms, usage certs, or return proof' }}</p>
                </div>
              </div>
              <div class="sr-panel__body">
                <app-attachment-panel
                  entityType="SERVICE_REQUEST"
                  [entityId]="req.id"
                  defaultKind="BORROW_FORM" />
              </div>
            </div>
          </div>
        }
      </app-slide-over-drawer>

      <!-- New Request Drawer -->
      <app-slide-over-drawer
        [open]="drawerOpen()"
        [title]="isThai() ? 'สร้างคำร้องภายในใหม่' : 'New Service Request'"
        (close)="drawerOpen.set(false)"
      >
        <form class="sr-form-stack" (ngSubmit)="submit()">
          <div class="sr-form-grid-2">
            <div>
              <label class="sr-field-label">{{ isThai() ? 'หมวดหมู่' : 'Category' }}</label>
              <app-select-dropdown
                [options]="categoryOptions()"
                [value]="reqCategory()"
                [ariaLabel]="isThai() ? 'เลือกหมวดหมู่' : 'Select category'"
                (valueChange)="onCategoryChange($event)"
              />
            </div>
            <div>
              <label class="sr-field-label">{{ isThai() ? 'ความสำคัญ' : 'Priority' }}</label>
              <app-select-dropdown
                [options]="priorityOptions"
                [value]="reqPriority"
                [ariaLabel]="isThai() ? 'เลือกระดับความสำคัญ' : 'Select priority'"
                (valueChange)="reqPriority = $event"
              />
            </div>
          </div>

          @if (filteredResourceOptions().length > 0) {
            <div>
              <label class="sr-field-label">{{ isThai() ? 'เลือกรายการที่เปิดให้ยืม/จอง (ไม่บังคับ)' : 'Select available item/resource (optional)' }}</label>
              <app-select-dropdown
                [options]="filteredResourceOptions()"
                [value]="selectedResourceId"
                [placeholder]="isThai() ? 'เลือกรายการจากคลัง...' : 'Choose from catalog...'"
                [ariaLabel]="isThai() ? 'เลือกรายการยืมหรือจอง' : 'Choose catalog item'"
                (valueChange)="onSelectResource($event)"
              />
            </div>
          }

          <div>
            <label class="sr-field-label">{{ isThai() ? 'หัวข้อคำร้อง' : 'Title' }}</label>
            <input
              class="sr-field-input"
              type="text"
              [(ngModel)]="reqTitle"
              name="reqTitle"
              [placeholder]="isThai() ? 'เช่น ขอยืม TV 55 นิ้ว สำหรับประชุมลูกค้า' : 'e.g. Borrow 55-inch TV for client meeting'"
              required
            />
          </div>
          <div>
            <label class="sr-field-label">{{ isThai() ? 'วันที่ต้องการใช้งาน' : 'Needed date' }}</label>
            <input class="sr-field-input" type="date" [(ngModel)]="reqNeededDate" name="reqNeededDate" />
          </div>
          <div>
            <label class="sr-field-label">{{ isThai() ? 'รายละเอียดเพิ่มเติม' : 'Description' }}</label>
            <textarea
              class="sr-field-textarea"
              [(ngModel)]="reqDesc"
              name="reqDesc"
              [placeholder]="isThai() ? 'ระบุวัน-เวลาคืน สถานที่ใช้งาน หรือรายละเอียดเพิ่มเติม...' : 'Specify return date, location, or details...'"
              required
            ></textarea>
          </div>
          <div class="sr-drawer-footer">
            <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="drawerOpen.set(false)">
              {{ isThai() ? 'ยกเลิก' : 'Cancel' }}
            </button>
            <button type="submit" class="sr-btn sr-btn--primary sr-btn--sm" [disabled]="isSaving() || !reqTitle.trim() || !reqDesc.trim()">
              {{ isSaving() ? (isThai() ? 'กำลังบันทึก...' : 'Submitting...') : (isThai() ? 'ส่งคำร้อง' : 'Submit Request') }}
            </button>
          </div>
        </form>
      </app-slide-over-drawer>

      <!-- RBAC Resource Catalog Management Drawer -->
      <app-slide-over-drawer
        [open]="catalogOpen()"
        [title]="isThai() ? 'จัดการรายการยืม/จอง (RBAC)' : 'Manage Resource Catalog'"
        [subtitle]="isThai() ? 'เพิ่มหรือเปิด-ปิดอุปกรณ์ ห้องประชุม และยานพาหนะที่พนักงานขอใช้ได้' : 'Add or toggle items employees can borrow or book'"
        (close)="catalogOpen.set(false)"
      >
        <div class="sr-form-stack">
          <form class="sr-form-stack" (ngSubmit)="addCatalogItem()">
            <div class="sr-form-grid-2">
              <div>
                <label class="sr-field-label">{{ isThai() ? 'หมวดหมู่' : 'Category' }}</label>
                <app-select-dropdown
                  [options]="categoryOptions()"
                  [value]="catCategory"
                  [ariaLabel]="isThai() ? 'หมวดหมู่รายการ' : 'Resource category'"
                  (valueChange)="catCategory = $event"
                />
              </div>
              <div>
                <label class="sr-field-label">{{ isThai() ? 'รหัสอ้างอิง' : 'Code' }}</label>
                <input class="sr-field-input sr-mono-id" type="text" [(ngModel)]="catCode" name="catCode" placeholder="IT-TV-55" required />
              </div>
            </div>
            <div class="sr-form-grid-2">
              <div>
                <label class="sr-field-label">{{ isThai() ? 'ชื่อรายการ' : 'Name' }}</label>
                <input class="sr-field-input" type="text" [(ngModel)]="catName" name="catName" [placeholder]="isThai() ? 'เช่น ทีวี 55&quot; สำหรับประชุม/ออกบูธ' : 'e.g. 55&quot; Meeting TV'" required />
              </div>
              <div>
                <label class="sr-field-label">{{ isThai() ? 'จำนวนทั้งหมด' : 'Quantity' }}</label>
                <input class="sr-field-input tabular-nums" type="number" min="1" [(ngModel)]="catQty" name="catQty" required />
              </div>
            </div>
            <div>
              <label class="sr-field-label">{{ isThai() ? 'รายละเอียด / เงื่อนไขการยืม' : 'Notes / rules' }}</label>
              <input class="sr-field-input" type="text" [(ngModel)]="catDesc" name="catDesc" [placeholder]="isThai() ? 'เช่น พร้อมขาตั้งและสาย HDMI ยืมได้ไม่เกิน 3 วัน' : 'e.g. Includes stand and HDMI cable'" />
            </div>
            <div style="display: flex; justify-content: flex-end;">
              <button type="submit" class="sr-btn sr-btn--primary sr-btn--sm" [disabled]="isSaving() || !catCode.trim() || !catName.trim()">
                {{ isSaving() ? (isThai() ? 'กำลังเพิ่ม...' : 'Adding...') : (isThai() ? 'เพิ่มรายการ' : 'Add Item') }}
              </button>
            </div>
          </form>

          @if (catalogError()) {
            <div class="sr-error-banner" role="alert">
              <app-status-indicator tone="danger" [label]="isThai() ? 'จัดการคลังไม่สำเร็จ' : 'Catalog action failed'" />
              <p class="sr-error-banner__detail">{{ catalogError() }}</p>
            </div>
          }

          <div class="sr-panel">
            @if (catalogAll().length === 0) {
              <app-empty-state [title]="isThai() ? 'ยังไม่มีรายการในคลัง' : 'No catalog items yet'" />
            } @else {
              <div class="sr-entity-list">
                @for (res of catalogAll(); track res.id) {
                  <div class="sr-entity-row">
                    <div class="sr-entity-main">
                      <span class="sr-entity-title">{{ res.name }}</span>
                      <span class="sr-entity-meta">
                        <span class="sr-mono-id">{{ res.code }}</span> · {{ categoryLabel(res.category) }} · {{ isThai() ? 'จำนวน' : 'Qty' }} <span class="tabular-nums">{{ res.quantityTotal }}</span>
                      </span>
                    </div>
                    <div class="sr-entity-right">
                      <app-status-indicator
                        [tone]="res.isActive ? 'success' : 'neutral'"
                        [label]="res.isActive ? (isThai() ? 'เปิดใช้' : 'Active') : (isThai() ? 'ปิดใช้' : 'Disabled')"
                      />
                      <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="toggleCatalogItem(res)">
                        {{ res.isActive ? (isThai() ? 'ปิด' : 'Disable') : (isThai() ? 'เปิด' : 'Enable') }}
                      </button>
                    </div>
                  </div>
                }
              </div>
            }
          </div>
        </div>
      </app-slide-over-drawer>

      @if (toastMessage()) {
        <div class="sr-toast-bar" role="status">{{ toastMessage() }}</div>
      }
    </section>
  `,
})
export class CoreRequestsPageComponent implements OnInit {
  private readonly coreApi = inject(CoreApi);
  private readonly sessionStore = inject(AuthSessionStore);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly languageService = inject(LanguageService);

  protected readonly isThai = computed(() => this.languageService.language() === 'th');
  protected readonly canManageCatalog = computed(() =>
    this.sessionStore.hasPermission('core.requests.catalog.manage'),
  );

  protected readonly items = signal<ServiceRequestDto[]>([]);
  protected readonly resources = signal<ServiceResourceItemDto[]>([]);
  protected readonly catalogAll = signal<ServiceResourceItemDto[]>([]);
  protected readonly activeTab = signal('ALL');
  protected readonly searchTerm = signal('');
  protected readonly isLoading = signal(false);
  protected readonly isSaving = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly catalogError = signal<string | null>(null);
  protected readonly toastMessage = signal<string | null>(null);
  protected readonly drawerOpen = signal(false);
  protected readonly catalogOpen = signal(false);
  protected readonly selectedRequest = signal<ServiceRequestDto | null>(null);

  protected readonly reqCategory = signal('IT');
  protected reqPriority = 'NORMAL';
  protected selectedResourceId: string | null = null;
  protected reqTitle = '';
  protected reqDesc = '';
  protected reqNeededDate = new Date(Date.now() + 86400000 * 2).toISOString().slice(0, 10);

  protected catCategory = 'IT';
  protected catCode = '';
  protected catName = '';
  protected catDesc = '';
  protected catQty = 1;

  protected readonly priorityOptions: ComboOption[] = [
    { value: 'LOW', label: 'LOW' },
    { value: 'NORMAL', label: 'NORMAL' },
    { value: 'HIGH', label: 'HIGH' },
    { value: 'URGENT', label: 'URGENT' },
  ];

  protected readonly categoryOptions = computed<ComboOption[]>(() => [
    { value: 'IT', label: 'IT Support' },
    { value: 'FACILITY', label: this.isThai() ? 'อาคารสถานที่' : 'Facility' },
    { value: 'ROOM', label: this.isThai() ? 'จองห้องประชุม' : 'Meeting Room' },
    { value: 'VEHICLE', label: this.isThai() ? 'จองรถบริษัท' : 'Company Vehicle' },
    { value: 'WELFARE', label: this.isThai() ? 'อุปกรณ์สวัสดิการ' : 'Welfare Equipment' },
  ]);

  protected readonly filteredItems = computed(() => {
    const q = this.searchTerm().trim().toLowerCase();
    const list = this.items();
    if (!q) return list;
    return list.filter(
      (r) =>
        r.title.toLowerCase().includes(q) ||
        r.description.toLowerCase().includes(q) ||
        r.requestNumber.toLowerCase().includes(q),
    );
  });

  protected readonly filteredCatalog = computed(() => {
    const q = this.searchTerm().trim().toLowerCase();
    const tab = this.activeTab();
    return this.resources().filter((r) => {
      if (!r.isActive) return false;
      if (tab !== 'ALL' && r.category !== tab) return false;
      if (!q) return true;
      return (
        r.name.toLowerCase().includes(q) ||
        r.code.toLowerCase().includes(q) ||
        r.description.toLowerCase().includes(q)
      );
    });
  });

  protected readonly filteredResourceOptions = computed<ComboOption[]>(() =>
    this.resources()
      .filter((r) => r.isActive && r.category === this.reqCategory())
      .map((r) => ({
        value: r.id,
        label: r.name,
        hint: `${r.code} · ${this.isThai() ? 'จำนวน' : 'Qty'} ${r.quantityTotal}`,
      })),
  );

  protected readonly tabs = computed<UnderlineTabItem[]>(() => [
    { id: 'ALL', label: this.isThai() ? 'ทั้งหมด' : 'All' },
    { id: 'IT', label: 'IT' },
    { id: 'ROOM', label: this.isThai() ? 'ห้องประชุม' : 'Rooms' },
    { id: 'VEHICLE', label: this.isThai() ? 'ยานพาหนะ' : 'Vehicles' },
    { id: 'FACILITY', label: this.isThai() ? 'อาคาร' : 'Facility' },
  ]);

  protected readonly fmtDate = formatDateShort;
  protected readonly toneOf = statusToneOf;
  protected readonly labelOf = statusLabelTh;

  ngOnInit(): void {
    this.load();
    this.loadResources();
  }

  protected defaultNewCategory(): string {
    const tab = this.activeTab();
    return tab === 'ALL' ? 'IT' : tab;
  }

  protected categoryLabel(cat: string): string {
    switch (cat.toUpperCase()) {
      case 'IT': return 'IT';
      case 'ROOM': return this.isThai() ? 'ห้องประชุม' : 'Room';
      case 'VEHICLE': return this.isThai() ? 'ยานพาหนะ' : 'Vehicle';
      case 'FACILITY': return this.isThai() ? 'อาคารสถานที่' : 'Facility';
      case 'WELFARE': return this.isThai() ? 'สวัสดิการ' : 'Welfare';
      default: return cat;
    }
  }

  protected openNew(category: string): void {
    this.reqCategory.set(category);
    this.selectedResourceId = null;
    this.drawerOpen.set(true);
    this.loadResources();
  }

  protected borrowResource(res: ServiceResourceItemDto): void {
    this.reqCategory.set(res.category);
    this.selectedResourceId = res.id;
    this.reqTitle = this.isThai()
      ? `ขอยืม/จอง: ${res.name} (${res.code})`
      : `Request: ${res.name} (${res.code})`;
    this.reqDesc = res.description || '';
    this.drawerOpen.set(true);
  }

  protected onCategoryChange(cat: string): void {
    this.reqCategory.set(cat);
    this.selectedResourceId = null;
  }

  protected onSelectResource(id: string): void {
    this.selectedResourceId = id;
    const found = this.resources().find((r) => r.id === id);
    if (found) {
      this.reqTitle = this.isThai()
        ? `ขอยืม/จอง: ${found.name} (${found.code})`
        : `Request: ${found.name} (${found.code})`;
      if (!this.reqDesc.trim() && found.description) {
        this.reqDesc = found.description;
      }
    }
  }

  protected onTab(tabId: string): void {
    this.activeTab.set(tabId);
    this.load();
  }

  protected load(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);
    this.coreApi.getServiceRequests(this.activeTab()).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (rows) => { this.items.set(rows); this.isLoading.set(false); },
      error: (err) => {
        this.errorMessage.set(err?.error?.detail ?? err?.error?.title ?? 'Failed to load requests');
        this.isLoading.set(false);
      },
    });
  }

  protected loadResources(): void {
    this.coreApi.getServiceResources('ALL', false).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (rows) => this.resources.set(rows),
      error: () => this.resources.set([]),
    });
  }

  protected openCatalogDrawer(): void {
    this.catalogError.set(null);
    this.catalogOpen.set(true);
    this.loadCatalogAll();
  }

  protected loadCatalogAll(): void {
    this.coreApi.getServiceResources('ALL', true).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (rows) => this.catalogAll.set(rows),
      error: (err) => {
        this.catalogError.set(err?.error?.detail ?? err?.error?.title ?? 'Unable to load catalog');
      },
    });
  }

  protected addCatalogItem(): void {
    if (!this.catCode.trim() || !this.catName.trim()) return;
    this.isSaving.set(true);
    this.catalogError.set(null);
    this.coreApi.createServiceResource({
      category: this.catCategory,
      code: this.catCode.trim(),
      name: this.catName.trim(),
      description: this.catDesc.trim(),
      quantityTotal: Math.max(1, Number(this.catQty) || 1),
    }).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.isSaving.set(false);
        this.catCode = '';
        this.catName = '';
        this.catDesc = '';
        this.catQty = 1;
        this.showToast(this.isThai() ? 'เพิ่มรายการยืม/จองเรียบร้อยแล้ว' : 'Catalog item added');
        this.loadCatalogAll();
        this.loadResources();
      },
      error: (err) => {
        this.isSaving.set(false);
        this.catalogError.set(err?.error?.detail ?? err?.error?.title ?? 'Add failed');
      },
    });
  }

  protected toggleCatalogItem(res: ServiceResourceItemDto): void {
    this.catalogError.set(null);
    this.coreApi.toggleServiceResource(res.id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.loadCatalogAll();
        this.loadResources();
      },
      error: (err) => {
        this.catalogError.set(err?.error?.detail ?? err?.error?.title ?? 'Update failed');
      },
    });
  }

  protected submit(): void {
    if (!this.reqTitle.trim() || !this.reqDesc.trim()) return;
    this.isSaving.set(true);
    this.coreApi.createServiceRequest({
      category: this.reqCategory(),
      title: this.reqTitle.trim(),
      description: this.reqDesc.trim(),
      priority: this.reqPriority,
      neededDate: this.reqNeededDate || null,
    }).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.isSaving.set(false);
        this.drawerOpen.set(false);
        this.selectedResourceId = null;
        this.reqTitle = '';
        this.reqDesc = '';
        this.showToast(this.isThai() ? 'ส่งคำร้องเรียบร้อยแล้ว' : 'Request submitted');
        this.load();
      },
      error: (err) => { this.isSaving.set(false); this.errorMessage.set(err?.error?.detail ?? 'Submit failed'); },
    });
  }

  private showToast(msg: string): void {
    this.toastMessage.set(msg);
    setTimeout(() => this.toastMessage.set(null), 2600);
  }
}
