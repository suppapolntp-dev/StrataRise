import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { ProblemDetails } from '../../types/common/api-response.types';
import { AuthSessionStore } from '../auth/auth-session.store';

export function toProblemDetails(error: HttpErrorResponse): ProblemDetails {
  const headerCorrelationId = error.headers?.get('X-Correlation-Id') ?? undefined;
  const payload = error.error;

  if (payload && typeof payload === 'object' && 'title' in payload) {
    const candidate = payload as Partial<ProblemDetails>;
    const isServerError = Number(candidate.status ?? error.status ?? 0) >= 500;
    return {
      type: candidate.type,
      title: isServerError ? 'Server Unavailable' : String(candidate.title ?? 'Request Failed'),
      status: Number(candidate.status ?? error.status ?? 0),
      detail: isServerError
        ? 'The server is temporarily unavailable. Please try again later.'
        : candidate.detail
          ? String(candidate.detail)
          : undefined,
      instance: candidate.instance ? String(candidate.instance) : undefined,
      correlationId: candidate.correlationId ? String(candidate.correlationId) : headerCorrelationId,
      errors: candidate.errors,
    };
  }

  if (error.status === 0 || error.status >= 500) {
    return {
      title: 'Server Unavailable',
      status: error.status,
      detail: 'The server is temporarily unavailable. Please try again later.',
      correlationId: headerCorrelationId,
    };
  }

  return {
    title: error.statusText || 'Request Failed',
    status: error.status,
    detail: 'Unable to complete the request. Please try again.',
    correlationId: headerCorrelationId,
  };
}

export const problemDetailsInterceptor: HttpInterceptorFn = (req, next) => {
  const sessionStore = inject(AuthSessionStore);
  const router = inject(Router);

  return next(req).pipe(
    catchError((error: unknown) => {
      if (!(error instanceof HttpErrorResponse)) {
        return throwError(() => error);
      }

      const isAuthProbe = req.url.includes('/auth/login') || req.url.includes('/auth/me');
      if (error.status === 401 && !isAuthProbe) {
        sessionStore.clearSession();
        void router.navigateByUrl('/auth/login');
      }

      const normalized = new HttpErrorResponse({
        headers: error.headers,
        status: error.status,
        statusText: error.statusText,
        url: error.url ?? req.url,
        error: toProblemDetails(error),
      });

      return throwError(() => normalized);
    }),
  );
};
