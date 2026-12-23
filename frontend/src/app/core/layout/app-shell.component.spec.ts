import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AuthSessionStore } from '../auth/auth-session.store';
import { APP_CONFIG } from '../config/app-config.token';
import { AppShellComponent } from './app-shell.component';

describe('AppShellComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AppShellComponent],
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
  });

  it('hides workspace switcher when user has only Core Portal access', () => {
    const store = TestBed.inject(AuthSessionStore);
    store.setSession({
      userId: 'u-1',
      email: 'user@stratarise.local',
      displayName: 'Regular User',
      userType: 'TENANT_USER',
      tenantId: 't-1',
      activeCompanyId: 'c-1',
      activeBranchId: 'b-1',
      preferredLang: 'th',
      preferredTheme: 'light',
      companies: [],
      branches: [],
      enabledModules: ['core'],
      permissions: ['core.dashboard.view'],
    });

    const fixture = TestBed.createComponent(AppShellComponent);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.sr-workspace-switcher')).toBeNull();
    expect(fixture.nativeElement.querySelector('.sr-api-toggle-btn')).toBeNull();
  });

  it('shows workspace switcher for PlatformAdmin with full access', () => {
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
      permissions: ['platform.tenants.manage', 'system.api_toggle'],
    });

    const fixture = TestBed.createComponent(AppShellComponent);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.sr-workspace-switcher')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('.sr-api-toggle-btn')).not.toBeNull();
  });
});
