import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { throwError } from 'rxjs';
import { ProblemDetails } from '../../types/common/api-response.types';
import { LanguageService } from '../i18n/language.service';
import { ApiToggleService } from './api-toggle.service';

export const apiToggleInterceptor: HttpInterceptorFn = (req, next) => {
  const apiToggleService = inject(ApiToggleService);
  const languageService = inject(LanguageService);

  if (!req.url.startsWith('/api')) {
    return next(req);
  }

  if (!apiToggleService.isBlockingActive()) {
    return next(req);
  }

  const isThai = languageService.language() === 'th';
  const problem: ProblemDetails = {
    type: 'https://httpstatuses.com/503',
    title: isThai ? 'API ถูกปิดสำหรับการทดสอบ (API: OFF)' : 'API Disabled for Testing (API: OFF)',
    status: 503,
    detail: isThai
      ? 'ระบบจำลองสถานะขาดการเชื่อมต่อ API เพื่อตรวจสอบว่าหน้าจอนี้ไม่ได้ Hardcode ข้อมูลไว้'
      : 'API traffic is paused to verify this screen has no hardcoded fallback data.',
    instance: req.url,
  };

  return throwError(
    () =>
      new HttpErrorResponse({
        status: 503,
        statusText: 'Service Unavailable',
        url: req.url,
        error: problem,
      }),
  );
};
