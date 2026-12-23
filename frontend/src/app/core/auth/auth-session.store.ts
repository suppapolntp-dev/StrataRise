import { Injectable, computed, signal } from '@angular/core';
import { AuthMeDto, BranchOptionDto, CompanyOptionDto } from '../../types/auth/auth.types';

@Injectable({ providedIn: 'root' })
export class AuthSessionStore {
  readonly user = signal<AuthMeDto | null>(null);
  readonly isInitialized = signal(false);

  readonly isAuthenticated = computed(() => this.user() !== null);
  readonly companies = computed<CompanyOptionDto[]>(() => this.user()?.companies ?? []);
  readonly branches = computed<BranchOptionDto[]>(() => this.user()?.branches ?? []);
  readonly permissions = computed<string[]>(() => this.user()?.permissions ?? []);
  readonly enabledModules = computed<string[]>(() => this.user()?.enabledModules ?? []);
  readonly activeCompanyId = computed<string | null>(() => this.user()?.activeCompanyId ?? null);
  readonly activeBranchId = computed<string | null>(() => this.user()?.activeBranchId ?? null);

  setSession(me: AuthMeDto): void {
    this.user.set(me);
    this.isInitialized.set(true);
  }

  clearSession(): void {
    this.user.set(null);
    this.isInitialized.set(true);
  }

  markInitialized(): void {
    this.isInitialized.set(true);
  }

  hasPermission(permissionKey: string): boolean {
    return this.permissions().includes(permissionKey);
  }

  hasModule(moduleKey: string): boolean {
    return this.enabledModules().includes(moduleKey);
  }
}
