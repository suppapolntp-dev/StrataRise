import { TestBed } from '@angular/core/testing';
import { AuthSessionStore } from '../auth/auth-session.store';
import { APP_CONFIG } from '../config/app-config.token';
import { ApiToggleService } from './api-toggle.service';

describe('ApiToggleService', () => {
  beforeEach(() => {
    sessionStorage.clear();
  });

  it('blocks toggle for users without system.api_toggle permission', () => {
    TestBed.configureTestingModule({
      providers: [
        {
          provide: APP_CONFIG,
          useValue: { apiBaseUrl: '/api/v1', defaultPageSize: 20, enableApiToggle: true },
        },
      ],
    });

    const service = TestBed.inject(ApiToggleService);
    expect(service.canToggleApi()).toBe(false);
    service.toggle();
    expect(service.isApiEnabled()).toBe(true);
    expect(service.isBlockingActive()).toBe(false);
  });

  it('allows toggle and persists state when env and permission are granted', () => {
    TestBed.configureTestingModule({
      providers: [
        {
          provide: APP_CONFIG,
          useValue: { apiBaseUrl: '/api/v1', defaultPageSize: 20, enableApiToggle: true },
        },
      ],
    });

    const sessionStore = TestBed.inject(AuthSessionStore);
    sessionStore.setSession({
      userId: 'u-1',
      email: 'admin@stratarise.local',
      displayName: 'Admin',
      userType: 'PlatformAdmin',
      tenantId: null,
      activeCompanyId: null,
      activeBranchId: null,
      preferredLang: 'th',
      preferredTheme: 'light',
      companies: [],
      branches: [],
      enabledModules: [],
      permissions: ['system.api_toggle'],
    });

    const service = TestBed.inject(ApiToggleService);
    expect(service.canToggleApi()).toBe(true);
    service.toggle();
    expect(service.isApiEnabled()).toBe(false);
    expect(service.isBlockingActive()).toBe(true);
    expect(sessionStorage.getItem('stratarise.dev.api_enabled')).toBe('false');
  });

  it('never blocks API when enableApiToggle is false in production config', () => {
    sessionStorage.setItem('stratarise.dev.api_enabled', 'false');
    TestBed.configureTestingModule({
      providers: [
        {
          provide: APP_CONFIG,
          useValue: { apiBaseUrl: '/api/v1', defaultPageSize: 20, enableApiToggle: false },
        },
      ],
    });

    const sessionStore = TestBed.inject(AuthSessionStore);
    sessionStore.setSession({
      userId: 'u-1',
      email: 'admin@stratarise.local',
      displayName: 'Admin',
      userType: 'PlatformAdmin',
      tenantId: null,
      activeCompanyId: null,
      activeBranchId: null,
      preferredLang: 'th',
      preferredTheme: 'light',
      companies: [],
      branches: [],
      enabledModules: [],
      permissions: ['system.api_toggle'],
    });

    const service = TestBed.inject(ApiToggleService);
    expect(service.canToggleApi()).toBe(false);
    expect(service.isBlockingActive()).toBe(false);
  });
});
