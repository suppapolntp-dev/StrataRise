import { Injectable, signal } from '@angular/core';

export type SupportedLanguage = 'th' | 'en';

const STORAGE_KEY = 'stratarise.lang';

@Injectable({ providedIn: 'root' })
export class LanguageService {
  readonly language = signal<SupportedLanguage>(this.readInitialLanguage());

  setLanguage(lang: SupportedLanguage): void {
    this.language.set(lang);
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(STORAGE_KEY, lang);
    }
  }

  toggle(): void {
    const next: SupportedLanguage = this.language() === 'th' ? 'en' : 'th';
    this.setLanguage(next);
  }

  private readInitialLanguage(): SupportedLanguage {
    if (typeof localStorage === 'undefined') {
      return 'th';
    }
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved === 'en' ? 'en' : 'th';
  }
}
