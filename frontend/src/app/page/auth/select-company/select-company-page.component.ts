import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthApi } from '../../../api/auth.api';
import { StatusIndicatorComponent } from '../../../component/status-indicator/status-indicator.component';
import { AuthSessionStore } from '../../../core/auth/auth-session.store';
import { LanguageService } from '../../../core/i18n/language.service';
import { CompanyOptionDto } from '../../../types/auth/auth.types';
import { ProblemDetails } from '../../../types/common/api-response.types';

@Component({
  selector: 'app-select-company-page',
  imports: [StatusIndicatorComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    .context-shell {
      min-height: 100vh;
      min-height: 100dvh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: var(--space-6) var(--space-4);
      background-color: var(--bg-surface);
    }

    .context-card {
      width: 100%;
      max-width: 560px;
      background-color: var(--bg-surface-elevated);
      border: 1px solid var(--border-subtle);
      border-radius: var(--radius-lg);
      padding: var(--space-8);
      display: flex;
      flex-direction: column;
      gap: var(--space-6);
    }

    .context-title {
      margin: 0;
      font-size: 1.25rem;
      font-weight: 600;
      color: var(--text-primary);
    }

    .context-subtitle {
      margin: var(--space-1) 0 0;
      font-size: 0.875rem;
      color: var(--text-secondary);
    }

    .company-list {
      display: flex;
      flex-direction: column;
      gap: var(--space-2);
    }

    .company-item {
      width: 100%;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--space-3);
      padding: var(--space-4);
      border: 1px solid var(--border-subtle);
      border-radius: var(--radius-md);
      background-color: var(--bg-canvas);
      color: var(--text-primary);
      text-align: left;
      font-family: inherit;
      cursor: pointer;
      transition: background-color var(--transition-fast), border-color var(--transition-fast);
    }

    @media (hover: hover) {
      .company-item:hover:not(:disabled) {
        background-color: var(--surface-hover);
        border-color: var(--border-strong);
      }
    }

    .company-item__name {
      display: block;
      font-size: 0.9375rem;
      font-weight: 500;
    }

    .company-item__code {
      display: block;
      font-size: 0.75rem;
      color: var(--text-muted);
      margin-top: 2px;
    }

    .context-footer {
      display: flex;
      justify-content: flex-end;
      padding-top: var(--space-4);
      border-top: 1px solid var(--border-subtle);
    }
  `,
  template: `
    <main class="context-shell">
      <section class="context-card">
        <div>
          <h1 class="context-title">{{ isThai() ? 'เลือกบริษัทที่ต้องการใช้งาน' : 'Select company' }}</h1>
          <p class="context-subtitle">
            {{ isThai() ? 'บัญชีของคุณสามารถเข้าถึงได้หลายบริษัทในเครือ' : 'Your account has access to multiple companies.' }}
          </p>
        </div>

        @if (errorMessage()) {
          <div class="sr-error-banner" role="alert">
            <app-status-indicator tone="danger" [label]="errorMessage()!" />
          </div>
        }

        <div class="company-list">
          @for (company of sessionStore.companies(); track company.id) {
            <button
              type="button"
              class="company-item"
              [disabled]="isSwitching()"
              (click)="selectCompany(company)"
            >
              <span>
                <span class="company-item__name">
                  {{ isThai() ? company.nameTh : company.nameEn }}
                </span>
                <span class="company-item__code tabular-nums">{{ company.code }}</span>
              </span>
              @if (company.isDefault) {
                <app-status-indicator tone="neutral" [label]="isThai() ? 'ค่าเริ่มต้น' : 'Default'" />
              }
            </button>
          } @empty {
            <p class="context-subtitle">
              {{ isThai() ? 'ไม่พบข้อมูลบริษัทที่บัญชีนี้เข้าถึงได้' : 'No accessible companies found.' }}
            </p>
          }
        </div>

        <div class="context-footer">
          <button type="button" class="sr-btn sr-btn--secondary" (click)="logout()">
            {{ isThai() ? 'ออกจากระบบ' : 'Sign out' }}
          </button>
        </div>
      </section>
    </main>
  `,
})
export class SelectCompanyPageComponent {
  private readonly authApi = inject(AuthApi);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly sessionStore = inject(AuthSessionStore);
  protected readonly languageService = inject(LanguageService);

  protected readonly isThai = computed(() => this.languageService.language() === 'th');
  protected readonly isSwitching = signal(false);
  protected readonly errorMessage = signal<string | null>(null);

  protected selectCompany(company: CompanyOptionDto): void {
    const companyBranches = this.sessionStore.branches().filter((b) => b.companyId === company.id);
    const defaultBranch = companyBranches.find((b) => b.isHq) ?? companyBranches[0] ?? null;

    this.isSwitching.set(true);
    this.errorMessage.set(null);

    this.authApi
      .switchContext({
        companyId: company.id,
        branchId: defaultBranch ? defaultBranch.id : null,
      })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isSwitching.set(false)),
      )
      .subscribe({
        next: () => {
          void this.router.navigateByUrl('/core/dashboard');
        },
        error: (err: HttpErrorResponse) => {
          const problem = err.error as Partial<ProblemDetails> | null;
          this.errorMessage.set(problem?.detail || problem?.title || 'Unable to switch company.');
        },
      });
  }

  protected logout(): void {
    this.authApi
      .logout()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => void this.router.navigateByUrl('/auth/login'),
        error: () => {
          this.sessionStore.clearSession();
          void this.router.navigateByUrl('/auth/login');
        },
      });
  }
}
