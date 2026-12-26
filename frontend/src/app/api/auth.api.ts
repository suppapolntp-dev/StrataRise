import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { APP_CONFIG } from '../core/config/app-config.token';
import { AuthSessionStore } from '../core/auth/auth-session.store';
import { AuthMeDto, LoginRequestDto, SwitchContextRequestDto } from '../types/auth/auth.types';

@Injectable({ providedIn: 'root' })
export class AuthApi {
  private readonly http = inject(HttpClient);
  private readonly config = inject(APP_CONFIG);
  private readonly sessionStore = inject(AuthSessionStore);

  login(request: LoginRequestDto): Observable<AuthMeDto> {
    return this.http
      .post<AuthMeDto>(`${this.config.apiBaseUrl}/auth/login`, request)
      .pipe(tap((me) => this.sessionStore.setSession(me)));
  }

  getMe(): Observable<AuthMeDto> {
    return this.http
      .get<AuthMeDto>(`${this.config.apiBaseUrl}/auth/me`)
      .pipe(tap((me) => this.sessionStore.setSession(me)));
  }

  switchContext(request: SwitchContextRequestDto): Observable<AuthMeDto> {
    return this.http
      .post<AuthMeDto>(`${this.config.apiBaseUrl}/auth/switch-context`, request)
      .pipe(tap((me) => this.sessionStore.setSession(me)));
  }

  logout(): Observable<void> {
    return this.http
      .post<void>(`${this.config.apiBaseUrl}/auth/logout`, {})
      .pipe(tap(() => this.sessionStore.clearSession()));
  }

  verifyPassword(password: string): Observable<{ verified: boolean }> {
    return this.http.post<{ verified: boolean }>(`${this.config.apiBaseUrl}/auth/verify-password`, {
      password,
    });
  }
}
