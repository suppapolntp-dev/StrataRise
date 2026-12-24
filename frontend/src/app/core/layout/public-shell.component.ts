import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-public-shell',
  imports: [RouterOutlet, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    .pub-shell {
      min-height: 100vh;
      display: flex;
      flex-direction: column;
      background-color: var(--bg-canvas);
      color: var(--text-primary);
    }
    .pub-header {
      height: 56px;
      border-bottom: 1px solid var(--border-subtle);
      background-color: var(--bg-surface);
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0 var(--space-6);
    }
    .pub-brand {
      font-weight: 700;
      font-size: 0.95rem;
      letter-spacing: -0.02em;
      color: var(--text-primary);
      text-decoration: none;
    }
    .pub-main {
      flex: 1;
      width: 100%;
      max-width: 960px;
      margin: 0 auto;
      padding: var(--space-8) var(--space-4);
    }
    .pub-footer {
      border-top: 1px solid var(--border-subtle);
      padding: var(--space-4) var(--space-6);
      font-size: 0.75rem;
      color: var(--text-muted);
      text-align: center;
    }
  `,
  template: `
    <div class="pub-shell">
      <header class="pub-header">
        <a routerLink="/auth/login" class="pub-brand">StrataRise</a>
        <a routerLink="/auth/login" class="sr-btn sr-btn--secondary sr-btn--sm">Sign in</a>
      </header>
      <main class="pub-main">
        <router-outlet />
      </main>
      <footer class="pub-footer">
        Powered by StrataRise · Secure Recruitment & Digital Offer Portal
      </footer>
    </div>
  `,
})
export class PublicShellComponent {}
