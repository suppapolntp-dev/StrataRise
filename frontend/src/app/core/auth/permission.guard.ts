import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthSessionStore } from './auth-session.store';

export function permissionGuard(permissionKey: string): CanActivateFn {
  return () => {
    const sessionStore = inject(AuthSessionStore);
    const router = inject(Router);

    if (sessionStore.hasPermission(permissionKey)) {
      return true;
    }

    return router.createUrlTree(['/core/dashboard']);
  };
}
