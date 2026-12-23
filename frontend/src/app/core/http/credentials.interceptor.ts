import { HttpInterceptorFn } from '@angular/common/http';

const CSRF_COOKIE_NAME = 'XSRF-TOKEN';
const CSRF_HEADER_NAME = 'X-XSRF-TOKEN';
const STATE_CHANGING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

function readCookie(name: string): string | null {
  if (typeof document === 'undefined' || !document.cookie) {
    return null;
  }
  const encodedName = `${encodeURIComponent(name)}=`;
  const parts = document.cookie.split(';');
  for (const part of parts) {
    const trimmed = part.trim();
    if (trimmed.startsWith(encodedName)) {
      return decodeURIComponent(trimmed.substring(encodedName.length));
    }
  }
  return null;
}

export const credentialsInterceptor: HttpInterceptorFn = (req, next) => {
  if (!req.url.startsWith('/api') || req.url.startsWith('/api/v1/public/')) {
    return next(req);
  }

  const isStateChanging = STATE_CHANGING_METHODS.has(req.method.toUpperCase());
  const isLoginRequest = req.url.includes('/auth/login');

  if (isStateChanging && !isLoginRequest) {
    const csrfToken = readCookie(CSRF_COOKIE_NAME);
    if (csrfToken) {
      return next(
        req.clone({
          withCredentials: true,
          setHeaders: {
            [CSRF_HEADER_NAME]: csrfToken,
          },
        }),
      );
    }
  }

  return next(req.clone({ withCredentials: true }));
};
