import { HttpErrorResponse } from '@angular/common/http';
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
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Subject, debounceTime, distinctUntilChanged, finalize } from 'rxjs';
import { PlatformApi } from '../../../api/platform.api';
import { SlideOverDrawerComponent } from '../../../component/drawer/slide-over-drawer.component';
import { FormFieldComponent } from '../../../component/form-field/form-field.component';
import { ComboOption, SelectDropdownComponent } from '../../../component/select-dropdown/select-dropdown.component';
import {
  StatusIndicatorComponent,
  StatusTone,
} from '../../../component/status-indicator/status-indicator.component';
import { AuthSessionStore } from '../../../core/auth/auth-session.store';
import { APP_CONFIG } from '../../../core/config/app-config.token';
import { LanguageService } from '../../../core/i18n/language.service';
import { ProblemDetails } from '../../../types/common/api-response.types';
import {
  PlatformOverviewDto,
  TENANT_MODULE_CATALOG,
  TenantStatusCode,
  TenantSummaryDto,
  TenantUsageDto,
} from '../../../types/platform/platform.types';

export type DrawerTab = 'profile' | 'modules' | 'sandbox';

@Component({
  selector: 'app-tenants-page',
  imports: [
    ReactiveFormsModule,
    StatusIndicatorComponent,
    SlideOverDrawerComponent,
    FormFieldComponent,
    SelectDropdownComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './tenants-page.component.css',
  templateUrl: './tenants-page.component.html',
})
export class TenantsPageComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly platformApi = inject(PlatformApi);
  private readonly config = inject(APP_CONFIG);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly searchInput$ = new Subject<string>();

  protected readonly sessionStore = inject(AuthSessionStore);
  protected readonly languageService = inject(LanguageService);

  protected readonly isThai = computed(() => this.languageService.language() === 'th');
  protected readonly canManageBilling = computed(() =>
    this.sessionStore.hasPermission('platform.billing.manage'),
  );
  protected readonly moduleCatalog = TENANT_MODULE_CATALOG;
  protected readonly statusOptions: TenantStatusCode[] = [
    'ACTIVE',
    'GRACE_PERIOD',
    'READ_ONLY',
    'SUSPENDED',
  ];

  protected readonly statusComboOptions = computed<ComboOption[]>(() =>
    this.statusOptions.map((code) => ({ value: code, label: this.getStatusLabel(code) })),
  );

  protected readonly statusFilterComboOptions = computed<ComboOption[]>(() => [
    { value: 'ALL', label: this.isThai() ? 'ทุกสถานะ' : 'All statuses' },
    ...this.statusComboOptions(),
  ]);

  protected onStatusFilterValue(value: string): void {
    this.statusFilter.set(value as 'ALL' | TenantStatusCode);
    this.page.set(1);
    this.loadTenants();
  }

  // Overview KPI state
  protected readonly overview = signal<PlatformOverviewDto | null>(null);
  protected readonly isLoadingOverview = signal(false);

  // List & filter state
  protected readonly tenants = signal<TenantSummaryDto[]>([]);
  protected readonly totalCount = signal(0);
  protected readonly page = signal(1);
  protected readonly pageSize = signal(this.config.defaultPageSize);
  protected readonly searchQuery = signal('');
  protected readonly statusFilter = signal<'ALL' | TenantStatusCode>('ALL');
  protected readonly isLoadingList = signal(false);
  protected readonly hasLoadedOnce = signal(false);
  protected readonly listErrorTitle = signal<string | null>(null);
  protected readonly listErrorDetail = signal<string | null>(null);
  protected readonly listErrorCorrelationId = signal<string | null>(null);

  protected readonly totalPages = computed(() => {
    const count = this.totalCount();
    const size = this.pageSize();
    return count > 0 ? Math.ceil(count / size) : 1;
  });

  protected readonly isInitialLoading = computed(
    () => this.isLoadingList() && !this.hasLoadedOnce(),
  );
  protected readonly isRefetching = computed(() => this.isLoadingList() && this.hasLoadedOnce());

  // Detail Drawer state
  protected readonly selectedTenant = signal<TenantSummaryDto | null>(null);
  protected readonly activeDrawerTab = signal<DrawerTab>('profile');
  protected readonly tenantUsage = signal<TenantUsageDto | null>(null);
  protected readonly isLoadingUsage = signal(false);
  protected readonly isSavingDrawer = signal(false);
  protected readonly drawerFeedback = signal<{ tone: StatusTone; message: string } | null>(null);
  protected readonly moduleDraft = signal<Record<string, boolean>>({});

  // Create Drawer state
  protected readonly isCreateOpen = signal(false);
  protected readonly isCreating = signal(false);
  protected readonly createModules = signal<Record<string, boolean>>({
    core: true,
    'hr-payroll': true,
    'it-admin': true,
    audit: true,
  });
  protected readonly createError = signal<string | null>(null);

  protected readonly editForm = this.fb.nonNullable.group({
    name: ['', [Validators.required]],
    planCode: ['ENTERPRISE', [Validators.required]],
    status: ['ACTIVE' as TenantStatusCode, [Validators.required]],
    maxEmployees: [100, [Validators.required, Validators.min(1)]],
    maxStorageMb: [10240, [Validators.required, Validators.min(1)]],
  });

  protected readonly sandboxForm = this.fb.nonNullable.group({
    sandboxSlug: ['', [Validators.required]],
    sandboxName: ['', [Validators.required]],
  });

  protected readonly createForm = this.fb.nonNullable.group({
    slug: ['', [Validators.required]],
    name: ['', [Validators.required]],
    planCode: ['STANDARD', [Validators.required]],
    maxEmployees: [100, [Validators.required, Validators.min(1)]],
    maxStorageMb: [5120, [Validators.required, Validators.min(1)]],
    defaultCompanyCode: ['HQ', [Validators.required]],
    defaultCompanyNameTh: ['', [Validators.required]],
    defaultCompanyNameEn: ['', [Validators.required]],
    adminEmail: [''],
    adminPassword: [''],
    adminDisplayName: [''],
  });

  ngOnInit(): void {
    this.searchInput$
      .pipe(debounceTime(250), distinctUntilChanged(), takeUntilDestroyed(this.destroyRef))
      .subscribe((term) => {
        this.searchQuery.set(term);
        this.page.set(1);
        this.loadTenants();
      });

    this.loadOverview();
    this.loadTenants();

    const queryTenantId = this.route.snapshot.queryParamMap.get('tenantId');
    if (queryTenantId) {
      this.openTenantById(queryTenantId);
    }
  }

  protected loadOverview(): void {
    this.isLoadingOverview.set(true);
    this.platformApi
      .getOverview()
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isLoadingOverview.set(false)),
      )
      .subscribe({
        next: (data) => this.overview.set(data),
        error: () => {
          this.overview.set(null);
        },
      });
  }

  protected loadTenants(): void {
    this.isLoadingList.set(true);
    this.listErrorTitle.set(null);
    this.listErrorDetail.set(null);
    this.listErrorCorrelationId.set(null);

    this.platformApi
      .getTenants({
        page: this.page(),
        pageSize: this.pageSize(),
        search: this.searchQuery(),
        status: this.statusFilter(),
      })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isLoadingList.set(false)),
      )
      .subscribe({
        next: (result) => {
          this.tenants.set(result.items);
          this.totalCount.set(result.totalCount);
          this.hasLoadedOnce.set(true);
        },
        error: (err: HttpErrorResponse) => {
          const problem = err.error as Partial<ProblemDetails> | null;
          this.listErrorTitle.set(
            problem?.title ||
              (this.isThai() ? 'โหลดข้อมูลผู้เช่าไม่สำเร็จ' : 'Failed to load tenants'),
          );
          this.listErrorDetail.set(
            problem?.detail ||
              (this.isThai()
                ? 'กรุณาตรวจสอบการเชื่อมต่อแล้วลองใหม่อีกครั้ง'
                : 'Please check your connection and try again.'),
          );
          this.listErrorCorrelationId.set(problem?.correlationId ?? null);
          this.tenants.set([]);
          this.totalCount.set(0);
          this.hasLoadedOnce.set(true);
        },
      });
  }

  protected retryAll(): void {
    this.loadOverview();
    this.loadTenants();
  }

  protected onSearchChange(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.searchInput$.next(value);
  }

  protected onStatusChange(event: Event): void {
    const value = (event.target as HTMLSelectElement).value as 'ALL' | TenantStatusCode;
    this.statusFilter.set(value);
    this.page.set(1);
    this.loadTenants();
  }

  protected clearFilters(): void {
    this.searchQuery.set('');
    this.statusFilter.set('ALL');
    this.page.set(1);
    this.loadTenants();
  }

  protected goToPage(nextPage: number): void {
    if (nextPage < 1 || nextPage > this.totalPages() || nextPage === this.page()) {
      return;
    }
    this.page.set(nextPage);
    this.loadTenants();
  }

  protected getStatusTone(status: TenantStatusCode): StatusTone {
    switch (status) {
      case 'ACTIVE':
        return 'success';
      case 'GRACE_PERIOD':
        return 'warning';
      case 'READ_ONLY':
        return 'info';
      case 'SUSPENDED':
        return 'danger';
      default:
        return 'neutral';
    }
  }

  protected getStatusLabel(status: TenantStatusCode): string {
    if (this.isThai()) {
      switch (status) {
        case 'ACTIVE':
          return 'ใช้งานปกติ';
        case 'GRACE_PERIOD':
          return 'ผ่อนผันชำระ';
        case 'READ_ONLY':
          return 'อ่านอย่างเดียว';
        case 'SUSPENDED':
          return 'ระงับใช้งาน';
      }
    }
    switch (status) {
      case 'ACTIVE':
        return 'Active';
      case 'GRACE_PERIOD':
        return 'Grace Period';
      case 'READ_ONLY':
        return 'Read-Only';
      case 'SUSPENDED':
        return 'Suspended';
    }
  }

  protected countEnabledModules(tenant: TenantSummaryDto): number {
    return tenant.modules.filter((m) => m.isEnabled).length;
  }

  protected openTenant(tenant: TenantSummaryDto): void {
    this.selectedTenant.set(tenant);
    this.activeDrawerTab.set('profile');
    this.drawerFeedback.set(null);
    this.hydrateTenantForms(tenant);
    this.syncTenantQueryParam(tenant.id);
    if (this.canManageBilling()) {
      this.loadUsage(tenant.id);
    }
  }

  protected openTenantById(tenantId: string): void {
    this.platformApi
      .getTenantById(tenantId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (tenant) => this.openTenant(tenant),
        error: () => this.syncTenantQueryParam(null),
      });
  }

  protected closeDetailDrawer(): void {
    this.selectedTenant.set(null);
    this.tenantUsage.set(null);
    this.drawerFeedback.set(null);
    this.syncTenantQueryParam(null);
  }

  protected setDrawerTab(tab: DrawerTab): void {
    this.activeDrawerTab.set(tab);
    this.drawerFeedback.set(null);
  }

  protected toggleDraftModule(moduleKey: string): void {
    this.moduleDraft.update((current) => ({
      ...current,
      [moduleKey]: !current[moduleKey],
    }));
  }

  protected saveTenantProfile(): void {
    const tenant = this.selectedTenant();
    if (!tenant || this.editForm.invalid || this.isSavingDrawer()) {
      this.editForm.markAllAsTouched();
      return;
    }

    this.isSavingDrawer.set(true);
    this.drawerFeedback.set(null);
    const value = this.editForm.getRawValue();

    this.platformApi
      .updateTenant(tenant.id, {
        name: value.name.trim(),
        planCode: value.planCode.trim().toUpperCase(),
        status: value.status,
        maxEmployees: Number(value.maxEmployees),
        maxStorageMb: Number(value.maxStorageMb),
      })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isSavingDrawer.set(false)),
      )
      .subscribe({
        next: (updated) => {
          this.selectedTenant.set(updated);
          this.hydrateTenantForms(updated);
          this.drawerFeedback.set({
            tone: 'success',
            message: this.isThai() ? 'บันทึกข้อมูลผู้เช่าแล้ว' : 'Tenant updated successfully.',
          });
          this.loadOverview();
          this.loadTenants();
        },
        error: (err: HttpErrorResponse) => this.setDrawerError(err),
      });
  }

  protected saveEntitlements(): void {
    const tenant = this.selectedTenant();
    if (!tenant || !this.canManageBilling() || this.isSavingDrawer()) {
      return;
    }

    this.isSavingDrawer.set(true);
    this.drawerFeedback.set(null);
    const draft = this.moduleDraft();
    const modules = this.moduleCatalog.map((m) => ({
      moduleKey: m.key,
      isEnabled: Boolean(draft[m.key]),
    }));

    this.platformApi
      .updateEntitlements(tenant.id, { modules })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isSavingDrawer.set(false)),
      )
      .subscribe({
        next: (updated) => {
          this.selectedTenant.set(updated);
          this.hydrateTenantForms(updated);
          this.drawerFeedback.set({
            tone: 'success',
            message: this.isThai() ? 'อัปเดตสิทธิ์โมดูลแล้ว' : 'Module entitlements updated.',
          });
          this.loadTenants();
        },
        error: (err: HttpErrorResponse) => this.setDrawerError(err),
      });
  }

  protected submitSandboxClone(): void {
    const tenant = this.selectedTenant();
    if (!tenant || this.sandboxForm.invalid || this.isSavingDrawer()) {
      this.sandboxForm.markAllAsTouched();
      return;
    }

    this.isSavingDrawer.set(true);
    this.drawerFeedback.set(null);
    const value = this.sandboxForm.getRawValue();

    this.platformApi
      .cloneSandbox(tenant.id, {
        sandboxSlug: value.sandboxSlug.trim().toLowerCase(),
        sandboxName: value.sandboxName.trim(),
      })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isSavingDrawer.set(false)),
      )
      .subscribe({
        next: (cloned) => {
          this.drawerFeedback.set({
            tone: 'success',
            message: this.isThai()
              ? `สร้าง Sandbox "${cloned.slug}" เรียบร้อยแล้ว`
              : `Sandbox "${cloned.slug}" created.`,
          });
          this.loadOverview();
          this.loadTenants();
        },
        error: (err: HttpErrorResponse) => this.setDrawerError(err),
      });
  }

  protected openCreateDrawer(): void {
    this.createError.set(null);
    this.createForm.reset({
      slug: '',
      name: '',
      planCode: 'STANDARD',
      maxEmployees: 100,
      maxStorageMb: 5120,
      defaultCompanyCode: 'HQ',
      defaultCompanyNameTh: '',
      defaultCompanyNameEn: '',
      adminEmail: '',
      adminPassword: '',
      adminDisplayName: '',
    });
    this.createModules.set({
      core: true,
      'hr-payroll': true,
      'it-admin': true,
      audit: true,
    });
    this.isCreateOpen.set(true);
  }

  protected closeCreateDrawer(): void {
    this.isCreateOpen.set(false);
    this.createError.set(null);
  }

  protected toggleCreateModule(moduleKey: string): void {
    this.createModules.update((current) => ({
      ...current,
      [moduleKey]: !current[moduleKey],
    }));
  }

  protected submitCreateTenant(): void {
    if (this.createForm.invalid || this.isCreating()) {
      this.createForm.markAllAsTouched();
      return;
    }

    const value = this.createForm.getRawValue();
    const enabledModules = this.moduleCatalog
      .filter((m) => Boolean(this.createModules()[m.key]))
      .map((m) => m.key);

    this.isCreating.set(true);
    this.createError.set(null);

    this.platformApi
      .createTenant({
        slug: value.slug.trim().toLowerCase(),
        name: value.name.trim(),
        planCode: value.planCode.trim().toUpperCase(),
        maxEmployees: Number(value.maxEmployees),
        maxStorageMb: Number(value.maxStorageMb),
        defaultCompanyCode: value.defaultCompanyCode.trim().toUpperCase(),
        defaultCompanyNameTh: value.defaultCompanyNameTh.trim(),
        defaultCompanyNameEn: value.defaultCompanyNameEn.trim(),
        enabledModules,
        adminEmail: value.adminEmail.trim() || null,
        adminPassword: value.adminPassword || null,
        adminDisplayName: value.adminDisplayName.trim() || null,
      })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isCreating.set(false)),
      )
      .subscribe({
        next: (created) => {
          this.isCreateOpen.set(false);
          this.loadOverview();
          this.loadTenants();
          this.openTenant(created);
        },
        error: (err: HttpErrorResponse) => {
          const problem = err.error as Partial<ProblemDetails> | null;
          this.createError.set(
            problem?.detail ||
              problem?.title ||
              (this.isThai() ? 'สร้างผู้เช่าไม่สำเร็จ' : 'Failed to create tenant.'),
          );
        },
      });
  }

  private hydrateTenantForms(tenant: TenantSummaryDto): void {
    this.editForm.setValue({
      name: tenant.name,
      planCode: tenant.planCode,
      status: tenant.status,
      maxEmployees: tenant.maxEmployees,
      maxStorageMb: this.tenantUsage()?.maxStorageMb ?? 10240,
    });

    this.sandboxForm.setValue({
      sandboxSlug: `${tenant.slug}-sandbox`,
      sandboxName: `${tenant.name} (Sandbox)`,
    });

    const map: Record<string, boolean> = {};
    for (const m of tenant.modules) {
      map[m.moduleKey] = m.isEnabled;
    }
    this.moduleDraft.set(map);
  }

  private loadUsage(tenantId: string): void {
    this.isLoadingUsage.set(true);
    this.tenantUsage.set(null);

    this.platformApi
      .getTenantUsage(tenantId)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isLoadingUsage.set(false)),
      )
      .subscribe({
        next: (usage) => {
          this.tenantUsage.set(usage);
          this.editForm.patchValue({ maxStorageMb: usage.maxStorageMb });
        },
        error: () => {
          this.tenantUsage.set(null);
        },
      });
  }

  private setDrawerError(err: HttpErrorResponse): void {
    const problem = err.error as Partial<ProblemDetails> | null;
    this.drawerFeedback.set({
      tone: 'danger',
      message:
        problem?.detail ||
        problem?.title ||
        (this.isThai() ? 'ไม่สามารถบันทึกข้อมูลได้' : 'Unable to save changes.'),
    });
  }

  private syncTenantQueryParam(tenantId: string | null): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { tenantId },
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }
}
