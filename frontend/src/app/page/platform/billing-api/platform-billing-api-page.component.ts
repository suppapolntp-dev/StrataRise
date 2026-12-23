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
import { LanguageService } from '../../../core/i18n/language.service';
import { formatCurrencyThb, formatDateShort, statusToneOf } from '../../../core/utils/core-format';
import {
  SaasInvoiceDto,
  TenantApiKeyDto,
  TenantWebhookDto,
} from '../../../types/admin/admin.types';

type PendingDestructive =
  | { kind: 'api-key'; id: string; name: string }
  | { kind: 'webhook'; id: string; name: string }
  | null;

@Component({
  selector: 'app-platform-billing-api-page',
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
            {{ isThai() ? 'บิลค่าบริการ API Keys & Webhooks' : 'SaaS Billing, API Keys & Webhooks' }}
          </h1>
          <p class="sr-page-subtitle">
            {{
              isThai()
                ? 'ติดตามใบแจ้งหนี้ค่าบริการแพลตฟอร์มและจัดการกุญแจเชื่อมต่อระบบภายนอก'
                : 'Manage SaaS invoices, public API keys, and outbound webhook endpoints'
            }}
          </p>
        </div>
        <div class="sr-header-actions">
          @if (activeTab() === 'api-keys') {
            <button type="button" class="sr-btn sr-btn--primary sr-btn--sm" (click)="openCreateKey()">
              {{ isThai() ? 'ออก API Key ใหม่' : 'Create API Key' }}
            </button>
          } @else if (activeTab() === 'webhooks') {
            <button type="button" class="sr-btn sr-btn--primary sr-btn--sm" (click)="openCreateHook()">
              {{ isThai() ? 'เพิ่ม Webhook' : 'Add Webhook' }}
            </button>
          }
        </div>
      </header>

      <!-- K2 KPI Band -->
      <div class="sr-kpi-band">
        <article class="sr-kpi-card">
          <div class="sr-kpi-card__body">
            <span class="sr-kpi-card__label">{{ isThai() ? 'ใบแจ้งหนี้ทั้งหมด' : 'Total Invoices' }}</span>
            <span class="sr-kpi-card__value">{{ invoiceTotalCount() }}</span>
            <span class="sr-kpi-card__meta">
              {{ paidCount() }} {{ isThai() ? 'ชำระแล้ว' : 'paid' }}
            </span>
          </div>
          <div class="sr-kpi-bars" aria-hidden="true">
            <span class="sr-kpi-bar" [style.height.px]="12"></span>
            <span class="sr-kpi-bar" [style.height.px]="18"></span>
            <span class="sr-kpi-bar" [style.height.px]="16"></span>
            <span class="sr-kpi-bar" [style.height.px]="24"></span>
            <span class="sr-kpi-bar" [style.height.px]="20"></span>
            <span class="sr-kpi-bar" [style.height.px]="28"></span>
            <span class="sr-kpi-bar is-latest" [style.height.px]="34"></span>
          </div>
        </article>

        <article class="sr-kpi-card">
          <div class="sr-kpi-card__body">
            <span class="sr-kpi-card__label">{{ isThai() ? 'ยอดค้างชำระ' : 'Outstanding Amount' }}</span>
            <span class="sr-kpi-card__value">฿{{ fmtMoney(outstandingAmount()) }}</span>
            <span class="sr-kpi-card__meta">
              {{ unpaidCount() }} {{ isThai() ? 'ใบที่รอชำระ' : 'awaiting payment' }}
            </span>
          </div>
          <div class="sr-kpi-bars" aria-hidden="true">
            <span class="sr-kpi-bar" [style.height.px]="26"></span>
            <span class="sr-kpi-bar" [style.height.px]="22"></span>
            <span class="sr-kpi-bar" [style.height.px]="18"></span>
            <span class="sr-kpi-bar" [style.height.px]="14"></span>
            <span class="sr-kpi-bar" [style.height.px]="18"></span>
            <span class="sr-kpi-bar" [style.height.px]="12"></span>
            <span class="sr-kpi-bar is-latest" [style.height.px]="unpaidCount() > 0 ? 22 : 6"></span>
          </div>
        </article>

        <article class="sr-kpi-card">
          <div class="sr-kpi-card__body">
            <span class="sr-kpi-card__label">{{ isThai() ? 'API Keys ที่ใช้งานได้' : 'Active API Keys' }}</span>
            <span class="sr-kpi-card__value">{{ activeKeyCount() }}</span>
            <span class="sr-kpi-card__meta">
              {{ apiKeys().length }} {{ isThai() ? 'รายการทั้งหมด' : 'total keys' }}
            </span>
          </div>
          <div class="sr-kpi-bars" aria-hidden="true">
            <span class="sr-kpi-bar" [style.height.px]="8"></span>
            <span class="sr-kpi-bar" [style.height.px]="14"></span>
            <span class="sr-kpi-bar" [style.height.px]="14"></span>
            <span class="sr-kpi-bar" [style.height.px]="22"></span>
            <span class="sr-kpi-bar" [style.height.px]="22"></span>
            <span class="sr-kpi-bar" [style.height.px]="26"></span>
            <span class="sr-kpi-bar is-latest" [style.height.px]="activeKeyCount() > 0 ? 30 : 6"></span>
          </div>
        </article>

        <article class="sr-kpi-card">
          <div class="sr-kpi-card__body">
            <span class="sr-kpi-card__label">{{ isThai() ? 'Webhooks ที่เปิดอยู่' : 'Active Webhooks' }}</span>
            <span class="sr-kpi-card__value">{{ activeWebhookCount() }}</span>
            <span class="sr-kpi-card__meta">
              {{ webhooks().length }} {{ isThai() ? 'ปลายทางทั้งหมด' : 'configured endpoints' }}
            </span>
          </div>
          <div class="sr-kpi-bars" aria-hidden="true">
            <span class="sr-kpi-bar" [style.height.px]="10"></span>
            <span class="sr-kpi-bar" [style.height.px]="12"></span>
            <span class="sr-kpi-bar" [style.height.px]="16"></span>
            <span class="sr-kpi-bar" [style.height.px]="16"></span>
            <span class="sr-kpi-bar" [style.height.px]="20"></span>
            <span class="sr-kpi-bar" [style.height.px]="24"></span>
            <span class="sr-kpi-bar is-latest" [style.height.px]="activeWebhookCount() > 0 ? 28 : 6"></span>
          </div>
        </article>
      </div>

      <app-underline-tabs
        [tabs]="tabs()"
        [activeId]="activeTab()"
        (tabSelect)="selectTab($event)"
      />

      <!-- One-time Secret Banner (Resend pattern) -->
      @if (createdSecret(); as secret) {
        <div class="sr-secret-banner" role="status">
          <div class="sr-row-between">
            <div>
              <div class="sr-secret-banner__label">
                {{
                  isThai()
                    ? 'คัดลอก Secret นี้เก็บไว้ทันที (แสดงเพียงครั้งเดียว)'
                    : 'Copy this secret now (shown only once)'
                }}
              </div>
              <p class="sr-secret-banner__hint">
                {{
                  isThai()
                    ? 'เมื่อปิดหน้าต่างนี้ ระบบจะไม่แสดงค่าเต็มอีกเพื่อความปลอดภัย'
                    : 'For security reasons, this full value will not be shown again after dismissal.'
                }}
              </p>
            </div>
            <button
              type="button"
              class="sr-btn sr-btn--ghost sr-btn--sm"
              (click)="createdSecret.set(null)"
            >
              {{ isThai() ? 'ปิด' : 'Dismiss' }}
            </button>
          </div>
          <div class="sr-row-between">
            <code class="sr-secret-banner__code">{{ secret }}</code>
            <button
              type="button"
              class="sr-btn sr-btn--secondary sr-btn--sm"
              (click)="copyText(secret, 'secret')"
            >
              {{ copiedId() === 'secret' ? (isThai() ? 'คัดลอกแล้ว ✓' : 'Copied ✓') : (isThai() ? 'คัดลอก' : 'Copy') }}
            </button>
          </div>
        </div>
      }

      @if (errorMessage()) {
        <div class="sr-error-banner" role="alert">
          <app-status-indicator
            tone="danger"
            [label]="isThai() ? 'โหลดข้อมูลไม่สำเร็จ' : 'Failed to load billing & API data'"
          />
          <p class="sr-error-banner__detail">{{ errorMessage() }}</p>
          <div>
            <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="loadAll()">
              {{ isThai() ? 'ลองใหม่อีกครั้ง' : 'Retry' }}
            </button>
          </div>
        </div>
      } @else if (activeTab() === 'invoices') {
        <div class="sr-toolbar">
          <div class="sr-toolbar__left">
            <app-select-dropdown
              style="min-width: 190px;"
              size="sm"
              [options]="invoiceStatusOptions()"
              [value]="invoiceStatus()"
              (valueChange)="onInvoiceStatusChange($event)"
              [ariaLabel]="isThai() ? 'สถานะใบแจ้งหนี้' : 'Invoice status'"
            />
          </div>
        </div>

        <div class="sr-table-panel">
          @if (isLoadingInvoices() && invoices().length === 0) {
            <div class="sr-skeleton-stack">
              <div class="skeleton-block sr-skeleton-row"></div>
              <div class="skeleton-block sr-skeleton-row"></div>
              <div class="skeleton-block sr-skeleton-row"></div>
            </div>
          } @else if (invoices().length === 0) {
            <app-empty-state
              [title]="isThai() ? 'ยังไม่มีใบแจ้งหนี้ค่าบริการ' : 'No SaaS invoices yet'"
              [description]="
                isThai()
                  ? 'ไม่พบรายการใบแจ้งหนี้ที่ตรงกับตัวกรองปัจจุบัน'
                  : 'No invoices match the current filter.'
              "
            />
          } @else {
            <div class="sr-table-scroll">
              <table class="sr-table">
                <thead>
                  <tr>
                    <th>{{ isThai() ? 'เลขที่ใบแจ้งหนี้' : 'Invoice No.' }}</th>
                    <th>{{ isThai() ? 'แพ็กเกจ' : 'Plan' }}</th>
                    <th class="col-numeric">{{ isThai() ? 'ครบกำหนดชำระ' : 'Due Date' }}</th>
                    <th class="col-numeric">{{ isThai() ? 'ยอดเงิน' : 'Amount' }}</th>
                    <th>{{ isThai() ? 'สถานะ' : 'Status' }}</th>
                    <th class="col-numeric">{{ isThai() ? 'จัดการ' : 'Action' }}</th>
                  </tr>
                </thead>
                <tbody>
                  @for (inv of invoices(); track inv.id) {
                    <tr>
                      <td class="sr-mono-id">{{ inv.invoiceNumber }}</td>
                      <td class="sr-mono-id">{{ inv.planCode }}</td>
                      <td class="col-numeric">{{ fmtDate(inv.dueDate) }}</td>
                      <td class="col-numeric">{{ fmtMoney(inv.amount) }} {{ inv.currencyCode }}</td>
                      <td>
                        <app-status-indicator
                          [tone]="toneOf(inv.status)"
                          [label]="invoiceStatusLabel(inv.status)"
                        />
                      </td>
                      <td class="col-numeric">
                        @if (inv.status === 'ISSUED' || inv.status === 'OVERDUE') {
                          <button type="button" class="sr-link-btn" (click)="markPaid(inv.id)">
                            {{ isThai() ? 'บันทึกชำระแล้ว' : 'Mark Paid' }}
                          </button>
                        } @else {
                          <span class="sr-text-muted">—</span>
                        }
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </div>

        @if (invoiceTotalCount() > 0) {
          <nav class="sr-pager" aria-label="Invoices pagination">
            <span class="sr-pager__summary">
              {{
                isThai()
                  ? 'แสดง ' + invoiceRangeStart() + '–' + invoiceRangeEnd() + ' จาก ' + invoiceTotalCount()
                  : 'Showing ' + invoiceRangeStart() + '–' + invoiceRangeEnd() + ' of ' + invoiceTotalCount()
              }}
            </span>
            <div class="sr-pager__controls">
              <button
                type="button"
                class="sr-btn sr-btn--secondary sr-btn--sm"
                [disabled]="invoicePage() <= 1"
                (click)="goInvoicePage(invoicePage() - 1)"
              >
                ‹
              </button>
              <span>{{ isThai() ? 'หน้า' : 'Page' }}</span>
              <input
                type="number"
                class="sr-pager__input"
                [min]="1"
                [max]="invoiceTotalPages()"
                [ngModel]="invoicePage()"
                (keyup.enter)="onInvoiceJump($event)"
              />
              <span class="tabular-nums">/ {{ invoiceTotalPages() }}</span>
              <button
                type="button"
                class="sr-btn sr-btn--secondary sr-btn--sm"
                [disabled]="invoicePage() >= invoiceTotalPages()"
                (click)="goInvoicePage(invoicePage() + 1)"
              >
                ›
              </button>
            </div>
          </nav>
        }
      } @else if (activeTab() === 'api-keys') {
        <div class="sr-table-panel">
          @if (apiKeys().length === 0) {
            <app-empty-state
              [title]="isThai() ? 'ยังไม่มี API Key' : 'No API keys created'"
              [description]="
                isThai()
                  ? 'สร้าง API Key สำหรับเชื่อมต่อระบบภายนอกแบบปลอดภัย'
                  : 'Generate a scoped API key to integrate external systems securely.'
              "
              [actionLabel]="isThai() ? 'ออก API Key แรก' : 'Create API Key'"
              (action)="openCreateKey()"
            />
          } @else {
            <div class="sr-table-scroll">
              <table class="sr-table">
                <thead>
                  <tr>
                    <th>{{ isThai() ? 'ชื่อกุญแจ' : 'Name' }}</th>
                    <th>{{ isThai() ? 'Prefix' : 'Token' }}</th>
                    <th>{{ isThai() ? 'ขอบเขตสิทธิ์ (Scopes)' : 'Scopes' }}</th>
                    <th class="col-numeric">{{ isThai() ? 'ใช้ล่าสุด' : 'Last Used' }}</th>
                    <th class="col-numeric">{{ isThai() ? 'วันที่สร้าง' : 'Created' }}</th>
                    <th>{{ isThai() ? 'สถานะ' : 'Status' }}</th>
                    <th class="col-numeric">{{ isThai() ? 'จัดการ' : 'Action' }}</th>
                  </tr>
                </thead>
                <tbody>
                  @for (k of apiKeys(); track k.id) {
                    <tr>
                      <td class="sr-cell-strong">{{ k.name }}</td>
                      <td>
                        <span class="sr-row-inline">
                          <span class="sr-mono-id">{{ k.keyPrefix }}…</span>
                          <button
                            type="button"
                            class="sr-copy-btn"
                            [class.is-copied]="copiedId() === k.id"
                            (click)="copyText(k.keyPrefix, k.id)"
                          >
                            {{ copiedId() === k.id ? '✓' : (isThai() ? 'คัดลอก' : 'Copy') }}
                          </button>
                        </span>
                      </td>
                      <td class="sr-mono-id sr-cell-wrap" [title]="k.scopesJson">
                        {{ formatJsonList(k.scopesJson) }}
                      </td>
                      <td class="col-numeric">{{ k.lastUsedAt ? fmtDate(k.lastUsedAt) : '—' }}</td>
                      <td class="col-numeric">{{ fmtDate(k.createdAt) }}</td>
                      <td>
                        <app-status-indicator
                          [tone]="k.revokedAt ? 'danger' : 'success'"
                          [label]="k.revokedAt ? (isThai() ? 'เพิกถอนแล้ว' : 'REVOKED') : (isThai() ? 'ใช้งานได้' : 'ACTIVE')"
                        />
                      </td>
                      <td class="col-numeric">
                        @if (!k.revokedAt) {
                          <button
                            type="button"
                            class="sr-link-btn"
                            (click)="promptDestructive({ kind: 'api-key', id: k.id, name: k.name })"
                          >
                            {{ isThai() ? 'เพิกถอน' : 'Revoke' }}
                          </button>
                        } @else {
                          <span class="sr-text-muted">—</span>
                        }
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
          @if (webhooks().length === 0) {
            <app-empty-state
              [title]="isThai() ? 'ยังไม่มี Webhook' : 'No webhooks configured'"
              [description]="
                isThai()
                  ? 'รับการแจ้งเตือนเหตุการณ์สำคัญของระบบไปยัง Endpoint ของคุณ'
                  : 'Deliver real-time system events to your HTTPS endpoint.'
              "
              [actionLabel]="isThai() ? 'เพิ่ม Webhook' : 'Add Webhook'"
              (action)="openCreateHook()"
            />
          } @else {
            <div class="sr-table-scroll">
              <table class="sr-table">
                <thead>
                  <tr>
                    <th>{{ isThai() ? 'ชื่อปลายทาง' : 'Name' }}</th>
                    <th>Endpoint URL</th>
                    <th>{{ isThai() ? 'เหตุการณ์ (Events)' : 'Events' }}</th>
                    <th>{{ isThai() ? 'สถานะ' : 'Status' }}</th>
                    <th class="col-numeric">{{ isThai() ? 'จัดการ' : 'Action' }}</th>
                  </tr>
                </thead>
                <tbody>
                  @for (w of webhooks(); track w.id) {
                    <tr>
                      <td class="sr-cell-strong">{{ w.name }}</td>
                      <td class="sr-mono-id sr-cell-wrap" [title]="w.endpointUrl">{{ w.endpointUrl }}</td>
                      <td class="sr-mono-id sr-cell-wrap" [title]="w.eventsJson">
                        {{ formatJsonList(w.eventsJson) }}
                      </td>
                      <td>
                        <app-status-indicator
                          [tone]="w.isActive ? 'success' : 'neutral'"
                          [label]="w.isActive ? (isThai() ? 'เปิดใช้งาน' : 'ACTIVE') : (isThai() ? 'พักชั่วคราว' : 'PAUSED')"
                        />
                      </td>
                      <td class="col-numeric">
                        <span class="sr-row-inline">
                          <button type="button" class="sr-link-btn" (click)="openEditHook(w)">
                            {{ isThai() ? 'แก้ไข' : 'Edit' }}
                          </button>
                          <button
                            type="button"
                            class="sr-link-btn"
                            (click)="promptDestructive({ kind: 'webhook', id: w.id, name: w.name })"
                          >
                            {{ isThai() ? 'ลบ' : 'Delete' }}
                          </button>
                        </span>
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </div>
      }

      <!-- Create API Key Drawer -->
      <app-slide-over-drawer
        [open]="keyDrawerOpen()"
        [title]="isThai() ? 'ออก API Key ใหม่' : 'Create API Key'"
        (close)="keyDrawerOpen.set(false)"
      >
        <form class="sr-form-stack" (ngSubmit)="createKey()">
          <div>
            <label class="sr-field-label">{{ isThai() ? 'ชื่อกุญแจ' : 'Key Name' }}</label>
            <input
              class="sr-field-input"
              type="text"
              [(ngModel)]="newKeyName"
              name="newKeyName"
              required
              placeholder="e.g. ERP Sync Key"
            />
          </div>
          <div>
            <label class="sr-field-label">
              {{ isThai() ? 'ขอบเขตสิทธิ์ (คั่นด้วยเครื่องหมายจุลภาค)' : 'Scopes (comma separated)' }}
            </label>
            <input
              class="sr-field-input"
              type="text"
              [(ngModel)]="newKeyScopes"
              name="newKeyScopes"
            />
          </div>
          <div class="sr-drawer-footer">
            <button
              type="button"
              class="sr-btn sr-btn--secondary sr-btn--sm"
              (click)="keyDrawerOpen.set(false)"
            >
              {{ isThai() ? 'ยกเลิก' : 'Cancel' }}
            </button>
            <button
              type="submit"
              class="sr-btn sr-btn--primary sr-btn--sm"
              [disabled]="isSaving()"
            >
              {{ isSaving() ? (isThai() ? 'กำลังสร้าง...' : 'Creating...') : (isThai() ? 'สร้าง Key' : 'Create Key') }}
            </button>
          </div>
        </form>
      </app-slide-over-drawer>

      <!-- Create / Edit Webhook Drawer -->
      <app-slide-over-drawer
        [open]="hookDrawerOpen()"
        [title]="
          editingHookId()
            ? (isThai() ? 'แก้ไข Webhook' : 'Edit Webhook')
            : (isThai() ? 'เพิ่ม Webhook' : 'Add Webhook')
        "
        (close)="hookDrawerOpen.set(false)"
      >
        <form class="sr-form-stack" (ngSubmit)="saveHook()">
          <div>
            <label class="sr-field-label">{{ isThai() ? 'ชื่อปลายทาง' : 'Webhook Name' }}</label>
            <input
              class="sr-field-input"
              type="text"
              [(ngModel)]="newHookName"
              name="newHookName"
              required
            />
          </div>
          <div>
            <label class="sr-field-label">Endpoint URL</label>
            <input
              class="sr-field-input"
              type="url"
              [(ngModel)]="newHookUrl"
              name="newHookUrl"
              required
              placeholder="https://example.com/webhooks/stratarise"
            />
          </div>
          <div>
            <label class="sr-field-label">
              {{ isThai() ? 'เหตุการณ์ (คั่นด้วยเครื่องหมายจุลภาค)' : 'Events (comma separated)' }}
            </label>
            <input
              class="sr-field-input"
              type="text"
              [(ngModel)]="newHookEvents"
              name="newHookEvents"
            />
          </div>
          @if (editingHookId()) {
            <div class="sr-toggle-row">
              <div>
                <div class="sr-cell-strong">{{ isThai() ? 'เปิดใช้งานปลายทางนี้' : 'Active endpoint' }}</div>
                <div class="sr-cell-sub">
                  {{ isThai() ? 'ปิดเพื่อพักการส่ง event ชั่วคราวโดยไม่ลบปลายทาง' : 'Disable to pause delivery without deleting.' }}
                </div>
              </div>
              <input
                type="checkbox"
                class="sr-toggle-input"
                [(ngModel)]="editHookActive"
                name="editHookActive"
              />
            </div>
          }
          <div class="sr-drawer-footer">
            <button
              type="button"
              class="sr-btn sr-btn--secondary sr-btn--sm"
              (click)="hookDrawerOpen.set(false)"
            >
              {{ isThai() ? 'ยกเลิก' : 'Cancel' }}
            </button>
            <button
              type="submit"
              class="sr-btn sr-btn--primary sr-btn--sm"
              [disabled]="isSaving()"
            >
              {{ isSaving() ? (isThai() ? 'กำลังบันทึก...' : 'Saving...') : (isThai() ? 'บันทึก Webhook' : 'Save Webhook') }}
            </button>
          </div>
        </form>
      </app-slide-over-drawer>

      <!-- M3 Type-to-Confirm Destructive Modal -->
      @if (pendingDestructive(); as target) {
        <div class="sr-modal-backdrop" (click)="pendingDestructive.set(null)"></div>
        <div
          class="sr-modal-dialog"
          role="alertdialog"
          aria-modal="true"
          [attr.aria-label]="target.kind === 'api-key' ? 'Revoke API Key' : 'Delete Webhook'"
        >
          <h2 class="sr-modal-title">
            {{
              target.kind === 'api-key'
                ? (isThai() ? 'ยืนยันการเพิกถอน API Key' : 'Revoke API Key')
                : (isThai() ? 'ยืนยันการลบ Webhook' : 'Delete Webhook')
            }}
          </h2>
          <p class="sr-modal-message">
            {{
              isThai()
                ? 'การดำเนินการนี้ไม่สามารถย้อนกลับได้ กรุณาพิมพ์ชื่อ "' + target.name + '" เพื่อยืนยัน'
                : 'This action cannot be undone. Type "' + target.name + '" to confirm.'
            }}
          </p>
          <div style="margin-top: 16px;">
            <input
              type="text"
              class="sr-field-input"
              [(ngModel)]="confirmInput"
              [placeholder]="target.name"
              autocomplete="off"
            />
          </div>
          <div class="sr-modal-actions">
            <button
              type="button"
              class="sr-btn sr-btn--secondary sr-btn--sm"
              (click)="pendingDestructive.set(null)"
            >
              {{ isThai() ? 'ยกเลิก' : 'Cancel' }}
            </button>
            <button
              type="button"
              class="sr-btn sr-btn--danger-outline sr-btn--sm"
              [disabled]="confirmInput.trim() !== target.name || isSaving()"
              (click)="confirmDestructiveAction()"
            >
              {{
                target.kind === 'api-key'
                  ? (isThai() ? 'ยืนยันเพิกถอน' : 'Confirm Revoke')
                  : (isThai() ? 'ยืนยันลบ' : 'Confirm Delete')
              }}
            </button>
          </div>
        </div>
      }

      @if (toast()) {
        <div class="sr-toast-bar" role="status">{{ toast() }}</div>
      }
    </section>
  `,
})
export class PlatformBillingApiPageComponent implements OnInit {
  private readonly adminApi = inject(AdminApi);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly languageService = inject(LanguageService);

  protected readonly isThai = computed(() => this.languageService.language() === 'th');

  protected readonly invoiceStatusOptions = computed<ComboOption[]>(() => [
    { value: 'ALL', label: this.isThai() ? 'ทุกสถานะใบแจ้งหนี้' : 'All statuses' },
    { value: 'ISSUED', label: this.isThai() ? 'ออกบิลแล้ว (รอชำระ)' : 'Issued' },
    { value: 'PAID', label: this.isThai() ? 'ชำระแล้ว' : 'Paid' },
    { value: 'OVERDUE', label: this.isThai() ? 'เกินกำหนดชำระ' : 'Overdue' },
  ]);
  protected readonly activeTab = signal('invoices');

  protected readonly invoices = signal<SaasInvoiceDto[]>([]);
  protected readonly invoiceTotalCount = signal(0);
  protected readonly invoicePage = signal(1);
  protected readonly invoicePageSize = 20;
  protected readonly invoiceStatus = signal('ALL');
  protected readonly isLoadingInvoices = signal(false);

  protected readonly apiKeys = signal<TenantApiKeyDto[]>([]);
  protected readonly webhooks = signal<TenantWebhookDto[]>([]);

  protected readonly createdSecret = signal<string | null>(null);
  protected readonly copiedId = signal<string | null>(null);
  protected readonly keyDrawerOpen = signal(false);
  protected readonly hookDrawerOpen = signal(false);
  protected readonly editingHookId = signal<string | null>(null);
  protected readonly pendingDestructive = signal<PendingDestructive>(null);
  protected readonly isSaving = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly toast = signal<string | null>(null);

  protected newKeyName = '';
  protected newKeyScopes = 'core.read,platform.read';
  protected newHookName = '';
  protected newHookUrl = '';
  protected newHookEvents = 'approval.updated,tenant.updated';
  protected editHookActive = true;
  protected confirmInput = '';

  protected readonly invoiceTotalPages = computed(() =>
    Math.max(1, Math.ceil(this.invoiceTotalCount() / this.invoicePageSize)),
  );
  protected readonly invoiceRangeStart = computed(() =>
    this.invoiceTotalCount() === 0 ? 0 : (this.invoicePage() - 1) * this.invoicePageSize + 1,
  );
  protected readonly invoiceRangeEnd = computed(() =>
    Math.min(this.invoiceTotalCount(), this.invoicePage() * this.invoicePageSize),
  );

  protected readonly paidCount = computed(
    () => this.invoices().filter((i) => i.status === 'PAID').length,
  );
  protected readonly unpaidCount = computed(
    () => this.invoices().filter((i) => i.status === 'ISSUED' || i.status === 'OVERDUE').length,
  );
  protected readonly outstandingAmount = computed(() =>
    this.invoices()
      .filter((i) => i.status === 'ISSUED' || i.status === 'OVERDUE')
      .reduce((sum, i) => sum + i.amount, 0),
  );
  protected readonly activeKeyCount = computed(
    () => this.apiKeys().filter((k) => !k.revokedAt).length,
  );
  protected readonly activeWebhookCount = computed(
    () => this.webhooks().filter((w) => w.isActive).length,
  );

  protected readonly tabs = computed<UnderlineTabItem[]>(() => [
    {
      id: 'invoices',
      label: this.isThai() ? 'ใบแจ้งหนี้ค่าบริการ' : 'SaaS Invoices',
      count: this.invoiceTotalCount(),
    },
    { id: 'api-keys', label: 'API Keys', count: this.apiKeys().length },
    { id: 'webhooks', label: 'Webhooks', count: this.webhooks().length },
  ]);

  protected readonly fmtDate = formatDateShort;
  protected readonly fmtMoney = formatCurrencyThb;
  protected readonly toneOf = statusToneOf;

  ngOnInit(): void {
    const qTab = this.route.snapshot.queryParamMap.get('tab');
    if (qTab === 'invoices' || qTab === 'api-keys' || qTab === 'webhooks') {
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
    this.errorMessage.set(null);
    this.loadInvoices();
    this.adminApi
      .getApiKeys()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (rows) => this.apiKeys.set(rows),
        error: () => void 0,
      });
    this.adminApi
      .getWebhooks()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (rows) => this.webhooks.set(rows),
        error: () => void 0,
      });
  }

  protected loadInvoices(): void {
    this.isLoadingInvoices.set(true);
    this.adminApi
      .getInvoices(this.invoicePage(), this.invoicePageSize, this.invoiceStatus())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          this.invoices.set(res.items);
          this.invoiceTotalCount.set(res.totalCount);
          this.isLoadingInvoices.set(false);
        },
        error: (err) => {
          this.errorMessage.set(
            err?.error?.detail ?? err?.error?.title ?? 'Failed to load invoices',
          );
          this.isLoadingInvoices.set(false);
        },
      });
  }

  protected onInvoiceStatusChange(status: string): void {
    this.invoiceStatus.set(status);
    this.invoicePage.set(1);
    this.loadInvoices();
  }

  protected goInvoicePage(next: number): void {
    if (next < 1 || next > this.invoiceTotalPages()) return;
    this.invoicePage.set(next);
    this.loadInvoices();
  }

  protected onInvoiceJump(event: Event): void {
    const raw = Number((event.target as HTMLInputElement).value);
    if (!Number.isFinite(raw)) return;
    this.goInvoicePage(Math.max(1, Math.min(this.invoiceTotalPages(), Math.floor(raw))));
  }

  protected invoiceStatusLabel(status: string): string {
    if (!this.isThai()) return status;
    switch (status.toUpperCase()) {
      case 'PAID':
        return 'ชำระแล้ว';
      case 'ISSUED':
        return 'รอชำระ';
      case 'OVERDUE':
        return 'เกินกำหนด';
      default:
        return status;
    }
  }

  protected markPaid(id: string): void {
    this.adminApi
      .markInvoicePaid(id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.showToast(this.isThai() ? 'บันทึกสถานะชำระเงินแล้ว' : 'Invoice marked as paid');
          this.loadInvoices();
        },
        error: (err) => this.errorMessage.set(err?.error?.detail ?? 'Failed to mark paid'),
      });
  }

  protected openCreateKey(): void {
    this.newKeyName = '';
    this.newKeyScopes = 'core.read,platform.read';
    this.keyDrawerOpen.set(true);
  }

  protected createKey(): void {
    if (!this.newKeyName.trim()) return;
    const scopes = this.newKeyScopes
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    this.isSaving.set(true);
    this.adminApi
      .createApiKey(this.newKeyName.trim(), scopes)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          this.isSaving.set(false);
          this.keyDrawerOpen.set(false);
          this.createdSecret.set(res.rawApiKey);
          this.showToast(this.isThai() ? 'ออก API Key เรียบร้อยแล้ว' : 'API key created');
          this.loadAll();
        },
        error: (err) => {
          this.isSaving.set(false);
          this.errorMessage.set(err?.error?.detail ?? 'Failed to create API key');
        },
      });
  }

  protected openCreateHook(): void {
    this.editingHookId.set(null);
    this.newHookName = '';
    this.newHookUrl = '';
    this.newHookEvents = 'approval.updated,tenant.updated';
    this.editHookActive = true;
    this.hookDrawerOpen.set(true);
  }

  protected openEditHook(hook: TenantWebhookDto): void {
    this.editingHookId.set(hook.id);
    this.newHookName = hook.name;
    this.newHookUrl = hook.endpointUrl;
    this.newHookEvents = this.formatJsonList(hook.eventsJson);
    this.editHookActive = hook.isActive;
    this.hookDrawerOpen.set(true);
  }

  protected saveHook(): void {
    if (!this.newHookName.trim() || !this.newHookUrl.trim()) return;
    const events = this.newHookEvents
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const id = this.editingHookId();
    this.isSaving.set(true);

    if (id) {
      this.adminApi
        .updateWebhook(id, {
          name: this.newHookName.trim(),
          endpointUrl: this.newHookUrl.trim(),
          events,
          isActive: this.editHookActive,
        })
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: () => {
            this.isSaving.set(false);
            this.hookDrawerOpen.set(false);
            this.showToast(this.isThai() ? 'อัปเดต Webhook แล้ว' : 'Webhook updated');
            this.loadAll();
          },
          error: (err) => {
            this.isSaving.set(false);
            this.errorMessage.set(err?.error?.detail ?? 'Failed to update webhook');
          },
        });
    } else {
      this.adminApi
        .createWebhook(this.newHookName.trim(), this.newHookUrl.trim(), events)
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: (res) => {
            this.isSaving.set(false);
            this.hookDrawerOpen.set(false);
            this.createdSecret.set(res.rawSigningSecret);
            this.showToast(this.isThai() ? 'เพิ่ม Webhook เรียบร้อยแล้ว' : 'Webhook created');
            this.loadAll();
          },
          error: (err) => {
            this.isSaving.set(false);
            this.errorMessage.set(err?.error?.detail ?? 'Failed to create webhook');
          },
        });
    }
  }

  protected promptDestructive(target: PendingDestructive): void {
    this.confirmInput = '';
    this.pendingDestructive.set(target);
  }

  protected confirmDestructiveAction(): void {
    const target = this.pendingDestructive();
    if (!target || this.confirmInput.trim() !== target.name) return;

    this.isSaving.set(true);
    const req$ =
      target.kind === 'api-key'
        ? this.adminApi.revokeApiKey(target.id)
        : this.adminApi.deleteWebhook(target.id);

    req$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.isSaving.set(false);
        this.pendingDestructive.set(null);
        this.showToast(
          target.kind === 'api-key'
            ? (this.isThai() ? 'เพิกถอน API Key แล้ว' : 'API key revoked')
            : (this.isThai() ? 'ลบ Webhook แล้ว' : 'Webhook deleted'),
        );
        this.loadAll();
      },
      error: (err) => {
        this.isSaving.set(false);
        this.errorMessage.set(err?.error?.detail ?? 'Operation failed');
      },
    });
  }

  protected formatJsonList(raw: string): string {
    try {
      const parsed: unknown = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.join(', ') : raw;
    } catch {
      return raw;
    }
  }

  protected copyText(value: string, id: string): void {
    if (navigator?.clipboard?.writeText) {
      void navigator.clipboard.writeText(value);
    }
    this.copiedId.set(id);
    this.showToast(this.isThai() ? 'คัดลอกลงคลิปบอร์ดแล้ว' : 'Copied to clipboard');
    setTimeout(() => {
      if (this.copiedId() === id) this.copiedId.set(null);
    }, 1500);
  }

  private showToast(msg: string): void {
    this.toast.set(msg);
    setTimeout(() => {
      if (this.toast() === msg) this.toast.set(null);
    }, 2600);
  }
}
