import { Injectable, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class ApiToggleService {
  readonly isApiEnabled = signal(true);

  setEnabled(enabled: boolean): void {
    this.isApiEnabled.set(enabled);
  }

  toggle(): void {
    this.isApiEnabled.update((current) => !current);
  }
}
