import { Injectable, computed, inject, signal } from '@angular/core';
import { AuthSessionStore } from '../auth/auth-session.store';
import { APP_CONFIG } from '../config/app-config.token';
import { readSessionStorage, writeSessionStorage } from '../storage/safe-storage';

const API_TOGGLE_STORAGE_KEY = 'stratarise.dev.api_enabled';
const API_TOGGLE_PERMISSION = 'system.api_toggle';

@Injectable({ providedIn: 'root' })
export class ApiToggleService {
  private readonly config = inject(APP_CONFIG);
  private readonly sessionStore = inject(AuthSessionStore);

  readonly isApiEnabled = signal<boolean>(this.readInitialState());

  readonly canToggleApi = computed(() => {
    return this.config.enableApiToggle && this.sessionStore.hasPermission(API_TOGGLE_PERMISSION);
  });

  readonly isBlockingActive = computed(() => {
    return this.canToggleApi() && !this.isApiEnabled();
  });

  setEnabled(enabled: boolean): void {
    if (!this.canToggleApi()) {
      return;
    }
    this.isApiEnabled.set(enabled);
    writeSessionStorage(API_TOGGLE_STORAGE_KEY, String(enabled));
  }

  toggle(): void {
    if (!this.canToggleApi()) {
      return;
    }
    this.setEnabled(!this.isApiEnabled());
  }

  private readInitialState(): boolean {
    const saved = readSessionStorage(API_TOGGLE_STORAGE_KEY);
    if (saved === 'false') {
      return false;
    }
    return true;
  }
}
