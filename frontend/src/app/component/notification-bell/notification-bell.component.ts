import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  HostListener,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { NotificationItemDto, NotificationsApi } from '../../api/notifications.api';
import { LanguageService } from '../../core/i18n/language.service';
import { formatDateShort } from '../../core/utils/core-format';

@Component({
  selector: 'app-notification-bell',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div style="position: relative;">
      <button
        type="button"
        class="sr-btn sr-btn--ghost sr-btn--sm"
        style="width: 36px; height: 36px; padding: 0; position: relative;"
        [attr.aria-label]="isThai() ? 'การแจ้งเตือน' : 'Notifications'"
        [attr.aria-expanded]="open()"
        (click)="toggle($event)"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
          <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
        </svg>
        @if (unreadCount() > 0) {
          <span
            aria-hidden="true"
            style="position: absolute; top: 6px; right: 6px; width: 8px; height: 8px; border-radius: 50%; background: var(--status-danger);"
          ></span>
        }
      </button>

      @if (open()) {
        <div
          role="dialog"
          [attr.aria-label]="isThai() ? 'การแจ้งเตือน' : 'Notifications'"
          (click)="$event.stopPropagation()"
          style="position: absolute; top: calc(100% + 8px); right: 0; width: 340px; max-width: calc(100vw - 24px); background: var(--bg-surface-elevated); border: 1px solid var(--border-subtle); border-radius: var(--radius-lg); box-shadow: var(--shadow-popover); z-index: var(--z-popover); overflow: hidden;"
        >
          <div style="display: flex; align-items: center; justify-content: space-between; padding: 12px 14px; border-bottom: 1px solid var(--border-subtle);">
            <strong style="font-size: 0.875rem;">
              {{ isThai() ? 'การแจ้งเตือน' : 'Notifications' }}
              @if (unreadCount() > 0) {
                <span class="sr-cell-sub tabular-nums">({{ unreadCount() }})</span>
              }
            </strong>
            @if (unreadCount() > 0) {
              <button type="button" class="sr-link-btn" style="font-size: 0.78rem;" (click)="markAllRead()">
                {{ isThai() ? 'อ่านทั้งหมด' : 'Mark all read' }}
              </button>
            }
          </div>

          <div style="max-height: 360px; overflow-y: auto;">
            @if (loading() && items().length === 0) {
              <div class="sr-cell-sub" style="padding: 20px; text-align: center;">
                {{ isThai() ? 'กำลังโหลด...' : 'Loading...' }}
              </div>
            } @else if (items().length === 0) {
              <div class="sr-cell-sub" style="padding: 24px; text-align: center;">
                {{ isThai() ? 'ยังไม่มีการแจ้งเตือนใหม่' : 'No notifications yet' }}
              </div>
            } @else {
              @for (item of items(); track item.id) {
                <button
                  type="button"
                  (click)="onSelect(item)"
                  style="width: 100%; text-align: left; padding: 12px 14px; border: none; border-bottom: 1px solid var(--border-subtle); background: transparent; cursor: pointer; display: flex; gap: 10px; align-items: flex-start;"
                  [style.opacity]="item.isRead ? '0.68' : '1'"
                >
                  <span
                    aria-hidden="true"
                    style="width: 7px; height: 7px; border-radius: 50%; margin-top: 6px; flex-shrink: 0;"
                    [style.background]="item.isRead ? 'var(--border-strong)' : 'var(--status-info)'"
                  ></span>
                  <div style="min-width: 0; flex: 1;">
                    <div style="font-size: 0.84rem; color: var(--text-primary);" [style.font-weight]="item.isRead ? '400' : '600'">
                      {{ item.title }}
                    </div>
                    <div class="sr-cell-sub" style="font-size: 0.78rem; margin-top: 2px; line-height: 1.4;">
                      {{ item.message }}
                    </div>
                    <div class="sr-cell-sub tabular-nums" style="font-size: 0.72rem; margin-top: 4px;">
                      {{ fmtDate(item.createdAt) }}
                    </div>
                  </div>
                </button>
              }
            }
          </div>
        </div>
      }
    </div>
  `,
})
export class NotificationBellComponent implements OnInit {
  private readonly api = inject(NotificationsApi);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly languageService = inject(LanguageService);
  protected readonly isThai = computed(() => this.languageService.language() === 'th');

  protected readonly open = signal(false);
  protected readonly loading = signal(false);
  protected readonly unreadCount = signal(0);
  protected readonly items = signal<NotificationItemDto[]>([]);
  protected readonly fmtDate = formatDateShort;

  ngOnInit(): void {
    this.refresh();
  }

  @HostListener('document:click')
  onDocumentClick(): void {
    this.open.set(false);
  }

  protected toggle(event: Event): void {
    event.stopPropagation();
    const next = !this.open();
    this.open.set(next);
    if (next) {
      this.refresh();
    }
  }

  protected refresh(): void {
    this.loading.set(true);
    this.api
      .list()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          this.unreadCount.set(res.unreadCount);
          this.items.set(res.items);
          this.loading.set(false);
        },
        error: () => {
          this.loading.set(false);
        },
      });
  }

  protected onSelect(item: NotificationItemDto): void {
    if (!item.isRead) {
      this.api
        .markRead(item.id)
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: () => this.refresh(),
          error: () => {},
        });
    }
    this.open.set(false);
    if (item.linkRoute) {
      this.router.navigateByUrl(item.linkRoute);
    }
  }

  protected markAllRead(): void {
    this.api
      .markAllRead()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => this.refresh(),
        error: () => {},
      });
  }
}
