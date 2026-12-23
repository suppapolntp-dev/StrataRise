import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { catchError, map, of } from 'rxjs';
import { AuthApi } from '../../api/auth.api';
import { AuthSessionStore } from './auth-session.store';

function ensureSessionLoaded() {
  const sessionStore = inject(AuthSessionStore);
  const authApi = inject(AuthApi);

  if (sessionStore.isInitialized()) {
    return of(sessionStore.isAuthenticated());
  }

  return authApi.getMe().pipe(
    map(() => true),
    catchError(() => {
      sessionStore.clearSession();
      return of(false);
    }),
  );
}

export const sessionGuard: CanActivateFn = () => {
  const router = inject(Router);

  return ensureSessionLoaded().pipe(
    map((isAuthenticated) => {
      if (isAuthenticated) {
        return true;
      }
      return router.createUrlTree(['/auth/login']);
    }),
  );
};

export const guestOnlyGuard: CanActivateFn = () => {
  const router = inject(Router);
  const sessionStore = inject(AuthSessionStore);

  return ensureSessionLoaded().pipe(
    map((isAuthenticated) => {
      if (!isAuthenticated) {
        return true;
      }
      if (sessionStore.companies().length > 1 && !sessionStore.activeCompanyId()) {
        return router.createUrlTree(['/auth/select-company']);
      }
      if (!sessionStore.user()?.tenantId && sessionStore.hasPermission('platform.tenants.manage')) {
        return router.createUrlTree(['/platform/tenants']);
      }
      return router.createUrlTree(['/core/dashboard']);
    }),
  );
};

export const tenantPortalGuard: CanActivateFn = () => {
  const router = inject(Router);
  const sessionStore = inject(AuthSessionStore);

  return ensureSessionLoaded().pipe(
    map((isAuthenticated) => {
      if (!isAuthenticated) {
        return router.createUrlTree(['/auth/login']);
      }
      if (!sessionStore.user()?.tenantId && !sessionStore.hasPermission('platform.tenants.manage')) {
        return router.createUrlTree(['/auth/login']);
      }
      return true;
    }),
  );
};
