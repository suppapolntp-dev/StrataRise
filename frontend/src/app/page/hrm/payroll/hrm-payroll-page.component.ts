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
import { forkJoin } from 'rxjs';
import { HrmApi } from '../../../api/hrm.api';
import { SlideOverDrawerComponent } from '../../../component/drawer/slide-over-drawer.component';
import { EmptyStateComponent } from '../../../component/empty-state/empty-state.component';
import { ModalDialogComponent } from '../../../component/modal-dialog/modal-dialog.component';
import { StatusIndicatorComponent } from '../../../component/status-indicator/status-indicator.component';
import {
  UnderlineTabItem,
  UnderlineTabsComponent,
} from '../../../component/underline-tabs/underline-tabs.component';
import { LanguageService } from '../../../core/i18n/language.service';
import { formatCurrencyThb, formatDateShort, statusToneOf } from '../../../core/utils/core-format';
import { HrmEmployeeLoanDto, HrmPayrollRunDto } from '../../../types/hrm/hrm.types';

type PayrollTab = 'runs' | 'loans' | 'export';

@Component({
  selector: 'app-hrm-payroll-page',
  imports: [
    FormsModule,
    UnderlineTabsComponent,
    StatusIndicatorComponent,
    EmptyStateComponent,
    SlideOverDrawerComponent,
    ModalDialogComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="sr-page">
      <header class="sr-page-header">
        <div class="sr-page-heading">
          <h1 class="sr-page-title">
            {{ isThai() ? 'เงินเดือน ภาษี PND.1 ประกันสังคม & PVD' : 'Payroll, PVD & Tax Engine' }}
          </h1>
          <p class="sr-page-subtitle">
            {{
              isThai()
                ? 'คำนวณงวดเงินเดือน ปรับแก้ Draft อนุมัติจ่าย เงินกู้สวัสดิการ และส่งออกไฟล์ธนาคาร/ภ.ง.ด.1/สปส.1-10'
                : 'Run monthly payroll, edit drafts, finalize payouts, manage loans, and export bank/tax filings'
            }}
          </p>
        </div>
        <div class="sr-header-actions">
          @if (activeTab() === 'loans') {
            <button type="button" class="sr-btn sr-btn--primary sr-btn--sm" (click)="openCreateLoan()">
              {{ isThai() ? 'เพิ่มเงินกู้สวัสดิการ' : 'Add Loan' }}
            </button>
          } @else {
            <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" [disabled]="runs().length === 0" (click)="exportBankCsv()">
              {{ isThai() ? 'ไฟล์ธนาคาร CSV' : 'Bank CSV' }}
            </button>
            <button type="button" class="sr-btn sr-btn--primary sr-btn--sm" (click)="openCreateRun()">
              {{ isThai() ? 'คำนวณงวดเงินเดือน' : 'Run Payroll' }}
            </button>
          }
        </div>
      </header>

      <div class="sr-kpi-band">
        <article class="sr-kpi-card">
          <div class="sr-kpi-card__body">
            <span class="sr-kpi-card__label">{{ isThai() ? 'งวดล่าสุด (Gross)' : 'Latest Gross' }}</span>
            <span class="sr-kpi-card__value">฿{{ fmtMoney(latestRun()?.grossTotal ?? 0) }}</span>
            <span class="sr-kpi-card__meta">{{ latestRun()?.periodCode ?? '—' }}</span>
          </div>
        </article>
        <article class="sr-kpi-card">
          <div class="sr-kpi-card__body">
            <span class="sr-kpi-card__label">{{ isThai() ? 'จ่ายสุทธิ (Net)' : 'Latest Net Pay' }}</span>
            <span class="sr-kpi-card__value">฿{{ fmtMoney(latestRun()?.netTotal ?? 0) }}</span>
            <span class="sr-kpi-card__meta">{{ latestRun()?.employeeCount ?? 0 }} {{ isThai() ? 'คน' : 'employees' }}</span>
          </div>
        </article>
        <article class="sr-kpi-card">
          <div class="sr-kpi-card__body">
            <span class="sr-kpi-card__label">{{ isThai() ? 'สปส. + PVD + ภาษี' : 'SSO + PVD + Tax' }}</span>
            <span class="sr-kpi-card__value">฿{{ fmtMoney(latestStatutoryTotal()) }}</span>
            <span class="sr-kpi-card__meta">{{ isThai() ? 'หักตามกฎหมาย' : 'statutory deductions' }}</span>
          </div>
        </article>
        <article class="sr-kpi-card">
          <div class="sr-kpi-card__body">
            <span class="sr-kpi-card__label">{{ isThai() ? 'ยอดหักเงินกู้/เดือน' : 'Monthly Loan Deduct' }}</span>
            <span class="sr-kpi-card__value">฿{{ fmtMoney(totalMonthlyLoans()) }}</span>
            <span class="sr-kpi-card__meta">{{ loans().length }} {{ isThai() ? 'สัญญา' : 'active loans' }}</span>
          </div>
        </article>
      </div>

      <app-underline-tabs [tabs]="tabs()" [activeId]="activeTab()" (tabSelect)="selectTab($event)" />

      <div class="sr-toolbar">
        <input
          type="search"
          class="sr-toolbar__search"
          [ngModel]="searchQuery()"
          (ngModelChange)="onSearchChange($event)"
          [placeholder]="isThai() ? 'ค้นหางวดเงินเดือน ชื่อพนักงาน หรือรหัสเงินกู้...' : 'Search period, employee, loan code...'"
        />
        <div class="sr-toolbar__actions">
          <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="openFilterModal()">
            {{ isThai() ? 'ตัวกรอง' : 'Filters' }}
            @if (filterStatus() !== 'ALL') { (1) }
          </button>
          @if (filterStatus() !== 'ALL' || searchQuery()) {
            <button type="button" class="sr-link-btn" (click)="clearAllFilters()">
              {{ isThai() ? 'ล้างตัวกรอง' : 'Clear' }}
            </button>
          }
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
          <app-status-indicator tone="danger" [label]="isThai() ? 'โหลดข้อมูลเงินเดือนไม่สำเร็จ' : 'Failed to load payroll'" />
          <p class="sr-error-banner__detail">{{ errorMessage() }}</p>
          <div>
            <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="loadAll()">
              {{ isThai() ? 'ลองใหม่' : 'Retry' }}
            </button>
          </div>
        </div>
      } @else if (activeTab() === 'runs') {
        <div class="sr-table-panel">
          @if (filteredRuns().length === 0) {
            <app-empty-state
              [title]="isThai() ? 'ยังไม่มีงวดเงินเดือน' : 'No payroll runs found'"
              [actionLabel]="isThai() ? 'คำนวณงวดแรก' : 'Run Payroll'"
              (action)="openCreateRun()"
            />
          } @else {
            <div class="sr-table-scroll">
              <table class="sr-table">
                <thead>
                  <tr>
                    <th>{{ isThai() ? 'งวด' : 'Period' }}</th>
                    <th class="col-numeric">{{ isThai() ? 'วันจ่าย' : 'Pay Date' }}</th>
                    <th class="col-numeric">{{ isThai() ? 'พนักงาน' : 'Headcount' }}</th>
                    <th class="col-numeric">{{ isThai() ? 'Gross' : 'Gross' }}</th>
                    <th class="col-numeric">{{ isThai() ? 'สปส.' : 'SSO' }}</th>
                    <th class="col-numeric">{{ isThai() ? 'ภ.ง.ด.1' : 'PND.1' }}</th>
                    <th class="col-numeric">{{ isThai() ? 'PVD' : 'PVD' }}</th>
                    <th class="col-numeric">{{ isThai() ? 'สุทธิ (Net)' : 'Net Pay' }}</th>
                    <th>{{ isThai() ? 'สถานะ' : 'Status' }}</th>
                    <th class="col-numeric">{{ isThai() ? 'จัดการ' : 'Actions' }}</th>
                  </tr>
                </thead>
                <tbody>
                  @for (r of pagedRuns(); track r.id) {
                    <tr>
                      <td class="sr-mono-id">
                        <button type="button" class="sr-link-btn" (click)="detailRun.set(r)">
                          {{ r.periodCode }}
                        </button>
                      </td>
                      <td class="col-numeric">{{ fmtDate(r.payDate) }}</td>
                      <td class="col-numeric">{{ r.employeeCount }}</td>
                      <td class="col-numeric">฿{{ fmtMoney(r.grossTotal) }}</td>
                      <td class="col-numeric">฿{{ fmtMoney(r.socialSecurityTotal) }}</td>
                      <td class="col-numeric">฿{{ fmtMoney(r.taxPnd1Total) }}</td>
                      <td class="col-numeric">฿{{ fmtMoney(r.pvdTotal) }}</td>
                      <td class="col-numeric sr-cell-strong">฿{{ fmtMoney(r.netTotal) }}</td>
                      <td><app-status-indicator [tone]="toneOf(r.status)" [label]="r.status" /></td>
                      <td class="col-numeric">
                        <div class="sr-row-actions">
                          @if (r.status !== 'PAID') {
                            <button type="button" class="sr-link-btn" (click)="openEditRun(r)">
                              {{ isThai() ? 'แก้ไข' : 'Edit' }}
                            </button>
                            <button type="button" class="sr-link-btn" (click)="finalizeRun(r)">
                              {{ isThai() ? 'อนุมัติจ่าย' : 'Finalize' }}
                            </button>
                            <button type="button" class="sr-link-btn sr-link-btn--danger" (click)="promptDeleteRun(r)">
                              {{ isThai() ? 'ลบ' : 'Delete' }}
                            </button>
                          } @else {
                            <button type="button" class="sr-link-btn" (click)="detailRun.set(r)">
                              {{ isThai() ? 'ดูสรุป' : 'View' }}
                            </button>
                          }
                        </div>
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
            <div class="sr-pagination">
              <span class="sr-pagination__info">
                {{ isThai() ? 'หน้า' : 'Page' }} {{ page() }} / {{ totalPages() }} · {{ filteredRuns().length }} {{ isThai() ? 'งวด' : 'runs' }}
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
      } @else if (activeTab() === 'loans') {
        <div class="sr-table-panel">
          @if (filteredLoans().length === 0) {
            <app-empty-state
              [title]="isThai() ? 'ยังไม่มีรายการเงินกู้สวัสดิการ' : 'No employee loans found'"
              [actionLabel]="isThai() ? 'เพิ่มเงินกู้' : 'Add Loan'"
              (action)="openCreateLoan()"
            />
          } @else {
            <div class="sr-table-scroll">
              <table class="sr-table">
                <thead>
                  <tr>
                    <th>{{ isThai() ? 'รหัสสัญญา' : 'Loan Code' }}</th>
                    <th>{{ isThai() ? 'พนักงาน' : 'Employee' }}</th>
                    <th>{{ isThai() ? 'ประเภท' : 'Type' }}</th>
                    <th class="col-numeric">{{ isThai() ? 'เงินต้น' : 'Principal' }}</th>
                    <th class="col-numeric">{{ isThai() ? 'คงเหลือ' : 'Remaining' }}</th>
                    <th class="col-numeric">{{ isThai() ? 'หัก/เดือน' : 'Monthly' }}</th>
                    <th>{{ isThai() ? 'สถานะ' : 'Status' }}</th>
                    <th class="col-numeric">{{ isThai() ? 'จัดการ' : 'Actions' }}</th>
                  </tr>
                </thead>
                <tbody>
                  @for (l of pagedLoans(); track l.id) {
                    <tr>
                      <td class="sr-mono-id">{{ l.loanCode }}</td>
                      <td class="sr-cell-strong">{{ l.employeeName }}</td>
                      <td>{{ l.loanType }}</td>
                      <td class="col-numeric">฿{{ fmtMoney(l.principalAmount) }}</td>
                      <td class="col-numeric">฿{{ fmtMoney(l.remainingBalance) }}</td>
                      <td class="col-numeric">฿{{ fmtMoney(l.monthlyInstallment) }}</td>
                      <td><app-status-indicator [tone]="toneOf(l.status)" [label]="l.status" /></td>
                      <td class="col-numeric">
                        <div class="sr-row-actions">
                          <button type="button" class="sr-link-btn" (click)="openEditLoan(l)">
                            {{ isThai() ? 'แก้ไข' : 'Edit' }}
                          </button>
                          <button type="button" class="sr-link-btn sr-link-btn--danger" (click)="promptDeleteLoan(l)">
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
                {{ isThai() ? 'หน้า' : 'Page' }} {{ page() }} / {{ totalPages() }} · {{ filteredLoans().length }} {{ isThai() ? 'สัญญา' : 'loans' }}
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
      } @else {
        <div class="sr-table-panel">
          <div class="sr-form-stack">
            <h2 class="sr-section-title">{{ isThai() ? 'ส่งออกไฟล์นำส่งธนาคารและหน่วยงานรัฐ (e-Filing)' : 'Bank & Government e-Filing Exports' }}</h2>
            <p class="sr-page-subtitle">
              {{
                isThai()
                  ? 'ดาวน์โหลดไฟล์สรุปจากข้อมูลจริงในระบบเพื่อส่งธนาคาร กรมสรรพากร และสำนักงานประกันสังคม'
                  : 'Download live CSV exports generated from finalized and draft payroll runs.'
              }}
            </p>
            <div class="sr-row-actions">
              <button type="button" class="sr-btn sr-btn--primary sr-btn--sm" [disabled]="runs().length === 0" (click)="exportBankCsv()">
                {{ isThai() ? 'ดาวน์โหลดไฟล์ธนาคาร (CSV)' : 'Download Bank Transfer CSV' }}
              </button>
              <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" [disabled]="runs().length === 0" (click)="exportPnd1Csv()">
                {{ isThai() ? 'ดาวน์โหลด ภ.ง.ด.1 (CSV)' : 'Download PND.1 CSV' }}
              </button>
              <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" [disabled]="runs().length === 0" (click)="exportSsoCsv()">
                {{ isThai() ? 'ดาวน์โหลด สปส.1-10 (CSV)' : 'Download SSO 1-10 CSV' }}
              </button>
            </div>
          </div>
        </div>
      }

      <!-- Create / Edit Payroll Run Drawer -->
      <app-slide-over-drawer
        [open]="runDrawerOpen()"
        [title]="editingRun() ? (isThai() ? 'แก้ไขงวดเงินเดือน (Draft)' : 'Edit Draft Payroll Run') : (isThai() ? 'คำนวณงวดเงินเดือนใหม่' : 'Run Monthly Payroll')"
        (close)="runDrawerOpen.set(false)"
      >
        @if (!editingRun()) {
          <form class="sr-form-stack" (ngSubmit)="createRun()">
            <div class="sr-form-grid-2">
              <div class="sr-field">
                <label class="sr-field-label">{{ isThai() ? 'รหัสงวด (เช่น 2026-12)' : 'Period Code' }}</label>
                <input class="sr-field-input" [(ngModel)]="runForm.periodCode" name="periodCode" required />
              </div>
              <div class="sr-field">
                <label class="sr-field-label">{{ isThai() ? 'วันที่จ่าย' : 'Pay Date' }}</label>
                <input class="sr-field-input" type="date" [(ngModel)]="runForm.payDate" name="payDate" required />
              </div>
            </div>
            <div class="sr-field">
              <label class="sr-field-label">{{ isThai() ? 'เงินเดือนฐานเฉลี่ยต่อคน (บาท)' : 'Average Base Salary (THB)' }}</label>
              <input class="sr-field-input" type="number" [(ngModel)]="runForm.averageBaseSalary" name="averageBaseSalary" required />
            </div>
            <div class="sr-form-actions">
              <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="runDrawerOpen.set(false)">
                {{ isThai() ? 'ยกเลิก' : 'Cancel' }}
              </button>
              <button type="submit" class="sr-btn sr-btn--primary sr-btn--sm" [disabled]="saving()">
                {{ isThai() ? 'คำนวณและบันทึก Draft' : 'Calculate & Save Draft' }}
              </button>
            </div>
          </form>
        } @else {
          <form class="sr-form-stack" (ngSubmit)="updateRun()">
            <div class="sr-form-grid-2">
              <div class="sr-field">
                <label class="sr-field-label">{{ isThai() ? 'วันที่จ่าย' : 'Pay Date' }}</label>
                <input class="sr-field-input" type="date" [(ngModel)]="editRunForm.payDate" name="payDate" required />
              </div>
              <div class="sr-field">
                <label class="sr-field-label">{{ isThai() ? 'จำนวนพนักงาน' : 'Employees' }}</label>
                <input class="sr-field-input" type="number" [(ngModel)]="editRunForm.employeeCount" name="employeeCount" required />
              </div>
            </div>
            <div class="sr-form-grid-2">
              <div class="sr-field">
                <label class="sr-field-label">Gross</label>
                <input class="sr-field-input" type="number" [(ngModel)]="editRunForm.grossTotal" name="grossTotal" (ngModelChange)="recalcNet()" />
              </div>
              <div class="sr-field">
                <label class="sr-field-label">{{ isThai() ? 'สปส.' : 'SSO' }}</label>
                <input class="sr-field-input" type="number" [(ngModel)]="editRunForm.socialSecurityTotal" name="socialSecurityTotal" (ngModelChange)="recalcNet()" />
              </div>
            </div>
            <div class="sr-form-grid-2">
              <div class="sr-field">
                <label class="sr-field-label">{{ isThai() ? 'ภ.ง.ด.1' : 'PND.1' }}</label>
                <input class="sr-field-input" type="number" [(ngModel)]="editRunForm.taxPnd1Total" name="taxPnd1Total" (ngModelChange)="recalcNet()" />
              </div>
              <div class="sr-field">
                <label class="sr-field-label">PVD</label>
                <input class="sr-field-input" type="number" [(ngModel)]="editRunForm.pvdTotal" name="pvdTotal" (ngModelChange)="recalcNet()" />
              </div>
            </div>
            <div class="sr-form-grid-2">
              <div class="sr-field">
                <label class="sr-field-label">{{ isThai() ? 'หักเงินกู้' : 'Loan Deduct' }}</label>
                <input class="sr-field-input" type="number" [(ngModel)]="editRunForm.loanDeductionTotal" name="loanDeductionTotal" (ngModelChange)="recalcNet()" />
              </div>
              <div class="sr-field">
                <label class="sr-field-label">{{ isThai() ? 'จ่ายสุทธิ (Net)' : 'Net Pay' }}</label>
                <input class="sr-field-input" type="number" [(ngModel)]="editRunForm.netTotal" name="netTotal" readonly />
              </div>
            </div>
            <div class="sr-form-actions">
              <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="runDrawerOpen.set(false)">
                {{ isThai() ? 'ยกเลิก' : 'Cancel' }}
              </button>
              <button type="submit" class="sr-btn sr-btn--primary sr-btn--sm" [disabled]="saving()">
                {{ isThai() ? 'บันทึกการแก้ไข' : 'Save Changes' }}
              </button>
            </div>
          </form>
        }
      </app-slide-over-drawer>

      <!-- Detail Payroll Run Drawer -->
      <app-slide-over-drawer
        [open]="detailRun() !== null"
        [title]="isThai() ? 'สรุปงวดเงินเดือน' : 'Payroll Run Summary'"
        (close)="detailRun.set(null)"
      >
        @if (detailRun(); as r) {
          <div class="sr-form-stack">
            <div class="sr-detail-grid">
              <div><span class="sr-detail-label">{{ isThai() ? 'รหัสงวด' : 'Period' }}</span><div class="sr-detail-val sr-mono-id">{{ r.periodCode }}</div></div>
              <div><span class="sr-detail-label">{{ isThai() ? 'วันจ่าย' : 'Pay Date' }}</span><div class="sr-detail-val">{{ fmtDate(r.payDate) }}</div></div>
              <div><span class="sr-detail-label">{{ isThai() ? 'จำนวนพนักงาน' : 'Employees' }}</span><div class="sr-detail-val">{{ r.employeeCount }}</div></div>
              <div><span class="sr-detail-label">Gross</span><div class="sr-detail-val">฿{{ fmtMoney(r.grossTotal) }}</div></div>
              <div><span class="sr-detail-label">{{ isThai() ? 'ประกันสังคม' : 'SSO' }}</span><div class="sr-detail-val">฿{{ fmtMoney(r.socialSecurityTotal) }}</div></div>
              <div><span class="sr-detail-label">{{ isThai() ? 'ภ.ง.ด.1' : 'PND.1' }}</span><div class="sr-detail-val">฿{{ fmtMoney(r.taxPnd1Total) }}</div></div>
              <div><span class="sr-detail-label">PVD</span><div class="sr-detail-val">฿{{ fmtMoney(r.pvdTotal) }}</div></div>
              <div><span class="sr-detail-label">{{ isThai() ? 'หักเงินกู้' : 'Loans' }}</span><div class="sr-detail-val">฿{{ fmtMoney(r.loanDeductionTotal) }}</div></div>
              <div><span class="sr-detail-label">{{ isThai() ? 'จ่ายสุทธิ' : 'Net Pay' }}</span><div class="sr-detail-val sr-cell-strong">฿{{ fmtMoney(r.netTotal) }}</div></div>
              <div><span class="sr-detail-label">{{ isThai() ? 'สถานะ' : 'Status' }}</span><app-status-indicator [tone]="toneOf(r.status)" [label]="r.status" /></div>
            </div>
            <div class="sr-form-actions">
              @if (r.status !== 'PAID') {
                <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="openEditRun(r); detailRun.set(null)">
                  {{ isThai() ? 'แก้ไข Draft' : 'Edit Draft' }}
                </button>
                <button type="button" class="sr-btn sr-btn--primary sr-btn--sm" (click)="finalizeRun(r); detailRun.set(null)">
                  {{ isThai() ? 'อนุมัติจ่าย' : 'Finalize' }}
                </button>
              }
            </div>
          </div>
        }
      </app-slide-over-drawer>

      <!-- Create / Edit Loan Drawer -->
      <app-slide-over-drawer
        [open]="loanDrawerOpen()"
        [title]="editingLoan() ? (isThai() ? 'แก้ไขเงินกู้สวัสดิการ' : 'Edit Employee Loan') : (isThai() ? 'เพิ่มเงินกู้สวัสดิการ' : 'Add Employee Loan')"
        (close)="loanDrawerOpen.set(false)"
      >
        <form class="sr-form-stack" (ngSubmit)="saveLoan()">
          @if (!editingLoan()) {
            <div class="sr-field">
              <label class="sr-field-label">{{ isThai() ? 'รหัสสัญญา' : 'Loan Code' }}</label>
              <input class="sr-field-input" [(ngModel)]="loanForm.loanCode" name="loanCode" required placeholder="LN-2026-002" />
            </div>
          }
          <div class="sr-field">
            <label class="sr-field-label">{{ isThai() ? 'ชื่อพนักงาน' : 'Employee Name' }}</label>
            <input class="sr-field-input" [(ngModel)]="loanForm.employeeName" name="employeeName" required />
          </div>
          <div class="sr-form-grid-2">
            <div class="sr-field">
              <label class="sr-field-label">{{ isThai() ? 'ประเภท' : 'Loan Type' }}</label>
              <select class="sr-field-select" [(ngModel)]="loanForm.loanType" name="loanType">
                <option value="WELFARE">WELFARE</option>
                <option value="EMERGENCY">EMERGENCY</option>
                <option value="HOUSING">HOUSING</option>
              </select>
            </div>
            <div class="sr-field">
              <label class="sr-field-label">{{ isThai() ? 'สถานะ' : 'Status' }}</label>
              <select class="sr-field-select" [(ngModel)]="loanForm.status" name="status">
                <option value="ACTIVE">ACTIVE</option>
                <option value="CLOSED">CLOSED</option>
                <option value="PAUSED">PAUSED</option>
              </select>
            </div>
          </div>
          <div class="sr-form-grid-2">
            <div class="sr-field">
              <label class="sr-field-label">{{ isThai() ? 'เงินต้น' : 'Principal' }}</label>
              <input class="sr-field-input" type="number" [(ngModel)]="loanForm.principalAmount" name="principalAmount" required />
            </div>
            <div class="sr-field">
              <label class="sr-field-label">{{ isThai() ? 'หัก/เดือน' : 'Monthly Installment' }}</label>
              <input class="sr-field-input" type="number" [(ngModel)]="loanForm.monthlyInstallment" name="monthlyInstallment" required />
            </div>
          </div>
          @if (editingLoan()) {
            <div class="sr-field">
              <label class="sr-field-label">{{ isThai() ? 'ยอดคงเหลือ' : 'Remaining Balance' }}</label>
              <input class="sr-field-input" type="number" [(ngModel)]="loanForm.remainingBalance" name="remainingBalance" required />
            </div>
          }
          <div class="sr-form-actions">
            <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="loanDrawerOpen.set(false)">
              {{ isThai() ? 'ยกเลิก' : 'Cancel' }}
            </button>
            <button type="submit" class="sr-btn sr-btn--primary sr-btn--sm" [disabled]="saving()">
              {{ isThai() ? 'บันทึกสัญญา' : 'Save Loan' }}
            </button>
          </div>
        </form>
      </app-slide-over-drawer>

      <!-- Filter Modal -->
      <app-modal-dialog
        [open]="filterModalOpen()"
        [title]="isThai() ? 'กรองสถานะเงินเดือน' : 'Filter Payroll'"
        (close)="filterModalOpen.set(false)"
      >
        <div class="sr-form-stack">
          <div class="sr-field">
            <label class="sr-field-label">{{ isThai() ? 'สถานะ' : 'Status' }}</label>
            <select class="sr-field-select" [(ngModel)]="draftStatus">
              <option value="ALL">{{ isThai() ? 'ทุกสถานะ' : 'All Statuses' }}</option>
              <option value="DRAFT">DRAFT</option>
              <option value="APPROVED">APPROVED</option>
              <option value="PAID">PAID</option>
              <option value="ACTIVE">ACTIVE</option>
              <option value="CLOSED">CLOSED</option>
            </select>
          </div>
          <div class="sr-form-actions">
            <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="draftStatus = 'ALL'">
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
        [open]="deleteCode() !== null"
        [title]="isThai() ? 'ยืนยันการลบรายการ' : 'Confirm Delete'"
        (close)="clearDelete()"
      >
        <div class="sr-form-stack">
          <p class="sr-page-subtitle">
            {{ isThai() ? 'พิมพ์รหัส "' + deleteCode() + '" เพื่อยืนยันการลบ' : 'Type "' + deleteCode() + '" to confirm deletion.' }}
          </p>
          <input class="sr-field-input" [(ngModel)]="deleteConfirmText" [placeholder]="deleteCode() ?? ''" />
          <div class="sr-form-actions">
            <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="clearDelete()">
              {{ isThai() ? 'ยกเลิก' : 'Cancel' }}
            </button>
            <button
              type="button"
              class="sr-btn sr-btn--primary sr-btn--sm"
              [disabled]="deleteConfirmText.trim().toUpperCase() !== deleteCode() || saving()"
              (click)="confirmDelete()"
            >
              {{ isThai() ? 'ยืนยันลบ' : 'Delete' }}
            </button>
          </div>
        </div>
      </app-modal-dialog>
    </section>
  `,
})
export class HrmPayrollPageComponent implements OnInit {
  private readonly hrmApi = inject(HrmApi);
  private readonly language = inject(LanguageService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly isThai = computed(() => this.language.language() === 'th');
  protected readonly activeTab = signal<PayrollTab>('runs');
  protected readonly loading = signal(false);
  protected readonly saving = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly toastMessage = signal<string | null>(null);

  protected readonly runs = signal<HrmPayrollRunDto[]>([]);
  protected readonly loans = signal<HrmEmployeeLoanDto[]>([]);

  protected readonly searchQuery = signal('');
  protected readonly filterStatus = signal('ALL');
  protected readonly page = signal(1);
  protected readonly pageSize = 10;

  protected readonly runDrawerOpen = signal(false);
  protected readonly editingRun = signal<HrmPayrollRunDto | null>(null);
  protected readonly detailRun = signal<HrmPayrollRunDto | null>(null);
  protected readonly loanDrawerOpen = signal(false);
  protected readonly editingLoan = signal<HrmEmployeeLoanDto | null>(null);
  protected readonly filterModalOpen = signal(false);
  protected draftStatus = 'ALL';

  protected readonly deleteKind = signal<'run' | 'loan' | null>(null);
  protected readonly deleteId = signal<string | null>(null);
  protected readonly deleteCode = signal<string | null>(null);
  protected deleteConfirmText = '';

  protected runForm = { periodCode: '2026-12', payDate: '2026-12-30', averageBaseSalary: 32000 };
  protected editRunForm = {
    payDate: '2026-12-30',
    employeeCount: 0,
    grossTotal: 0,
    socialSecurityTotal: 0,
    taxPnd1Total: 0,
    pvdTotal: 0,
    loanDeductionTotal: 0,
    netTotal: 0,
    status: 'DRAFT',
  };
  protected loanForm = {
    loanCode: '',
    employeeName: '',
    loanType: 'WELFARE',
    principalAmount: 10000,
    remainingBalance: 10000,
    monthlyInstallment: 1000,
    status: 'ACTIVE',
  };

  protected readonly tabs = computed<UnderlineTabItem[]>(() => [
    { id: 'runs', label: this.isThai() ? 'รอบจ่ายเงินเดือน' : 'Payroll Runs', count: this.runs().length },
    { id: 'loans', label: this.isThai() ? 'เงินกู้สวัสดิการ' : 'Employee Loans', count: this.loans().length },
    { id: 'export', label: this.isThai() ? 'ไฟล์ธนาคาร & e-Filing' : 'Bank & e-Filing' },
  ]);

  protected readonly latestRun = computed(() => this.runs()[0] ?? null);
  protected readonly latestStatutoryTotal = computed(() => {
    const r = this.latestRun();
    if (!r) return 0;
    return r.socialSecurityTotal + r.pvdTotal + r.taxPnd1Total;
  });
  protected readonly totalMonthlyLoans = computed(() =>
    this.loans()
      .filter((l) => l.status === 'ACTIVE')
      .reduce((acc, l) => acc + l.monthlyInstallment, 0),
  );

  protected readonly filteredRuns = computed(() => {
    const q = this.searchQuery().trim().toLowerCase();
    const st = this.filterStatus();
    return this.runs().filter((r) => {
      if (st !== 'ALL' && r.status !== st) return false;
      if (!q) return true;
      return r.periodCode.toLowerCase().includes(q) || r.status.toLowerCase().includes(q);
    });
  });

  protected readonly filteredLoans = computed(() => {
    const q = this.searchQuery().trim().toLowerCase();
    const st = this.filterStatus();
    return this.loans().filter((l) => {
      if (st !== 'ALL' && l.status !== st) return false;
      if (!q) return true;
      return (
        l.loanCode.toLowerCase().includes(q) ||
        l.employeeName.toLowerCase().includes(q) ||
        l.loanType.toLowerCase().includes(q)
      );
    });
  });

  protected readonly totalPages = computed(() => {
    const total = this.activeTab() === 'loans' ? this.filteredLoans().length : this.filteredRuns().length;
    return Math.max(1, Math.ceil(total / this.pageSize));
  });

  protected readonly pagedRuns = computed(() => {
    const start = (this.page() - 1) * this.pageSize;
    return this.filteredRuns().slice(start, start + this.pageSize);
  });

  protected readonly pagedLoans = computed(() => {
    const start = (this.page() - 1) * this.pageSize;
    return this.filteredLoans().slice(start, start + this.pageSize);
  });

  ngOnInit(): void {
    const qp = this.route.snapshot.queryParamMap;
    const t = qp.get('tab');
    if (t === 'runs' || t === 'loans' || t === 'export') this.activeTab.set(t);
    if (qp.get('search')) this.searchQuery.set(qp.get('search') ?? '');
    if (qp.get('status')) this.filterStatus.set(qp.get('status') ?? 'ALL');
    const p = Number(qp.get('page'));
    if (Number.isFinite(p) && p >= 1) this.page.set(p);
    this.loadAll();
  }

  protected loadAll(): void {
    this.loading.set(true);
    this.errorMessage.set(null);
    forkJoin({
      runs: this.hrmApi.getPayrollRuns(),
      loans: this.hrmApi.getLoans(),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          this.runs.set(res.runs);
          this.loans.set(res.loans);
          this.loading.set(false);
        },
        error: () => {
          this.errorMessage.set(
            this.isThai() ? 'ไม่สามารถเชื่อมต่อข้อมูลเงินเดือนได้' : 'Unable to load payroll data.',
          );
          this.loading.set(false);
        },
      });
  }

  protected selectTab(id: string): void {
    this.activeTab.set(id as PayrollTab);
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
    this.draftStatus = this.filterStatus();
    this.filterModalOpen.set(true);
  }

  protected applyFilters(): void {
    this.filterStatus.set(this.draftStatus);
    this.page.set(1);
    this.filterModalOpen.set(false);
    this.syncUrl();
  }

  protected clearAllFilters(): void {
    this.searchQuery.set('');
    this.filterStatus.set('ALL');
    this.page.set(1);
    this.syncUrl();
  }

  protected openCreateRun(): void {
    this.editingRun.set(null);
    this.runForm = { periodCode: '2026-12', payDate: '2026-12-30', averageBaseSalary: 32000 };
    this.runDrawerOpen.set(true);
  }

  protected openEditRun(r: HrmPayrollRunDto): void {
    this.editingRun.set(r);
    this.editRunForm = {
      payDate: r.payDate,
      employeeCount: r.employeeCount,
      grossTotal: r.grossTotal,
      socialSecurityTotal: r.socialSecurityTotal,
      taxPnd1Total: r.taxPnd1Total,
      pvdTotal: r.pvdTotal,
      loanDeductionTotal: r.loanDeductionTotal,
      netTotal: r.netTotal,
      status: r.status,
    };
    this.runDrawerOpen.set(true);
  }

  protected recalcNet(): void {
    const f = this.editRunForm;
    f.netTotal = Math.max(
      0,
      Math.round((f.grossTotal - f.socialSecurityTotal - f.taxPnd1Total - f.pvdTotal - f.loanDeductionTotal) * 100) /
        100,
    );
  }

  protected createRun(): void {
    this.saving.set(true);
    this.hrmApi
      .createPayrollRun({
        periodCode: this.runForm.periodCode,
        payDate: this.runForm.payDate,
        averageBaseSalary: Number(this.runForm.averageBaseSalary),
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.saving.set(false);
          this.runDrawerOpen.set(false);
          this.showToast(this.isThai() ? 'คำนวณงวดเงินเดือนเรียบร้อย' : 'Payroll draft created.');
          this.loadAll();
        },
        error: () => {
          this.saving.set(false);
          this.errorMessage.set(this.isThai() ? 'คำนวณงวดเงินเดือนไม่สำเร็จ' : 'Failed to create payroll run.');
        },
      });
  }

  protected updateRun(): void {
    const editing = this.editingRun();
    if (!editing) return;
    this.saving.set(true);
    this.hrmApi
      .updatePayrollRun(editing.id, { ...this.editRunForm })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.saving.set(false);
          this.runDrawerOpen.set(false);
          this.editingRun.set(null);
          this.showToast(this.isThai() ? 'แก้ไขงวดเงินเดือนแล้ว' : 'Draft payroll updated.');
          this.loadAll();
        },
        error: () => {
          this.saving.set(false);
          this.errorMessage.set(this.isThai() ? 'แก้ไขงวดเงินเดือนไม่สำเร็จ' : 'Failed to update payroll run.');
        },
      });
  }

  protected finalizeRun(r: HrmPayrollRunDto): void {
    this.hrmApi
      .finalizePayrollRun(r.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.showToast(this.isThai() ? 'อนุมัติจ่ายงวด ' + r.periodCode + ' แล้ว' : 'Payroll finalized.');
          this.loadAll();
        },
        error: () => {
          this.errorMessage.set(this.isThai() ? 'อนุมัติจ่ายไม่สำเร็จ' : 'Failed to finalize payroll run.');
        },
      });
  }

  protected openCreateLoan(): void {
    this.editingLoan.set(null);
    this.loanForm = {
      loanCode: '',
      employeeName: '',
      loanType: 'WELFARE',
      principalAmount: 10000,
      remainingBalance: 10000,
      monthlyInstallment: 1000,
      status: 'ACTIVE',
    };
    this.loanDrawerOpen.set(true);
  }

  protected openEditLoan(l: HrmEmployeeLoanDto): void {
    this.editingLoan.set(l);
    this.loanForm = {
      loanCode: l.loanCode,
      employeeName: l.employeeName,
      loanType: l.loanType,
      principalAmount: l.principalAmount,
      remainingBalance: l.remainingBalance,
      monthlyInstallment: l.monthlyInstallment,
      status: l.status,
    };
    this.loanDrawerOpen.set(true);
  }

  protected saveLoan(): void {
    this.saving.set(true);
    const editing = this.editingLoan();
    const req = editing
      ? this.hrmApi.updateLoan(editing.id, {
          employeeName: this.loanForm.employeeName,
          loanType: this.loanForm.loanType,
          principalAmount: Number(this.loanForm.principalAmount),
          remainingBalance: Number(this.loanForm.remainingBalance),
          monthlyInstallment: Number(this.loanForm.monthlyInstallment),
          status: this.loanForm.status,
        })
      : this.hrmApi.createLoan({
          employeeProfileId: null,
          employeeName: this.loanForm.employeeName,
          loanCode: this.loanForm.loanCode,
          loanType: this.loanForm.loanType,
          principalAmount: Number(this.loanForm.principalAmount),
          monthlyInstallment: Number(this.loanForm.monthlyInstallment),
        });

    req.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.saving.set(false);
        this.loanDrawerOpen.set(false);
        this.showToast(this.isThai() ? 'บันทึกสัญญาเงินกู้แล้ว' : 'Loan saved.');
        this.loadAll();
      },
      error: () => {
        this.saving.set(false);
        this.errorMessage.set(this.isThai() ? 'บันทึกเงินกู้ไม่สำเร็จ' : 'Failed to save loan.');
      },
    });
  }

  protected promptDeleteRun(r: HrmPayrollRunDto): void {
    this.deleteConfirmText = '';
    this.deleteKind.set('run');
    this.deleteId.set(r.id);
    this.deleteCode.set(r.periodCode.toUpperCase());
  }

  protected promptDeleteLoan(l: HrmEmployeeLoanDto): void {
    this.deleteConfirmText = '';
    this.deleteKind.set('loan');
    this.deleteId.set(l.id);
    this.deleteCode.set(l.loanCode.toUpperCase());
  }

  protected clearDelete(): void {
    this.deleteKind.set(null);
    this.deleteId.set(null);
    this.deleteCode.set(null);
    this.deleteConfirmText = '';
  }

  protected confirmDelete(): void {
    const id = this.deleteId();
    const kind = this.deleteKind();
    if (!id || !kind) return;
    this.saving.set(true);
    const req = kind === 'run' ? this.hrmApi.deletePayrollRun(id) : this.hrmApi.deleteLoan(id);
    req.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.saving.set(false);
        this.clearDelete();
        this.showToast(this.isThai() ? 'ลบรายการแล้ว' : 'Deleted.');
        this.loadAll();
      },
      error: () => {
        this.saving.set(false);
        this.errorMessage.set(this.isThai() ? 'ลบรายการไม่สำเร็จ' : 'Failed to delete record.');
      },
    });
  }

  protected exportBankCsv(): void {
    this.downloadCsv(
      'hrm-payroll-bank.csv',
      'Period,PayDate,Employees,Gross,SSO,PND1,PVD,Loans,NetPay,Status',
      this.runs().map((r) =>
        [r.periodCode, r.payDate, r.employeeCount, r.grossTotal, r.socialSecurityTotal, r.taxPnd1Total, r.pvdTotal, r.loanDeductionTotal, r.netTotal, r.status].join(','),
      ),
    );
  }

  protected exportPnd1Csv(): void {
    this.downloadCsv(
      'hrm-pnd1-summary.csv',
      'Period,PayDate,Headcount,TotalTaxableIncome,PND1Withholding,Status',
      this.runs().map((r) => [r.periodCode, r.payDate, r.employeeCount, r.grossTotal, r.taxPnd1Total, r.status].join(',')),
    );
  }

  protected exportSsoCsv(): void {
    this.downloadCsv(
      'hrm-sso-1-10.csv',
      'Period,PayDate,Headcount,TotalWages,EmployeeSSO,EmployerSSO,TotalSSO,Status',
      this.runs().map((r) =>
        [r.periodCode, r.payDate, r.employeeCount, r.grossTotal, r.socialSecurityTotal, r.socialSecurityTotal, r.socialSecurityTotal * 2, r.status].join(','),
      ),
    );
  }

  private downloadCsv(filename: string, header: string, lines: string[]): void {
    const blob = new Blob([[header, ...lines].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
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

  protected fmtMoney(v: number): string {
    return formatCurrencyThb(v);
  }

  protected fmtDate(value: string): string {
    return formatDateShort(value);
  }

  protected toneOf(status: string) {
    return statusToneOf(status);
  }
}
