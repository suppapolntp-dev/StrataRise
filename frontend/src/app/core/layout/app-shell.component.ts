import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  HostListener,
  computed,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { AuthApi } from '../../api/auth.api';
import { AvatarComponent } from '../../component/avatar/avatar.component';
import { NotificationBellComponent } from '../../component/notification-bell/notification-bell.component';
import { StatusIndicatorComponent } from '../../component/status-indicator/status-indicator.component';
import { AuthSessionStore } from '../auth/auth-session.store';
import { ApiToggleService } from '../http/api-toggle.service';
import { LanguageService } from '../i18n/language.service';
import {
  WORKSPACE_DEFINITIONS,
  WorkspaceDefinition,
  WorkspaceNavItem,
} from '../navigation/workspace-nav.config';
import { ThemeService } from '../theme/theme.service';

@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, StatusIndicatorComponent, AvatarComponent, NotificationBellComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './app-shell.component.css',
  templateUrl: './app-shell.component.html',
})
export class AppShellComponent {
  private readonly router = inject(Router);
  private readonly authApi = inject(AuthApi);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly sessionStore = inject(AuthSessionStore);
  protected readonly apiToggle = inject(ApiToggleService);
  protected readonly languageService = inject(LanguageService);
  protected readonly themeService = inject(ThemeService);

  protected readonly currentUrl = signal(
    this.router.url && this.router.url !== '/'
      ? this.router.url
      : typeof window !== 'undefined'
        ? window.location.pathname
        : '/',
  );
  protected readonly isSidebarCollapsed = signal(false);
  protected readonly isMobileMenuOpen = signal(false);
  protected readonly isAppSwitcherOpen = signal(false);
  protected readonly isProfileMenuOpen = signal(false);
  protected readonly searchQuery = signal('');
  protected readonly isSearchOpen = signal(false);
  protected readonly isSwitchingContext = signal(false);

  protected readonly isThai = computed(() => this.languageService.language() === 'th');

  protected readonly availableWorkspaces = computed<WorkspaceDefinition[]>(() => {
    const result: WorkspaceDefinition[] = [];
    for (const ws of WORKSPACE_DEFINITIONS) {
      if (ws.requiredPermission && !this.sessionStore.hasPermission(ws.requiredPermission)) {
        continue;
      }
      const allowedItems = ws.items.filter((item) => {
        return !item.requiredPermission || this.sessionStore.hasPermission(item.requiredPermission);
      });
      if (allowedItems.length > 0) {
        result.push({ ...ws, items: allowedItems });
      }
    }
    return result;
  });

  protected readonly activeWorkspace = computed<WorkspaceDefinition>(() => {
    const url = this.currentUrl();
    const list = this.availableWorkspaces();
    const matched = list.find((ws) => url.startsWith(ws.baseRoute));
    return matched ?? list[0] ?? WORKSPACE_DEFINITIONS[0];
  });

  protected readonly canSwitchWorkspace = computed(() => this.availableWorkspaces().length > 1);

  protected readonly activeCompany = computed(() => {
    const companyId = this.sessionStore.activeCompanyId();
    const companies = this.sessionStore.companies();
    return companies.find((c) => c.id === companyId) ?? companies[0] ?? null;
  });

  protected readonly activeBranch = computed(() => {
    const branchId = this.sessionStore.activeBranchId();
    const branches = this.sessionStore.branches();
    return branches.find((b) => b.id === branchId) ?? null;
  });

  protected readonly searchResults = computed<
    Array<{ workspace: WorkspaceDefinition; item: WorkspaceNavItem }>
  >(() => {
    const q = this.searchQuery().trim().toLowerCase();
    if (!q) {
      return [];
    }
    const matches: Array<{ workspace: WorkspaceDefinition; item: WorkspaceNavItem }> = [];
    for (const ws of this.availableWorkspaces()) {
      for (const item of ws.items) {
        const hay = `${item.labelTh} ${item.labelEn} ${ws.labelTh} ${ws.labelEn}`.toLowerCase();
        if (hay.includes(q)) {
          matches.push({ workspace: ws, item });
        }
      }
    }
    return matches;
  });

  constructor() {
    this.router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((event) => {
        this.currentUrl.set(event.urlAfterRedirects);
        this.closeAllOverlays();
      });
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.closeAllOverlays();
  }

  protected toggleSidebarCollapse(): void {
    this.isSidebarCollapsed.update((current) => !current);
  }

  protected toggleMobileMenu(): void {
    this.isMobileMenuOpen.update((current) => !current);
    this.isAppSwitcherOpen.set(false);
    this.isProfileMenuOpen.set(false);
  }

  protected toggleAppSwitcher(): void {
    this.isAppSwitcherOpen.update((current) => !current);
    this.isProfileMenuOpen.set(false);
    this.isSearchOpen.set(false);
  }

  protected toggleProfileMenu(): void {
    this.isProfileMenuOpen.update((current) => !current);
    this.isAppSwitcherOpen.set(false);
    this.isSearchOpen.set(false);
  }

  protected closeAllOverlays(): void {
    this.isAppSwitcherOpen.set(false);
    this.isProfileMenuOpen.set(false);
    this.isMobileMenuOpen.set(false);
    this.isSearchOpen.set(false);
  }

  protected onSearchInput(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.searchQuery.set(value);
    this.isSearchOpen.set(value.trim().length > 0);
  }

  protected navigateFromSearch(route: string): void {
    this.searchQuery.set('');
    this.isSearchOpen.set(false);
    void this.router.navigateByUrl(route);
  }

  protected toggleApi(): void {
    this.apiToggle.toggle();
    const url = this.router.url;
    void this.router.navigateByUrl('/', { skipLocationChange: true }).then(() => {
      void this.router.navigateByUrl(url);
    });
  }

  protected switchCompany(companyId: string): void {
    const branches = this.sessionStore.branches().filter((b) => b.companyId === companyId);
    const defaultBranch = branches.find((b) => b.isHq) ?? branches[0] ?? null;

    this.isSwitchingContext.set(true);
    this.authApi
      .switchContext({ companyId, branchId: defaultBranch?.id ?? null })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.isSwitchingContext.set(false);
          this.isProfileMenuOpen.set(false);
        },
        error: () => {
          this.isSwitchingContext.set(false);
        },
      });
  }

  protected openSelectCompany(): void {
    this.isProfileMenuOpen.set(false);
    void this.router.navigateByUrl('/auth/select-company');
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
