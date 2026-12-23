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
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { AdminApi } from '../../../api/admin.api';
import { EmptyStateComponent } from '../../../component/empty-state/empty-state.component';
import { StatusIndicatorComponent } from '../../../component/status-indicator/status-indicator.component';
import {
  UnderlineTabItem,
  UnderlineTabsComponent,
} from '../../../component/underline-tabs/underline-tabs.component';
import { LanguageService } from '../../../core/i18n/language.service';
import { formatDateShort, formatTimeShort } from '../../../core/utils/core-format';
import { AuditLogDto, RoleDto, TenantUserDto } from '../../../types/admin/admin.types';

interface SodRule {
  id: string;
  permA: string;
  permB: string;
  titleTh: string;
  titleEn: string;
  severity: 'danger' | 'warning';
}

interface SodConflictItem {
  userId: string;
  displayName: string;
  email: string;
  roles: string;
  rule: SodRule;
}

interface ControlSummaryRow {
  moduleKey: string;
  totalEvents: number;
  creates: number;
  updates: number;
  highRisk: number;
  lastOccurredAt: string;
}

const SOD_RULES: SodRule[] = [
  {
    id: 'rbac-vs-audit',
    permA: 'it.rbac.manage',
    permB: 'audit.logs.read',
    titleTh: 'จัดการสิทธิ์ RBAC ร่วมกับดู Audit Log ได้เอง',
    titleEn: 'RBAC management combined with Audit Log read',
    severity: 'warning',
  },
  {
    id: 'rbac-vs-approval',
    permA: 'it.rbac.manage',
    permB: 'core.approvals.manage',
    titleTh: 'แก้ไขสิทธิ์ระบบและอนุมัติคำขอในบัญชีเดียวกัน',
    titleEn: 'Modify RBAC permissions and approve requests',
    severity: 'danger',
  },
  {
    id: 'tenant-vs-billing',
    permA: 'platform.tenants.manage',
    permB: 'platform.billing.manage',
    titleTh: 'จัดการผู้เช่าและควบคุมบิลค่าบริการในบัญชีเดียว',
    titleEn: 'Tenant lifecycle combined with billing override',
    severity: 'warning',
  },
];

