import { Injectable, signal } from '@angular/core';
import { readLocalStorage, writeLocalStorage } from '../storage/safe-storage';

export type SupportedLanguage = 'th' | 'en';

const STORAGE_KEY = 'stratarise.lang';

@Injectable({ providedIn: 'root' })
export class LanguageService {
  readonly language = signal<SupportedLanguage>(this.readInitialLanguage());

  constructor() {
    this.syncDocumentLang(this.language());
  }

  setLanguage(lang: SupportedLanguage): void {
    this.language.set(lang);
    writeLocalStorage(STORAGE_KEY, lang);
    this.syncDocumentLang(lang);
  }

  toggle(): void {
    const next: SupportedLanguage = this.language() === 'th' ? 'en' : 'th';
    this.setLanguage(next);
  }

  private readInitialLanguage(): SupportedLanguage {
    const saved = readLocalStorage(STORAGE_KEY);
    return saved === 'en' ? 'en' : 'th';
  }

  private syncDocumentLang(lang: SupportedLanguage): void {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = lang;
    }
  }
}
