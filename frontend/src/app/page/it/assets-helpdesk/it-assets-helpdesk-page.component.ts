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
import { ActivatedRoute, Router } from '@angular/router';
import { CoreApi } from '../../../api/core.api';
import { SlideOverDrawerComponent } from '../../../component/drawer/slide-over-drawer.component';
import { EmptyStateComponent } from '../../../component/empty-state/empty-state.component';
import { ComboOption, SelectDropdownComponent } from '../../../component/select-dropdown/select-dropdown.component';
import { StatusIndicatorComponent } from '../../../component/status-indicator/status-indicator.component';
import {
  UnderlineTabItem,
  UnderlineTabsComponent,
} from '../../../component/underline-tabs/underline-tabs.component';
import { LanguageService } from '../../../core/i18n/language.service';
import { formatDateShort, statusToneOf } from '../../../core/utils/core-format';
import { ServiceRequestDto, ServiceResourceItemDto } from '../../../types/core/core.types';

@Component({
  selector: 'app-it-assets-helpdesk-page',
  imports: [
    FormsModule,
    UnderlineTabsComponent,
    StatusIndicatorComponent,
    SelectDropdownComponent,
    EmptyStateComponent,
    SlideOverDrawerComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="sr-page">
      <header class="sr-page-header">
        <div class="sr-page-heading">
          <h1 class="sr-page-title">
            {{ isThai() ? 'ทรัพย์สินไอทีและ Helpdesk' : 'IT Assets & Helpdesk' }}
          </h1>
          <p class="sr-page-subtitle">
            {{
              isThai()
                ? 'ติดตามตั๋วแจ้งซ่อม อุปกรณ์ไอทีกลาง และรายการลิขสิทธิ์ซอฟต์แวร์จากระบบจริง'
                : 'Track internal IT tickets, unified assets, and software license inventory'
            }}
          </p>
        </div>
        <div class="sr-header-actions">
          @if (activeTab() === 'tickets') {
            <button
              type="button"
              class="sr-btn sr-btn--primary sr-btn--sm"
              (click)="openTicketDrawer()"
            >
              {{ isThai() ? 'เปิดตั๋วแจ้งซ่อม' : 'New Ticket' }}
            </button>
          } @else {
            <button
              type="button"
              class="sr-btn sr-btn--primary sr-btn--sm"
              (click)="openResourceDrawer()"
            >
              {{
                activeTab() === 'licenses'
                  ? (isThai() ? 'เพิ่ม License' : 'Add License')
                  : (isThai() ? 'เพิ่มทรัพย์สิน' : 'Add Asset')
              }}
            </button>
          }
        </div>
      </header>

      <!-- K2 KPI Band -->
      <div class="sr-kpi-band">
        <article class="sr-kpi-card">
          <div class="sr-kpi-card__body">
            <span class="sr-kpi-card__label">{{ isThai() ? 'ตั๋วทั้งหมด' : 'Total Tickets' }}</span>
            <span class="sr-kpi-card__value">{{ tickets().length }}</span>
            <span class="sr-kpi-card__meta">
              {{ openTicketsCount() }} {{ isThai() ? 'รอดำเนินการ' : 'open' }}
            </span>
          </div>
          <div class="sr-kpi-bars" aria-hidden="true">
            <span class="sr-kpi-bar" [style.height.px]="12"></span>
            <span class="sr-kpi-bar" [style.height.px]="18"></span>
            <span class="sr-kpi-bar" [style.height.px]="14"></span>
            <span class="sr-kpi-bar" [style.height.px]="22"></span>
            <span class="sr-kpi-bar" [style.height.px]="18"></span>
            <span class="sr-kpi-bar" [style.height.px]="24"></span>
            <span class="sr-kpi-bar is-latest" [style.height.px]="28"></span>
          </div>
        </article>

        <article class="sr-kpi-card">
          <div class="sr-kpi-card__body">
            <span class="sr-kpi-card__label">{{ isThai() ? 'ทรัพย์สิน & อุปกรณ์' : 'IT Assets' }}</span>
            <span class="sr-kpi-card__value">{{ assetResources().length }}</span>
            <span class="sr-kpi-card__meta">
              {{ activeAssetsCount() }} {{ isThai() ? 'พร้อมใช้งาน' : 'active' }}
            </span>
          </div>
          <div class="sr-kpi-bars" aria-hidden="true">
            <span class="sr-kpi-bar" [style.height.px]="14"></span>
            <span class="sr-kpi-bar" [style.height.px]="16"></span>
            <span class="sr-kpi-bar" [style.height.px]="20"></span>
            <span class="sr-kpi-bar" [style.height.px]="20"></span>
            <span class="sr-kpi-bar" [style.height.px]="24"></span>
            <span class="sr-kpi-bar" [style.height.px]="28"></span>
            <span class="sr-kpi-bar is-latest" [style.height.px]="32"></span>
          </div>
        </article>

        <article class="sr-kpi-card">
          <div class="sr-kpi-card__body">
            <span class="sr-kpi-card__label">{{ isThai() ? 'ลิขสิทธิ์ซอฟต์แวร์' : 'Software Licenses' }}</span>
            <span class="sr-kpi-card__value">{{ licenseResources().length }}</span>
            <span class="sr-kpi-card__meta">{{ isThai() ? 'รายการที่ลงทะเบียน' : 'registered items' }}</span>
          </div>
          <div class="sr-kpi-bars" aria-hidden="true">
            <span class="sr-kpi-bar" [style.height.px]="8"></span>
            <span class="sr-kpi-bar" [style.height.px]="12"></span>
            <span class="sr-kpi-bar" [style.height.px]="14"></span>
            <span class="sr-kpi-bar" [style.height.px]="16"></span>
            <span class="sr-kpi-bar" [style.height.px]="18"></span>
            <span class="sr-kpi-bar" [style.height.px]="22"></span>
            <span class="sr-kpi-bar is-latest" [style.height.px]="24"></span>
          </div>
        </article>

        <article class="sr-kpi-card">
          <div class="sr-kpi-card__body">
            <span class="sr-kpi-card__label">{{ isThai() ? 'จำนวนรวมทั้งหมด' : 'Total Units' }}</span>
            <span class="sr-kpi-card__value">{{ totalUnits() }}</span>
            <span class="sr-kpi-card__meta">{{ isThai() ? 'หน่วยในทะเบียน' : 'tracked units' }}</span>
          </div>
          <div class="sr-kpi-bars" aria-hidden="true">
            <span class="sr-kpi-bar" [style.height.px]="16"></span>
            <span class="sr-kpi-bar" [style.height.px]="20"></span>
            <span class="sr-kpi-bar" [style.height.px]="22"></span>
            <span class="sr-kpi-bar" [style.height.px]="24"></span>
            <span class="sr-kpi-bar" [style.height.px]="26"></span>
            <span class="sr-kpi-bar" [style.height.px]="28"></span>
            <span class="sr-kpi-bar is-latest" [style.height.px]="34"></span>
          </div>
        </article>
      </div>

      <app-underline-tabs
        [tabs]="tabs()"
        [activeId]="activeTab()"
        (tabSelect)="selectTab($event)"
      />

      @if (errorMessage()) {
        <div class="sr-error-banner" role="alert">
          <app-status-indicator
            tone="danger"
            [label]="isThai() ? 'โหลดข้อมูล IT ไม่สำเร็จ' : 'Failed to load IT assets/tickets'"
          />
          <p class="sr-error-banner__detail">{{ errorMessage() }}</p>
          <div>
            <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="loadAll()">
              {{ isThai() ? 'ลองใหม่อีกครั้ง' : 'Retry' }}
            </button>
          </div>
        </div>
      } @else if (activeTab() === 'tickets') {
        <div class="sr-toolbar">
          <div class="sr-toolbar__left">
            <app-select-dropdown
              style="min-width: 170px;"
              size="sm"
              [options]="ticketStatusFilterOptions()"
              [value]="ticketStatusFilter"
              (valueChange)="ticketStatusFilter = $event; loadTickets()"
              [ariaLabel]="isThai() ? 'สถานะ' : 'Status'"
            />
          </div>
        </div>

        <div class="sr-table-panel">
          @if (tickets().length === 0) {
            <app-empty-state
              [title]="isThai() ? 'ยังไม่มีตั๋วแจ้งซ่อม IT' : 'No IT helpdesk tickets'"
              [actionLabel]="isThai() ? 'เปิดตั๋วแรก' : 'Create Ticket'"
              (action)="openTicketDrawer()"
            />
          } @else {
            <div class="sr-table-scroll">
              <table class="sr-table">
                <thead>
                  <tr>
                    <th>{{ isThai() ? 'เลขที่' : 'Ref' }}</th>
                    <th>{{ isThai() ? 'หัวข้อ' : 'Title' }}</th>
                    <th>{{ isThai() ? 'หมวดหมู่' : 'Category' }}</th>
                    <th>{{ isThai() ? 'ความสำคัญ' : 'Priority' }}</th>
                    <th class="col-numeric">{{ isThai() ? 'วันที่สร้าง' : 'Created' }}</th>
                    <th>{{ isThai() ? 'สถานะ' : 'Status' }}</th>
                  </tr>
                </thead>
                <tbody>
                  @for (t of tickets(); track t.id) {
                    <tr>
                      <td class="sr-mono-id">{{ t.requestNumber }}</td>
                      <td>
                        <div class="sr-cell-strong">{{ t.title }}</div>
                        <div class="sr-cell-sub sr-cell-wrap">{{ t.description }}</div>
                      </td>
                      <td class="sr-mono-id">{{ t.category }}</td>
                      <td>
                        <app-status-indicator
                          [tone]="t.priority === 'HIGH' ? 'danger' : t.priority === 'MEDIUM' ? 'warning' : 'neutral'"
                          [label]="t.priority"
                        />
                      </td>
                      <td class="col-numeric">{{ fmtDate(t.createdAt) }}</td>
                      <td>
                        <app-status-indicator [tone]="toneOf(t.status)" [label]="t.status" />
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </div>
      } @else {
        <div class="sr-table-panel">
          @if (visibleResources().length === 0) {
            <app-empty-state
              [title]="
                activeTab() === 'licenses'
                  ? (isThai() ? 'ยังไม่มีลิขสิทธิ์ซอฟต์แวร์' : 'No software licenses registered')
                  : (isThai() ? 'ยังไม่มีทรัพย์สินไอที' : 'No IT assets registered')
              "
              [actionLabel]="
                activeTab() === 'licenses'
                  ? (isThai() ? 'เพิ่ม License' : 'Add License')
                  : (isThai() ? 'เพิ่มทรัพย์สิน' : 'Add Asset')
              "
              (action)="openResourceDrawer()"
            />
          } @else {
            <div class="sr-table-scroll">
              <table class="sr-table">
                <thead>
                  <tr>
                    <th>{{ isThai() ? 'รหัส' : 'Code' }}</th>
                    <th>{{ isThai() ? 'ชื่อรายการ' : 'Name' }}</th>
                    <th>{{ isThai() ? 'หมวดหมู่' : 'Category' }}</th>
                    <th class="col-numeric">{{ isThai() ? 'จำนวน' : 'Qty' }}</th>
                    <th>{{ isThai() ? 'สถานะ' : 'Status' }}</th>
                    <th class="col-numeric">{{ isThai() ? 'จัดการ' : 'Action' }}</th>
                  </tr>
                </thead>
                <tbody>
                  @for (r of visibleResources(); track r.id) {
                    <tr>
                      <td class="sr-mono-id">{{ r.code }}</td>
                      <td>
                        <div class="sr-cell-strong">{{ r.name }}</div>
                        <div class="sr-cell-sub sr-cell-wrap">{{ r.description }}</div>
                      </td>
                      <td class="sr-mono-id">{{ r.category }}</td>
                      <td class="col-numeric">{{ r.quantityTotal }}</td>
                      <td>
                        <app-status-indicator
                          [tone]="r.isActive ? 'success' : 'neutral'"
                          [label]="r.isActive ? (isThai() ? 'พร้อมใช้' : 'ACTIVE') : (isThai() ? 'ปิดใช้' : 'INACTIVE')"
                        />
                      </td>
                      <td class="col-numeric">
                        <button type="button" class="sr-link-btn" (click)="toggleResource(r.id)">
                          {{ r.isActive ? (isThai() ? 'ปิดใช้งาน' : 'Deactivate') : (isThai() ? 'เปิดใช้งาน' : 'Activate') }}
                        </button>
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </div>
      }

      <!-- New Ticket Drawer -->
      <app-slide-over-drawer
        [open]="ticketDrawerOpen()"
        [title]="isThai() ? 'เปิดตั๋วแจ้งซ่อม IT' : 'New Helpdesk Ticket'"
        (close)="ticketDrawerOpen.set(false)"
      >
        <form class="sr-form-stack" (ngSubmit)="createTicket()">
          <div>
            <label class="sr-field-label">{{ isThai() ? 'หัวข้อปัญหา' : 'Title' }}</label>
            <input class="sr-field-input" type="text" [(ngModel)]="newTicketTitle" name="newTicketTitle" required />
          </div>
          <div class="sr-form-grid-2">
            <div>
              <label class="sr-field-label">{{ isThai() ? 'หมวดหมู่' : 'Category' }}</label>
              <app-select-dropdown
                [options]="ticketCategoryOptions"
                [value]="newTicketCategory"
                (valueChange)="newTicketCategory = $event"
                [ariaLabel]="isThai() ? 'หมวดหมู่' : 'Category'"
              />
            </div>
            <div>
              <label class="sr-field-label">{{ isThai() ? 'ความสำคัญ' : 'Priority' }}</label>
              <app-select-dropdown
                [options]="ticketPriorityOptions"
                [value]="newTicketPriority"
                (valueChange)="newTicketPriority = $event"
                [ariaLabel]="isThai() ? 'ความสำคัญ' : 'Priority'"
              />
            </div>
          </div>
          <div>
            <label class="sr-field-label">{{ isThai() ? 'รายละเอียด' : 'Description' }}</label>
            <textarea class="sr-field-textarea" [(ngModel)]="newTicketDesc" name="newTicketDesc" required></textarea>
          </div>
          <div class="sr-drawer-footer">
            <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="ticketDrawerOpen.set(false)">
              {{ isThai() ? 'ยกเลิก' : 'Cancel' }}
            </button>
            <button type="submit" class="sr-btn sr-btn--primary sr-btn--sm" [disabled]="isSaving()">
              {{ isThai() ? 'สร้างตั๋ว' : 'Submit Ticket' }}
            </button>
          </div>
        </form>
      </app-slide-over-drawer>

      <!-- Add Resource / Asset / License Drawer -->
      <app-slide-over-drawer
        [open]="resourceDrawerOpen()"
        [title]="isThai() ? 'เพิ่มทรัพย์สิน / License' : 'Add IT Asset or License'"
        (close)="resourceDrawerOpen.set(false)"
      >
        <form class="sr-form-stack" (ngSubmit)="createResource()">
          <div class="sr-form-grid-2">
            <div>
              <label class="sr-field-label">{{ isThai() ? 'รหัสทรัพย์สิน' : 'Code' }}</label>
              <input class="sr-field-input" type="text" [(ngModel)]="newResCode" name="newResCode" required placeholder="IT-LT-001" />
            </div>
            <div>
              <label class="sr-field-label">{{ isThai() ? 'หมวดหมู่' : 'Category' }}</label>
              <app-select-dropdown
                [options]="resourceCategoryOptions"
                [value]="newResCategory"
                (valueChange)="newResCategory = $event"
                [ariaLabel]="isThai() ? 'หมวดหมู่' : 'Category'"
              />
            </div>
          </div>
          <div>
            <label class="sr-field-label">{{ isThai() ? 'ชื่อรายการ' : 'Name' }}</label>
            <input class="sr-field-input" type="text" [(ngModel)]="newResName" name="newResName" required />
          </div>
          <div>
            <label class="sr-field-label">{{ isThai() ? 'จำนวนหน่วย' : 'Quantity' }}</label>
            <input class="sr-field-input" type="number" min="1" [(ngModel)]="newResQty" name="newResQty" required />
          </div>
          <div>
            <label class="sr-field-label">{{ isThai() ? 'รายละเอียด' : 'Description' }}</label>
            <textarea class="sr-field-textarea" [(ngModel)]="newResDesc" name="newResDesc"></textarea>
          </div>
          <div class="sr-drawer-footer">
            <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="resourceDrawerOpen.set(false)">
              {{ isThai() ? 'ยกเลิก' : 'Cancel' }}
            </button>
            <button type="submit" class="sr-btn sr-btn--primary sr-btn--sm" [disabled]="isSaving()">
              {{ isThai() ? 'บันทึก' : 'Save' }}
            </button>
          </div>
        </form>
      </app-slide-over-drawer>

      @if (toast()) {
        <div class="sr-toast-bar" role="status">{{ toast() }}</div>
      }
    </section>
  `,
})
export class ItAssetsHelpdeskPageComponent implements OnInit {
  private readonly coreApi = inject(CoreApi);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly languageService = inject(LanguageService);

  protected readonly isThai = computed(() => this.languageService.language() === 'th');

  protected readonly ticketStatusFilterOptions = computed<ComboOption[]>(() => [
    { value: 'ALL', label: this.isThai() ? 'ทุกสถานะ' : 'All statuses' },
    { value: 'OPEN', label: this.isThai() ? 'เปิดอยู่' : 'Open' },
    { value: 'APPROVED', label: this.isThai() ? 'อนุมัติแล้ว' : 'Approved' },
    { value: 'REJECTED', label: this.isThai() ? 'ปฏิเสธ' : 'Rejected' },
  ]);

  protected readonly ticketCategoryOptions: ComboOption[] = [
    { value: 'IT_REPAIR', label: 'IT_REPAIR' },
    { value: 'WELFARE_LOAN', label: 'WELFARE_LOAN' },
    { value: 'FACILITY', label: 'FACILITY' },
  ];

  protected readonly ticketPriorityOptions: ComboOption[] = [
    { value: 'LOW', label: 'LOW' },
    { value: 'MEDIUM', label: 'MEDIUM' },
    { value: 'HIGH', label: 'HIGH' },
  ];

  protected readonly resourceCategoryOptions: ComboOption[] = [
    { value: 'IT_REPAIR', label: 'IT_HARDWARE' },
    { value: 'SOFTWARE', label: 'SOFTWARE' },
    { value: 'WELFARE_LOAN', label: 'WELFARE_LOAN' },
    { value: 'ROOM', label: 'ROOM' },
  ];
  protected readonly activeTab = signal('tickets');
  protected readonly tickets = signal<ServiceRequestDto[]>([]);
  protected readonly resources = signal<ServiceResourceItemDto[]>([]);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly isSaving = signal(false);
  protected readonly toast = signal<string | null>(null);

  protected readonly ticketDrawerOpen = signal(false);
  protected readonly resourceDrawerOpen = signal(false);

  protected ticketStatusFilter = 'ALL';
  protected newTicketTitle = '';
  protected newTicketCategory = 'IT_REPAIR';
  protected newTicketPriority = 'MEDIUM';
  protected newTicketDesc = '';

  protected newResCode = '';
  protected newResCategory = 'IT_REPAIR';
  protected newResName = '';
  protected newResQty = 1;
  protected newResDesc = '';

  protected readonly openTicketsCount = computed(
    () => this.tickets().filter((t) => t.status === 'OPEN' || t.status === 'PENDING').length,
  );
  protected readonly licenseResources = computed(() =>
    this.resources().filter((r) => r.category.toUpperCase().includes('SOFT') || r.category.toUpperCase().includes('LICENSE')),
  );
  protected readonly assetResources = computed(() =>
    this.resources().filter((r) => !r.category.toUpperCase().includes('SOFT') && !r.category.toUpperCase().includes('LICENSE')),
  );
  protected readonly activeAssetsCount = computed(
    () => this.assetResources().filter((r) => r.isActive).length,
  );
  protected readonly totalUnits = computed(() =>
    this.resources().reduce((sum, r) => sum + r.quantityTotal, 0),
  );
  protected readonly visibleResources = computed(() =>
    this.activeTab() === 'licenses' ? this.licenseResources() : this.assetResources(),
  );

  protected readonly tabs = computed<UnderlineTabItem[]>(() => [
    { id: 'tickets', label: this.isThai() ? 'ตั๋ว Helpdesk' : 'Helpdesk Tickets', count: this.tickets().length },
    { id: 'assets', label: this.isThai() ? 'ทรัพย์สินไอที' : 'Unified IT Assets', count: this.assetResources().length },
    { id: 'licenses', label: this.isThai() ? 'ลิขสิทธิ์ซอฟต์แวร์' : 'Software Licenses', count: this.licenseResources().length },
  ]);

  protected readonly fmtDate = formatDateShort;
  protected readonly toneOf = statusToneOf;

  ngOnInit(): void {
    const qTab = this.route.snapshot.queryParamMap.get('tab');
    if (qTab === 'tickets' || qTab === 'assets' || qTab === 'licenses') {
      this.activeTab.set(qTab);
    }
    this.loadAll();
  }

  protected selectTab(tab: string): void {
    this.activeTab.set(tab);
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { tab },
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }

  protected loadAll(): void {
    this.errorMessage.set(null);
    this.loadTickets();
    this.coreApi
      .getServiceResources('ALL', true)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (rows) => this.resources.set(rows),
        error: (err) =>
          this.errorMessage.set(
            err?.error?.detail ?? err?.error?.title ?? 'Failed to load IT resources',
          ),
      });
  }

  protected loadTickets(): void {
    this.coreApi
      .getServiceRequests('ALL', this.ticketStatusFilter)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (rows) => this.tickets.set(rows),
        error: (err) =>
          this.errorMessage.set(
            err?.error?.detail ?? err?.error?.title ?? 'Failed to load helpdesk tickets',
          ),
      });
  }

  protected openTicketDrawer(): void {
    this.newTicketTitle = '';
    this.newTicketCategory = 'IT_REPAIR';
    this.newTicketPriority = 'MEDIUM';
    this.newTicketDesc = '';
    this.ticketDrawerOpen.set(true);
  }

  protected createTicket(): void {
    if (!this.newTicketTitle.trim() || !this.newTicketDesc.trim()) return;
    this.isSaving.set(true);
    this.coreApi
      .createServiceRequest({
        category: this.newTicketCategory,
        title: this.newTicketTitle.trim(),
        description: this.newTicketDesc.trim(),
        priority: this.newTicketPriority,
        neededDate: null,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.isSaving.set(false);
          this.ticketDrawerOpen.set(false);
          this.showToast(this.isThai() ? 'สร้างตั๋วแจ้งซ่อมเรียบร้อยแล้ว' : 'Ticket created');
          this.loadTickets();
        },
        error: (err) => {
          this.isSaving.set(false);
          this.errorMessage.set(err?.error?.detail ?? 'Failed to create ticket');
        },
      });
  }

  protected openResourceDrawer(): void {
    this.newResCode = '';
    this.newResCategory = this.activeTab() === 'licenses' ? 'SOFTWARE' : 'IT_REPAIR';
    this.newResName = '';
    this.newResQty = 1;
    this.newResDesc = '';
    this.resourceDrawerOpen.set(true);
  }

  protected createResource(): void {
    if (!this.newResCode.trim() || !this.newResName.trim()) return;
    this.isSaving.set(true);
    this.coreApi
      .createServiceResource({
        category: this.newResCategory,
        code: this.newResCode.trim().toUpperCase(),
        name: this.newResName.trim(),
        description: this.newResDesc.trim(),
        quantityTotal: Number(this.newResQty) || 1,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.isSaving.set(false);
          this.resourceDrawerOpen.set(false);
          this.showToast(this.isThai() ? 'บันทึกทรัพย์สินเรียบร้อยแล้ว' : 'Asset saved');
          this.loadAll();
        },
        error: (err) => {
          this.isSaving.set(false);
          this.errorMessage.set(err?.error?.detail ?? 'Failed to save resource');
        },
      });
  }

  protected toggleResource(id: string): void {
    this.coreApi
      .toggleServiceResource(id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.showToast(this.isThai() ? 'อัปเดตสถานะแล้ว' : 'Status updated');
          this.loadAll();
        },
        error: (err) => this.errorMessage.set(err?.error?.detail ?? 'Toggle failed'),
      });
  }

  private showToast(msg: string): void {
    this.toast.set(msg);
    setTimeout(() => {
      if (this.toast() === msg) this.toast.set(null);
    }, 2600);
  }
}