@Component({
  selector: 'app-audit-monitoring-page',
  imports: [RouterLink, UnderlineTabsComponent, StatusIndicatorComponent, EmptyStateComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="sr-page">
      <header class="sr-page-header">
        <div class="sr-page-heading">
          <h1 class="sr-page-title">
            {{ isThai() ? 'ตรวจสอบความเสี่ยงและ SoD (Audit Monitoring)' : 'Risk, SoD & Control Monitoring' }}
          </h1>
          <p class="sr-page-subtitle">
            {{
              isThai()
                ? 'วิเคราะห์เหตุการณ์ผิดปกติและสิทธิ์ขัดแย้ง (Segregation of Duties) จากข้อมูลจริงล่าสุด'
                : 'Real-time anomaly alerts and Segregation of Duties checks derived from live audit & RBAC records'
            }}
          </p>
        </div>
        <div class="sr-header-actions">
          <a routerLink="/audit/logs" class="sr-btn sr-btn--secondary sr-btn--sm">
            {{ isThai() ? 'เปิดดู Audit Log ทั้งหมด' : 'Open Full Audit Log' }}
          </a>
          <button type="button" class="sr-btn sr-btn--primary sr-btn--sm" (click)="loadAll()">
            {{ isThai() ? 'สแกนซ้ำ' : 'Rescan' }}
          </button>
        </div>
      </header>

      <!-- K2 KPI Band -->
      <div class="sr-kpi-band">
        <article class="sr-kpi-card">
          <div class="sr-kpi-card__body">
            <span class="sr-kpi-card__label">{{ isThai() ? 'เหตุการณ์เสี่ยงสูง' : 'High-Risk Events' }}</span>
            <span class="sr-kpi-card__value">{{ anomalyEvents().length }}</span>
            <span class="sr-kpi-card__meta">
              {{ isThai() ? 'จาก ' + logs().length + ' รายการล่าสุด' : 'of latest ' + logs().length + ' logs' }}
            </span>
          </div>
          <div class="sr-kpi-bars" aria-hidden="true">
            <span class="sr-kpi-bar" [style.height.px]="8"></span>
            <span class="sr-kpi-bar" [style.height.px]="14"></span>
            <span class="sr-kpi-bar" [style.height.px]="10"></span>
            <span class="sr-kpi-bar" [style.height.px]="18"></span>
            <span class="sr-kpi-bar" [style.height.px]="14"></span>
            <span class="sr-kpi-bar" [style.height.px]="12"></span>
            <span class="sr-kpi-bar is-latest" [style.height.px]="anomalyEvents().length > 0 ? 28 : 6"></span>
          </div>
        </article>

        <article class="sr-kpi-card">
          <div class="sr-kpi-card__body">
            <span class="sr-kpi-card__label">{{ isThai() ? 'ข้อขัดแย้ง SoD' : 'SoD Conflicts' }}</span>
            <span class="sr-kpi-card__value">{{ sodConflicts().length }}</span>
            <span class="sr-kpi-card__meta">
              {{ sodRulesCount }} {{ isThai() ? 'กฎควบคุมที่ตรวจ' : 'active rules' }}
            </span>
          </div>
          <div class="sr-kpi-bars" aria-hidden="true">
            <span class="sr-kpi-bar" [style.height.px]="10"></span>
            <span class="sr-kpi-bar" [style.height.px]="10"></span>
            <span class="sr-kpi-bar" [style.height.px]="16"></span>
            <span class="sr-kpi-bar" [style.height.px]="16"></span>
            <span class="sr-kpi-bar" [style.height.px]="20"></span>
            <span class="sr-kpi-bar" [style.height.px]="20"></span>
            <span class="sr-kpi-bar is-latest" [style.height.px]="sodConflicts().length > 0 ? 30 : 6"></span>
          </div>
        </article>

        <article class="sr-kpi-card">
          <div class="sr-kpi-card__body">
            <span class="sr-kpi-card__label">{{ isThai() ? 'โมดูลที่ถูกบันทึก' : 'Monitored Modules' }}</span>
            <span class="sr-kpi-card__value">{{ controlSummary().length }}</span>
            <span class="sr-kpi-card__meta">{{ isThai() ? 'ที่มีกิจกรรมจริง' : 'with live activity' }}</span>
          </div>
          <div class="sr-kpi-bars" aria-hidden="true">
            <span class="sr-kpi-bar" [style.height.px]="12"></span>
            <span class="sr-kpi-bar" [style.height.px]="16"></span>
            <span class="sr-kpi-bar" [style.height.px]="20"></span>
            <span class="sr-kpi-bar" [style.height.px]="20"></span>
            <span class="sr-kpi-bar" [style.height.px]="24"></span>
            <span class="sr-kpi-bar" [style.height.px]="24"></span>
            <span class="sr-kpi-bar is-latest" [style.height.px]="28"></span>
          </div>
        </article>

        <article class="sr-kpi-card">
          <div class="sr-kpi-card__body">
            <span class="sr-kpi-card__label">{{ isThai() ? 'บัญชีที่ตรวจสอบ' : 'Users Scanned' }}</span>
            <span class="sr-kpi-card__value">{{ users().length }}</span>
            <span class="sr-kpi-card__meta">
              {{ roles().length }} {{ isThai() ? 'บทบาทในระบบ' : 'roles evaluated' }}
            </span>
          </div>
          <div class="sr-kpi-bars" aria-hidden="true">
            <span class="sr-kpi-bar" [style.height.px]="14"></span>
            <span class="sr-kpi-bar" [style.height.px]="18"></span>
            <span class="sr-kpi-bar" [style.height.px]="22"></span>
            <span class="sr-kpi-bar" [style.height.px]="24"></span>
            <span class="sr-kpi-bar" [style.height.px]="26"></span>
            <span class="sr-kpi-bar" [style.height.px]="30"></span>
            <span class="sr-kpi-bar is-latest" [style.height.px]="34"></span>
          </div>
        </article>
      </div>

      <app-underline-tabs
        [tabs]="tabs()"
        [activeId]="activeTab()"
        (tabSelect)="selectTab($event)"
      />

      @if (errorMessage()) {
        <div class="sr-error-banner" role="alert">
          <app-status-indicator
            tone="danger"
            [label]="isThai() ? 'ไม่สามารถโหลดข้อมูลตรวจสอบได้' : 'Failed to load monitoring data'"
          />
          <p class="sr-error-banner__detail">{{ errorMessage() }}</p>
          <div>
            <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="loadAll()">
              {{ isThai() ? 'ลองใหม่อีกครั้ง' : 'Retry' }}
            </button>
          </div>
        </div>
      } @else if (isLoading()) {
        <div class="sr-panel sr-skeleton-stack">
          <div class="skeleton-block sr-skeleton-row"></div>
          <div class="skeleton-block sr-skeleton-row"></div>
          <div class="skeleton-block sr-skeleton-row"></div>
        </div>
      } @else if (activeTab() === 'anomalies') {
        <div class="sr-table-panel">
          @if (anomalyEvents().length === 0) {
            <app-empty-state
              [title]="isThai() ? 'ยังไม่พบเหตุการณ์ผิดปกติ' : 'No anomaly alerts detected'"
              [description]="
                isThai()
                  ? 'ไม่พบรายการ DELETE, REJECT, REVOKE หรือ SUSPENDED ในบันทึกช่วงล่าสุด'
                  : 'No high-risk destructive or rejection events found in recent audit logs.'
              "
            />
          } @else {
            <div class="sr-table-scroll">
              <table class="sr-table">
                <thead>
                  <tr>
                    <th>Action</th>
                    <th>{{ isThai() ? 'โมดูล' : 'Module' }}</th>
                    <th>Entity</th>
                    <th>IP</th>
                    <th>Correlation ID</th>
                    <th class="col-numeric">{{ isThai() ? 'เวลา' : 'Occurred' }}</th>
                  </tr>
                </thead>
                <tbody>
                  @for (ev of anomalyEvents(); track ev.id) {
                    <tr>
                      <td>
                        <app-status-indicator tone="danger" [label]="ev.action" />
                      </td>
                      <td class="sr-mono-id">{{ ev.moduleKey }}</td>
                      <td class="sr-cell-strong">{{ ev.entityName }}</td>
                      <td class="sr-mono-id">{{ ev.ipAddress || '—' }}</td>
                      <td class="sr-mono-id sr-cell-wrap" [title]="ev.correlationId">
                        {{ ev.correlationId }}
                      </td>
                      <td class="col-numeric">{{ fmtDate(ev.occurredAt) }} {{ fmtTime(ev.occurredAt) }}</td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </div>
      } @else if (activeTab() === 'sod') {
        <div class="sr-table-panel">
          @if (sodConflicts().length === 0) {
            <app-empty-state
              [title]="isThai() ? 'ไม่พบข้อขัดแย้งของสิทธิ์ (SoD)' : 'No Segregation of Duties conflicts'"
              [description]="
                isThai()
                  ? 'ทุกบัญชีที่ตรวจสอบผ่านเกณฑ์การแบ่งแยกหน้าที่ครบทั้ง ' + sodRulesCount + ' กฎ'
                  : 'All scanned accounts pass all ' + sodRulesCount + ' SoD control rules.'
              "
            />
          } @else {
            <div class="sr-table-scroll">
              <table class="sr-table">
                <thead>
                  <tr>
                    <th>{{ isThai() ? 'ผู้ใช้งาน' : 'User' }}</th>
                    <th>{{ isThai() ? 'บทบาท' : 'Roles' }}</th>
                    <th>{{ isThai() ? 'กฎที่ขัดแย้ง' : 'Conflict Rule' }}</th>
                    <th>{{ isThai() ? 'คู่สิทธิ์' : 'Permission Pair' }}</th>
                    <th>{{ isThai() ? 'ระดับ' : 'Severity' }}</th>
                  </tr>
                </thead>
                <tbody>
                  @for (c of sodConflicts(); track c.userId + c.rule.id) {
                    <tr>
                      <td>
                        <div class="sr-cell-strong">{{ c.displayName }}</div>
                        <div class="sr-mono-id">{{ c.email }}</div>
                      </td>
                      <td class="sr-mono-id">{{ c.roles }}</td>
                      <td>{{ isThai() ? c.rule.titleTh : c.rule.titleEn }}</td>
                      <td class="sr-mono-id">{{ c.rule.permA }} + {{ c.rule.permB }}</td>
                      <td>
                        <app-status-indicator
                          [tone]="c.rule.severity"
                          [label]="c.rule.severity === 'danger' ? (isThai() ? 'สูง' : 'HIGH') : (isThai() ? 'ปานกลาง' : 'MEDIUM')"
                        />
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </div>
      } @else {
        <div class="sr-table-panel">
          @if (controlSummary().length === 0) {
            <app-empty-state
              [title]="isThai() ? 'ยังไม่มีข้อมูลสรุปการควบคุม' : 'No control activity recorded'"
            />
          } @else {
            <div class="sr-table-scroll">
              <table class="sr-table">
                <thead>
                  <tr>
                    <th>{{ isThai() ? 'โมดูล' : 'Module Key' }}</th>
                    <th class="col-numeric">{{ isThai() ? 'ทั้งหมด' : 'Total' }}</th>
                    <th class="col-numeric">CREATE</th>
                    <th class="col-numeric">UPDATE</th>
                    <th class="col-numeric">{{ isThai() ? 'เสี่ยงสูง' : 'High Risk' }}</th>
                    <th class="col-numeric">{{ isThai() ? 'กิจกรรมล่าสุด' : 'Last Seen' }}</th>
                  </tr>
                </thead>
                <tbody>
                  @for (row of controlSummary(); track row.moduleKey) {
                    <tr>
                      <td class="sr-mono-id sr-cell-strong">{{ row.moduleKey }}</td>
                      <td class="col-numeric">{{ row.totalEvents }}</td>
                      <td class="col-numeric">{{ row.creates }}</td>
                      <td class="col-numeric">{{ row.updates }}</td>
                      <td class="col-numeric">{{ row.highRisk }}</td>
                      <td class="col-numeric">{{ fmtDate(row.lastOccurredAt) }} {{ fmtTime(row.lastOccurredAt) }}</td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </div>
      }
    </section>
  `,
})
export class AuditMonitoringPageComponent implements OnInit {
  private readonly adminApi = inject(AdminApi);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly languageService = inject(LanguageService);

  protected readonly isThai = computed(() => this.languageService.language() === 'th');
  protected readonly activeTab = signal('anomalies');
  protected readonly isLoading = signal(false);
  protected readonly errorMessage = signal<string | null>(null);

  protected readonly logs = signal<AuditLogDto[]>([]);
  protected readonly users = signal<TenantUserDto[]>([]);
  protected readonly roles = signal<RoleDto[]>([]);
  protected readonly sodRulesCount = SOD_RULES.length;

  protected readonly anomalyEvents = computed(() =>
    this.logs().filter((l) => this.isHighRisk(l.action)),
  );

  protected readonly sodConflicts = computed<SodConflictItem[]>(() => {
    const rolePermMap = new Map<string, Set<string>>();
    for (const r of this.roles()) {
      rolePermMap.set(r.id, new Set(r.permissionKeys));
    }
    const conflicts: SodConflictItem[] = [];
    for (const u of this.users()) {
      const merged = new Set<string>();
      for (const ur of u.roles) {
        const perms = rolePermMap.get(ur.roleId);
        if (perms) {
          for (const p of perms) merged.add(p);
        }
      }
      for (const rule of SOD_RULES) {
        if (merged.has(rule.permA) && merged.has(rule.permB)) {
          conflicts.push({
            userId: u.id,
            displayName: u.displayName,
            email: u.email,
            roles: u.roles.map((r) => r.roleCode).join(', '),
            rule,
          });
        }
      }
    }
    return conflicts;
  });

  protected readonly controlSummary = computed<ControlSummaryRow[]>(() => {
    const map = new Map<string, ControlSummaryRow>();
    for (const log of this.logs()) {
      const existing = map.get(log.moduleKey);
      const upper = log.action.toUpperCase();
      if (!existing) {
        map.set(log.moduleKey, {
          moduleKey: log.moduleKey,
          totalEvents: 1,
          creates: upper.includes('CREATE') ? 1 : 0,
          updates: upper.includes('UPDATE') ? 1 : 0,
          highRisk: this.isHighRisk(log.action) ? 1 : 0,
          lastOccurredAt: log.occurredAt,
        });
      } else {
        existing.totalEvents += 1;
        if (upper.includes('CREATE')) existing.creates += 1;
        if (upper.includes('UPDATE')) existing.updates += 1;
        if (this.isHighRisk(log.action)) existing.highRisk += 1;
        if (log.occurredAt > existing.lastOccurredAt) existing.lastOccurredAt = log.occurredAt;
      }
    }
    return [...map.values()].sort((a, b) => b.totalEvents - a.totalEvents);
  });

  protected readonly tabs = computed<UnderlineTabItem[]>(() => [
    {
      id: 'anomalies',
      label: this.isThai() ? 'แจ้งเตือนผิดปกติ' : 'Anomaly Alerts',
      count: this.anomalyEvents().length,
    },
    {
      id: 'sod',
      label: this.isThai() ? 'สิทธิ์ขัดแย้ง (SoD)' : 'SoD Conflicts',
      count: this.sodConflicts().length,
    },
    {
      id: 'controls',
      label: this.isThai() ? 'สรุปรายโมดูล' : 'Control Summary',
      count: this.controlSummary().length,
    },
  ]);

  protected readonly fmtDate = formatDateShort;
  protected readonly fmtTime = formatTimeShort;

  ngOnInit(): void {
    const qTab = this.route.snapshot.queryParamMap.get('tab');
    if (qTab === 'anomalies' || qTab === 'sod' || qTab === 'controls') {
      this.activeTab.set(qTab);
    }
    this.loadAll();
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

  protected loadAll(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);
    forkJoin({
      logs: this.adminApi.getAuditLogs({ page: 1, pageSize: 100 }),
      users: this.adminApi.getUsers(1, 100),
      roles: this.adminApi.getRoles(),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          this.logs.set(res.logs.items);
          this.users.set(res.users.items);
          this.roles.set(res.roles);
          this.isLoading.set(false);
        },
        error: (err) => {
          this.errorMessage.set(
            err?.error?.detail ?? err?.error?.title ?? 'Failed to load monitoring data',
          );
          this.isLoading.set(false);
        },
      });
  }

  private isHighRisk(action: string): boolean {
    const upper = action.toUpperCase();
    return (
      upper.includes('DELETE') ||
      upper.includes('REJECT') ||
      upper.includes('REVOKE') ||
      upper.includes('SUSPEND')
    );
  }
}
