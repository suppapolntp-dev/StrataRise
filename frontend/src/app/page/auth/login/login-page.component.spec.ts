import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { APP_CONFIG } from '../../../core/config/app-config.token';
import { credentialsInterceptor } from '../../../core/http/credentials.interceptor';
import { problemDetailsInterceptor } from '../../../core/http/problem-details.interceptor';
import { LoginPageComponent } from './login-page.component';

describe('LoginPageComponent', () => {
  let httpMock: HttpTestingController;
  let router: Router;

  beforeEach(async () => {
    localStorage.clear();
    sessionStorage.clear();

    await TestBed.configureTestingModule({
      imports: [LoginPageComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([credentialsInterceptor, problemDetailsInterceptor])),
        provideHttpClientTesting(),
        {
          provide: APP_CONFIG,
          useValue: { apiBaseUrl: '/api/v1', defaultPageSize: 20, enableApiToggle: true },
        },
      ],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('shows inline validation errors when submitting empty form without calling API', () => {
    const fixture = TestBed.createComponent(LoginPageComponent);
    fixture.detectChanges();

    const submitButton = fixture.nativeElement.querySelector('button[type="submit"]') as HTMLButtonElement;
    submitButton.click();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('กรุณากรอกอีเมล');
    expect(fixture.nativeElement.textContent).toContain('กรุณากรอกรหัสผ่าน');
    httpMock.expectNone('/api/v1/auth/login');
  });

  it('displays clear inline Thai credentials message on 401 without exposing ref id', () => {
    const fixture = TestBed.createComponent(LoginPageComponent);
    const component = fixture.componentInstance;
    fixture.detectChanges();

    component['form'].setValue({
      email: 'wrong@stratarise.local',
      password: 'invalid',
    });
    component['onSubmit']();

    const req = httpMock.expectOne('/api/v1/auth/login');
    expect(req.request.method).toBe('POST');
    expect(req.request.withCredentials).toBe(true);
    req.flush(
      {
        status: 401,
        title: 'Invalid Credentials',
        detail: 'Email or password is incorrect.',
        correlationId: 'corr-123',
      },
      { status: 401, statusText: 'Unauthorized' },
    );

    fixture.detectChanges();
    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('อีเมลหรือรหัสผ่านไม่ถูกต้อง');
    expect(text).not.toContain('corr-123');
    expect(component['credentialsInvalid']()).toBe(true);

    component['form'].controls.password.setValue('updated-pass');
    fixture.detectChanges();
    expect(component['credentialsInvalid']()).toBe(false);
    expect(component['errorTitle']()).toBeNull();
  });

  it('displays server unavailable message with reference id on 500 error without leaking raw detail', () => {
    const fixture = TestBed.createComponent(LoginPageComponent);
    const component = fixture.componentInstance;
    fixture.detectChanges();

    component['form'].setValue({
      email: 'admin@stratarise.local',
      password: 'secret',
    });
    component['onSubmit']();

    const req = httpMock.expectOne('/api/v1/auth/login');
    req.flush(
      {
        status: 500,
        title: 'Internal Server Error',
        detail: 'Npgsql.PostgresException: password authentication failed',
        correlationId: 'corr-500',
      },
      { status: 500, statusText: 'Internal Server Error' },
    );

    fixture.detectChanges();
    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('ระบบขัดข้องชั่วคราว');
    expect(text).toContain('corr-500');
    expect(text).not.toContain('PostgresException');
  });

  it('navigates to /core/dashboard on valid login and syncs preferred language', () => {
    const navigateSpy = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    const fixture = TestBed.createComponent(LoginPageComponent);
    const component = fixture.componentInstance;
    fixture.detectChanges();

    component['form'].setValue({
      email: 'admin@stratarise.local',
      password: 'StrataRise!Dev2026',
    });
    component['onSubmit']();

    const req = httpMock.expectOne('/api/v1/auth/login');
    req.flush({
      userId: 'u-1',
      email: 'admin@stratarise.local',
      displayName: 'Demo Tenant Admin',
      userType: 'TenantUser',
      tenantId: 't-1',
      activeCompanyId: 'c-1',
      activeBranchId: 'b-1',
      preferredLang: 'en',
      preferredTheme: 'light',
      companies: [{ id: 'c-1', code: 'SR-HQ', nameTh: 'สตราทาไรซ์', nameEn: 'StrataRise', isDefault: true }],
      branches: [],
      enabledModules: ['core'],
      permissions: ['core.dashboard.view'],
    });

    expect(document.documentElement.lang).toBe('en');
    expect(navigateSpy).toHaveBeenCalledWith('/core/dashboard');
  });

  it('navigates PlatformAdmin without tenantId to /core/dashboard on valid login', () => {
    const navigateSpy = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    const fixture = TestBed.createComponent(LoginPageComponent);
    const component = fixture.componentInstance;
    fixture.detectChanges();

    component['form'].setValue({
      email: 'superadmin@stratarise.local',
      password: 'StrataRise!Dev2026',
    });
    component['onSubmit']();

    const req = httpMock.expectOne('/api/v1/auth/login');
    req.flush({
      userId: 'u-admin',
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
      enabledModules: ['platform-saas'],
      permissions: ['platform.tenants.manage', 'core.dashboard.view'],
    });

    expect(navigateSpy).toHaveBeenCalledWith('/core/dashboard');
  });
});
