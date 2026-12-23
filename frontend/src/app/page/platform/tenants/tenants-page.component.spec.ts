import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AuthSessionStore } from '../../../core/auth/auth-session.store';
import { APP_CONFIG } from '../../../core/config/app-config.token';
import { TenantsPageComponent } from './tenants-page.component';

describe('TenantsPageComponent', () => {
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TenantsPageComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: APP_CONFIG,
          useValue: { apiBaseUrl: '/api/v1', defaultPageSize: 20, enableApiToggle: true },
        },
      ],
    }).compileComponents();

    const store = TestBed.inject(AuthSessionStore);
    store.setSession({
      userId: 'sa-1',
      email: 'superadmin@stratarise.local',
      displayName: 'Platform SuperAdmin',
      userType: 'PLATFORM_ADMIN',
      tenantId: null,
      activeCompanyId: null,
      activeBranchId: null,
      preferredLang: 'th',
      preferredTheme: 'light',
      companies: [],
      branches: [],
      enabledModules: [],
      permissions: ['platform.tenants.manage', 'platform.billing.manage'],
    });

    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('loads overview KPIs and tenant rows from API', () => {
    const fixture = TestBed.createComponent(TenantsPageComponent);
    fixture.detectChanges();

    const overviewReq = httpMock.expectOne('/api/v1/platform/overview');
    overviewReq.flush({
      totalTenants: 2,
      totalPermissions: 14,
      totalRoles: 6,
      totalActiveConfigs: 2,
      tenants: [],
    });

    const listReq = httpMock.expectOne('/api/v1/platform/tenants?page=1&pageSize=20');
    listReq.flush({
      items: [
        {
          id: 't-1',
          slug: 'stratarise-demo',
          name: 'StrataRise Enterprise Demo',
          status: 'ACTIVE',
          planCode: 'ENTERPRISE',
          maxEmployees: 500,
          modules: [{ moduleKey: 'core', isEnabled: true, effectiveFrom: '2026-01-01T00:00:00Z' }],
        },
      ],
      totalCount: 1,
      page: 1,
      pageSize: 20,
    });

    fixture.detectChanges();
    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('StrataRise Enterprise Demo');
    expect(text).toContain('stratarise-demo');
    expect(text).toContain('ENTERPRISE');
    expect(text).toContain('ใช้งานปกติ');
  });

  it('renders RFC 7807 error banner with retry button on API failure', () => {
    const fixture = TestBed.createComponent(TenantsPageComponent);
    fixture.detectChanges();

    httpMock.expectOne('/api/v1/platform/overview').flush({}, { status: 503, statusText: 'Service Unavailable' });
    httpMock.expectOne('/api/v1/platform/tenants?page=1&pageSize=20').flush(
      {
        status: 503,
        title: 'API Disabled for Testing',
        detail: 'Simulated offline state.',
        correlationId: 'corr-503',
      },
      { status: 503, statusText: 'Service Unavailable' },
    );

    fixture.detectChanges();
    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('API Disabled for Testing');
    expect(text).toContain('Simulated offline state.');
    expect(text).toContain('corr-503');
  });
});
