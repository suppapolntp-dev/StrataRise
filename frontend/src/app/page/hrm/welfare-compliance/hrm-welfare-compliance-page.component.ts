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
import { HrmApi } from '../../../api/hrm.api';
import { AttachmentPanelComponent } from '../../../component/attachment-panel/attachment-panel.component';
import { SlideOverDrawerComponent } from '../../../component/drawer/slide-over-drawer.component';
import { EmptyStateComponent } from '../../../component/empty-state/empty-state.component';
import { ModalDialogComponent } from '../../../component/modal-dialog/modal-dialog.component';
import { ComboOption, SelectDropdownComponent } from '../../../component/select-dropdown/select-dropdown.component';
import { StatusIndicatorComponent } from '../../../component/status-indicator/status-indicator.component';
import {
  UnderlineTabItem,
  UnderlineTabsComponent,
} from '../../../component/underline-tabs/underline-tabs.component';
import { LanguageService } from '../../../core/i18n/language.service';
import { formatDateShort, statusToneOf } from '../../../core/utils/core-format';
import { HrmComplianceRecordDto } from '../../../types/hrm/hrm.types';
import { HrmBenefitsCardsComponent } from './hrm-benefits-cards.component';

type ComplianceTab = 'BENEFITS' | 'ALL' | 'WELFARE' | 'DISCIPLINARY' | 'LABOR_LAW';

