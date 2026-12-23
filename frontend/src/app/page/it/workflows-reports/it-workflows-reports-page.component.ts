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
import {
  UnderlineTabItem,
  UnderlineTabsComponent,
} from '../../../component/underline-tabs/underline-tabs.component';
import { AuthSessionStore } from '../../../core/auth/auth-session.store';
import { LanguageService } from '../../../core/i18n/language.service';
import { formatDateShort } from '../../../core/utils/core-format';
import { SystemConfigDto } from '../../../types/admin/admin.types';

type ReportSource = 'audit-logs' | 'users' | 'document-sequences';

@Component({
  selector: 'app-it-workflows-reports-page',
  imports: [
    FormsModule,
    UnderlineTabsComponent,
    StatusIndicatorComponent,
    SelectDropdownComponent,
    EmptyStateComponent,
    SlideOverDrawerComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="sr-page">
      <header class="sr-page-header">
        <div class="sr-page-heading">
          <h1 class="sr-page-title">
            {{ isThai() ? 'เวิร์กโฟลว์ รายงาน และนำเข้าข้อมูล' : 'Workflows, Reports & Bulk Import' }}
          </h1>
          <p class="sr-page-subtitle">
            {{
              isThai()
                ? 'ตั้งกฎสายอนุมัติ สร้างรายงาน CSV จากข้อมูลจริง และตรวจสอบไฟล์นำเข้า CSV ก่อนใช้งาน'
                : 'Configure approval workflow rules, export live reports, and preview CSV imports'
            }}
          </p>
        </div>
        <div class="sr-header-actions">
          @if (activeTab() === 'workflows') {
            <button
              type="button"
              class="sr-btn sr-btn--primary sr-btn--sm"
              (click)="openRuleDrawer()"
            >
              {{ isThai() ? 'เพิ่มกฎ Workflow' : 'Add Workflow Rule' }}
            </button>
          } @else if (activeTab() === 'reports') {
            <button
              type="button"
              class="sr-btn sr-btn--primary sr-btn--sm"
              [disabled]="reportRows().length === 0"
              (click)="exportReportCsv()"
            >
              {{ isThai() ? 'ส่งออก CSV' : 'Export CSV' }}
            </button>
          }
        </div>
      </header>

      <app-underline-tabs
        [tabs]="tabs()"
        [activeId]="activeTab()"
        (tabSelect)="selectTab($event)"
      />

      @if (errorMessage()) {
        <div class="sr-error-banner" role="alert">
          <app-status-indicator
            tone="danger"
            [label]="isThai() ? 'เกิดข้อผิดพลาด' : 'Error loading data'"
          />
          <p class="sr-error-banner__detail">{{ errorMessage() }}</p>
          <div>
            <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="loadConfigs()">
              {{ isThai() ? 'ลองใหม่อีกครั้ง' : 'Retry' }}
            </button>
          </div>
        </div>
      } @else if (activeTab() === 'workflows') {
        <div class="sr-table-panel">
          @if (configs().length === 0) {
            <app-empty-state
              [title]="isThai() ? 'ยังไม่มีกฎ Workflow / Escalation' : 'No workflow rules configured'"
              [actionLabel]="isThai() ? 'เพิ่มกฎแรก' : 'Add Rule'"
              (action)="openRuleDrawer()"
            />
          } @else {
            <div class="sr-table-scroll">
              <table class="sr-table">
                <thead>
                  <tr>
                    <th>Config Key</th>
                    <th>{{ isThai() ? 'เงื่อนไข (JSON)' : 'Rule Definition (JSON)' }}</th>
                    <th class="col-numeric">{{ isThai() ? 'มีผลตั้งแต่' : 'Effective From' }}</th>
                    <th class="col-numeric">{{ isThai() ? 'เวอร์ชัน' : 'Version' }}</th>
                    <th class="col-numeric">{{ isThai() ? 'จัดการ' : 'Action' }}</th>
                  </tr>
                </thead>
                <tbody>
                  @for (c of configs(); track c.id) {
                    <tr>
                      <td class="sr-mono-id sr-cell-strong">{{ c.configKey }}</td>
                      <td class="sr-mono-id sr-cell-wrap" [title]="c.configValueJson">
                        {{ c.configValueJson }}
                      </td>
                      <td class="col-numeric">{{ fmtDate(c.effectiveFrom) }}</td>
                      <td class="col-numeric">v{{ c.version }}</td>
                      <td class="col-numeric">
                        <button type="button" class="sr-link-btn" (click)="editRule(c)">
                          {{ isThai() ? 'แก้ไข' : 'Edit' }}
                        </button>
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </div>
      } @else if (activeTab() === 'reports') {
        <div class="sr-toolbar">
          <div class="sr-toolbar__left">
            <app-select-dropdown
              style="min-width: 220px;"
              size="sm"
              [options]="reportSourceOptions()"
              [value]="reportSource"
              (valueChange)="reportSource = $any($event); runReport()"
              ariaLabel="Report Source"
            />
            <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="runReport()">
              {{ isThai() ? 'ดึงข้อมูลใหม่' : 'Run Report' }}
            </button>
          </div>
          <span class="sr-cell-sub tabular-nums">
            {{ reportRows().length }} {{ isThai() ? 'แถว' : 'rows' }}
          </span>
        </div>

        <div class="sr-table-panel">
          @if (reportRows().length === 0) {
            <app-empty-state [title]="isThai() ? 'ไม่มีข้อมูลในรายงาน' : 'No rows returned'" />
          } @else {
            <div class="sr-table-scroll">
              <table class="sr-table">
                <thead>
                  <tr>
                    @for (col of reportHeaders(); track col) {
                      <th>{{ col }}</th>
                    }
                  </tr>
                </thead>
                <tbody>
                  @for (row of reportRows(); track $index) {
                    <tr>
                      @for (col of reportHeaders(); track col) {
                        <td class="sr-mono-id sr-cell-wrap">{{ row[col] }}</td>
                      }
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </div>
      } @else {
        <!-- Bulk CSV Importer Preview (T4 Compact High-Density Grid + Diagonal Hatch Dropzone) -->
        <div class="sr-stack-gap">
          <label class="sr-dropzone">
            <input
              type="file"
              accept=".csv,text/csv"
              style="display: none;"
              (change)="onCsvFileSelected($event)"
            />
            <span class="sr-cell-strong">
              {{
                importFileName()
                  ? importFileName()
                  : (isThai() ? 'คลิกหรือวางไฟล์ CSV เพื่อตรวจสอบตัวอย่างข้อมูล' : 'Click or drop a CSV file to preview')
              }}
            </span>
            <span class="sr-cell-sub">
              {{
                isThai()
                  ? 'รองรับไฟล์ .csv (UTF-8) — แสดงผลแบบ T4 Compact High-Density Grid'
                  : 'Supports .csv (UTF-8) — previewed in T4 Compact High-Density Grid'
              }}
            </span>
          </label>

          @if (importHeaders().length > 0) {
            <div class="sr-row-between">
              <span class="sr-cell-strong">
                {{
                  isThai()
                    ? 'ตรวจพบ ' + importHeaders().length + ' คอลัมน์ · ' + importRows().length + ' แถว'
                    : importHeaders().length + ' columns · ' + importRows().length + ' rows parsed'
                }}
              </span>
              <button
                type="button"
                class="sr-btn sr-btn--ghost sr-btn--sm"
                (click)="clearImportPreview()"
              >
                {{ isThai() ? 'ล้างตัวอย่าง' : 'Clear Preview' }}
              </button>
            </div>
            <div class="sr-table-panel">
              <div class="sr-table-scroll">
                <table class="sr-table">
                  <thead>
                    <tr>
                      @for (h of importHeaders(); track $index) {
                        <th>{{ h }}</th>
                      }
                    </tr>
                  </thead>
                  <tbody>
                    @for (row of importRows(); track $index) {
                      <tr>
                        @for (cell of row; track $index) {
                          <td class="sr-mono-id">{{ cell || '—' }}</td>
                        }
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            </div>
          }
        </div>
      }

      <!-- Workflow Rule Drawer -->
      <app-slide-over-drawer
        [open]="ruleDrawerOpen()"
        [title]="isThai() ? 'กำหนดกฎ Workflow / Escalation' : 'Workflow Rule Config'"
        (close)="ruleDrawerOpen.set(false)"
      >
        <form class="sr-form-stack" (ngSubmit)="saveRule()">
          <div>
            <label class="sr-field-label">Config Key</label>
            <input
              class="sr-field-input"
              type="text"
              [(ngModel)]="ruleKey"
              name="ruleKey"
              required
              placeholder="workflow.approval.escalation"
            />
          </div>
          <div>
            <label class="sr-field-label">JSON Rule</label>
            <textarea
              class="sr-field-textarea sr-mono-id"
              [(ngModel)]="ruleJson"
              name="ruleJson"
              required
            ></textarea>
            @if (ruleError()) {
              <p class="sr-cell-sub" style="color: var(--status-danger); margin: 4px 0 0;">
                {{ ruleError() }}
              </p>
            }
          </div>
          <div class="sr-drawer-footer">
            <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="ruleDrawerOpen.set(false)">
              {{ isThai() ? 'ยกเลิก' : 'Cancel' }}
            </button>
            <button type="submit" class="sr-btn sr-btn--primary sr-btn--sm" [disabled]="isSaving()">
              {{ isThai() ? 'บันทึกกฎ' : 'Save Rule' }}
            </button>
          </div>
        </form>
      </app-slide-over-drawer>

      @if (toast()) {
        <div class="sr-toast-bar" role="status">{{ toast() }}</div>
      }
    </section>
  `,
})
export class ItWorkflowsReportsPageComponent implements OnInit {
  private readonly adminApi = inject(AdminApi);
  private readonly sessionStore = inject(AuthSessionStore);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly languageService = inject(LanguageService);

  protected readonly isThai = computed(() => this.languageService.language() === 'th');

  protected readonly reportSourceOptions = computed<ComboOption[]>(() => [
    { value: 'audit-logs', label: this.isThai() ? 'Audit Logs (100 ล่าสุด)' : 'Audit Logs (latest 100)' },
    { value: 'users', label: this.isThai() ? 'ผู้ใช้งานและบทบาท' : 'Tenant Users & Roles' },
    { value: 'document-sequences', label: this.isThai() ? 'เลขรันเอกสาร' : 'Document Sequences' },
  ]);
  protected readonly activeTab = signal('workflows');
  protected readonly configs = signal<SystemConfigDto[]>([]);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly isSaving = signal(false);
  protected readonly toast = signal<string | null>(null);

  // Rule drawer
  protected readonly ruleDrawerOpen = signal(false);
  protected readonly ruleError = signal<string | null>(null);
  protected ruleKey = 'workflow.approval.escalation';
  protected ruleJson = '{\n  "timeoutHours": 48,\n  "escalateTo": "MANAGER"\n}';

  // Report builder
  protected reportSource: ReportSource = 'audit-logs';
  protected readonly reportHeaders = signal<string[]>([]);
  protected readonly reportRows = signal<Array<Record<string, string>>>([]);

  // CSV importer preview
  protected readonly importFileName = signal<string | null>(null);
  protected readonly importHeaders = signal<string[]>([]);
  protected readonly importRows = signal<string[][]>([]);

  protected readonly tabs = computed<UnderlineTabItem[]>(() => [
    { id: 'workflows', label: this.isThai() ? 'สายอนุมัติ (Workflow)' : 'Workflow Rules', count: this.configs().length },
    { id: 'reports', label: this.isThai() ? 'สร้างรายงาน CSV' : 'Report Builder' },
    { id: 'importer', label: this.isThai() ? 'นำเข้าข้อมูล CSV' : 'Bulk Importer' },
  ]);

  protected readonly fmtDate = formatDateShort;

  ngOnInit(): void {
    const qTab = this.route.snapshot.queryParamMap.get('tab');
    if (qTab === 'workflows' || qTab === 'reports' || qTab === 'importer') {
      this.activeTab.set(qTab);
    }
    this.loadConfigs();
    this.runReport();
  }

  protected selectTab(tab: string): void {
    this.activeTab.set(tab);
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { tab },
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }

  protected loadConfigs(): void {
    this.errorMessage.set(null);
    this.adminApi
      .getConfigs()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (rows) => this.configs.set(rows),
        error: (err) =>
          this.errorMessage.set(
            err?.error?.detail ?? err?.error?.title ?? 'Failed to load workflow configs',
          ),
      });
  }

  protected openRuleDrawer(): void {
    this.ruleKey = 'workflow.approval.escalation';
    this.ruleJson = '{\n  "timeoutHours": 48,\n  "escalateTo": "MANAGER"\n}';
    this.ruleError.set(null);
    this.ruleDrawerOpen.set(true);
  }

  protected editRule(cfg: SystemConfigDto): void {
    this.ruleKey = cfg.configKey;
    try {
      this.ruleJson = JSON.stringify(JSON.parse(cfg.configValueJson), null, 2);
    } catch {
      this.ruleJson = cfg.configValueJson;
    }
    this.ruleError.set(null);
    this.ruleDrawerOpen.set(true);
  }

  protected saveRule(): void {
    try {
      JSON.parse(this.ruleJson);
    } catch {
      this.ruleError.set(this.isThai() ? 'รูปแบบ JSON ไม่ถูกต้อง' : 'Invalid JSON syntax');
      return;
    }
    this.ruleError.set(null);
    this.isSaving.set(true);
    this.adminApi
      .upsertConfig(
        this.ruleKey.trim(),
        this.ruleJson,
        this.sessionStore.user()?.activeCompanyId ?? null,
      )
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.isSaving.set(false);
          this.ruleDrawerOpen.set(false);
          this.showToast(this.isThai() ? 'บันทึกกฎ Workflow แล้ว' : 'Workflow rule saved');
          this.loadConfigs();
        },
        error: (err) => {
          this.isSaving.set(false);
          this.errorMessage.set(err?.error?.detail ?? 'Failed to save rule');
        },
      });
  }

  protected runReport(): void {
    if (this.reportSource === 'audit-logs') {
      this.adminApi
        .getAuditLogs({ page: 1, pageSize: 100 })
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: (res) => {
            this.reportHeaders.set(['occurredAt', 'action', 'moduleKey', 'entityName', 'ipAddress']);
            this.reportRows.set(
              res.items.map((r) => ({
                occurredAt: r.occurredAt,
                action: r.action,
                moduleKey: r.moduleKey,
                entityName: r.entityName,
                ipAddress: r.ipAddress ?? '—',
              })),
            );
          },
          error: () => void 0,
        });
    } else if (this.reportSource === 'users') {
      this.adminApi
        .getUsers(1, 100)
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: (res) => {
            this.reportHeaders.set(['displayName', 'email', 'status', 'roles']);
            this.reportRows.set(
              res.items.map((u) => ({
                displayName: u.displayName,
                email: u.email,
                status: u.status,
                roles: u.roles.map((x) => x.roleCode).join(', ') || '—',
              })),
            );
          },
          error: () => void 0,
        });
    } else {
      this.adminApi
        .getDocumentSequences()
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: (rows) => {
            this.reportHeaders.set(['docType', 'prefix', 'dateFormat', 'lastNumber', 'version']);
            this.reportRows.set(
              rows.map((s) => ({
                docType: s.docType,
                prefix: s.prefix,
                dateFormat: s.dateFormat,
                lastNumber: String(s.lastNumber),
                version: `v${s.version}`,
              })),
            );
          },
          error: () => void 0,
        });
    }
  }

  protected exportReportCsv(): void {
    const headers = this.reportHeaders();
    const rows = this.reportRows();
    if (headers.length === 0 || rows.length === 0) return;
    const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
    const lines = [
      headers.join(','),
      ...rows.map((r) => headers.map((h) => esc(r[h] ?? '')).join(',')),
    ];
    const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `stratarise-${this.reportSource}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    this.showToast(this.isThai() ? 'ส่งออกไฟล์ CSV แล้ว' : 'CSV exported');
  }

  protected onCsvFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    this.importFileName.set(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result ?? '').replace(/^\uFEFF/, '');
      const lines = text
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter((l) => l.length > 0);
      if (lines.length === 0) return;
      this.importHeaders.set(this.splitCsvLine(lines[0]));
      this.importRows.set(lines.slice(1, 51).map((l) => this.splitCsvLine(l)));
    };
    reader.readAsText(file, 'utf-8');
  }

  protected clearImportPreview(): void {
    this.importFileName.set(null);
    this.importHeaders.set([]);
    this.importRows.set([]);
  }

  private splitCsvLine(line: string): string[] {
    return line.split(',').map((cell) => cell.trim().replace(/^"|"$/g, ''));
  }

  private showToast(msg: string): void {
    this.toast.set(msg);
    setTimeout(() => {
      if (this.toast() === msg) this.toast.set(null);
    }, 2600);
  }
}
