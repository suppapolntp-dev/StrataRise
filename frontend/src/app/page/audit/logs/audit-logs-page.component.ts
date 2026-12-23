import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { AdminApi } from '../../../api/admin.api';
import { SlideOverDrawerComponent } from '../../../component/drawer/slide-over-drawer.component';
import { EmptyStateComponent } from '../../../component/empty-state/empty-state.component';
import { ComboOption, SelectDropdownComponent } from '../../../component/select-dropdown/select-dropdown.component';
import { StatusIndicatorComponent } from '../../../component/status-indicator/status-indicator.component';
import { LanguageService } from '../../../core/i18n/language.service';
import { formatDateShort, formatTimeShort, statusToneOf } from '../../../core/utils/core-format';
import { AuditLogDto } from '../../../types/admin/admin.types';

interface DiffFieldRow {
  key: string;
  oldText: string;
  newText: string;
  changed: boolean;
}

@Component({
  selector: 'app-audit-logs-page',
  imports: [FormsModule, StatusIndicatorComponent, EmptyStateComponent, SlideOverDrawerComponent, SelectDropdownComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="sr-page">
      <header class="sr-page-header">
        <div class="sr-page-heading">
          <div class="sr-title-row">
            <h1 class="sr-page-title">
              {{ isThai() ? 'ประวัติการใช้งาน (Audit Logs)' : 'Immutable Audit Log' }}
            </h1>
            <span class="sr-title-count">{{ totalCount() }}</span>
          </div>
          <p class="sr-page-subtitle">
            {{
              isThai()
                ? 'บันทึกแบบแก้ไขย้อนหลังไม่ได้ พร้อมเปรียบเทียบค่าก่อนและหลังการเปลี่ยนแปลง'
                : 'Append-only record of workspace security and configuration events'
            }}
          </p>
        </div>
        <div class="sr-header-actions">
          <div class="sr-mode-chips" role="group">
            <button
              type="button"
              class="sr-mode-chip"
              [class.is-active]="viewMode() === 'TABLE'"
              (click)="setViewMode('TABLE')"
            >
              {{ isThai() ? 'ตาราง' : 'Table' }}
            </button>
            <button
              type="button"
              class="sr-mode-chip"
              [class.is-active]="viewMode() === 'TIMELINE'"
              (click)="setViewMode('TIMELINE')"
            >
              {{ isThai() ? 'ไทม์ไลน์' : 'Timeline' }}
            </button>
          </div>
          <button
            type="button"
            class="sr-btn sr-btn--secondary sr-btn--sm"
            [disabled]="logs().length === 0"
            (click)="exportCsv()"
          >
            {{ isThai() ? 'ส่งออก CSV' : 'Export CSV' }}
          </button>
        </div>
      </header>

      <!-- Compact Filter Toolbar (Geist FilterParams style) -->
      <div class="sr-toolbar">
        <div class="sr-toolbar__left">
          <input
            type="search"
            class="sr-field-input sr-toolbar__search--wide"
            [(ngModel)]="entityFilter"
            (keyup.enter)="applyFilters()"
            [placeholder]="
              isThai() ? 'กรอง Entity (เช่น Tenant, Role, LEAVE)...' : 'Filter entity name...'
            "
          />
          <app-select-dropdown
            style="min-width: 150px;"
            size="sm"
            [options]="moduleFilterOptions()"
            [value]="moduleFilter"
            (valueChange)="moduleFilter = $event; applyFilters()"
            [ariaLabel]="isThai() ? 'โมดูล' : 'Module'"
          />
          <app-select-dropdown
            style="min-width: 150px;"
            size="sm"
            [options]="actionFilterOptions()"
            [value]="actionFilter"
            (valueChange)="actionFilter = $event; applyFilters()"
            [ariaLabel]="isThai() ? 'Action' : 'Action'"
          />
          <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="applyFilters()">
            {{ isThai() ? 'กรองข้อมูล' : 'Apply' }}
          </button>
          @if (hasActiveFilters()) {
            <button type="button" class="sr-btn sr-btn--ghost sr-btn--sm" (click)="clearFilters()">
              {{ isThai() ? 'ล้างตัวกรอง' : 'Clear filters' }}
            </button>
          }
        </div>
      </div>

      @if (errorMessage()) {
        <div class="sr-error-banner" role="alert">
          <app-status-indicator
            tone="danger"
            [label]="isThai() ? 'โหลด Audit Logs ไม่สำเร็จ' : 'Failed to load audit logs'"
          />
          <p class="sr-error-banner__detail">{{ errorMessage() }}</p>
          <div>
            <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="load()">
              {{ isThai() ? 'ลองใหม่อีกครั้ง' : 'Retry' }}
            </button>
          </div>
        </div>
      } @else if (isLoading() && logs().length === 0) {
        <div class="sr-panel sr-skeleton-stack">
          <div class="skeleton-block sr-skeleton-row"></div>
          <div class="skeleton-block sr-skeleton-row"></div>
          <div class="skeleton-block sr-skeleton-row"></div>
          <div class="skeleton-block sr-skeleton-row"></div>
        </div>
      } @else if (logs().length === 0) {
        <div class="sr-panel">
          <app-empty-state
            [title]="
              hasActiveFilters()
                ? (isThai() ? 'ไม่พบบันทึกที่ตรงกับตัวกรอง' : 'No audit events match filters')
                : (isThai() ? 'ไม่พบบันทึกประวัติการใช้งาน' : 'No audit logs found')
            "
            [actionLabel]="hasActiveFilters() ? (isThai() ? 'ล้างตัวกรอง' : 'Clear filters') : null"
            (action)="clearFilters()"
          />
        </div>
      } @else if (viewMode() === 'TIMELINE') {
        <div class="sr-panel">
          <div class="sr-entity-list">
            @for (log of logs(); track log.id) {
              <button type="button" class="sr-entity-row is-clickable" (click)="openDetail(log)">
                <div class="sr-entity-main">
                  <div class="sr-row-inline">
                    <app-status-indicator [tone]="actionTone(log.action)" [label]="log.action" />
                    <span class="sr-cell-strong">{{ log.entityName }}</span>
                    <span class="sr-mono-id">{{ log.moduleKey }}</span>
                  </div>
                  <span class="sr-entity-meta">
                    IP: {{ log.ipAddress || '—' }} · Corr: {{ log.correlationId }}
                  </span>
                </div>
                <div class="sr-entity-right">
                  <span class="sr-mono-id" [title]="log.occurredAt">
                    {{ fmtDate(log.occurredAt) }} {{ fmtTime(log.occurredAt) }}
                  </span>
                  <span class="sr-link-btn">{{ isThai() ? 'ดู Diff ›' : 'Diff ›' }}</span>
                </div>
              </button>
            }
          </div>
        </div>
      } @else {
        <div class="sr-table-panel">
          <div class="sr-table-scroll">
            <table class="sr-table">
              <thead>
                <tr>
                  <th>Action</th>
                  <th>{{ isThai() ? 'โมดูล' : 'Module' }}</th>
                  <th>Entity</th>
                  <th>Correlation ID</th>
                  <th>IP</th>
                  <th class="col-numeric">{{ isThai() ? 'เวลา' : 'Occurred' }}</th>
                  <th class="col-numeric">{{ isThai() ? 'ตรวจสอบ' : 'Inspect' }}</th>
                </tr>
              </thead>
              <tbody>
                @for (log of logs(); track log.id) {
                  <tr>
                    <td>
                      <app-status-indicator [tone]="actionTone(log.action)" [label]="log.action" />
                    </td>
                    <td class="sr-mono-id">{{ log.moduleKey }}</td>
                    <td class="sr-cell-strong">{{ log.entityName }}</td>
                    <td class="sr-mono-id sr-cell-wrap" [title]="log.correlationId">
                      {{ log.correlationId }}
                    </td>
                    <td class="sr-mono-id">{{ log.ipAddress || '—' }}</td>
                    <td class="col-numeric" [title]="log.occurredAt">
                      {{ fmtDate(log.occurredAt) }} {{ fmtTime(log.occurredAt) }}
                    </td>
                    <td class="col-numeric">
                      <button type="button" class="sr-link-btn" (click)="openDetail(log)">
                        {{ isThai() ? 'ดู Diff ›' : 'Diff ›' }}
                      </button>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      }

      <!-- PG-A Pagination Bar -->
      @if (totalCount() > 0) {
        <nav class="sr-pager" aria-label="Audit logs pagination">
          <span class="sr-pager__summary">
            {{
              isThai()
                ? 'แสดง ' + rangeStart() + '–' + rangeEnd() + ' จาก ' + totalCount()
                : 'Showing ' + rangeStart() + '–' + rangeEnd() + ' of ' + totalCount()
            }}
          </span>
          <div class="sr-pager__controls">
            <button
              type="button"
              class="sr-btn sr-btn--secondary sr-btn--sm"
              [disabled]="page() <= 1"
              (click)="goToPage(page() - 1)"
            >
              ‹
            </button>
            <span>{{ isThai() ? 'หน้า' : 'Page' }}</span>
            <input
              type="number"
              class="sr-pager__input"
              [min]="1"
              [max]="totalPages()"
              [ngModel]="page()"
              (keyup.enter)="onPageJump($event)"
            />
            <span class="tabular-nums">/ {{ totalPages() }}</span>
            <button
              type="button"
              class="sr-btn sr-btn--secondary sr-btn--sm"
              [disabled]="page() >= totalPages()"
              (click)="goToPage(page() + 1)"
            >
              ›
            </button>
          </div>
        </nav>
      }

      <!-- Slide-Over Detail Drawer with Diff / Before / After Modes -->
      <app-slide-over-drawer
        [open]="selected() !== null"
        [title]="selected() ? selected()!.action + ' · ' + selected()!.entityName : ''"
        [subtitle]="selected()?.correlationId ?? null"
        width="640px"
        (close)="selected.set(null)"
      >
        @if (selected(); as log) {
          <div class="sr-form-stack">
            <dl class="sr-desc-grid">
              <div class="sr-desc-item">
                <dt>{{ isThai() ? 'โมดูล' : 'Module' }}</dt>
                <dd class="sr-mono-id">{{ log.moduleKey }}</dd>
              </div>
              <div class="sr-desc-item">
                <dt>IP Address</dt>
                <dd class="sr-mono-id">{{ log.ipAddress || '—' }}</dd>
              </div>
              <div class="sr-desc-item">
                <dt>{{ isThai() ? 'เวลาที่เกิดรายการ' : 'Occurred At' }}</dt>
                <dd class="tabular-nums">{{ fmtDate(log.occurredAt) }} {{ fmtTime(log.occurredAt) }}</dd>
              </div>
              <div class="sr-desc-item">
                <dt>Entity ID</dt>
                <dd class="sr-mono-id">{{ log.entityId || '—' }}</dd>
              </div>
            </dl>

            <div class="sr-row-between">
              <div class="sr-mode-chips" role="group">
                <button
                  type="button"
                  class="sr-mode-chip"
                  [class.is-active]="diffMode() === 'DIFF'"
                  (click)="diffMode.set('DIFF')"
                >
                  Diff
                </button>
                <button
                  type="button"
                  class="sr-mode-chip"
                  [class.is-active]="diffMode() === 'BEFORE'"
                  (click)="diffMode.set('BEFORE')"
                >
                  {{ isThai() ? 'ก่อนแก้' : 'Before' }}
                </button>
                <button
                  type="button"
                  class="sr-mode-chip"
                  [class.is-active]="diffMode() === 'AFTER'"
                  (click)="diffMode.set('AFTER')"
                >
                  {{ isThai() ? 'หลังแก้' : 'After' }}
                </button>
              </div>
              <div class="sr-row-inline">
                <button
                  type="button"
                  class="sr-btn sr-btn--ghost sr-btn--sm"
                  (click)="copyText(log.correlationId)"
                >
                  {{ isThai() ? 'คัดลอก Corr ID' : 'Copy Corr ID' }}
                </button>
                <button
                  type="button"
                  class="sr-btn sr-btn--secondary sr-btn--sm"
                  (click)="copyText(diffMode() === 'BEFORE' ? prettyJson(log.oldValues) : prettyJson(log.newValues))"
                >
                  {{ isThai() ? 'คัดลอก JSON' : 'Copy JSON' }}
                </button>
              </div>
            </div>

            @if (diffMode() === 'DIFF') {
              @if (diffRows().length > 0) {
                <div class="sr-diff-container">
                  <div class="sr-diff-header">
                    <span>Field</span>
                    <span>{{ isThai() ? 'ค่าก่อน (Old)' : 'Before' }}</span>
                    <span>{{ isThai() ? 'ค่าหลัง (New)' : 'After' }}</span>
                  </div>
                  @for (row of diffRows(); track row.key) {
                    <div class="sr-diff-row" [class.sr-diff-row--changed]="row.changed">
                      <span class="sr-diff-key">{{ row.key }}</span>
                      <span class="sr-diff-val" [class.sr-diff-val--old]="row.changed">{{ row.oldText }}</span>
                      <span class="sr-diff-val" [class.sr-diff-val--new]="row.changed">{{ row.newText }}</span>
                    </div>
                  }
                </div>
              } @else {
                <div class="sr-panel">
                  <div class="sr-panel__body sr-text-muted">
                    {{ isThai() ? 'ไม่มีข้อมูล JSON เปรียบเทียบในรายการนี้' : 'No JSON payload recorded for this event.' }}
                  </div>
                </div>
              }
            } @else if (diffMode() === 'BEFORE') {
              <pre class="sr-json-pre">{{ prettyJson(log.oldValues) }}</pre>
            } @else {
              <pre class="sr-json-pre">{{ prettyJson(log.newValues) }}</pre>
            }
          </div>
        }
      </app-slide-over-drawer>

      @if (toast()) {
        <div class="sr-toast-bar" role="status">{{ toast() }}</div>
      }
    </section>
  `,
})
export class AuditLogsPageComponent implements OnInit {
  private readonly adminApi = inject(AdminApi);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly languageService = inject(LanguageService);

  protected readonly isThai = computed(() => this.languageService.language() === 'th');

  protected readonly moduleFilterOptions = computed<ComboOption[]>(() => [
    { value: 'ALL', label: this.isThai() ? 'ทุกโมดูล' : 'All modules' },
    { value: 'platform', label: 'platform' },
    { value: 'it-admin', label: 'it-admin' },
    { value: 'integrations', label: 'integrations' },
    { value: 'core', label: 'core' },
    { value: 'auth', label: 'auth' },
  ]);

  protected readonly actionFilterOptions = computed<ComboOption[]>(() => [
    { value: 'ALL', label: this.isThai() ? 'ทุก Action' : 'All actions' },
    { value: 'CREATE', label: 'CREATE' },
    { value: 'UPDATE', label: 'UPDATE' },
    { value: 'APPROVE', label: 'APPROVE' },
    { value: 'REJECT', label: 'REJECT' },
    { value: 'DELETE', label: 'DELETE' },
    { value: 'SLICE0_SEED', label: 'SLICE0_SEED' },
  ]);
  protected readonly logs = signal<AuditLogDto[]>([]);
  protected readonly totalCount = signal(0);
  protected readonly page = signal(1);
  protected readonly pageSize = 20;
  protected readonly viewMode = signal<'TABLE' | 'TIMELINE'>('TABLE');
  protected readonly diffMode = signal<'DIFF' | 'BEFORE' | 'AFTER'>('DIFF');
  protected readonly selected = signal<AuditLogDto | null>(null);
  protected readonly isLoading = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly toast = signal<string | null>(null);

  protected entityFilter = '';
  protected moduleFilter = 'ALL';
  protected actionFilter = 'ALL';

  protected readonly totalPages = computed(() =>
    Math.max(1, Math.ceil(this.totalCount() / this.pageSize)),
  );
  protected readonly rangeStart = computed(() =>
    this.totalCount() === 0 ? 0 : (this.page() - 1) * this.pageSize + 1,
  );
  protected readonly rangeEnd = computed(() =>
    Math.min(this.totalCount(), this.page() * this.pageSize),
  );
  protected readonly hasActiveFilters = computed(
    () =>
      this.entityFilter.trim().length > 0 ||
      this.moduleFilter !== 'ALL' ||
      this.actionFilter !== 'ALL',
  );

  protected readonly diffRows = computed<DiffFieldRow[]>(() => {
    const log = this.selected();
    if (!log) return [];
    const oldObj = this.parseJsonObject(log.oldValues);
    const newObj = this.parseJsonObject(log.newValues);
    const keys = [...new Set([...Object.keys(oldObj), ...Object.keys(newObj)])].sort();
    return keys.map((key) => {
      const oldText = key in oldObj ? this.stringifyValue(oldObj[key]) : '—';
      const newText = key in newObj ? this.stringifyValue(newObj[key]) : '—';
      return { key, oldText, newText, changed: oldText !== newText };
    });
  });

  protected readonly fmtDate = formatDateShort;
  protected readonly fmtTime = formatTimeShort;

  ngOnInit(): void {
    const qp = this.route.snapshot.queryParamMap;
    const p = Number(qp.get('page'));
    if (Number.isFinite(p) && p >= 1) this.page.set(Math.floor(p));
    this.entityFilter = qp.get('entity') ?? '';
    this.moduleFilter = qp.get('module') ?? 'ALL';
    this.actionFilter = qp.get('action') ?? 'ALL';
    const v = qp.get('view');
    if (v === 'TABLE' || v === 'TIMELINE') this.viewMode.set(v);
    this.load();
  }

  protected setViewMode(mode: 'TABLE' | 'TIMELINE'): void {
    this.viewMode.set(mode);
    this.syncQueryParams();
  }

  protected applyFilters(): void {
    this.page.set(1);
    this.syncQueryParams();
    this.load();
  }

  protected clearFilters(): void {
    this.entityFilter = '';
    this.moduleFilter = 'ALL';
    this.actionFilter = 'ALL';
    this.page.set(1);
    this.syncQueryParams();
    this.load();
  }

  protected goToPage(next: number): void {
    if (next < 1 || next > this.totalPages()) return;
    this.page.set(next);
    this.syncQueryParams();
    this.load();
  }

  protected onPageJump(event: Event): void {
    const raw = Number((event.target as HTMLInputElement).value);
    if (!Number.isFinite(raw)) return;
    this.goToPage(Math.max(1, Math.min(this.totalPages(), Math.floor(raw))));
  }

  protected openDetail(log: AuditLogDto): void {
    this.diffMode.set('DIFF');
    this.selected.set(log);
  }

  protected load(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);
    this.adminApi
      .getAuditLogs({
        page: this.page(),
        pageSize: this.pageSize,
        entityName: this.entityFilter.trim() || undefined,
        moduleKey: this.moduleFilter,
        action: this.actionFilter,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          this.logs.set(res.items);
          this.totalCount.set(res.totalCount);
          this.isLoading.set(false);
        },
        error: (err) => {
          this.errorMessage.set(
            err?.error?.detail ?? err?.error?.title ?? 'Failed to load audit logs',
          );
          this.isLoading.set(false);
        },
      });
  }

  protected actionTone(action: string) {
    const upper = action.toUpperCase();
    if (upper.includes('DELETE') || upper.includes('REJECT') || upper.includes('REVOKE')) {
      return 'danger';
    }
    if (upper.includes('CREATE') || upper.includes('APPROVE')) return 'success';
    if (upper.includes('UPDATE')) return 'warning';
    return statusToneOf(action);
  }

  protected prettyJson(raw: string | null): string {
    if (!raw) return '—';
    try {
      return JSON.stringify(JSON.parse(raw), null, 2);
    } catch {
      return raw;
    }
  }

  protected exportCsv(): void {
    const rows = this.logs();
    if (rows.length === 0) return;
    const header = ['OccurredAt', 'Action', 'Module', 'Entity', 'EntityId', 'IpAddress', 'CorrelationId'];
    const escape = (v: string | null | undefined) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const lines = [
      header.join(','),
      ...rows.map((r) =>
        [r.occurredAt, r.action, r.moduleKey, r.entityName, r.entityId, r.ipAddress, r.correlationId]
          .map(escape)
          .join(','),
      ),
    ];
    const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `stratarise-audit-logs-p${this.page()}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    this.showToast(this.isThai() ? 'ส่งออกไฟล์ CSV แล้ว' : 'CSV exported');
  }

  protected copyText(value: string): void {
    if (navigator?.clipboard?.writeText) {
      void navigator.clipboard.writeText(value);
    }
    this.showToast(this.isThai() ? 'คัดลอกลงคลิปบอร์ดแล้ว' : 'Copied to clipboard');
  }

  private parseJsonObject(raw: string | null): Record<string, unknown> {
    if (!raw) return {};
    try {
      const parsed: unknown = JSON.parse(raw);
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
        ? (parsed as Record<string, unknown>)
        : { value: parsed };
    } catch {
      return { raw };
    }
  }

  private stringifyValue(val: unknown): string {
    if (val === null || val === undefined) return 'null';
    if (typeof val === 'string') return val;
    return JSON.stringify(val);
  }

  private syncQueryParams(): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: {
        page: this.page() > 1 ? this.page() : null,
        entity: this.entityFilter.trim() || null,
        module: this.moduleFilter !== 'ALL' ? this.moduleFilter : null,
        action: this.actionFilter !== 'ALL' ? this.actionFilter : null,
        view: this.viewMode() !== 'TABLE' ? this.viewMode() : null,
      },
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }

  private showToast(msg: string): void {
    this.toast.set(msg);
    setTimeout(() => {
      if (this.toast() === msg) this.toast.set(null);
    }, 2600);
  }
}