@Component({
  selector: 'app-hrm-welfare-compliance-page',
  imports: [
    FormsModule,
    UnderlineTabsComponent,
    StatusIndicatorComponent,
    SelectDropdownComponent,
    EmptyStateComponent,
    SlideOverDrawerComponent,
    ModalDialogComponent,
    AttachmentPanelComponent,
    HrmBenefitsCardsComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="sr-page">
      <header class="sr-page-header">
        <div class="sr-page-heading">
          <h1 class="sr-page-title">
            {{ isThai() ? 'สวัสดิการ วินัย และกฎหมายแรงงาน' : 'Welfare & Labor Compliance' }}
          </h1>
          <p class="sr-page-subtitle">
            {{
              isThai()
                ? 'บันทึกสิทธิ์สวัสดิการ เคสวินัย การติดตามกฎหมายแรงงาน พร้อมแนบเอกสารหลักฐานจริง'
                : 'Track welfare entitlements, disciplinary cases, labor law compliance, and evidence attachments'
            }}
          </p>
        </div>
        <div class="sr-header-actions">
          <button
            type="button"
            class="sr-btn sr-btn--secondary sr-btn--sm"
            [disabled]="filteredRecords().length === 0"
            (click)="exportCsv()"
          >
            {{ isThai() ? 'ส่งออก CSV' : 'Export CSV' }}
          </button>
          <button type="button" class="sr-btn sr-btn--primary sr-btn--sm" (click)="openCreate()">
            {{ isThai() ? 'เพิ่มรายการใหม่' : 'Add Record' }}
          </button>
        </div>
      </header>

      <div class="sr-kpi-band">
        <article class="sr-kpi-card">
          <div class="sr-kpi-card__body">
            <span class="sr-kpi-card__label">{{ isThai() ? 'เคสที่เปิดอยู่' : 'Open Cases' }}</span>
            <span class="sr-kpi-card__value">{{ openCount() }}</span>
            <span class="sr-kpi-card__meta">{{ records().length }} {{ isThai() ? 'ทั้งหมด' : 'total' }}</span>
          </div>
        </article>
        <article class="sr-kpi-card">
          <div class="sr-kpi-card__body">
            <span class="sr-kpi-card__label">{{ isThai() ? 'ความเสี่ยงสูง (High)' : 'High Severity' }}</span>
            <span class="sr-kpi-card__value">{{ highSeverityCount() }}</span>
            <span class="sr-kpi-card__meta">{{ isThai() ? 'ต้องติดตามเร่งด่วน' : 'priority review' }}</span>
          </div>
        </article>
        <article class="sr-kpi-card">
          <div class="sr-kpi-card__body">
            <span class="sr-kpi-card__label">{{ isThai() ? 'สวัสดิการ / ทรัพย์สิน' : 'Welfare Records' }}</span>
            <span class="sr-kpi-card__value">{{ countByType('WELFARE') }}</span>
            <span class="sr-kpi-card__meta">{{ isThai() ? 'รายการ' : 'items' }}</span>
          </div>
        </article>
        <article class="sr-kpi-card">
          <div class="sr-kpi-card__body">
            <span class="sr-kpi-card__label">{{ isThai() ? 'วินัย & กฎหมายแรงงาน' : 'Disciplinary & Law' }}</span>
            <span class="sr-kpi-card__value">{{ countByType('DISCIPLINARY') + countByType('LABOR_LAW') }}</span>
            <span class="sr-kpi-card__meta">{{ isThai() ? 'รายการ' : 'items' }}</span>
          </div>
        </article>
      </div>

      <app-underline-tabs [tabs]="tabs()" [activeId]="activeTab()" (tabSelect)="selectTab($event)" />

      @if (activeTab() === 'BENEFITS') {
        <app-hrm-benefits-cards />
      } @else {
      <div class="sr-table-panel" style="margin-bottom: 12px;">
        <div class="sr-table-toolbar">
          <input
            type="search"
            class="sr-field-input"
            style="min-width: 240px; max-width: 340px;"
            [ngModel]="searchQuery()"
            (ngModelChange)="onSearchChange($event)"
            [placeholder]="isThai() ? 'ค้นหารหัสอ้างอิง หัวข้อ หรือชื่อบุคคล...' : 'Search ref code, title, subject...'"
          />
          <div class="sr-toolbar__right">
            <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="openFilterModal()">
              {{ isThai() ? 'ตัวกรอง' : 'Filters' }}
              @if (activeFilterCount() > 0) {
                ({{ activeFilterCount() }})
              }
            </button>
            @if (activeFilterCount() > 0 || searchQuery()) {
              <button type="button" class="sr-link-btn" (click)="clearFilters()">
                {{ isThai() ? 'ล้างตัวกรอง' : 'Clear' }}
              </button>
            }
          </div>
        </div>
      </div>

      @if (toastMessage()) {
        <div class="sr-toast-inline" role="status">{{ toastMessage() }}</div>
      }

      @if (loading()) {
        <div class="sr-table-panel" aria-busy="true">
          <div class="sr-skeleton-stack">
            <div class="sr-skeleton-row"></div>
            <div class="sr-skeleton-row"></div>
            <div class="sr-skeleton-row"></div>
          </div>
        </div>
      } @else if (errorMessage()) {
        <div class="sr-error-banner" role="alert">
          <app-status-indicator tone="danger" [label]="isThai() ? 'โหลดข้อมูลไม่สำเร็จ' : 'Failed to load compliance records'" />
          <p class="sr-error-banner__detail">{{ errorMessage() }}</p>
          <div>
            <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="load()">
              {{ isThai() ? 'ลองใหม่' : 'Retry' }}
            </button>
          </div>
        </div>
      } @else {
        <div class="sr-table-panel">
          @if (filteredRecords().length === 0) {
            <app-empty-state
              [title]="isThai() ? 'ยังไม่มีรายการในหมวดนี้' : 'No records in this category'"
              [actionLabel]="isThai() ? 'เพิ่มรายการใหม่' : 'Add Record'"
              (action)="openCreate()"
            />
          } @else {
            <div class="sr-table-scroll">
              <table class="sr-table">
                <thead>
                  <tr>
                    <th>{{ isThai() ? 'รหัสอ้างอิง' : 'Ref' }}</th>
                    <th>{{ isThai() ? 'หัวข้อ' : 'Title' }}</th>
                    <th>{{ isThai() ? 'บุคคล/กลุ่ม' : 'Subject' }}</th>
                    <th>{{ isThai() ? 'ระดับ' : 'Severity' }}</th>
                    <th class="col-numeric">{{ isThai() ? 'วันที่มีผล' : 'Effective' }}</th>
                    <th>{{ isThai() ? 'สถานะ' : 'Status' }}</th>
                    <th class="col-numeric">{{ isThai() ? 'จัดการ' : 'Actions' }}</th>
                  </tr>
                </thead>
                <tbody>
                  @for (r of pagedRecords(); track r.id) {
                    <tr>
                      <td class="sr-mono-id">
                        <button type="button" class="sr-link-btn" (click)="detailRecord.set(r)">
                          {{ r.referenceCode }}
                        </button>
                      </td>
                      <td>
                        <div class="sr-cell-strong">{{ r.title }}</div>
                        <div class="sr-cell-sub sr-cell-wrap">{{ r.notes || '—' }}</div>
                      </td>
                      <td>{{ r.subjectName }}</td>
                      <td>
                        <app-status-indicator
                          [tone]="r.severity === 'HIGH' ? 'danger' : r.severity === 'MEDIUM' ? 'warning' : 'neutral'"
                          [label]="r.severity"
                        />
                      </td>
                      <td class="col-numeric">{{ fmtDate(r.effectiveDate) }}</td>
                      <td><app-status-indicator [tone]="toneOf(r.status)" [label]="r.status" /></td>
                      <td class="col-numeric">
                        <div class="sr-row-actions">
                          <button type="button" class="sr-link-btn" (click)="detailRecord.set(r)">
                            {{ isThai() ? 'รายละเอียด/แนบไฟล์' : 'Detail' }}
                          </button>
                          <button type="button" class="sr-link-btn" (click)="openEdit(r)">
                            {{ isThai() ? 'แก้ไข' : 'Edit' }}
                          </button>
                          <button type="button" class="sr-link-btn" (click)="toggleStatus(r)">
                            {{ r.status === 'CLOSED' ? (isThai() ? 'เปิดใหม่' : 'Reopen') : (isThai() ? 'ปิดเรื่อง' : 'Close') }}
                          </button>
                          <button type="button" class="sr-link-btn sr-link-btn--danger" (click)="promptDelete(r)">
                            {{ isThai() ? 'ลบ' : 'Delete' }}
                          </button>
                        </div>
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
            <div class="sr-pagination">
              <span class="sr-pagination__info">
                {{ isThai() ? 'หน้า' : 'Page' }} {{ page() }} / {{ totalPages() }} · {{ filteredRecords().length }} {{ isThai() ? 'รายการ' : 'items' }}
              </span>
              <div class="sr-pagination__controls">
                <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" [disabled]="page() <= 1" (click)="setPage(page() - 1)">
                  {{ isThai() ? 'ก่อนหน้า' : 'Prev' }}
                </button>
                <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" [disabled]="page() >= totalPages()" (click)="setPage(page() + 1)">
                  {{ isThai() ? 'ถัดไป' : 'Next' }}
                </button>
              </div>
            </div>
          }
        </div>
      }
      }

      <!-- Detail & Evidence Drawer -->
      <app-slide-over-drawer
        [open]="detailRecord() !== null"
        [title]="isThai() ? 'รายละเอียดเคสและเอกสารหลักฐาน' : 'Case Detail & Evidence'"
        (close)="detailRecord.set(null)"
      >
        @if (detailRecord(); as r) {
          <div class="sr-form-stack">
            <div class="sr-panel" style="padding: 16px; display: flex; flex-direction: column; gap: 14px;">
              <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 12px;">
                <div style="min-width: 0;">
                  <div class="sr-mono-id">{{ r.referenceCode }}</div>
                  <div class="sr-cell-strong" style="font-size: 1rem; margin-top: 2px;">{{ r.title }}</div>
                </div>
                <app-status-indicator [tone]="toneOf(r.status)" [label]="r.status" />
              </div>

              <div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px 16px; padding-top: 12px; border-top: 1px solid var(--border-subtle);">
                <div>
                  <div class="sr-detail-label">{{ isThai() ? 'หมวด' : 'Type' }}</div>
                  <div class="sr-detail-val">{{ r.recordType }}</div>
                </div>
                <div>
                  <div class="sr-detail-label">{{ isThai() ? 'ระดับความรุนแรง' : 'Severity' }}</div>
                  <div style="margin-top: 2px;">
                    <app-status-indicator [tone]="r.severity === 'HIGH' ? 'danger' : r.severity === 'MEDIUM' ? 'warning' : 'neutral'" [label]="r.severity" />
                  </div>
                </div>
                <div>
                  <div class="sr-detail-label">{{ isThai() ? 'บุคคล / กลุ่ม' : 'Subject' }}</div>
                  <div class="sr-detail-val">{{ r.subjectName }}</div>
                </div>
                <div>
                  <div class="sr-detail-label">{{ isThai() ? 'วันที่มีผล' : 'Effective Date' }}</div>
                  <div class="sr-detail-val tabular-nums">{{ fmtDate(r.effectiveDate) }}</div>
                </div>
              </div>

              <div style="padding-top: 12px; border-top: 1px solid var(--border-subtle);">
                <div class="sr-detail-label">{{ isThai() ? 'รายละเอียด / หมายเหตุ' : 'Notes' }}</div>
                <p style="margin: 4px 0 0; font-size: 0.875rem; color: var(--text-secondary); line-height: 1.55;">{{ r.notes || '—' }}</p>
              </div>
            </div>

            <div class="sr-panel" style="padding: 16px;">
              <div class="sr-detail-label" style="margin-bottom: 10px;">{{ isThai() ? 'เอกสารและหลักฐานแนบ' : 'Supporting Documents & Evidence' }}</div>
              <app-attachment-panel entityType="HRM_COMPLIANCE" [entityId]="r.id" defaultKind="EVIDENCE" />
            </div>

            <div class="sr-header-actions" style="justify-content: flex-end; padding-top: 4px;">
              <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="openEdit(r); detailRecord.set(null)">
                {{ isThai() ? 'แก้ไขเคส' : 'Edit Case' }}
              </button>
              <button type="button" class="sr-btn sr-btn--primary sr-btn--sm" (click)="toggleStatus(r); detailRecord.set(null)">
                {{ r.status === 'CLOSED' ? (isThai() ? 'เปิดเคสใหม่' : 'Reopen') : (isThai() ? 'ปิดเรื่อง' : 'Close Case') }}
              </button>
            </div>
          </div>
        }
      </app-slide-over-drawer>

      <!-- Create / Edit Drawer -->
      <app-slide-over-drawer
        [open]="drawerOpen()"
        [title]="editingRecord() ? (isThai() ? 'แก้ไขรายการ' : 'Edit Compliance Record') : (isThai() ? 'เพิ่มรายการสวัสดิการ / กฎหมายแรงงาน' : 'Add Compliance Record')"
        (close)="drawerOpen.set(false)"
      >
        <form class="sr-form-stack" (ngSubmit)="saveRecord()">
          <div class="sr-form-grid-2">
            <div class="sr-field">
              <label class="sr-field-label">{{ isThai() ? 'ประเภท' : 'Type' }}</label>
              <app-select-dropdown
                [options]="recordTypeOptions"
                [value]="form.recordType"
                (valueChange)="form.recordType = $event"
                ariaLabel="Record Type"
              />
            </div>
            @if (!editingRecord()) {
              <div class="sr-field">
                <label class="sr-field-label">{{ isThai() ? 'รหัสอ้างอิง' : 'Ref Code' }}</label>
                <input class="sr-field-input" [(ngModel)]="form.referenceCode" name="referenceCode" required placeholder="CMP-2026-01" />
              </div>
            } @else {
              <div class="sr-field">
                <label class="sr-field-label">{{ isThai() ? 'สถานะ' : 'Status' }}</label>
                <app-select-dropdown
                  [options]="statusOptions"
                  [value]="form.status"
                  (valueChange)="form.status = $event"
                  ariaLabel="Status"
                />
              </div>
            }
          </div>
          <div class="sr-field">
            <label class="sr-field-label">{{ isThai() ? 'หัวข้อ' : 'Title' }}</label>
            <input class="sr-field-input" [(ngModel)]="form.title" name="title" required />
          </div>
          <div class="sr-form-grid-2">
            <div class="sr-field">
              <label class="sr-field-label">{{ isThai() ? 'บุคคล/กลุ่ม' : 'Subject' }}</label>
              <input class="sr-field-input" [(ngModel)]="form.subjectName" name="subjectName" required />
            </div>
            <div class="sr-field">
              <label class="sr-field-label">{{ isThai() ? 'ระดับ' : 'Severity' }}</label>
              <app-select-dropdown
                [options]="severityOptions"
                [value]="form.severity"
                (valueChange)="form.severity = $event"
                ariaLabel="Severity"
              />
            </div>
          </div>
          <div class="sr-field">
            <label class="sr-field-label">{{ isThai() ? 'วันที่มีผล' : 'Effective Date' }}</label>
            <input class="sr-field-input" type="date" [(ngModel)]="form.effectiveDate" name="effectiveDate" required />
          </div>
          <div class="sr-field">
            <label class="sr-field-label">{{ isThai() ? 'รายละเอียด' : 'Notes' }}</label>
            <textarea class="sr-field-textarea" rows="3" [(ngModel)]="form.notes" name="notes"></textarea>
          </div>
          <div class="sr-form-actions">
            <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="drawerOpen.set(false)">
              {{ isThai() ? 'ยกเลิก' : 'Cancel' }}
            </button>
            <button type="submit" class="sr-btn sr-btn--primary sr-btn--sm" [disabled]="saving()">
              {{ isThai() ? 'บันทึกรายการ' : 'Save Record' }}
            </button>
          </div>
        </form>
      </app-slide-over-drawer>

      <!-- Filter Modal -->
      <app-modal-dialog
        [open]="filterModalOpen()"
        [title]="isThai() ? 'กรองรายการสวัสดิการ/วินัย' : 'Filter Records'"
        (close)="filterModalOpen.set(false)"
      >
        <div class="sr-form-stack">
          <div class="sr-field">
            <label class="sr-field-label">{{ isThai() ? 'ระดับความรุนแรง' : 'Severity' }}</label>
            <app-select-dropdown
              [options]="severityFilterOptions()"
              [value]="draftSeverity"
              (valueChange)="draftSeverity = $event"
              [ariaLabel]="isThai() ? 'ระดับความรุนแรง' : 'Severity'"
            />
          </div>
          <div class="sr-field">
            <label class="sr-field-label">{{ isThai() ? 'สถานะ' : 'Status' }}</label>
            <app-select-dropdown
              [options]="statusFilterOptions()"
              [value]="draftStatus"
              (valueChange)="draftStatus = $event"
              [ariaLabel]="isThai() ? 'สถานะ' : 'Status'"
            />
          </div>
          <div class="sr-form-actions">
            <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="resetFilterDraft()">
              {{ isThai() ? 'รีเซ็ต' : 'Reset' }}
            </button>
            <button type="button" class="sr-btn sr-btn--primary sr-btn--sm" (click)="applyFilters()">
              {{ isThai() ? 'ใช้ตัวกรอง' : 'Apply' }}
            </button>
          </div>
        </div>
      </app-modal-dialog>

      <!-- M3 Delete Modal -->
      <app-modal-dialog
        [open]="deleteTarget() !== null"
        [title]="isThai() ? 'ยืนยันการลบรายการ' : 'Confirm Delete'"
        (close)="deleteTarget.set(null)"
      >
        @if (deleteTarget(); as t) {
          <div class="sr-form-stack">
            <p class="sr-page-subtitle">
              {{ isThai() ? 'พิมพ์รหัส "' + t.referenceCode + '" เพื่อยืนยันการลบ' : 'Type "' + t.referenceCode + '" to confirm deletion.' }}
            </p>
            <input class="sr-field-input" [(ngModel)]="deleteConfirmText" [placeholder]="t.referenceCode" />
            <div class="sr-form-actions">
              <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="deleteTarget.set(null)">
                {{ isThai() ? 'ยกเลิก' : 'Cancel' }}
              </button>
              <button
                type="button"
                class="sr-btn sr-btn--primary sr-btn--sm"
                [disabled]="deleteConfirmText.trim().toUpperCase() !== t.referenceCode.toUpperCase() || saving()"
                (click)="confirmDelete()"
              >
                {{ isThai() ? 'ยืนยันลบ' : 'Delete' }}
              </button>
            </div>
          </div>
        }
      </app-modal-dialog>
    </section>
  `,
})
export class HrmWelfareCompliancePageComponent implements OnInit {
  private readonly hrmApi = inject(HrmApi);
  private readonly language = inject(LanguageService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly isThai = computed(() => this.language.language() === 'th');

  protected readonly recordTypeOptions: ComboOption[] = [
    { value: 'WELFARE', label: 'WELFARE' },
    { value: 'DISCIPLINARY', label: 'DISCIPLINARY' },
    { value: 'LABOR_LAW', label: 'LABOR_LAW' },
  ];

  protected readonly statusOptions: ComboOption[] = [
    { value: 'OPEN', label: 'OPEN' },
    { value: 'UNDER_REVIEW', label: 'UNDER_REVIEW' },
    { value: 'CLOSED', label: 'CLOSED' },
  ];

  protected readonly severityOptions: ComboOption[] = [
    { value: 'LOW', label: 'LOW' },
    { value: 'MEDIUM', label: 'MEDIUM' },
    { value: 'HIGH', label: 'HIGH' },
  ];

  protected readonly severityFilterOptions = computed<ComboOption[]>(() => [
    { value: 'ALL', label: this.isThai() ? 'ทุกระดับ' : 'All Severities' },
    { value: 'HIGH', label: 'HIGH' },
    { value: 'MEDIUM', label: 'MEDIUM' },
    { value: 'LOW', label: 'LOW' },
  ]);

  protected readonly statusFilterOptions = computed<ComboOption[]>(() => [
    { value: 'ALL', label: this.isThai() ? 'ทุกสถานะ' : 'All Statuses' },
    ...this.statusOptions,
  ]);
  protected readonly activeTab = signal<ComplianceTab>('ALL');
  protected readonly loading = signal(false);
  protected readonly saving = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly toastMessage = signal<string | null>(null);
  protected readonly records = signal<HrmComplianceRecordDto[]>([]);

  protected readonly searchQuery = signal('');
  protected readonly filterSeverity = signal('ALL');
  protected readonly filterStatus = signal('ALL');
  protected readonly page = signal(1);
  protected readonly pageSize = 10;

  protected readonly detailRecord = signal<HrmComplianceRecordDto | null>(null);
  protected readonly drawerOpen = signal(false);
  protected readonly editingRecord = signal<HrmComplianceRecordDto | null>(null);
  protected readonly filterModalOpen = signal(false);
  protected readonly deleteTarget = signal<HrmComplianceRecordDto | null>(null);
  protected deleteConfirmText = '';
  protected draftSeverity = 'ALL';
  protected draftStatus = 'ALL';

  protected form = {
    recordType: 'WELFARE',
    referenceCode: '',
    title: '',
    subjectName: '',
    severity: 'LOW',
    status: 'OPEN',
    effectiveDate: new Date().toISOString().slice(0, 10),
    notes: '',
  };

  protected readonly tabs = computed<UnderlineTabItem[]>(() => [
    { id: 'BENEFITS', label: this.isThai() ? 'สวัสดิการบริษัท' : 'Company Benefits' },
    { id: 'ALL', label: this.isThai() ? 'บันทึกทั้งหมด' : 'All Records', count: this.records().length },
    { id: 'WELFARE', label: this.isThai() ? 'ยืมทรัพย์สิน / เคสสวัสดิการ' : 'Welfare Cases', count: this.countByType('WELFARE') },
    { id: 'DISCIPLINARY', label: this.isThai() ? 'เคสวินัย' : 'Disciplinary', count: this.countByType('DISCIPLINARY') },
    { id: 'LABOR_LAW', label: this.isThai() ? 'กฎหมายแรงงาน' : 'Labor Law', count: this.countByType('LABOR_LAW') },
  ]);

  protected readonly openCount = computed(() => this.records().filter((r) => r.status !== 'CLOSED').length);
  protected readonly highSeverityCount = computed(
    () => this.records().filter((r) => r.severity === 'HIGH' && r.status !== 'CLOSED').length,
  );
  protected readonly activeFilterCount = computed(() => {
    let n = 0;
    if (this.filterSeverity() !== 'ALL') n++;
    if (this.filterStatus() !== 'ALL') n++;
    return n;
  });

  protected readonly filteredRecords = computed(() => {
    const tab = this.activeTab();
    const sev = this.filterSeverity();
    const st = this.filterStatus();
    const q = this.searchQuery().trim().toLowerCase();
    return this.records().filter((r) => {
      if (tab !== 'ALL' && r.recordType !== tab) return false;
      if (sev !== 'ALL' && r.severity !== sev) return false;
      if (st !== 'ALL' && r.status !== st) return false;
      if (!q) return true;
      return (
        r.referenceCode.toLowerCase().includes(q) ||
        r.title.toLowerCase().includes(q) ||
        r.subjectName.toLowerCase().includes(q) ||
        r.notes.toLowerCase().includes(q)
      );
    });
  });

  protected readonly totalPages = computed(() => Math.max(1, Math.ceil(this.filteredRecords().length / this.pageSize)));
  protected readonly pagedRecords = computed(() => {
    const start = (this.page() - 1) * this.pageSize;
    return this.filteredRecords().slice(start, start + this.pageSize);
  });

  ngOnInit(): void {
    const qp = this.route.snapshot.queryParamMap;
    const t = qp.get('tab');
    if (t === 'BENEFITS' || t === 'ALL' || t === 'WELFARE' || t === 'DISCIPLINARY' || t === 'LABOR_LAW') this.activeTab.set(t);
    if (qp.get('search')) this.searchQuery.set(qp.get('search') ?? '');
    if (qp.get('severity')) this.filterSeverity.set(qp.get('severity') ?? 'ALL');
    if (qp.get('status')) this.filterStatus.set(qp.get('status') ?? 'ALL');
    const p = Number(qp.get('page'));
    if (Number.isFinite(p) && p >= 1) this.page.set(p);
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.errorMessage.set(null);
    this.hrmApi
      .getCompliance()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (rows) => {
          this.records.set(rows);
          this.loading.set(false);
        },
        error: () => {
          this.errorMessage.set(
            this.isThai() ? 'ไม่สามารถเชื่อมต่อข้อมูลสวัสดิการและกฎหมายได้' : 'Unable to load compliance data.',
          );
          this.loading.set(false);
        },
      });
  }

  protected countByType(type: string): number {
    return this.records().filter((r) => r.recordType === type).length;
  }

  protected selectTab(id: string): void {
    this.activeTab.set(id as ComplianceTab);
    this.page.set(1);
    this.syncUrl();
  }

  protected onSearchChange(val: string): void {
    this.searchQuery.set(val);
    this.page.set(1);
    this.syncUrl();
  }

  protected setPage(p: number): void {
    this.page.set(Math.max(1, Math.min(this.totalPages(), p)));
    this.syncUrl();
  }

  protected openFilterModal(): void {
    this.draftSeverity = this.filterSeverity();
    this.draftStatus = this.filterStatus();
    this.filterModalOpen.set(true);
  }

  protected resetFilterDraft(): void {
    this.draftSeverity = 'ALL';
    this.draftStatus = 'ALL';
  }

  protected applyFilters(): void {
    this.filterSeverity.set(this.draftSeverity);
    this.filterStatus.set(this.draftStatus);
    this.page.set(1);
    this.filterModalOpen.set(false);
    this.syncUrl();
  }

  protected clearFilters(): void {
    this.searchQuery.set('');
    this.filterSeverity.set('ALL');
    this.filterStatus.set('ALL');
    this.page.set(1);
    this.syncUrl();
  }

  protected openCreate(): void {
    this.editingRecord.set(null);
    this.form = {
      recordType: this.activeTab() === 'ALL' ? 'WELFARE' : this.activeTab(),
      referenceCode: '',
      title: '',
      subjectName: '',
      severity: 'LOW',
      status: 'OPEN',
      effectiveDate: new Date().toISOString().slice(0, 10),
      notes: '',
    };
    this.drawerOpen.set(true);
  }

  protected openEdit(r: HrmComplianceRecordDto): void {
    this.editingRecord.set(r);
    this.form = {
      recordType: r.recordType,
      referenceCode: r.referenceCode,
      title: r.title,
      subjectName: r.subjectName,
      severity: r.severity,
      status: r.status,
      effectiveDate: r.effectiveDate,
      notes: r.notes,
    };
    this.drawerOpen.set(true);
  }

  protected saveRecord(): void {
    this.saving.set(true);
    const editing = this.editingRecord();
    const req = editing
      ? this.hrmApi.updateCompliance(editing.id, {
          recordType: this.form.recordType,
          title: this.form.title,
          subjectName: this.form.subjectName,
          severity: this.form.severity,
          status: this.form.status,
          effectiveDate: this.form.effectiveDate,
          notes: this.form.notes,
        })
      : this.hrmApi.createCompliance({
          recordType: this.form.recordType,
          referenceCode: this.form.referenceCode,
          title: this.form.title,
          subjectName: this.form.subjectName,
          severity: this.form.severity,
          effectiveDate: this.form.effectiveDate,
          notes: this.form.notes,
        });
    req.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.saving.set(false);
        this.drawerOpen.set(false);
        this.showToast(this.isThai() ? 'บันทึกรายการแล้ว' : 'Record saved.');
        this.load();
      },
      error: () => {
        this.saving.set(false);
        this.errorMessage.set(this.isThai() ? 'บันทึกรายการไม่สำเร็จ' : 'Failed to save record.');
      },
    });
  }

  protected toggleStatus(r: HrmComplianceRecordDto): void {
    const next = r.status === 'CLOSED' ? 'OPEN' : 'CLOSED';
    this.hrmApi
      .updateComplianceStatus(r.id, next)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.showToast(this.isThai() ? 'อัปเดตสถานะแล้ว' : 'Status updated.');
          this.load();
        },
        error: () => {
          this.errorMessage.set(this.isThai() ? 'อัปเดตสถานะไม่สำเร็จ' : 'Failed to update status.');
        },
      });
  }

  protected promptDelete(r: HrmComplianceRecordDto): void {
    this.deleteConfirmText = '';
    this.deleteTarget.set(r);
  }

  protected confirmDelete(): void {
    const target = this.deleteTarget();
    if (!target) return;
    this.saving.set(true);
    this.hrmApi
      .deleteCompliance(target.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.saving.set(false);
          this.deleteTarget.set(null);
          this.showToast(this.isThai() ? 'ลบรายการแล้ว' : 'Record deleted.');
          this.load();
        },
        error: () => {
          this.saving.set(false);
          this.errorMessage.set(this.isThai() ? 'ลบรายการไม่สำเร็จ' : 'Failed to delete record.');
        },
      });
  }

  protected exportCsv(): void {
    const lines = this.filteredRecords().map((r) =>
      [r.referenceCode, r.recordType, r.title, r.subjectName, r.severity, r.status, r.effectiveDate, r.notes]
        .map((v) => `"${String(v).replaceAll('"', '""')}"`)
        .join(','),
    );
    const blob = new Blob([['RefCode,Type,Title,Subject,Severity,Status,EffectiveDate,Notes', ...lines].join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'hrm-welfare-compliance.csv';
    link.click();
    URL.revokeObjectURL(url);
  }

  private syncUrl(): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: {
        tab: this.activeTab(),
        page: this.page() > 1 ? this.page() : null,
        search: this.searchQuery() || null,
        severity: this.filterSeverity() !== 'ALL' ? this.filterSeverity() : null,
        status: this.filterStatus() !== 'ALL' ? this.filterStatus() : null,
      },
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }

  private showToast(msg: string): void {
    this.toastMessage.set(msg);
    setTimeout(() => this.toastMessage.set(null), 3000);
  }

  protected fmtDate(value: string): string {
    return formatDateShort(value);
  }

  protected toneOf(status: string) {
    return statusToneOf(status);
  }
}
