import { Injectable, signal } from '@angular/core';
import { readLocalStorage, writeLocalStorage } from '../storage/safe-storage';

export type AppTheme = 'light' | 'dark';

const STORAGE_KEY = 'stratarise.theme';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  readonly theme = signal<AppTheme>(this.readInitialTheme());

  constructor() {
    this.applyTheme(this.theme());
  }

  setTheme(theme: AppTheme): void {
    this.theme.set(theme);
    writeLocalStorage(STORAGE_KEY, theme);
    this.applyTheme(theme);
  }

  toggle(): void {
    const next: AppTheme = this.theme() === 'light' ? 'dark' : 'light';
    this.setTheme(next);
  }

  private readInitialTheme(): AppTheme {
    const saved = readLocalStorage(STORAGE_KEY);
    if (saved === 'dark' || saved === 'light') {
      return saved;
    }
    if (typeof window !== 'undefined' && window.matchMedia) {
      return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
    return 'light';
  }

  private applyTheme(theme: AppTheme): void {
    if (typeof document === 'undefined') {
      return;
    }
    document.documentElement.setAttribute('data-theme', theme);
    const meta = document.querySelector('meta[name="theme-color"]:not([media])');
    if (meta) {
      meta.setAttribute('content', theme === 'dark' ? '#0b0b0c' : '#ffffff');
    }
  }
}
