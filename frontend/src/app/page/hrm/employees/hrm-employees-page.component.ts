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
import { AvatarComponent } from '../../../component/avatar/avatar.component';
import { EmployeeBuddyPanelComponent } from './employee-buddy-panel.component';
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
  HrmContingentWorkerDto,
  HrmEmployeeDto,
  HrmPositionDto,
} from '../../../types/hrm/hrm.types';

type PendingDelete =
  | { kind: 'employee'; id: string; code: string; name: string }
  | { kind: 'position'; id: string; code: string; name: string }
  | { kind: 'contingent'; id: string; code: string; name: string }
  | null;

type SortField = 'code' | 'name' | 'department' | 'joined';

@Component({
  selector: 'app-hrm-employees-page',
  imports: [
    FormsModule,
    UnderlineTabsComponent,
    StatusIndicatorComponent,
    SelectDropdownComponent,
    EmptyStateComponent,
    SlideOverDrawerComponent,
    AttachmentPanelComponent,
    EmployeeBuddyPanelComponent,
    AvatarComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="sr-page">
      <header class="sr-page-header">
        <div class="sr-page-heading">
          <div class="sr-title-row">
            <h1 class="sr-page-title">
              {{ isThai() ? 'ทะเบียนพนักงาน โครงสร้าง และกำลังคน' : 'Core HR & Workforce' }}
            </h1>
            <span class="sr-title-count">{{ employees().length }}</span>
          </div>
          <p class="sr-page-subtitle">
            {{
              isThai()
                ? 'จัดการประวัติพนักงานครบวงจร ตำแหน่งและกระบอกเงินเดือน แผนอัตรากำลัง เอกสารแนบ และแรงงานสัญญาจ้าง'
                : 'Full employee lifecycle, org positions, headcount plan, attachments, and contingent workers'
            }}
          </p>
        </div>
        <div class="sr-header-actions">
          <button
            type="button"
            class="sr-btn sr-btn--secondary sr-btn--sm"
            (click)="exportCurrentCsv()"
          >
            {{ isThai() ? 'ส่งออก CSV' : 'Export CSV' }}
          </button>
          @if (activeTab() === 'employees') {
            <button type="button" class="sr-btn sr-btn--primary sr-btn--sm" (click)="openCreateEmp()">
              {{ isThai() ? 'เพิ่มพนักงาน' : 'Add Employee' }}
            </button>
          } @else if (activeTab() === 'positions' || activeTab() === 'headcount') {
            <button type="button" class="sr-btn sr-btn--primary sr-btn--sm" (click)="openCreatePos()">
              {{ isThai() ? 'เพิ่มตำแหน่ง' : 'Add Position' }}
            </button>
          } @else {
            <button type="button" class="sr-btn sr-btn--primary sr-btn--sm" (click)="openCreateCon()">
              {{ isThai() ? 'เพิ่มสัญญาจ้าง' : 'Add Contingent' }}
            </button>
          }
        </div>
      </header>

      <!-- Clean Rippling Hairline KPI Strip -->
      <div class="sr-kpi-band">
        <article class="sr-kpi-card">
          <div class="sr-kpi-card__body">
            <span class="sr-kpi-card__label">{{ isThai() ? 'พนักงานทั้งหมด' : 'Employees' }}</span>
            <span class="sr-kpi-card__value">{{ employees().length }}</span>
            <span class="sr-kpi-card__meta">{{ activeEmployeeCount() }} {{ isThai() ? 'ปฏิบัติงาน' : 'active' }}</span>
          </div>
        </article>
        <article class="sr-kpi-card">
          <div class="sr-kpi-card__body">
            <span class="sr-kpi-card__label">{{ isThai() ? 'ตำแหน่งทั้งหมด' : 'Positions' }}</span>
            <span class="sr-kpi-card__value">{{ positions().length }}</span>
            <span class="sr-kpi-card__meta">{{ isThai() ? 'ในผังโครงสร้าง' : 'defined roles' }}</span>
          </div>
        </article>
        <article class="sr-kpi-card">
          <div class="sr-kpi-card__body">
            <span class="sr-kpi-card__label">{{ isThai() ? 'อัตรากำลังเปิดรับ' : 'Open Headcount' }}</span>
            <span class="sr-kpi-card__value">{{ openHeadcount() }}</span>
            <span class="sr-kpi-card__meta">{{ totalFilled() }} / {{ totalBudgeted() }} {{ isThai() ? 'บรรจุแล้ว' : 'filled' }}</span>
          </div>
        </article>
        <article class="sr-kpi-card">
          <div class="sr-kpi-card__body">
            <span class="sr-kpi-card__label">{{ isThai() ? 'ฟรีแลนซ์/เอาต์ซอร์ส' : 'Contingent' }}</span>
            <span class="sr-kpi-card__value">{{ contingent().length }}</span>
            <span class="sr-kpi-card__meta">{{ isThai() ? 'สัญญาจ้างปัจจุบัน' : 'contractors' }}</span>
          </div>
        </article>
      </div>

      <app-underline-tabs [tabs]="tabs()" [activeId]="activeTab()" (tabSelect)="selectTab($event)" />

      @if (errorMessage()) {
        <div class="sr-error-banner" role="alert">
          <app-status-indicator tone="danger" [label]="isThai() ? 'โหลดข้อมูลไม่สำเร็จ' : 'Failed to load HRM data'" />
          <p class="sr-error-banner__detail">{{ errorMessage() }}</p>
          <div>
            <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="loadAll()">
              {{ isThai() ? 'ลองใหม่อีกครั้ง' : 'Retry' }}
            </button>
          </div>
        </div>
      } @else if (isLoading() && !hasLoadedOnce()) {
        <div class="sr-panel sr-skeleton-stack">
          <div class="skeleton-block sr-skeleton-row"></div>
          <div class="skeleton-block sr-skeleton-row"></div>
          <div class="skeleton-block sr-skeleton-row"></div>
          <div class="skeleton-block sr-skeleton-row"></div>
        </div>
      } @else if (activeTab() === 'employees') {
        <div class="sr-table-panel">
          <!-- Unified Rippling Toolbar -->
          <div class="sr-table-toolbar sr-panel-toolbar-divider">
            <div class="sr-toolbar__left">
              <input
                type="search"
                class="sr-field-input"
                style="min-width: 240px; max-width: 320px;"
                [ngModel]="searchTerm()"
                (ngModelChange)="onSearchInput($event)"
                [placeholder]="isThai() ? 'ค้นหารหัส ชื่อ อีเมล หรือตำแหน่ง...' : 'Search code, name, email, or role...'"
              />
              <button
                type="button"
                class="sr-btn sr-btn--secondary sr-btn--sm"
                (click)="openFilterModal()"
              >
                {{ isThai() ? 'ตัวกรอง' : 'Filter' }}@if (activeFilterCount() > 0) { ({{ activeFilterCount() }}) }
              </button>
              @if (hasActiveFilters()) {
                <button type="button" class="sr-btn sr-btn--ghost sr-btn--sm" (click)="clearFilters()">
                  {{ isThai() ? 'ล้างตัวกรอง' : 'Clear filters' }}
                </button>
              }
            </div>
            <div class="sr-toolbar__right">
              <span class="sr-cell-sub tabular-nums">
                {{ filteredEmployees().length }} {{ isThai() ? 'รายการ' : 'records' }}
              </span>
              <div class="sr-segmented" role="group" [attr.aria-label]="isThai() ? 'สลับมุมมอง' : 'View mode'">
                <button type="button" class="sr-segmented__btn" [class.is-active]="empViewMode() === 'table'" (click)="empViewMode.set('table')">
                  {{ isThai() ? 'ตาราง' : 'Table' }}
                </button>
                <button type="button" class="sr-segmented__btn" [class.is-active]="empViewMode() === 'cards'" (click)="empViewMode.set('cards')">
                  {{ isThai() ? 'การ์ด' : 'Cards' }}
                </button>
              </div>
            </div>
          </div>

          @if (filteredEmployees().length === 0) {
            <app-empty-state
              [title]="
                hasActiveFilters()
                  ? (isThai() ? 'ไม่พบพนักงานที่ตรงกับตัวกรอง' : 'No employees match filters')
                  : (isThai() ? 'ยังไม่มีข้อมูลพนักงาน' : 'No employees found')
              "
              [actionLabel]="
                hasActiveFilters()
                  ? (isThai() ? 'ล้างตัวกรอง' : 'Clear filters')
                  : (isThai() ? 'เพิ่มพนักงานคนแรก' : 'Add Employee')
              "
              (action)="hasActiveFilters() ? clearFilters() : openCreateEmp()"
            />
          } @else if (empViewMode() === 'cards') {
            <div class="sr-emp-card-grid">
              @for (e of pagedEmployees(); track e.id) {
                <article
                  class="sr-emp-card"
                  style="cursor: pointer;"
                  role="button"
                  tabindex="0"
                  (click)="openEmpDetail(e)"
                  (keydown.enter)="openEmpDetail(e)"
                  (keydown.space)="$event.preventDefault(); openEmpDetail(e)"
                >
                  <div class="sr-emp-card__head">
                    <div class="sr-emp-cell" style="min-width: 0;">
                      <app-avatar [name]="isThai() ? e.fullNameTh : e.fullNameEn" size="sm" shape="rounded" />
                      <div style="min-width: 0;">
                        <div class="sr-cell-strong">{{ isThai() ? e.fullNameTh : e.fullNameEn }}</div>
                        <div class="sr-mono-id">{{ e.employeeCode }}</div>
                      </div>
                    </div>
                    <app-status-indicator [tone]="toneOf(e.employmentStatus)" [label]="empStatusLabel(e.employmentStatus)" />
                  </div>
                  <div class="sr-emp-card__meta">
                    <div>
                      <div class="sr-cell-sub">{{ isThai() ? 'แผนก' : 'Department' }}</div>
                      <div>{{ e.departmentName }}</div>
                    </div>
                    <div>
                      <div class="sr-cell-sub">{{ isThai() ? 'ตำแหน่ง' : 'Role' }}</div>
                      <div>{{ e.positionTitle }}</div>
                    </div>
                    <div>
                      <div class="sr-cell-sub">{{ isThai() ? 'สถานที่' : 'Location' }}</div>
                      <div>{{ e.workLocation }}</div>
                    </div>
                    <div>
                      <div class="sr-cell-sub">{{ isThai() ? 'วันเริ่มงาน' : 'Joined' }}</div>
                      <div class="tabular-nums">{{ fmtDate(e.joinedDate) }}</div>
                    </div>
                  </div>
                  <div class="sr-emp-card__foot">
                    <span class="sr-cell-sub tabular-nums">{{ isThai() ? 'ลาพักร้อน:' : 'Annual:' }} {{ e.leaveAnnualBalance }}</span>
                    <span class="sr-row-inline">
                      <button type="button" class="sr-link-btn" (click)="$event.stopPropagation(); openEditEmp(e)">{{ isThai() ? 'แก้ไข' : 'Edit' }}</button>
                      <button type="button" class="sr-link-btn" (click)="$event.stopPropagation(); promptDelete({ kind: 'employee', id: e.id, code: e.employeeCode, name: e.fullNameEn })">{{ isThai() ? 'ลบ' : 'Delete' }}</button>
                    </span>
                  </div>
                </article>
              }
            </div>
          } @else {
            <div class="sr-table-scroll">
              <table class="sr-table">
                <thead>
                  <tr>
                    <th>
                      <button type="button" class="sr-th-sort" (click)="toggleSort('code')">
                        {{ isThai() ? 'รหัส' : 'Code' }} {{ sortArrow('code') }}
                      </button>
                    </th>
                    <th>
                      <button type="button" class="sr-th-sort" (click)="toggleSort('name')">
                        {{ isThai() ? 'พนักงาน' : 'Employee' }} {{ sortArrow('name') }}
                      </button>
                    </th>
                    <th>
                      <button type="button" class="sr-th-sort" (click)="toggleSort('department')">
                        {{ isThai() ? 'แผนก / ตำแหน่ง' : 'Department / Role' }} {{ sortArrow('department') }}
                      </button>
                    </th>
                    <th>{{ isThai() ? 'สถานที่' : 'Location' }}</th>
                    <th class="col-date">
                      <button type="button" class="sr-th-sort" (click)="toggleSort('joined')">
                        {{ isThai() ? 'วันเริ่มงาน' : 'Joined' }} {{ sortArrow('joined') }}
                      </button>
                    </th>
                    <th class="col-numeric">{{ isThai() ? 'ลาพักร้อน' : 'Annual' }}</th>
                    <th class="col-status">{{ isThai() ? 'สถานะ' : 'Status' }}</th>
                    <th class="col-actions">{{ isThai() ? 'จัดการ' : 'Actions' }}</th>
                  </tr>
                </thead>
                <tbody>
                  @for (e of pagedEmployees(); track e.id) {
                    <tr>
                      <td class="col-code">
                        <button type="button" class="sr-link-btn sr-mono-id" (click)="openEmpDetail(e)">
                          {{ e.employeeCode }}
                        </button>
                      </td>
                      <td>
                        <div class="sr-emp-cell">
                          <app-avatar [name]="isThai() ? e.fullNameTh : e.fullNameEn" size="sm" shape="rounded" />
                          <div style="min-width: 0;">
                            <div class="sr-cell-strong">{{ isThai() ? e.fullNameTh : e.fullNameEn }}</div>
                            <div class="sr-cell-sub">{{ e.email }}</div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <div>{{ e.departmentName }}</div>
                        <div class="sr-cell-sub">{{ e.positionTitle }}</div>
                      </td>
                      <td style="white-space: nowrap;">{{ e.workLocation }}</td>
                      <td class="col-date">{{ fmtDate(e.joinedDate) }}</td>
                      <td class="col-numeric">{{ e.leaveAnnualBalance }}</td>
                      <td class="col-status"><app-status-indicator [tone]="toneOf(e.employmentStatus)" [label]="empStatusLabel(e.employmentStatus)" /></td>
                      <td class="col-actions">
                        <span class="sr-row-inline">
                          <button type="button" class="sr-link-btn" (click)="openEmpDetail(e)">
                            {{ isThai() ? 'ดู' : 'View' }}
                          </button>
                          <button type="button" class="sr-link-btn" (click)="openEditEmp(e)">
                            {{ isThai() ? 'แก้ไข' : 'Edit' }}
                          </button>
                          <button
                            type="button"
                            class="sr-link-btn"
                            (click)="promptDelete({ kind: 'employee', id: e.id, code: e.employeeCode, name: e.fullNameEn })"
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

          <!-- Unified PG-A Pagination Footer inside Panel -->
          @if (filteredEmployees().length > 0) {
            <nav class="sr-pager" aria-label="Employees pagination">
              <span class="sr-pager__summary">
                {{
                  isThai()
                    ? 'แสดง ' + empRangeStart() + '–' + empRangeEnd() + ' จาก ' + filteredEmployees().length + ' รายการ'
                    : 'Showing ' + empRangeStart() + '–' + empRangeEnd() + ' of ' + filteredEmployees().length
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
                  [max]="empTotalPages()"
                  [ngModel]="page()"
                  (keyup.enter)="onPageJump($event)"
                />
                <span class="tabular-nums">/ {{ empTotalPages() }}</span>
                <button
                  type="button"
                  class="sr-btn sr-btn--secondary sr-btn--sm"
                  [disabled]="page() >= empTotalPages()"
                  (click)="goToPage(page() + 1)"
                >
                  ›
                </button>
              </div>
            </nav>
          }
        </div>
      } @else if (activeTab() === 'positions' || activeTab() === 'headcount') {
        <div class="sr-table-panel">
          @if (positions().length === 0) {
            <app-empty-state
              [title]="isThai() ? 'ยังไม่มีโครงสร้างตำแหน่ง' : 'No positions defined'"
              [actionLabel]="isThai() ? 'เพิ่มตำแหน่ง' : 'Add Position'"
              (action)="openCreatePos()"
            />
          } @else {
            <div class="sr-table-scroll">
              <table class="sr-table">
                <thead>
                  <tr>
                    <th>{{ isThai() ? 'รหัสตำแหน่ง' : 'Code' }}</th>
                    <th>{{ isThai() ? 'ตำแหน่ง' : 'Title' }}</th>
                    <th>{{ isThai() ? 'แผนก' : 'Department' }}</th>
                    <th>Grade</th>
                    <th class="col-numeric">{{ isThai() ? 'บรรจุ / แผน' : 'Filled / Budget' }}</th>
                    <th class="col-numeric">{{ isThai() ? 'ฐานเงินเดือน (Min–Max)' : 'Salary Band' }}</th>
                    <th>{{ isThai() ? 'สถานะ' : 'Status' }}</th>
                    <th class="col-numeric">{{ isThai() ? 'จัดการ' : 'Actions' }}</th>
                  </tr>
                </thead>
                <tbody>
                  @for (p of positions(); track p.id) {
                    <tr>
                      <td class="sr-mono-id">{{ p.positionCode }}</td>
                      <td class="sr-cell-strong">{{ isThai() ? p.titleTh : p.titleEn }}</td>
                      <td>{{ p.departmentName }}</td>
                      <td class="sr-mono-id">{{ p.gradeLevel }}</td>
                      <td class="col-numeric">{{ p.filledHeadcount }} / {{ p.budgetedHeadcount }}</td>
                      <td class="col-numeric">฿{{ fmtMoney(p.salaryMin) }} – ฿{{ fmtMoney(p.salaryMax) }}</td>
                      <td>
                        <app-status-indicator
                          [tone]="p.filledHeadcount >= p.budgetedHeadcount ? 'success' : 'warning'"
                          [label]="p.filledHeadcount >= p.budgetedHeadcount ? (isThai() ? 'ครบอัตรา' : 'FILLED') : (isThai() ? 'เปิดรับ' : 'OPEN')"
                        />
                      </td>
                      <td class="col-numeric">
                        <span class="sr-row-inline">
                          <button type="button" class="sr-link-btn" (click)="openEditPos(p)">{{ isThai() ? 'แก้ไข' : 'Edit' }}</button>
                          <button type="button" class="sr-link-btn" (click)="promptDelete({ kind: 'position', id: p.id, code: p.positionCode, name: p.titleEn })">{{ isThai() ? 'ลบ' : 'Delete' }}</button>
                        </span>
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
          @if (contingent().length === 0) {
            <app-empty-state
              [title]="isThai() ? 'ยังไม่มีแรงงานสัญญาจ้าง' : 'No contingent workers'"
              [actionLabel]="isThai() ? 'เพิ่มสัญญาจ้าง' : 'Add Contingent'"
              (action)="openCreateCon()"
            />
          } @else {
            <div class="sr-table-scroll">
              <table class="sr-table">
                <thead>
                  <tr>
                    <th>{{ isThai() ? 'รหัส' : 'Code' }}</th>
                    <th>{{ isThai() ? 'ชื่อ' : 'Name' }}</th>
                    <th>{{ isThai() ? 'เอเจนซี่ / ประเภท' : 'Agency / Type' }}</th>
                    <th>{{ isThai() ? 'แผนก' : 'Department' }}</th>
                    <th class="col-numeric">{{ isThai() ? 'ค่าแรง/วัน' : 'Daily Rate' }}</th>
                    <th class="col-numeric">{{ isThai() ? 'เริ่มสัญญา' : 'Start Date' }}</th>
                    <th>{{ isThai() ? 'สถานะ' : 'Status' }}</th>
                    <th class="col-numeric">{{ isThai() ? 'จัดการ' : 'Actions' }}</th>
                  </tr>
                </thead>
                <tbody>
                  @for (c of contingent(); track c.id) {
                    <tr>
                      <td class="sr-mono-id">{{ c.workerCode }}</td>
                      <td class="sr-cell-strong">{{ c.fullName }}</td>
                      <td>
                        <div>{{ c.agencyName }}</div>
                        <div class="sr-mono-id">{{ c.contractType }}</div>
                      </td>
                      <td>{{ c.departmentName }}</td>
                      <td class="col-numeric">฿{{ fmtMoney(c.dailyRate) }}</td>
                      <td class="col-numeric">{{ fmtDate(c.startDate) }}</td>
                      <td><app-status-indicator [tone]="toneOf(c.status)" [label]="c.status" /></td>
                      <td class="col-numeric">
                        <span class="sr-row-inline">
                          <button type="button" class="sr-link-btn" (click)="openEditCon(c)">{{ isThai() ? 'แก้ไข' : 'Edit' }}</button>
                          <button type="button" class="sr-link-btn" (click)="promptDelete({ kind: 'contingent', id: c.id, code: c.workerCode, name: c.fullName })">{{ isThai() ? 'ลบ' : 'Delete' }}</button>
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

      <!-- Employee Detail Drawer (Full profile + Welfare + Real Attachment Panel) -->
      <app-slide-over-drawer
        [open]="detailEmp() !== null"
        [title]="detailEmp() ? (isThai() ? detailEmp()!.fullNameTh : detailEmp()!.fullNameEn) : ''"
        [subtitle]="detailEmp() ? detailEmp()!.employeeCode + ' · ' + detailEmp()!.positionTitle : null"
        width="640px"
        (close)="detailEmp.set(null)"
      >
        @if (detailEmp(); as emp) {
          <div class="sr-form-stack">
            <div class="sr-row-between">
              <app-status-indicator [tone]="toneOf(emp.employmentStatus)" [label]="emp.employmentStatus" />
              <div class="sr-row-inline">
                <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="detailEmp.set(null); openEditEmp(emp)">
                  {{ isThai() ? 'แก้ไขข้อมูล' : 'Edit Profile' }}
                </button>
              </div>
            </div>
            <dl class="sr-desc-grid">
              <div class="sr-desc-item"><dt>{{ isThai() ? 'อีเมล' : 'Email' }}</dt><dd class="sr-mono-id">{{ emp.email }}</dd></div>
              <div class="sr-desc-item"><dt>{{ isThai() ? 'เบอร์โทร' : 'Phone' }}</dt><dd class="sr-mono-id">{{ emp.phone || '—' }}</dd></div>
              <div class="sr-desc-item"><dt>{{ isThai() ? 'แผนก' : 'Department' }}</dt><dd>{{ emp.departmentName }}</dd></div>
              <div class="sr-desc-item"><dt>{{ isThai() ? 'สถานที่ทำงาน' : 'Location' }}</dt><dd>{{ emp.workLocation }}</dd></div>
              <div class="sr-desc-item"><dt>{{ isThai() ? 'วันเริ่มงาน' : 'Joined Date' }}</dt><dd class="tabular-nums">{{ fmtDate(emp.joinedDate) }}</dd></div>
              <div class="sr-desc-item"><dt>{{ isThai() ? 'โควตาวันลา (พักร้อน / ป่วย / กิจ)' : 'Leave (Annual / Sick / Personal)' }}</dt><dd class="tabular-nums">{{ emp.leaveAnnualBalance }} / {{ emp.leaveSickBalance }} / {{ emp.leavePersonalBalance }}</dd></div>
            </dl>
            <div class="sr-panel">
              <div class="sr-panel__header"><h3 class="sr-panel__title">{{ isThai() ? 'วงเงินสวัสดิการค่ารักษาพยาบาล' : 'Medical Welfare Quota' }}</h3><span class="sr-mono-id">฿{{ fmtMoney(emp.welfareMedicalUsed) }} / ฿{{ fmtMoney(emp.welfareMedicalLimit) }}</span></div>
              <div class="sr-panel__body">
                <div class="sr-progress-track">
                  <div class="sr-progress-fill" [style.width.%]="welfarePercent(emp)"></div>
                </div>
              </div>
            </div>
            <div class="sr-panel">
              <div class="sr-panel__header"><h3 class="sr-panel__title">{{ isThai() ? 'พี่เลี้ยง & การประเมินทดลองงาน' : 'Buddy / Mentor & Probation' }}</h3></div>
              <div class="sr-panel__body">
                <app-employee-buddy-panel [employeeId]="emp.id" [employees]="employees()" />
              </div>
            </div>
            <div class="sr-panel">
              <div class="sr-panel__header"><h3 class="sr-panel__title">{{ isThai() ? 'เอกสารและสัญญาจ้างแนบ' : 'Employee Documents & Contracts' }}</h3></div>
              <div class="sr-panel__body">
                <app-attachment-panel entityType="HRM_EMPLOYEE" [entityId]="emp.id" defaultKind="CONTRACT" />
              </div>
            </div>
          </div>
        }
      </app-slide-over-drawer>

      <!-- Create / Edit Employee Drawer -->
      <app-slide-over-drawer
        [open]="empDrawerOpen()"
        [title]="editingEmpId() ? (isThai() ? 'แก้ไขข้อมูลพนักงาน' : 'Edit Employee') : (isThai() ? 'เพิ่มพนักงานใหม่' : 'Add Employee')"
        (close)="empDrawerOpen.set(false)"
      >
        <form class="sr-form-stack" (ngSubmit)="saveEmployee()">
          <div class="sr-form-grid-2">
            <div><label class="sr-field-label">Employee Code</label><input class="sr-field-input" [(ngModel)]="empCode" name="empCode" [disabled]="editingEmpId() !== null" required /></div>
            <div><label class="sr-field-label">Joined Date</label><input class="sr-field-input" type="date" [(ngModel)]="empJoined" name="empJoined" required /></div>
          </div>
          <div><label class="sr-field-label">Full Name (TH)</label><input class="sr-field-input" [(ngModel)]="empNameTh" name="empNameTh" required /></div>
          <div><label class="sr-field-label">Full Name (EN)</label><input class="sr-field-input" [(ngModel)]="empNameEn" name="empNameEn" required /></div>
          <div class="sr-form-grid-2">
            <div><label class="sr-field-label">Email</label><input class="sr-field-input" type="email" [(ngModel)]="empEmail" name="empEmail" required /></div>
            <div><label class="sr-field-label">Phone</label><input class="sr-field-input" [(ngModel)]="empPhone" name="empPhone" /></div>
          </div>
          <div class="sr-form-grid-2">
            <div><label class="sr-field-label">Department</label><input class="sr-field-input" [(ngModel)]="empDept" name="empDept" required /></div>
            <div><label class="sr-field-label">Position</label><input class="sr-field-input" [(ngModel)]="empPos" name="empPos" required /></div>
          </div>
          <div class="sr-form-grid-2">
            <div><label class="sr-field-label">Work Location</label><input class="sr-field-input" [(ngModel)]="empLoc" name="empLoc" required /></div>
            <div>
              <label class="sr-field-label">Status</label>
              <app-select-dropdown
                [options]="empStatusOptions"
                [value]="empStatus"
                (valueChange)="empStatus = $event"
                ariaLabel="Employment Status"
              />
            </div>
          </div>
          @if (editingEmpId()) {
            <div class="sr-form-grid-2">
              <div><label class="sr-field-label">Annual Leave</label><input class="sr-field-input" type="number" [(ngModel)]="empAnnual" name="empAnnual" /></div>
              <div><label class="sr-field-label">Medical Limit (THB)</label><input class="sr-field-input" type="number" [(ngModel)]="empMedicalLimit" name="empMedicalLimit" /></div>
            </div>
          }
          <div class="sr-drawer-footer">
            <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="empDrawerOpen.set(false)">{{ isThai() ? 'ยกเลิก' : 'Cancel' }}</button>
            <button type="submit" class="sr-btn sr-btn--primary sr-btn--sm" [disabled]="isSaving()">{{ isSaving() ? (isThai() ? 'กำลังบันทึก...' : 'Saving...') : (isThai() ? 'บันทึก' : 'Save') }}</button>
          </div>
        </form>
      </app-slide-over-drawer>

      <!-- Create / Edit Position Drawer -->
      <app-slide-over-drawer
        [open]="posDrawerOpen()"
        [title]="editingPosId() ? (isThai() ? 'แก้ไขตำแหน่งงาน' : 'Edit Position') : (isThai() ? 'เพิ่มตำแหน่งงาน' : 'Add Position')"
        (close)="posDrawerOpen.set(false)"
      >
        <form class="sr-form-stack" (ngSubmit)="savePosition()">
          <div class="sr-form-grid-2">
            <div><label class="sr-field-label">Position Code</label><input class="sr-field-input" [(ngModel)]="posCode" name="posCode" [disabled]="editingPosId() !== null" required /></div>
            <div><label class="sr-field-label">Grade</label><input class="sr-field-input" [(ngModel)]="posGrade" name="posGrade" required /></div>
          </div>
          <div><label class="sr-field-label">Title (TH)</label><input class="sr-field-input" [(ngModel)]="posTitleTh" name="posTitleTh" required /></div>
          <div><label class="sr-field-label">Title (EN)</label><input class="sr-field-input" [(ngModel)]="posTitleEn" name="posTitleEn" required /></div>
          <div><label class="sr-field-label">Department</label><input class="sr-field-input" [(ngModel)]="posDept" name="posDept" required /></div>
          <div class="sr-form-grid-2">
            <div><label class="sr-field-label">Budgeted HC</label><input class="sr-field-input" type="number" [(ngModel)]="posBudget" name="posBudget" required /></div>
            <div><label class="sr-field-label">Filled HC</label><input class="sr-field-input" type="number" [(ngModel)]="posFilled" name="posFilled" required /></div>
          </div>
          <div class="sr-form-grid-2">
            <div><label class="sr-field-label">Salary Min</label><input class="sr-field-input" type="number" [(ngModel)]="posMin" name="posMin" required /></div>
            <div><label class="sr-field-label">Salary Max</label><input class="sr-field-input" type="number" [(ngModel)]="posMax" name="posMax" required /></div>
          </div>
          <div class="sr-drawer-footer">
            <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="posDrawerOpen.set(false)">{{ isThai() ? 'ยกเลิก' : 'Cancel' }}</button>
            <button type="submit" class="sr-btn sr-btn--primary sr-btn--sm" [disabled]="isSaving()">{{ isThai() ? 'บันทึก' : 'Save' }}</button>
          </div>
        </form>
      </app-slide-over-drawer>

      <!-- Create / Edit Contingent Drawer -->
      <app-slide-over-drawer
        [open]="conDrawerOpen()"
        [title]="editingConId() ? (isThai() ? 'แก้ไขสัญญาจ้าง' : 'Edit Contingent Worker') : (isThai() ? 'เพิ่มแรงงานสัญญาจ้าง' : 'Add Contingent Worker')"
        (close)="conDrawerOpen.set(false)"
      >
        <form class="sr-form-stack" (ngSubmit)="saveContingent()">
          <div class="sr-form-grid-2">
            <div><label class="sr-field-label">Worker Code</label><input class="sr-field-input" [(ngModel)]="conCode" name="conCode" [disabled]="editingConId() !== null" required /></div>
            <div><label class="sr-field-label">Type</label><app-select-dropdown [options]="conTypeOptions" [value]="conType" (valueChange)="conType = $event" ariaLabel="Contract Type" /></div>
          </div>
          <div><label class="sr-field-label">Full Name</label><input class="sr-field-input" [(ngModel)]="conName" name="conName" required /></div>
          <div class="sr-form-grid-2">
            <div><label class="sr-field-label">Agency</label><input class="sr-field-input" [(ngModel)]="conAgency" name="conAgency" required /></div>
            <div><label class="sr-field-label">Department</label><input class="sr-field-input" [(ngModel)]="conDept" name="conDept" required /></div>
          </div>
          <div class="sr-form-grid-2">
            <div><label class="sr-field-label">Daily Rate (THB)</label><input class="sr-field-input" type="number" [(ngModel)]="conRate" name="conRate" required /></div>
            <div><label class="sr-field-label">Start Date</label><input class="sr-field-input" type="date" [(ngModel)]="conStart" name="conStart" required /></div>
          </div>
          @if (editingConId()) {
            <div>
              <label class="sr-field-label">Status</label>
              <app-select-dropdown
                [options]="conStatusOptions"
                [value]="conStatus"
                (valueChange)="conStatus = $event"
                ariaLabel="Contract Status"
              />
            </div>
          }
          <div class="sr-drawer-footer">
            <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="conDrawerOpen.set(false)">{{ isThai() ? 'ยกเลิก' : 'Cancel' }}</button>
            <button type="submit" class="sr-btn sr-btn--primary sr-btn--sm" [disabled]="isSaving()">{{ isThai() ? 'บันทึก' : 'Save' }}</button>
          </div>
        </form>
      </app-slide-over-drawer>

      <!-- Filter Modal -->
      @if (filterModalOpen()) {
        <div class="sr-modal-backdrop" (click)="filterModalOpen.set(false)"></div>
        <div class="sr-modal-dialog" role="dialog" aria-modal="true">
          <h2 class="sr-modal-title">{{ isThai() ? 'กรองข้อมูลพนักงาน' : 'Filter Employees' }}</h2>
          <div class="sr-form-stack" style="margin-top: 12px;">
            <div>
              <label class="sr-field-label">{{ isThai() ? 'แผนก' : 'Department' }}</label>
              <app-select-dropdown
                [options]="deptFilterOptions()"
                [value]="draftDept"
                (valueChange)="draftDept = $event"
                [ariaLabel]="isThai() ? 'แผนก' : 'Department'"
              />
            </div>
            <div>
              <label class="sr-field-label">{{ isThai() ? 'สถานะการทำงาน' : 'Employment Status' }}</label>
              <app-select-dropdown
                [options]="empStatusFilterOptions()"
                [value]="draftStatus"
                (valueChange)="draftStatus = $event"
                [ariaLabel]="isThai() ? 'สถานะการทำงาน' : 'Employment Status'"
              />
            </div>
          </div>
          <div class="sr-modal-actions">
            <button type="button" class="sr-btn sr-btn--ghost sr-btn--sm" (click)="draftDept = 'ALL'; draftStatus = 'ALL'">
              {{ isThai() ? 'รีเซ็ต' : 'Reset' }}
            </button>
            <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="filterModalOpen.set(false)">
              {{ isThai() ? 'ยกเลิก' : 'Cancel' }}
            </button>
            <button type="button" class="sr-btn sr-btn--primary sr-btn--sm" (click)="applyFilterModal()">
              {{ isThai() ? 'ใช้ตัวกรอง' : 'Apply' }}
            </button>
          </div>
        </div>
      }

      <!-- M3 Type-to-Confirm Delete Modal -->
      @if (pendingDelete(); as target) {
        <div class="sr-modal-backdrop" (click)="pendingDelete.set(null)"></div>
        <div class="sr-modal-dialog" role="alertdialog" aria-modal="true">
          <h2 class="sr-modal-title">{{ isThai() ? 'ยืนยันการลบข้อมูล' : 'Confirm Delete' }}</h2>
          <p class="sr-modal-message">
            {{
              isThai()
                ? 'รายการ "' + target.name + '" จะถูกซ่อนออกจากระบบ (Soft Delete) พิมพ์รหัส "' + target.code + '" เพื่อยืนยัน'
                : '"' + target.name + '" will be archived (soft deleted). Type "' + target.code + '" to confirm.'
            }}
          </p>
          <div style="margin-top: 12px;">
            <input type="text" class="sr-field-input" [(ngModel)]="deleteConfirmInput" [placeholder]="target.code" autocomplete="off" />
          </div>
          <div class="sr-modal-actions">
            <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="pendingDelete.set(null)">{{ isThai() ? 'ยกเลิก' : 'Cancel' }}</button>
            <button
              type="button"
              class="sr-btn sr-btn--danger-outline sr-btn--sm"
              [disabled]="deleteConfirmInput.trim().toUpperCase() !== target.code.toUpperCase() || isSaving()"
              (click)="confirmDelete()"
            >
              {{ isThai() ? 'ยืนยันลบ' : 'Confirm Delete' }}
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
export class HrmEmployeesPageComponent implements OnInit {
  private readonly hrmApi = inject(HrmApi);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly languageService = inject(LanguageService);

  protected readonly isThai = computed(() => this.languageService.language() === 'th');

  protected readonly empStatusOptions: ComboOption[] = [
    { value: 'ACTIVE', label: 'ACTIVE' },
    { value: 'PROBATION', label: 'PROBATION' },
    { value: 'ON_LEAVE', label: 'ON_LEAVE' },
    { value: 'RESIGNED', label: 'RESIGNED' },
  ];

  protected readonly conTypeOptions: ComboOption[] = [
    { value: 'OUTSOURCE', label: 'OUTSOURCE' },
    { value: 'FREELANCE', label: 'FREELANCE' },
    { value: 'CONTRACT', label: 'CONTRACT' },
  ];

  protected readonly conStatusOptions: ComboOption[] = [
    { value: 'ACTIVE', label: 'ACTIVE' },
    { value: 'COMPLETED', label: 'COMPLETED' },
    { value: 'TERMINATED', label: 'TERMINATED' },
  ];

  protected readonly deptFilterOptions = computed<ComboOption[]>(() => [
    { value: 'ALL', label: this.isThai() ? 'ทุกแผนก' : 'All departments' },
    ...this.departmentOptions().map((d) => ({ value: d, label: d })),
  ]);

  protected readonly empStatusFilterOptions = computed<ComboOption[]>(() => [
    { value: 'ALL', label: this.isThai() ? 'ทุกสถานะ' : 'All statuses' },
    ...this.empStatusOptions,
  ]);
  protected readonly activeTab = signal('employees');
  protected readonly isLoading = signal(false);
  protected readonly hasLoadedOnce = signal(false);
  protected readonly isSaving = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly toast = signal<string | null>(null);

  protected readonly employees = signal<HrmEmployeeDto[]>([]);
  protected readonly positions = signal<HrmPositionDto[]>([]);
  protected readonly contingent = signal<HrmContingentWorkerDto[]>([]);

  // Search / Filter / Sort / Pagination
  protected readonly searchTerm = signal('');
  protected readonly deptFilter = signal('ALL');
  protected readonly statusFilter = signal('ALL');
  protected readonly sortField = signal<SortField>('code');
  protected readonly sortDir = signal<'asc' | 'desc'>('asc');
  protected readonly page = signal(1);
  protected readonly pageSize = 10;

  protected readonly filterModalOpen = signal(false);
  protected draftDept = 'ALL';
  protected draftStatus = 'ALL';

  // Detail & CRUD Drawers
  protected readonly detailEmp = signal<HrmEmployeeDto | null>(null);
  protected readonly empDrawerOpen = signal(false);
  protected readonly editingEmpId = signal<string | null>(null);
  protected readonly posDrawerOpen = signal(false);
  protected readonly editingPosId = signal<string | null>(null);
  protected readonly conDrawerOpen = signal(false);
  protected readonly editingConId = signal<string | null>(null);
  protected readonly pendingDelete = signal<PendingDelete>(null);
  protected deleteConfirmInput = '';

  // Form fields
  protected empCode = '';
  protected empNameTh = '';
  protected empNameEn = '';
  protected empEmail = '';
  protected empPhone = '';
  protected empDept = 'Engineering';
  protected empPos = '';
  protected empLoc = 'Bangkok HQ';
  protected empStatus = 'ACTIVE';
  protected empJoined = new Date().toISOString().slice(0, 10);
  protected empAnnual = 12;
  protected empSick = 30;
  protected empPersonal = 6;
  protected empMedicalLimit = 25000;

  protected posCode = '';
  protected posGrade = 'L3';
  protected posTitleTh = '';
  protected posTitleEn = '';
  protected posDept = 'Engineering';
  protected posBudget = 2;
  protected posFilled = 0;
  protected posMin = 40000;
  protected posMax = 70000;
  protected posActive = true;

  protected conCode = '';
  protected conType = 'OUTSOURCE';
  protected conName = '';
  protected conAgency = '';
  protected conDept = 'Engineering';
  protected conRate = 2500;
  protected conStart = new Date().toISOString().slice(0, 10);
  protected conStatus = 'ACTIVE';

  protected readonly departmentOptions = computed(() =>
    [...new Set(this.employees().map((e) => e.departmentName))].sort(),
  );

  protected readonly activeFilterCount = computed(
    () => (this.deptFilter() !== 'ALL' ? 1 : 0) + (this.statusFilter() !== 'ALL' ? 1 : 0),
  );
  protected readonly hasActiveFilters = computed(
    () => this.searchTerm().trim().length > 0 || this.activeFilterCount() > 0,
  );

  protected readonly filteredEmployees = computed(() => {
    const q = this.searchTerm().trim().toLowerCase();
    const dept = this.deptFilter();
    const st = this.statusFilter();
    const field = this.sortField();
    const dir = this.sortDir() === 'asc' ? 1 : -1;

    return this.employees()
      .filter((e) => {
        if (dept !== 'ALL' && e.departmentName !== dept) return false;
        if (st !== 'ALL' && e.employmentStatus !== st) return false;
        if (!q) return true;
        return (
          e.employeeCode.toLowerCase().includes(q) ||
          e.fullNameTh.toLowerCase().includes(q) ||
          e.fullNameEn.toLowerCase().includes(q) ||
          e.email.toLowerCase().includes(q) ||
          e.positionTitle.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        const av =
          field === 'name'
            ? a.fullNameEn
            : field === 'department'
              ? a.departmentName
              : field === 'joined'
                ? a.joinedDate
                : a.employeeCode;
        const bv =
          field === 'name'
            ? b.fullNameEn
            : field === 'department'
              ? b.departmentName
              : field === 'joined'
                ? b.joinedDate
                : b.employeeCode;
        return av.localeCompare(bv) * dir;
      });
  });

  protected readonly empTotalPages = computed(() =>
    Math.max(1, Math.ceil(this.filteredEmployees().length / this.pageSize)),
  );
  protected readonly pagedEmployees = computed(() => {
    const start = (this.page() - 1) * this.pageSize;
    return this.filteredEmployees().slice(start, start + this.pageSize);
  });
  protected readonly empRangeStart = computed(() =>
    this.filteredEmployees().length === 0 ? 0 : (this.page() - 1) * this.pageSize + 1,
  );
  protected readonly empRangeEnd = computed(() =>
    Math.min(this.filteredEmployees().length, this.page() * this.pageSize),
  );

  protected readonly activeEmployeeCount = computed(
    () => this.employees().filter((e) => e.employmentStatus !== 'RESIGNED').length,
  );
  protected readonly totalBudgeted = computed(() =>
    this.positions().reduce((s, p) => s + p.budgetedHeadcount, 0),
  );
  protected readonly totalFilled = computed(() =>
    this.positions().reduce((s, p) => s + p.filledHeadcount, 0),
  );
  protected readonly openHeadcount = computed(() =>
    Math.max(0, this.totalBudgeted() - this.totalFilled()),
  );

  protected readonly tabs = computed<UnderlineTabItem[]>(() => [
    { id: 'employees', label: this.isThai() ? 'พนักงาน' : 'Employees', count: this.employees().length },
    { id: 'positions', label: this.isThai() ? 'ตำแหน่งและโครงสร้าง' : 'Org & Positions', count: this.positions().length },
    { id: 'headcount', label: this.isThai() ? 'แผนอัตรากำลัง' : 'Headcount Plan' },
    { id: 'contingent', label: this.isThai() ? 'สัญญาจ้าง' : 'Contingent', count: this.contingent().length },
  ]);

  protected readonly fmtDate = formatDateShort;
  protected readonly fmtMoney = formatCurrencyThb;
  protected readonly toneOf = statusToneOf;

  ngOnInit(): void {
    const qp = this.route.snapshot.queryParamMap;
    const t = qp.get('tab');
    if (t === 'employees' || t === 'positions' || t === 'headcount' || t === 'contingent') {
      this.activeTab.set(t);
    }
    const p = Number(qp.get('page'));
    if (Number.isFinite(p) && p >= 1) this.page.set(Math.floor(p));
    this.searchTerm.set(qp.get('search') ?? '');
    this.deptFilter.set(qp.get('dept') ?? 'ALL');
    this.statusFilter.set(qp.get('status') ?? 'ALL');
    this.loadAll();
  }

  protected selectTab(tab: string): void {
    this.activeTab.set(tab);
    this.syncUrl();
  }

  protected loadAll(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);
    this.hrmApi
      .getEmployees()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (r) => {
          this.employees.set(r);
          this.isLoading.set(false);
          this.hasLoadedOnce.set(true);
        },
        error: (err) => {
          this.errorMessage.set(err?.error?.detail ?? err?.error?.title ?? 'Failed to load employees');
          this.isLoading.set(false);
          this.hasLoadedOnce.set(true);
        },
      });
    this.hrmApi
      .getPositions()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (r) => this.positions.set(r),
        error: (err) => this.errorMessage.set(err?.error?.detail ?? 'Failed to load positions'),
      });
    this.hrmApi
      .getContingent()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (r) => this.contingent.set(r),
        error: () => void 0,
      });
  }

  protected onSearchInput(val: string): void {
    this.searchTerm.set(val);
    this.page.set(1);
    this.syncUrl();
  }

  protected openFilterModal(): void {
    this.draftDept = this.deptFilter();
    this.draftStatus = this.statusFilter();
    this.filterModalOpen.set(true);
  }

  protected applyFilterModal(): void {
    this.deptFilter.set(this.draftDept);
    this.statusFilter.set(this.draftStatus);
    this.page.set(1);
    this.filterModalOpen.set(false);
    this.syncUrl();
  }

  protected clearFilters(): void {
    this.searchTerm.set('');
    this.deptFilter.set('ALL');
    this.statusFilter.set('ALL');
    this.page.set(1);
    this.syncUrl();
  }

  protected toggleSort(field: SortField): void {
    if (this.sortField() === field) {
      this.sortDir.set(this.sortDir() === 'asc' ? 'desc' : 'asc');
    } else {
      this.sortField.set(field);
      this.sortDir.set('asc');
    }
  }

  protected sortArrow(field: SortField): string {
    if (this.sortField() !== field) return '';
    return this.sortDir() === 'asc' ? '↑' : '↓';
  }

  protected goToPage(next: number): void {
    if (next < 1 || next > this.empTotalPages()) return;
    this.page.set(next);
    this.syncUrl();
  }

  protected onPageJump(event: Event): void {
    const raw = Number((event.target as HTMLInputElement).value);
    if (!Number.isFinite(raw)) return;
    this.goToPage(Math.max(1, Math.min(this.empTotalPages(), Math.floor(raw))));
  }

  protected openEmpDetail(emp: HrmEmployeeDto): void {
    this.detailEmp.set(emp);
  }

  protected welfarePercent(emp: HrmEmployeeDto): number {
    if (emp.welfareMedicalLimit <= 0) return 0;
    return Math.min(100, Math.round((emp.welfareMedicalUsed / emp.welfareMedicalLimit) * 100));
  }

  // --- Employee CRUD ---
  protected openCreateEmp(): void {
    this.editingEmpId.set(null);
    this.empCode = '';
    this.empNameTh = '';
    this.empNameEn = '';
    this.empEmail = '';
    this.empPhone = '';
    this.empDept = 'Engineering';
    this.empPos = '';
    this.empLoc = 'Bangkok HQ';
    this.empStatus = 'ACTIVE';
    this.empJoined = new Date().toISOString().slice(0, 10);
    this.empDrawerOpen.set(true);
  }

  protected openEditEmp(emp: HrmEmployeeDto): void {
    this.editingEmpId.set(emp.id);
    this.empCode = emp.employeeCode;
    this.empNameTh = emp.fullNameTh;
    this.empNameEn = emp.fullNameEn;
    this.empEmail = emp.email;
    this.empPhone = emp.phone;
    this.empDept = emp.departmentName;
    this.empPos = emp.positionTitle;
    this.empLoc = emp.workLocation;
    this.empStatus = emp.employmentStatus;
    this.empJoined = emp.joinedDate;
    this.empAnnual = emp.leaveAnnualBalance;
    this.empSick = emp.leaveSickBalance;
    this.empPersonal = emp.leavePersonalBalance;
    this.empMedicalLimit = emp.welfareMedicalLimit;
    this.empDrawerOpen.set(true);
  }

  protected saveEmployee(): void {
    this.isSaving.set(true);
    const id = this.editingEmpId();
    const req$ = id
      ? this.hrmApi.updateEmployee(id, {
          fullNameTh: this.empNameTh,
          fullNameEn: this.empNameEn,
          email: this.empEmail,
          phone: this.empPhone,
          departmentName: this.empDept,
          positionTitle: this.empPos,
          workLocation: this.empLoc,
          joinedDate: this.empJoined,
          employmentStatus: this.empStatus,
          leaveAnnualBalance: Number(this.empAnnual),
          leaveSickBalance: Number(this.empSick),
          leavePersonalBalance: Number(this.empPersonal),
          welfareMedicalLimit: Number(this.empMedicalLimit),
        })
      : this.hrmApi.createEmployee({
          employeeCode: this.empCode,
          fullNameTh: this.empNameTh,
          fullNameEn: this.empNameEn,
          email: this.empEmail,
          phone: this.empPhone,
          departmentName: this.empDept,
          positionTitle: this.empPos,
          workLocation: this.empLoc,
          joinedDate: this.empJoined,
        });

    req$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.isSaving.set(false);
        this.empDrawerOpen.set(false);
        this.showToast(id ? (this.isThai() ? 'บันทึกการแก้ไขพนักงานแล้ว' : 'Employee updated') : (this.isThai() ? 'เพิ่มพนักงานแล้ว' : 'Employee created'));
        this.loadAll();
      },
      error: (err) => {
        this.isSaving.set(false);
        this.errorMessage.set(err?.error?.detail ?? 'Save employee failed');
      },
    });
  }

  // --- Position CRUD ---
  protected openCreatePos(): void {
    this.editingPosId.set(null);
    this.posCode = '';
    this.posGrade = 'L3';
    this.posTitleTh = '';
    this.posTitleEn = '';
    this.posDept = 'Engineering';
    this.posBudget = 2;
    this.posFilled = 0;
    this.posMin = 40000;
    this.posMax = 70000;
    this.posActive = true;
    this.posDrawerOpen.set(true);
  }

  protected openEditPos(p: HrmPositionDto): void {
    this.editingPosId.set(p.id);
    this.posCode = p.positionCode;
    this.posGrade = p.gradeLevel;
    this.posTitleTh = p.titleTh;
    this.posTitleEn = p.titleEn;
    this.posDept = p.departmentName;
    this.posBudget = p.budgetedHeadcount;
    this.posFilled = p.filledHeadcount;
    this.posMin = p.salaryMin;
    this.posMax = p.salaryMax;
    this.posActive = p.isActive;
    this.posDrawerOpen.set(true);
  }

  protected savePosition(): void {
    this.isSaving.set(true);
    const id = this.editingPosId();
    const req$ = id
      ? this.hrmApi.updatePosition(id, {
          departmentName: this.posDept,
          titleTh: this.posTitleTh,
          titleEn: this.posTitleEn,
          gradeLevel: this.posGrade,
          budgetedHeadcount: Number(this.posBudget),
          filledHeadcount: Number(this.posFilled),
          salaryMin: Number(this.posMin),
          salaryMax: Number(this.posMax),
          isActive: this.posActive,
        })
      : this.hrmApi.createPosition({
          positionCode: this.posCode,
          gradeLevel: this.posGrade,
          titleTh: this.posTitleTh,
          titleEn: this.posTitleEn,
          departmentName: this.posDept,
          budgetedHeadcount: Number(this.posBudget),
          filledHeadcount: Number(this.posFilled),
          salaryMin: Number(this.posMin),
          salaryMax: Number(this.posMax),
        });

    req$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.isSaving.set(false);
        this.posDrawerOpen.set(false);
        this.showToast(id ? (this.isThai() ? 'อัปเดตตำแหน่งแล้ว' : 'Position updated') : (this.isThai() ? 'เพิ่มตำแหน่งแล้ว' : 'Position created'));
        this.loadAll();
      },
      error: (err) => {
        this.isSaving.set(false);
        this.errorMessage.set(err?.error?.detail ?? 'Save position failed');
      },
    });
  }

  // --- Contingent CRUD ---
  protected openCreateCon(): void {
    this.editingConId.set(null);
    this.conCode = '';
    this.conType = 'OUTSOURCE';
    this.conName = '';
    this.conAgency = '';
    this.conDept = 'Engineering';
    this.conRate = 2500;
    this.conStart = new Date().toISOString().slice(0, 10);
    this.conStatus = 'ACTIVE';
    this.conDrawerOpen.set(true);
  }

  protected openEditCon(c: HrmContingentWorkerDto): void {
    this.editingConId.set(c.id);
    this.conCode = c.workerCode;
    this.conType = c.contractType;
    this.conName = c.fullName;
    this.conAgency = c.agencyName;
    this.conDept = c.departmentName;
    this.conRate = c.dailyRate;
    this.conStart = c.startDate;
    this.conStatus = c.status;
    this.conDrawerOpen.set(true);
  }

  protected saveContingent(): void {
    this.isSaving.set(true);
    const id = this.editingConId();
    const req$ = id
      ? this.hrmApi.updateContingent(id, {
          fullName: this.conName,
          agencyName: this.conAgency,
          contractType: this.conType,
          departmentName: this.conDept,
          dailyRate: Number(this.conRate),
          startDate: this.conStart,
          endDate: null,
          status: this.conStatus,
        })
      : this.hrmApi.createContingent({
          workerCode: this.conCode,
          contractType: this.conType,
          fullName: this.conName,
          agencyName: this.conAgency,
          departmentName: this.conDept,
          dailyRate: Number(this.conRate),
          startDate: this.conStart,
          endDate: null,
        });

    req$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.isSaving.set(false);
        this.conDrawerOpen.set(false);
        this.showToast(id ? (this.isThai() ? 'อัปเดตสัญญาจ้างแล้ว' : 'Worker updated') : (this.isThai() ? 'เพิ่มสัญญาจ้างแล้ว' : 'Worker created'));
        this.loadAll();
      },
      error: (err) => {
        this.isSaving.set(false);
        this.errorMessage.set(err?.error?.detail ?? 'Save worker failed');
      },
    });
  }

  // --- M3 Type-to-Confirm Delete ---
  protected promptDelete(target: PendingDelete): void {
    this.deleteConfirmInput = '';
    this.pendingDelete.set(target);
  }

  protected confirmDelete(): void {
    const target = this.pendingDelete();
    if (!target || this.deleteConfirmInput.trim().toUpperCase() !== target.code.toUpperCase()) return;

    this.isSaving.set(true);
    const req$ =
      target.kind === 'employee'
        ? this.hrmApi.deleteEmployee(target.id)
        : target.kind === 'position'
          ? this.hrmApi.deletePosition(target.id)
          : this.hrmApi.deleteContingent(target.id);

    req$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.isSaving.set(false);
        this.pendingDelete.set(null);
        this.showToast(this.isThai() ? 'ลบรายการเรียบร้อยแล้ว' : 'Record archived');
        this.loadAll();
      },
      error: (err) => {
        this.isSaving.set(false);
        this.errorMessage.set(err?.error?.detail ?? 'Delete failed');
      },
    });
  }

  protected exportCurrentCsv(): void {
    const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const tab = this.activeTab();
    let lines: string[] = [];
    if (tab === 'employees') {
      lines = [
        ['Code', 'NameTH', 'NameEN', 'Email', 'Department', 'Position', 'Status', 'JoinedDate'].join(','),
        ...this.filteredEmployees().map((e) =>
          [e.employeeCode, e.fullNameTh, e.fullNameEn, e.email, e.departmentName, e.positionTitle, e.employmentStatus, e.joinedDate].map(esc).join(','),
        ),
      ];
    } else if (tab === 'positions' || tab === 'headcount') {
      lines = [
        ['Code', 'TitleTH', 'TitleEN', 'Department', 'Grade', 'Filled', 'Budget', 'SalaryMin', 'SalaryMax'].join(','),
        ...this.positions().map((p) =>
          [p.positionCode, p.titleTh, p.titleEn, p.departmentName, p.gradeLevel, p.filledHeadcount, p.budgetedHeadcount, p.salaryMin, p.salaryMax].map(esc).join(','),
        ),
      ];
    } else {
      lines = [
        ['Code', 'Name', 'Agency', 'Type', 'Department', 'DailyRate', 'Status'].join(','),
        ...this.contingent().map((c) =>
          [c.workerCode, c.fullName, c.agencyName, c.contractType, c.departmentName, c.dailyRate, c.status].map(esc).join(','),
        ),
      ];
    }
    const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `stratarise-hrm-${tab}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    this.showToast(this.isThai() ? 'ส่งออกไฟล์ CSV แล้ว' : 'CSV exported');
  }

  private syncUrl(): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: {
        tab: this.activeTab(),
        page: this.page() > 1 ? this.page() : null,
        search: this.searchTerm().trim() || null,
        dept: this.deptFilter() !== 'ALL' ? this.deptFilter() : null,
        status: this.statusFilter() !== 'ALL' ? this.statusFilter() : null,
      },
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }

  protected readonly empViewMode = signal<'table' | 'cards'>('cards');

  protected empStatusLabel(status: string): string {
    if (!this.isThai()) return status;
    switch (status) {
      case 'ACTIVE': return 'ปฏิบัติงาน';
      case 'PROBATION': return 'ทดลองงาน';
      case 'ON_LEAVE': return 'ลาพัก';
      case 'RESIGNED': return 'ลาออก';
      default: return status;
    }
  }

  private showToast(msg: string): void {
    this.toast.set(msg);
    setTimeout(() => {
      if (this.toast() === msg) this.toast.set(null);
    }, 2600);
  }
}
