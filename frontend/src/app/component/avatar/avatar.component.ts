import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  input,
  signal,
} from '@angular/core';
import { initialsOf } from '../../core/utils/core-format';

export type AvatarSize = 'xs' | 'sm' | 'md' | 'lg';
export type AvatarShape = 'circle' | 'rounded';
export type AvatarTone = 'neutral' | 'primary';

@Component({
  selector: 'app-avatar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    :host {
      display: inline-flex;
      flex-shrink: 0;
      vertical-align: middle;
    }

    .sr-avatar-cmp {
      position: relative;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      overflow: hidden;
      border: 1px solid var(--border-subtle);
      background-color: var(--surface-hover);
      color: var(--text-primary);
      font-weight: 600;
      line-height: 1;
      user-select: none;
    }

    .sr-avatar-cmp--circle {
      border-radius: 9999px;
    }

    .sr-avatar-cmp--rounded {
      border-radius: 8px;
    }

    .sr-avatar-cmp--primary {
      background-color: var(--action-primary-bg);
      color: var(--action-primary-fg);
      border-color: transparent;
    }

    .sr-avatar-cmp--xs {
      width: 26px;
      height: 26px;
      font-size: 0.7rem;
    }

    .sr-avatar-cmp--sm {
      width: 32px;
      height: 32px;
      font-size: 0.75rem;
    }

    .sr-avatar-cmp--md {
      width: 34px;
      height: 34px;
      font-size: 0.8125rem;
    }

    .sr-avatar-cmp--lg {
      width: 52px;
      height: 52px;
      font-size: 1.125rem;
    }

    .sr-avatar-cmp--lg.sr-avatar-cmp--rounded {
      border-radius: 14px;
      background-color: var(--bg-surface);
    }

    .sr-avatar-cmp__img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }

    .sr-avatar-cmp__wrap {
      position: relative;
      display: inline-flex;
    }

    .sr-avatar-cmp__dot {
      position: absolute;
      right: -1px;
      bottom: -1px;
      width: 9px;
      height: 9px;
      border-radius: 9999px;
      background-color: var(--status-success);
      border: 2px solid var(--bg-surface);
    }
  `,
  template: `
    <span class="sr-avatar-cmp__wrap">
      <span
        class="sr-avatar-cmp"
        [class]="'sr-avatar-cmp sr-avatar-cmp--' + size() + ' sr-avatar-cmp--' + shape() + (tone() === 'primary' ? ' sr-avatar-cmp--primary' : '')"
        [attr.aria-hidden]="showImage() ? null : 'true'"
      >
        @if (showImage()) {
          <img
            class="sr-avatar-cmp__img"
            [src]="normalizedSrc()"
            [alt]="name()"
            loading="lazy"
            (error)="imgFailed.set(true)"
          />
        } @else {
          <span>{{ initial() }}</span>
        }
      </span>
      @if (online()) {
        <span class="sr-avatar-cmp__dot" aria-hidden="true"></span>
      }
    </span>
  `,
})
export class AvatarComponent {
  readonly src = input<string | null | undefined>(null);
  readonly name = input<string>('');
  readonly size = input<AvatarSize>('sm');
  readonly shape = input<AvatarShape>('circle');
  readonly tone = input<AvatarTone>('neutral');
  readonly online = input<boolean>(false);

  protected readonly imgFailed = signal(false);

  protected readonly normalizedSrc = computed(() => (this.src() ?? '').trim());
  protected readonly showImage = computed(() => Boolean(this.normalizedSrc()) && !this.imgFailed());
  protected readonly initial = computed(() => initialsOf(this.name()));

  constructor() {
    effect(() => {
      this.src();
      this.imgFailed.set(false);
    });
  }
}
