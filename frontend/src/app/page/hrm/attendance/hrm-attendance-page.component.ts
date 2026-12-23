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
import { ComboOption, SelectDropdownComponent } from '../../../component/select-dropdown/select-dropdown.component';
import { StatusIndicatorComponent } from '../../../component/status-indicator/status-indicator.component';
import {
  UnderlineTabItem,
  UnderlineTabsComponent,
} from '../../../component/underline-tabs/underline-tabs.component';
import { LanguageService } from '../../../core/i18n/language.service';
import { formatDateShort, statusToneOf } from '../../../core/utils/core-format';
import {
  HrmAttendanceExceptionDto,
  HrmOvertimeSummaryDto,
  HrmShiftAssignmentDto,
} from '../../../types/hrm/hrm.types';

type AttendanceTab = 'roster' | 'exceptions' | 'overtime';
type RosterViewMode = 'matrix' | 'table';

interface RosterMatrixRow {
  employeeName: string;
  departmentName: string;
  cells: Record<string, HrmShiftAssignmentDto | undefined>;
}

@Component({
  selector: 'app-hrm-attendance-page',
  imports: [
    FormsModule,
    UnderlineTabsComponent,
    StatusIndicatorComponent,
    SelectDropdownComponent,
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
            {{ isThai() ? 'เวลาทำงานและตารางกะ (Roster Matrix)' : 'Time & Roster Matrix' }}
          </h1>
          <p class="sr-page-subtitle">
            {{
              isThai()
                ? 'จัดตารางกะงานแบบ Matrix และตาราง แก้ไข ลบ ตรวจสอบเวลาเข้า-ออกผิดปกติ และรายการขอทำงานล่วงเวลา (OT)'
                : 'Manage shift schedules in matrix or table view, attendance exceptions, and overtime requests'
            }}
          </p>
        </div>
        <div class="sr-header-actions">
          <button
            type="button"
            class="sr-btn sr-btn--secondary sr-btn--sm"
            [disabled]="activeTab() === 'roster' ? filteredRoster().length === 0 : activeTab() === 'exceptions' ? filteredExceptions().length === 0 : filteredOvertime().length === 0"
            (click)="exportCsv()"
          >
            {{ isThai() ? 'ส่งออก CSV' : 'Export CSV' }}
          </button>
          <button type="button" class="sr-btn sr-btn--primary sr-btn--sm" (click)="openCreateShift()">
            {{ isThai() ? 'จัดกะงาน' : 'Assign Shift' }}
          </button>
        </div>
      </header>

      <div class="sr-kpi-band">
        <article class="sr-kpi-card">
          <div class="sr-kpi-card__body">
            <span class="sr-kpi-card__label">{{ isThai() ? 'กะงานที่จัดไว้' : 'Scheduled Shifts' }}</span>
            <span class="sr-kpi-card__value">{{ roster().length }}</span>
            <span class="sr-kpi-card__meta">{{ uniqueEmployees().length }} {{ isThai() ? 'คน' : 'employees' }}</span>
          </div>
        </article>
        <article class="sr-kpi-card">
          <div class="sr-kpi-card__body">
            <span class="sr-kpi-card__label">{{ isThai() ? 'บันทึกเวลาเข้า-ออก' : 'Attendance Logs' }}</span>
            <span class="sr-kpi-card__value">{{ exceptions().length }}</span>
            <span class="sr-kpi-card__meta">{{ exceptionLateCount() }} {{ isThai() ? 'ผิดปกติ/สาย' : 'flagged' }}</span>
          </div>
        </article>
        <article class="sr-kpi-card">
          <div class="sr-kpi-card__body">
            <span class="sr-kpi-card__label">{{ isThai() ? 'คำขอ OT ทั้งหมด' : 'OT Requests' }}</span>
            <span class="sr-kpi-card__value">{{ overtime().length }}</span>
            <span class="sr-kpi-card__meta">{{ totalOvertimeHours() }} {{ isThai() ? 'ชม.' : 'hrs' }}</span>
          </div>
        </article>
        <article class="sr-kpi-card">
          <div class="sr-kpi-card__body">
            <span class="sr-kpi-card__label">{{ isThai() ? 'OT รอตรวจสอบ' : 'Pending OT' }}</span>
            <span class="sr-kpi-card__value">{{ pendingOvertimeCount() }}</span>
            <span class="sr-kpi-card__meta">{{ isThai() ? 'รายการ' : 'items' }}</span>
          </div>
        </article>
      </div>

      <app-underline-tabs [tabs]="tabs()" [activeId]="activeTab()" (tabSelect)="selectTab($event)" />

      <div class="sr-table-panel" style="margin-bottom: 12px;">
        <div class="sr-table-toolbar">
          <input
            type="search"
            class="sr-field-input"
            style="min-width: 240px; max-width: 340px;"
            [ngModel]="searchQuery()"
            (ngModelChange)="onSearchChange($event)"
            [placeholder]="searchPlaceholder()"
          />
          <div class="sr-toolbar__right">
            @if (activeTab() === 'roster') {
              <div class="sr-segmented" role="group" [attr.aria-label]="isThai() ? 'สลับมุมมองกะงาน' : 'Roster view'">
                <button
                  type="button"
                  class="sr-segmented__btn"
                  [class.is-active]="viewMode() === 'matrix'"
                  (click)="setViewMode('matrix')"
                >
                  {{ isThai() ? 'Matrix' : 'Matrix' }}
                </button>
                <button
                  type="button"
                  class="sr-segmented__btn"
                  [class.is-active]="viewMode() === 'table'"
                  (click)="setViewMode('table')"
                >
                  {{ isThai() ? 'ตาราง' : 'Table' }}
                </button>
              </div>
            }
            <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="openFilterModal()">
              {{ isThai() ? 'ตัวกรอง' : 'Filters' }}
              @if (activeFilterCount() > 0) {
                ({{ activeFilterCount() }})
              }
            </button>
            @if (activeFilterCount() > 0 || searchQuery()) {
              <button type="button" class="sr-link-btn" (click)="clearAllFilters()">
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
            <div class="sr-skeleton-row"></div>
          </div>
        </div>
      } @else if (errorMessage()) {
        <div class="sr-error-banner" role="alert">
          <app-status-indicator tone="danger" [label]="isThai() ? 'โหลดข้อมูลไม่สำเร็จ' : 'Failed to load attendance'" />
          <p class="sr-error-banner__detail">{{ errorMessage() }}</p>
          <div>
            <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="loadAll()">
              {{ isThai() ? 'ลองใหม่' : 'Retry' }}
            </button>
          </div>
        </div>
      } @else if (activeTab() === 'roster') {
        @if (filteredRoster().length === 0) {
          <div class="sr-table-panel">
            <app-empty-state
              [title]="isThai() ? 'ไม่พบตารางกะงาน' : 'No shifts match your filters'"
              [actionLabel]="isThai() ? 'จัดกะแรก' : 'Assign Shift'"
              (action)="openCreateShift()"
            />
          </div>
        } @else if (viewMode() === 'matrix') {
          <!-- Top Full-Width Timeline Scheduler (Day 08:00–20:00 / Week / Month) -->
          <div class="att-matrix-card">
            <div class="att-matrix-card__head">
              <div>
                <h2 class="att-matrix-card__title">
                  {{
                    matrixScale() === 'day'
                      ? (isThai() ? 'ตารางเวลากะงานรายวัน (08:00 – 20:00)' : 'Daily Shift Timeline (08:00 – 20:00)')
                      : matrixScale() === 'week'
                        ? (isThai() ? 'ตารางกะงานรายสัปดาห์ (7 วัน)' : 'Weekly Shift Roster (7 Days)')
                        : (isThai() ? 'ตารางกะงานรายเดือน' : 'Monthly Shift Roster')
                  }}
                </h2>
                <span class="sr-cell-sub">
                  {{ matrixRows().length }} {{ isThai() ? 'พนักงาน' : 'employees' }} · {{ scaleRangeLabel() }}
                </span>
              </div>
              <div class="att-matrix-controls">
                <div class="att-range-nav">
                  <button type="button" class="att-range-nav__btn" (click)="shiftAnchor(-1)" [attr.aria-label]="isThai() ? 'ก่อนหน้า' : 'Previous'">‹</button>
                  <span class="att-range-nav__label">{{ scaleRangeLabel() }}</span>
                  <button type="button" class="att-range-nav__btn" (click)="shiftAnchor(1)" [attr.aria-label]="isThai() ? 'ถัดไป' : 'Next'">›</button>
                </div>
                <div class="sr-segmented" role="group" [attr.aria-label]="isThai() ? 'สลับช่วงเวลา' : 'Timeline scale'">
                  <button type="button" class="sr-segmented__btn" [class.is-active]="matrixScale() === 'day'" (click)="matrixScale.set('day')">
                    {{ isThai() ? 'วัน' : 'Day' }}
                  </button>
                  <button type="button" class="sr-segmented__btn" [class.is-active]="matrixScale() === 'week'" (click)="matrixScale.set('week')">
                    {{ isThai() ? '1 สัปดาห์' : '1 Week' }}
                  </button>
                  <button type="button" class="sr-segmented__btn" [class.is-active]="matrixScale() === 'month'" (click)="matrixScale.set('month')">
                    {{ isThai() ? '1 เดือน' : '1 Month' }}
                  </button>
                </div>
                <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="setViewMode('table')">
                  {{ isThai() ? 'ดูแบบตาราง' : 'Table' }}
                </button>
              </div>
            </div>

            @if (matrixScale() === 'day') {
              <div class="sr-table-scroll">
                <div class="att-day-grid">
                  <div class="att-day-header">
                    <div class="att-day-header__emp">{{ isThai() ? 'พนักงาน' : 'Employees' }}</div>
                    @for (h of timelineHours; track h) {
                      <div class="att-day-header__hour">{{ formatHour(h) }}</div>
                    }
                  </div>
                  @for (row of matrixRows(); track row.employeeName) {
                    <div class="att-day-row">
                      <div class="att-day-row__emp">
                        <div class="sr-emp-cell" style="min-width: 0;">
                          <span class="sr-emp-avatar">{{ initialsOf(row.employeeName) }}</span>
                          <div style="min-width: 0;">
                            <div class="sr-cell-strong">{{ row.employeeName }}</div>
                            <div class="sr-cell-sub">{{ row.departmentName }}</div>
                          </div>
                        </div>
                      </div>
                      <div class="att-day-track">
                        @for (h of timelineHours; track h) {
                          <div class="att-day-gridline"></div>
                        }
                        @if (row.cells[matrixAnchorDate()]; as shift) {
                          <button
                            type="button"
                            class="att-day-bar"
                            [style.left.%]="shiftLeftPercent(shift.startTime)"
                            [style.width.%]="shiftWidthPercent(shift.startTime, shift.endTime)"
                            (click)="openDetailShift(shift)"
                            [title]="shift.shiftCode + ' · ' + shift.shiftName + ' (' + shift.startTime + '–' + shift.endTime + ')'"
                          >
                            <app-status-indicator [tone]="toneOf(shift.status)" [label]="shift.shiftCode" />
                            <span class="att-day-bar__time">{{ shift.startTime }}–{{ shift.endTime }}</span>
                          </button>
                        } @else {
                          <div class="att-day-empty">
                            <button
                              type="button"
                              class="sr-link-btn"
                              (click)="openQuickAssign(row.employeeName, row.departmentName, matrixAnchorDate())"
                            >
                              + {{ isThai() ? 'จัดกะวันนี้' : 'Assign shift' }}
                            </button>
                          </div>
                        }
                      </div>
                    </div>
                  }
                </div>
              </div>
            } @else {
              <div class="sr-table-scroll">
                <table class="att-matrix-table">
                  <thead>
                    <tr>
                      <th class="is-emp-col is-sticky">{{ isThai() ? 'พนักงาน' : 'Employees' }}</th>
                      @for (d of scaleDates(); track d) {
                        <th
                          [class.is-weekend]="isWeekendDate(d)"
                          [class.is-today]="isTodayDate(d)"
                          [class.att-month-cell]="matrixScale() === 'month'"
                        >
                          {{ matrixScale() === 'month' ? dayOfMonthLabel(d) : fmtDate(d) }}
                        </th>
                      }
                    </tr>
                  </thead>
                  <tbody>
                    @for (row of matrixRows(); track row.employeeName) {
                      <tr>
                        <td class="is-emp-col is-sticky">
                          <div class="sr-emp-cell" style="min-width: 0;">
                            <span class="sr-emp-avatar">{{ initialsOf(row.employeeName) }}</span>
                            <div style="min-width: 0;">
                              <div class="sr-cell-strong">{{ row.employeeName }}</div>
                              <div class="sr-cell-sub">{{ row.departmentName }}</div>
                            </div>
                          </div>
                        </td>
                        @for (d of scaleDates(); track d) {
                          <td
                            [class.is-weekend]="isWeekendDate(d)"
                            [class.is-today]="isTodayDate(d)"
                            [class.att-month-cell]="matrixScale() === 'month'"
                          >
                            @if (row.cells[d]; as shift) {
                              <button
                                type="button"
                                class="att-shift-slot"
                                [class.att-shift-slot--compact]="matrixScale() === 'month'"
                                (click)="openDetailShift(shift)"
                                [title]="shift.shiftName + ' ' + shift.startTime + '-' + shift.endTime"
                              >
                                <app-status-indicator [tone]="toneOf(shift.status)" [label]="shift.shiftCode" />
                                @if (matrixScale() === 'week') {
                                  <span class="att-shift-slot__time">{{ shift.startTime }}–{{ shift.endTime }}</span>
                                }
                              </button>
                            } @else {
                              <button
                                type="button"
                                class="att-add-slot"
                                (click)="openQuickAssign(row.employeeName, row.departmentName, d)"
                                [title]="isThai() ? 'จัดกะวันนี้' : 'Assign shift'"
                              >
                                +
                              </button>
                            }
                          </td>
                        }
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            }
          </div>

          <!-- Lower 3-Column Summary Band (Outcrowd Layout, Real Backend Data, Zero Badges/Orbs) -->
          <div class="att-lower-grid">
            <section class="att-summary-card">
              <div class="att-summary-card__head">
                <h3 class="att-summary-card__title">{{ isThai() ? 'คำขอ OT ล่าสุด' : 'Recent Overtime' }}</h3>
                <button type="button" class="sr-link-btn" (click)="selectTab('overtime')">
                  {{ isThai() ? 'ดูทั้งหมด' : 'View all' }}
                </button>
              </div>
              @if (overtime().length === 0) {
                <span class="sr-cell-sub">{{ isThai() ? 'ไม่มีคำขอ OT ในขณะนี้' : 'No overtime requests' }}</span>
              } @else {
                <div class="att-event-list">
                  @for (o of overtime().slice(0, 3); track o.id) {
                    <div class="att-event-item">
                      <div class="att-event-item__top">
                        <strong style="font-size: 0.8125rem;">{{ o.employeeName }}</strong>
                        <app-status-indicator [tone]="toneOf(o.status)" [label]="statusLabel(o.status)" />
                      </div>
                      <span class="sr-cell-sub tabular-nums">{{ fmtDate(o.workDate) }} · {{ o.startTime }}–{{ o.endTime }} ({{ o.hours }} {{ isThai() ? 'ชม.' : 'hrs' }})</span>
                    </div>
                  }
                </div>
              }
            </section>

            <section class="att-summary-card">
              <div class="att-summary-card__head">
                <h3 class="att-summary-card__title">{{ isThai() ? 'ลงเวลาล่าสุด' : 'Recent Check-ins' }}</h3>
                <button type="button" class="sr-link-btn" (click)="selectTab('exceptions')">
                  {{ isThai() ? 'ดูทั้งหมด' : 'View all' }}
                </button>
              </div>
              @if (exceptions().length === 0) {
                <span class="sr-cell-sub">{{ isThai() ? 'ยังไม่มีบันทึกเวลาเข้า-ออก' : 'No attendance logs yet' }}</span>
              } @else {
                <div class="att-mini-grid">
                  @for (a of exceptions().slice(0, 4); track a.id) {
                    <div class="att-mini-card">
                      <span class="sr-emp-avatar">{{ initialsOf(a.employeeName) }}</span>
                      <div class="sr-cell-strong" style="font-size: 0.78rem;">{{ a.employeeName }}</div>
                      <span class="sr-cell-sub">{{ modeLabel(a.workMode) }}</span>
                      <app-status-indicator [tone]="toneOf(a.status)" [label]="statusLabel(a.status)" />
                    </div>
                  }
                </div>
              }
            </section>

            <section class="att-summary-card">
              <div class="att-quick-card">
                <div>
                  <h3 class="att-summary-card__title">{{ isThai() ? 'สรุปเร็ววันนี้' : 'Quick Actions' }}</h3>
                  <p class="sr-page-subtitle" style="margin-top: 6px;">
                    {{
                      isThai()
                        ? 'มีกะงานที่จัดไว้ ' + roster().length + ' รายการ, เวลาผิดปกติ/สาย ' + exceptionLateCount() + ' รายการ และ OT รอตรวจ ' + pendingOvertimeCount() + ' รายการ'
                        : roster().length + ' scheduled shifts, ' + exceptionLateCount() + ' flagged logs, and ' + pendingOvertimeCount() + ' pending OT requests.'
                    }}
                  </p>
                </div>
                <div class="att-quick-actions">
                  <button type="button" class="sr-btn sr-btn--primary sr-btn--sm" (click)="openCreateShift()">
                    {{ isThai() ? 'จัดกะงาน' : 'Assign Shift' }}
                  </button>
                  <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="selectTab('exceptions')">
                    {{ isThai() ? 'ตรวจเวลาเข้า-ออก' : 'Logs' }}
                  </button>
                  <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="selectTab('overtime')">
                    {{ isThai() ? 'ตรวจคำขอ OT' : 'Overtime' }}
                  </button>
                </div>
              </div>
            </section>
          </div>
        } @else {
          <div class="sr-table-panel">
            <div class="sr-table-scroll">
              <table class="sr-table">
                <thead>
                  <tr>
                    <th class="col-date">
                      <button type="button" class="sr-th-sort" (click)="toggleSort('workDate')">
                        {{ isThai() ? 'วันที่' : 'Work Date' }} {{ sortArrow('workDate') }}
                      </button>
                    </th>
                    <th>
                      <button type="button" class="sr-th-sort" (click)="toggleSort('employeeName')">
                        {{ isThai() ? 'พนักงาน' : 'Employee' }} {{ sortArrow('employeeName') }}
                      </button>
                    </th>
                    <th>{{ isThai() ? 'แผนก' : 'Department' }}</th>
                    <th>{{ isThai() ? 'กะงาน' : 'Shift' }}</th>
                    <th class="col-numeric">{{ isThai() ? 'เวลา' : 'Hours' }}</th>
                    <th class="col-status">{{ isThai() ? 'สถานะ' : 'Status' }}</th>
                    <th class="col-actions">{{ isThai() ? 'จัดการ' : 'Actions' }}</th>
                  </tr>
                </thead>
                <tbody>
                  @for (s of pagedRoster(); track s.id) {
                    <tr>
                      <td class="col-date">{{ fmtDate(s.workDate) }}</td>
                      <td class="sr-cell-strong">
                        <button type="button" class="sr-link-btn" style="padding: 0;" (click)="openDetailShift(s)">
                          {{ s.employeeName }}
                        </button>
                      </td>
                      <td style="white-space: nowrap;">{{ s.departmentName }}</td>
                      <td style="white-space: nowrap;"><span class="sr-mono-id">{{ s.shiftCode }}</span> · {{ s.shiftName }}</td>
                      <td class="col-numeric">{{ s.startTime }} – {{ s.endTime }}</td>
                      <td class="col-status"><app-status-indicator [tone]="toneOf(s.status)" [label]="statusLabel(s.status)" /></td>
                      <td class="col-actions">
                        <div class="sr-row-actions">
                          <button type="button" class="sr-link-btn" (click)="openEditShift(s)">
                            {{ isThai() ? 'แก้ไข' : 'Edit' }}
                          </button>
                          <button type="button" class="sr-link-btn sr-link-btn--danger" (click)="promptDeleteShift(s)">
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
                {{ isThai() ? 'หน้า' : 'Page' }} {{ page() }} / {{ totalPages() }} · {{ filteredRoster().length }} {{ isThai() ? 'รายการ' : 'items' }}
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
          </div>
        }
      } @else if (activeTab() === 'exceptions') {
        <div class="sr-table-panel">
          @if (filteredExceptions().length === 0) {
            <app-empty-state [title]="isThai() ? 'ไม่พบบันทึกเวลาเข้า-ออก' : 'No attendance records found'" />
          } @else {
            <div class="sr-table-scroll">
              <table class="sr-table">
                <thead>
                  <tr>
                    <th class="col-date">{{ isThai() ? 'วันที่' : 'Date' }}</th>
                    <th>{{ isThai() ? 'พนักงาน' : 'Employee' }}</th>
                    <th>{{ isThai() ? 'แผนก' : 'Department' }}</th>
                    <th>{{ isThai() ? 'รูปแบบ' : 'Mode' }}</th>
                    <th class="col-numeric">{{ isThai() ? 'ชั่วโมงรวม' : 'Hours' }}</th>
                    <th>{{ isThai() ? 'หมายเหตุ' : 'Note' }}</th>
                    <th class="col-status">{{ isThai() ? 'สถานะ' : 'Status' }}</th>
                  </tr>
                </thead>
                <tbody>
                  @for (a of pagedExceptions(); track a.id) {
                    <tr>
                      <td class="col-date">{{ fmtDate(a.workDate) }}</td>
                      <td class="sr-cell-strong" style="white-space: nowrap;">{{ a.employeeName }}</td>
                      <td style="white-space: nowrap;">{{ a.departmentName }}</td>
                      <td style="white-space: nowrap;">{{ modeLabel(a.workMode) }}</td>
                      <td class="col-numeric">{{ a.totalHours ?? '—' }}</td>
                      <td class="sr-cell-wrap">{{ a.note || '—' }}</td>
                      <td class="col-status"><app-status-indicator [tone]="toneOf(a.status)" [label]="statusLabel(a.status)" /></td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
            <div class="sr-pagination">
              <span class="sr-pagination__info">
                {{ isThai() ? 'หน้า' : 'Page' }} {{ page() }} / {{ totalPages() }} · {{ filteredExceptions().length }} {{ isThai() ? 'รายการ' : 'items' }}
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
          @if (filteredOvertime().length === 0) {
            <app-empty-state [title]="isThai() ? 'ไม่มีคำขอทำงานล่วงเวลา (OT)' : 'No overtime requests found'" />
          } @else {
            <div class="sr-table-scroll">
              <table class="sr-table">
                <thead>
                  <tr>
                    <th class="col-code">{{ isThai() ? 'รหัสคำขอ' : 'Ref' }}</th>
                    <th class="col-date">{{ isThai() ? 'วันที่' : 'Date' }}</th>
                    <th>{{ isThai() ? 'พนักงาน' : 'Employee' }}</th>
                    <th class="col-date">{{ isThai() ? 'ช่วงเวลา' : 'Window' }}</th>
                    <th class="col-numeric">{{ isThai() ? 'ชั่วโมง' : 'Hours' }}</th>
                    <th>{{ isThai() ? 'เหตุผล' : 'Reason' }}</th>
                    <th class="col-status">{{ isThai() ? 'สถานะ' : 'Status' }}</th>
                    <th class="col-actions">{{ isThai() ? 'จัดการ' : 'Actions' }}</th>
                  </tr>
                </thead>
                <tbody>
                  @for (o of pagedOvertime(); track o.id) {
                    <tr>
                      <td class="col-code"><span class="sr-mono-id">{{ o.referenceCode }}</span></td>
                      <td class="col-date">{{ fmtDate(o.workDate) }}</td>
                      <td class="sr-cell-strong" style="white-space: nowrap;">{{ o.employeeName }}</td>
                      <td class="col-date">{{ o.startTime }} – {{ o.endTime }}</td>
                      <td class="col-numeric">{{ o.hours }}</td>
                      <td class="sr-cell-wrap" style="min-width: 180px;">{{ o.reason }}</td>
                      <td class="col-status"><app-status-indicator [tone]="toneOf(o.status)" [label]="statusLabel(o.status)" /></td>
                      <td class="col-actions">
                        @if (o.status === 'PENDING') {
                          <div class="sr-row-actions">
                            <button type="button" class="sr-link-btn" (click)="reviewOt(o.id, true)">
                              {{ isThai() ? 'อนุมัติ' : 'Approve' }}
                            </button>
                            <button type="button" class="sr-link-btn sr-link-btn--danger" (click)="reviewOt(o.id, false)">
                              {{ isThai() ? 'ปฏิเสธ' : 'Reject' }}
                            </button>
                          </div>
                        } @else {
                          <span class="sr-cell-sub">—</span>
                        }
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
            <div class="sr-pagination">
              <span class="sr-pagination__info">
                {{ isThai() ? 'หน้า' : 'Page' }} {{ page() }} / {{ totalPages() }} · {{ filteredOvertime().length }} {{ isThai() ? 'รายการ' : 'items' }}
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

      <!-- Create / Edit Shift Drawer -->
      <app-slide-over-drawer
        [open]="drawerOpen()"
        [title]="editingShift() ? (isThai() ? 'แก้ไขตารางกะงาน' : 'Edit Shift Assignment') : (isThai() ? 'จัดตารางกะงานใหม่' : 'Assign Shift')"
        (close)="closeDrawer()"
      >
        <form class="sr-form-stack" (ngSubmit)="saveShift()">
          <div class="sr-field">
            <label class="sr-field-label">{{ isThai() ? 'ชื่อพนักงาน' : 'Employee Name' }}</label>
            <input class="sr-field-input" [(ngModel)]="form.employeeName" name="employeeName" required />
          </div>
          <div class="sr-form-grid-2">
            <div class="sr-field">
              <label class="sr-field-label">{{ isThai() ? 'แผนก' : 'Department' }}</label>
              <input class="sr-field-input" [(ngModel)]="form.departmentName" name="departmentName" required />
            </div>
            <div class="sr-field">
              <label class="sr-field-label">{{ isThai() ? 'วันที่ทำงาน' : 'Work Date' }}</label>
              <input class="sr-field-input" type="date" [(ngModel)]="form.workDate" name="workDate" required />
            </div>
          </div>
          <div class="sr-form-grid-2">
            <div class="sr-field">
              <label class="sr-field-label">{{ isThai() ? 'รหัสกะ' : 'Shift Code' }}</label>
              <input class="sr-field-input" [(ngModel)]="form.shiftCode" name="shiftCode" required placeholder="D1" />
            </div>
            <div class="sr-field">
              <label class="sr-field-label">{{ isThai() ? 'ชื่อกะ' : 'Shift Name' }}</label>
              <input class="sr-field-input" [(ngModel)]="form.shiftName" name="shiftName" required placeholder="Day Shift" />
            </div>
          </div>
          <div class="sr-form-grid-2">
            <div class="sr-field">
              <label class="sr-field-label">{{ isThai() ? 'เริ่มเวลา' : 'Start Time' }}</label>
              <input class="sr-field-input" type="time" [(ngModel)]="form.startTime" name="startTime" required />
            </div>
            <div class="sr-field">
              <label class="sr-field-label">{{ isThai() ? 'เลิกเวลา' : 'End Time' }}</label>
              <input class="sr-field-input" type="time" [(ngModel)]="form.endTime" name="endTime" required />
            </div>
          </div>
          @if (editingShift()) {
            <div class="sr-field">
              <label class="sr-field-label">{{ isThai() ? 'สถานะ' : 'Status' }}</label>
              <app-select-dropdown
                [options]="formStatusOptions"
                [value]="form.status"
                (valueChange)="form.status = $event"
                ariaLabel="Status"
              />
            </div>
          }
          <div class="sr-form-actions">
            <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="closeDrawer()">
              {{ isThai() ? 'ยกเลิก' : 'Cancel' }}
            </button>
            <button type="submit" class="sr-btn sr-btn--primary sr-btn--sm" [disabled]="saving()">
              {{ saving() ? (isThai() ? 'กำลังบันทึก...' : 'Saving...') : (isThai() ? 'บันทึกกะงาน' : 'Save Shift') }}
            </button>
          </div>
        </form>
      </app-slide-over-drawer>

      <!-- Detail Drawer -->
      <app-slide-over-drawer
        [open]="detailShift() !== null"
        [title]="isThai() ? 'รายละเอียดกะงาน' : 'Shift Assignment Detail'"
        (close)="detailShift.set(null)"
      >
        @if (detailShift(); as s) {
          <div class="sr-form-stack">
            <div class="sr-detail-grid">
              <div><span class="sr-detail-label">{{ isThai() ? 'พนักงาน' : 'Employee' }}</span><div class="sr-detail-val">{{ s.employeeName }}</div></div>
              <div><span class="sr-detail-label">{{ isThai() ? 'แผนก' : 'Department' }}</span><div class="sr-detail-val">{{ s.departmentName }}</div></div>
              <div><span class="sr-detail-label">{{ isThai() ? 'วันที่' : 'Work Date' }}</span><div class="sr-detail-val">{{ fmtDate(s.workDate) }}</div></div>
              <div><span class="sr-detail-label">{{ isThai() ? 'รหัสกะ' : 'Shift Code' }}</span><div class="sr-detail-val sr-mono-id">{{ s.shiftCode }}</div></div>
              <div><span class="sr-detail-label">{{ isThai() ? 'ชื่อกะ' : 'Shift Name' }}</span><div class="sr-detail-val">{{ s.shiftName }}</div></div>
              <div><span class="sr-detail-label">{{ isThai() ? 'ช่วงเวลา' : 'Hours' }}</span><div class="sr-detail-val">{{ s.startTime }} – {{ s.endTime }}</div></div>
              <div><span class="sr-detail-label">{{ isThai() ? 'สถานะ' : 'Status' }}</span><app-status-indicator [tone]="toneOf(s.status)" [label]="s.status" /></div>
            </div>
            <div class="sr-form-actions">
              <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="openEditShift(s); detailShift.set(null)">
                {{ isThai() ? 'แก้ไข' : 'Edit' }}
              </button>
              <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm sr-link-btn--danger" (click)="promptDeleteShift(s); detailShift.set(null)">
                {{ isThai() ? 'ลบกะงาน' : 'Delete' }}
              </button>
            </div>
          </div>
        }
      </app-slide-over-drawer>

      <!-- Filter Modal -->
      <app-modal-dialog
        [open]="filterModalOpen()"
        [title]="isThai() ? 'กรองข้อมูลเวลาทำงาน' : 'Filter Attendance'"
        (close)="filterModalOpen.set(false)"
      >
        <div class="sr-form-stack">
          <div class="sr-field">
            <label class="sr-field-label">{{ isThai() ? 'แผนก' : 'Department' }}</label>
            <app-select-dropdown
              [options]="deptFilterOptions()"
              [value]="draftDept"
              (valueChange)="draftDept = $event"
              [ariaLabel]="isThai() ? 'แผนก' : 'Department'"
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

      <!-- M3 Type-to-Confirm Delete Modal -->
      <app-modal-dialog
        [open]="deleteTarget() !== null"
        [title]="isThai() ? 'ยืนยันการลบกะงาน' : 'Confirm Delete Shift'"
        (close)="deleteTarget.set(null)"
      >
        @if (deleteTarget(); as t) {
          <div class="sr-form-stack">
            <p class="sr-page-subtitle">
              {{
                isThai()
                  ? 'พิมพ์รหัสกะ "' + t.shiftCode + '" เพื่อยืนยันการลบกะของ ' + t.employeeName
                  : 'Type "' + t.shiftCode + '" to confirm deleting shift for ' + t.employeeName
              }}
            </p>
            <input class="sr-field-input" [(ngModel)]="deleteConfirmText" [placeholder]="t.shiftCode" />
            <div class="sr-form-actions">
              <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="deleteTarget.set(null)">
                {{ isThai() ? 'ยกเลิก' : 'Cancel' }}
              </button>
              <button
                type="button"
                class="sr-btn sr-btn--primary sr-btn--sm"
                [disabled]="deleteConfirmText.trim().toUpperCase() !== t.shiftCode || saving()"
                (click)="confirmDeleteShift()"
              >
                {{ isThai() ? 'ยืนยันลบ' : 'Delete Shift' }}
              </button>
            </div>
          </div>
        }
      </app-modal-dialog>
    </section>
  `,
})
export class HrmAttendancePageComponent implements OnInit {
  private readonly hrmApi = inject(HrmApi);
  private readonly language = inject(LanguageService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly isThai = computed(() => this.language.language() === 'th');

  protected readonly formStatusOptions: ComboOption[] = [
    { value: 'SCHEDULED', label: 'SCHEDULED' },
    { value: 'CONFIRMED', label: 'CONFIRMED' },
    { value: 'SWAPPED', label: 'SWAPPED' },
    { value: 'ABSENT', label: 'ABSENT' },
  ];

  protected readonly deptFilterOptions = computed<ComboOption[]>(() => [
    { value: 'ALL', label: this.isThai() ? 'ทุกแผนก' : 'All Departments' },
    ...this.departments().map((d) => ({ value: d, label: d })),
  ]);

  protected readonly statusFilterOptions = computed<ComboOption[]>(() => [
    { value: 'ALL', label: this.isThai() ? 'ทุกสถานะ' : 'All Statuses' },
    { value: 'SCHEDULED', label: 'SCHEDULED' },
    { value: 'CONFIRMED', label: 'CONFIRMED' },
    { value: 'PRESENT', label: 'PRESENT' },
    { value: 'LATE', label: 'LATE' },
    { value: 'PENDING', label: 'PENDING' },
    { value: 'APPROVED', label: 'APPROVED' },
    { value: 'SWAPPED', label: 'SWAPPED' },
    { value: 'ABSENT', label: 'ABSENT' },
  ]);
  protected readonly activeTab = signal<AttendanceTab>('roster');
  protected readonly viewMode = signal<RosterViewMode>('matrix');
  protected readonly loading = signal(false);
  protected readonly saving = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly toastMessage = signal<string | null>(null);

  protected readonly roster = signal<HrmShiftAssignmentDto[]>([]);
  protected readonly exceptions = signal<HrmAttendanceExceptionDto[]>([]);
  protected readonly overtime = signal<HrmOvertimeSummaryDto[]>([]);

  protected readonly searchQuery = signal('');
  protected readonly filterDept = signal('ALL');
  protected readonly filterStatus = signal('ALL');
  protected readonly sortField = signal<'workDate' | 'employeeName'>('workDate');
  protected readonly sortDir = signal<'asc' | 'desc'>('desc');
  protected readonly page = signal(1);
  protected readonly pageSize = 10;

  protected readonly drawerOpen = signal(false);
  protected readonly editingShift = signal<HrmShiftAssignmentDto | null>(null);
  protected readonly detailShift = signal<HrmShiftAssignmentDto | null>(null);
  protected readonly filterModalOpen = signal(false);
  protected readonly deleteTarget = signal<HrmShiftAssignmentDto | null>(null);
  protected deleteConfirmText = '';
  protected draftDept = 'ALL';
  protected draftStatus = 'ALL';

  protected form = {
    employeeName: '',
    departmentName: 'Operations',
    workDate: new Date().toISOString().slice(0, 10),
    shiftCode: 'D1',
    shiftName: 'Day Shift',
    startTime: '09:00',
    endTime: '18:00',
    status: 'SCHEDULED',
  };

  protected readonly tabs = computed<UnderlineTabItem[]>(() => [
    { id: 'roster', label: this.isThai() ? 'ตารางกะงาน' : 'Shift Roster', count: this.roster().length },
    { id: 'exceptions', label: this.isThai() ? 'บันทึกเวลาเข้า-ออก' : 'Attendance Logs', count: this.exceptions().length },
    { id: 'overtime', label: this.isThai() ? 'ขอทำงานล่วงเวลา (OT)' : 'Overtime', count: this.overtime().length },
  ]);

  protected readonly departments = computed(() => {
    const set = new Set<string>();
    this.roster().forEach((r) => set.add(r.departmentName));
    this.exceptions().forEach((e) => set.add(e.departmentName));
    return Array.from(set).sort();
  });

  protected readonly uniqueEmployees = computed(() => {
    return Array.from(new Set(this.roster().map((r) => r.employeeName)));
  });

  protected readonly exceptionLateCount = computed(
    () => this.exceptions().filter((e) => e.status === 'LATE' || e.status === 'ABSENT').length,
  );

  protected readonly totalOvertimeHours = computed(() =>
    Math.round(this.overtime().reduce((sum, o) => sum + o.hours, 0) * 10) / 10,
  );

  protected readonly pendingOvertimeCount = computed(
    () => this.overtime().filter((o) => o.status === 'PENDING').length,
  );

  protected readonly activeFilterCount = computed(() => {
    let count = 0;
    if (this.filterDept() !== 'ALL') count++;
    if (this.filterStatus() !== 'ALL') count++;
    return count;
  });

  protected readonly filteredRoster = computed(() => {
    const q = this.searchQuery().trim().toLowerCase();
    const dept = this.filterDept();
    const status = this.filterStatus();
    const list = this.roster().filter((s) => {
      if (dept !== 'ALL' && s.departmentName !== dept) return false;
      if (status !== 'ALL' && s.status !== status) return false;
      if (!q) return true;
      return (
        s.employeeName.toLowerCase().includes(q) ||
        s.departmentName.toLowerCase().includes(q) ||
        s.shiftCode.toLowerCase().includes(q) ||
        s.shiftName.toLowerCase().includes(q)
      );
    });
    const dir = this.sortDir() === 'asc' ? 1 : -1;
    const field = this.sortField();
    return [...list].sort((a, b) => a[field].localeCompare(b[field]) * dir);
  });

  protected readonly matrixDates = computed(() => {
    const dates = Array.from(new Set(this.filteredRoster().map((s) => s.workDate))).sort();
    return dates.slice(-7);
  });

  protected readonly matrixRows = computed<RosterMatrixRow[]>(() => {
    const map = new Map<string, RosterMatrixRow>();
    for (const s of this.filteredRoster()) {
      let row = map.get(s.employeeName);
      if (!row) {
        row = { employeeName: s.employeeName, departmentName: s.departmentName, cells: {} };
        map.set(s.employeeName, row);
      }
      row.cells[s.workDate] = s;
    }
    return Array.from(map.values()).sort((a, b) => a.employeeName.localeCompare(b.employeeName));
  });

  protected readonly filteredExceptions = computed(() => {
    const q = this.searchQuery().trim().toLowerCase();
    const dept = this.filterDept();
    const status = this.filterStatus();
    return this.exceptions().filter((a) => {
      if (dept !== 'ALL' && a.departmentName !== dept) return false;
      if (status !== 'ALL' && a.status !== status) return false;
      if (!q) return true;
      return (
        a.employeeName.toLowerCase().includes(q) ||
        a.departmentName.toLowerCase().includes(q) ||
        (a.note ?? '').toLowerCase().includes(q)
      );
    });
  });

  protected readonly filteredOvertime = computed(() => {
    const q = this.searchQuery().trim().toLowerCase();
    const status = this.filterStatus();
    return this.overtime().filter((o) => {
      if (status !== 'ALL' && o.status !== status) return false;
      if (!q) return true;
      return (
        o.employeeName.toLowerCase().includes(q) ||
        o.referenceCode.toLowerCase().includes(q) ||
        o.reason.toLowerCase().includes(q)
      );
    });
  });

  protected readonly totalPages = computed(() => {
    const total =
      this.activeTab() === 'roster'
        ? this.filteredRoster().length
        : this.activeTab() === 'exceptions'
          ? this.filteredExceptions().length
          : this.filteredOvertime().length;
    return Math.max(1, Math.ceil(total / this.pageSize));
  });

  protected readonly pagedRoster = computed(() => {
    const start = (this.page() - 1) * this.pageSize;
    return this.filteredRoster().slice(start, start + this.pageSize);
  });

  protected readonly pagedExceptions = computed(() => {
    const start = (this.page() - 1) * this.pageSize;
    return this.filteredExceptions().slice(start, start + this.pageSize);
  });

  protected readonly pagedOvertime = computed(() => {
    const start = (this.page() - 1) * this.pageSize;
    return this.filteredOvertime().slice(start, start + this.pageSize);
  });

  ngOnInit(): void {
    const qp = this.route.snapshot.queryParamMap;
    const t = qp.get('tab');
    if (t === 'roster' || t === 'exceptions' || t === 'overtime') this.activeTab.set(t);
    const v = qp.get('view');
    if (v === 'matrix' || v === 'table') this.viewMode.set(v);
    if (qp.get('search')) this.searchQuery.set(qp.get('search') ?? '');
    if (qp.get('dept')) this.filterDept.set(qp.get('dept') ?? 'ALL');
    if (qp.get('status')) this.filterStatus.set(qp.get('status') ?? 'ALL');
    const p = Number(qp.get('page'));
    if (Number.isFinite(p) && p >= 1) this.page.set(p);
    this.loadAll();
  }

  protected loadAll(): void {
    this.loading.set(true);
    this.errorMessage.set(null);
    forkJoin({
      roster: this.hrmApi.getRoster(),
      exceptions: this.hrmApi.getAttendanceExceptions(),
      overtime: this.hrmApi.getOvertimeRequests(),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          this.roster.set(res.roster);
          this.exceptions.set(res.exceptions);
          this.overtime.set(res.overtime);
          this.loading.set(false);
        },
        error: () => {
          this.errorMessage.set(
            this.isThai() ? 'ไม่สามารถเชื่อมต่อข้อมูลเวลาทำงานได้' : 'Unable to load attendance data.',
          );
          this.loading.set(false);
        },
      });
  }

  protected selectTab(id: string): void {
    this.activeTab.set(id as AttendanceTab);
    this.page.set(1);
    this.syncUrl();
  }

  protected setViewMode(mode: RosterViewMode): void {
    this.viewMode.set(mode);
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

  protected toggleSort(field: 'workDate' | 'employeeName'): void {
    if (this.sortField() === field) {
      this.sortDir.set(this.sortDir() === 'asc' ? 'desc' : 'asc');
    } else {
      this.sortField.set(field);
      this.sortDir.set('asc');
    }
  }

  protected sortArrow(field: 'workDate' | 'employeeName'): string {
    if (this.sortField() !== field) return '';
    return this.sortDir() === 'asc' ? '↑' : '↓';
  }

  protected openFilterModal(): void {
    this.draftDept = this.filterDept();
    this.draftStatus = this.filterStatus();
    this.filterModalOpen.set(true);
  }

  protected resetFilterDraft(): void {
    this.draftDept = 'ALL';
    this.draftStatus = 'ALL';
  }

  protected applyFilters(): void {
    this.filterDept.set(this.draftDept);
    this.filterStatus.set(this.draftStatus);
    this.page.set(1);
    this.filterModalOpen.set(false);
    this.syncUrl();
  }

  protected clearAllFilters(): void {
    this.searchQuery.set('');
    this.filterDept.set('ALL');
    this.filterStatus.set('ALL');
    this.page.set(1);
    this.syncUrl();
  }

  protected openCreateShift(): void {
    this.editingShift.set(null);
    this.form = {
      employeeName: '',
      departmentName: 'Operations',
      workDate: new Date().toISOString().slice(0, 10),
      shiftCode: 'D1',
      shiftName: 'Day Shift',
      startTime: '09:00',
      endTime: '18:00',
      status: 'SCHEDULED',
    };
    this.drawerOpen.set(true);
  }

  protected openQuickAssign(employeeName: string, departmentName: string, workDate: string): void {
    this.editingShift.set(null);
    this.form = {
      employeeName,
      departmentName,
      workDate,
      shiftCode: 'D1',
      shiftName: 'Day Shift',
      startTime: '09:00',
      endTime: '18:00',
      status: 'SCHEDULED',
    };
    this.drawerOpen.set(true);
  }

  protected openEditShift(s: HrmShiftAssignmentDto): void {
    this.editingShift.set(s);
    this.form = {
      employeeName: s.employeeName,
      departmentName: s.departmentName,
      workDate: s.workDate,
      shiftCode: s.shiftCode,
      shiftName: s.shiftName,
      startTime: s.startTime,
      endTime: s.endTime,
      status: s.status,
    };
    this.drawerOpen.set(true);
  }

  protected openDetailShift(s: HrmShiftAssignmentDto): void {
    this.detailShift.set(s);
  }

  protected closeDrawer(): void {
    this.drawerOpen.set(false);
    this.editingShift.set(null);
  }

  protected saveShift(): void {
    this.saving.set(true);
    const editing = this.editingShift();
    const req = editing
      ? this.hrmApi.updateRoster(editing.id, { ...this.form })
      : this.hrmApi.createRoster({ employeeProfileId: null, ...this.form });

    req.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.saving.set(false);
        this.closeDrawer();
        this.showToast(this.isThai() ? 'บันทึกตารางกะเรียบร้อย' : 'Shift saved.');
        this.loadAll();
      },
      error: () => {
        this.saving.set(false);
        this.errorMessage.set(this.isThai() ? 'บันทึกกะงานไม่สำเร็จ' : 'Failed to save shift.');
      },
    });
  }

  protected promptDeleteShift(s: HrmShiftAssignmentDto): void {
    this.deleteConfirmText = '';
    this.deleteTarget.set(s);
  }

  protected confirmDeleteShift(): void {
    const target = this.deleteTarget();
    if (!target) return;
    this.saving.set(true);
    this.hrmApi
      .deleteRoster(target.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.saving.set(false);
          this.deleteTarget.set(null);
          this.showToast(this.isThai() ? 'ลบกะงานแล้ว' : 'Shift deleted.');
          this.loadAll();
        },
        error: () => {
          this.saving.set(false);
          this.errorMessage.set(this.isThai() ? 'ลบกะงานไม่สำเร็จ' : 'Failed to delete shift.');
        },
      });
  }

  protected exportCsv(): void {
    let header = '';
    let rows: string[] = [];
    if (this.activeTab() === 'roster') {
      header = 'WorkDate,Employee,Department,ShiftCode,ShiftName,StartTime,EndTime,Status';
      rows = this.filteredRoster().map((s) =>
        [s.workDate, s.employeeName, s.departmentName, s.shiftCode, s.shiftName, s.startTime, s.endTime, s.status]
          .map((v) => `"${String(v).replaceAll('"', '""')}"`)
          .join(','),
      );
    } else if (this.activeTab() === 'exceptions') {
      header = 'WorkDate,Employee,Department,WorkMode,TotalHours,Status,Note';
      rows = this.filteredExceptions().map((a) =>
        [a.workDate, a.employeeName, a.departmentName, a.workMode, a.totalHours ?? '', a.status, a.note ?? '']
          .map((v) => `"${String(v).replaceAll('"', '""')}"`)
          .join(','),
      );
    } else {
      header = 'ReferenceCode,WorkDate,Employee,StartTime,EndTime,Hours,Status,Reason';
      rows = this.filteredOvertime().map((o) =>
        [o.referenceCode, o.workDate, o.employeeName, o.startTime, o.endTime, o.hours, o.status, o.reason]
          .map((v) => `"${String(v).replaceAll('"', '""')}"`)
          .join(','),
      );
    }
    const blob = new Blob([[header, ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `hrm-attendance-${this.activeTab()}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  private syncUrl(): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: {
        tab: this.activeTab(),
        view: this.viewMode(),
        page: this.page() > 1 ? this.page() : null,
        search: this.searchQuery() || null,
        dept: this.filterDept() !== 'ALL' ? this.filterDept() : null,
        status: this.filterStatus() !== 'ALL' ? this.filterStatus() : null,
      },
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }

  protected reviewOt(id: string, approve: boolean): void {
    this.hrmApi
      .reviewOvertimeRequest(id, approve, null)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.showToast(
            approve
              ? this.isThai() ? 'อนุมัติคำขอ OT แล้ว' : 'Overtime approved'
              : this.isThai() ? 'ปฏิเสธคำขอ OT แล้ว' : 'Overtime rejected',
          );
          this.loadAll();
        },
        error: (err) => {
          this.errorMessage.set(err?.error?.detail ?? err?.error?.title ?? 'OT review failed');
        },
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

  protected searchPlaceholder(): string {
    const tab = this.activeTab();
    if (!this.isThai()) {
      if (tab === 'exceptions') return 'Search employee, department, or mode...';
      if (tab === 'overtime') return 'Search ref code, employee, or reason...';
      return 'Search employee, department, or shift...';
    }
    if (tab === 'exceptions') return 'ค้นหาชื่อพนักงาน แผนก หรือรูปแบบงาน...';
    if (tab === 'overtime') return 'ค้นหารหัสคำขอ ชื่อพนักงาน หรือเหตุผล OT...';
    return 'ค้นหาชื่อพนักงาน แผนก หรือกะงาน...';
  }

  protected statusLabel(status: string): string {
    if (!this.isThai()) return status;
    switch ((status || '').toUpperCase()) {
      case 'SCHEDULED': return 'จัดกะแล้ว';
      case 'CONFIRMED': return 'ยืนยันแล้ว';
      case 'SWAPPED': return 'สลับกะแล้ว';
      case 'PRESENT': return 'เข้างานแล้ว';
      case 'ON_TIME': return 'ตรงเวลา';
      case 'LATE': return 'สาย';
      case 'ABSENT': return 'ขาดงาน';
      case 'LEAVE': return 'ลาหยุด';
      case 'PENDING': return 'รอตรวจสอบ';
      case 'APPROVED': return 'อนุมัติแล้ว';
      case 'REJECTED': return 'ไม่อนุมัติ';
      default: return status;
    }
  }

  protected modeLabel(mode: string): string {
    if (!this.isThai()) return mode;
    switch ((mode || '').toUpperCase()) {
      case 'OFFICE': return 'เข้าออฟฟิศ';
      case 'REMOTE': return 'ทำงานทางไกล';
      case 'HYBRID': return 'ไฮบริด';
      default: return mode;
    }
  }

  protected initialsOf(name: string): string {
    const parts = (name || '').trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return '?';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  protected isWeekendDate(isoDate: string): boolean {
    const d = new Date(isoDate);
    if (Number.isNaN(d.getTime())) return false;
    const day = d.getDay();
    return day === 0 || day === 6;
  }

  protected isTodayDate(isoDate: string): boolean {
    const todayIso = new Date().toISOString().slice(0, 10);
    return (isoDate || '').slice(0, 10) === todayIso;
  }

  protected readonly matrixScale = signal<'day' | 'week' | 'month'>('day');
  protected readonly matrixAnchorDate = signal<string>(new Date().toISOString().slice(0, 10));
  protected readonly timelineHours = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20];

  protected readonly scaleDates = computed<string[]>(() => {
    const anchor = new Date(this.matrixAnchorDate() + 'T00:00:00');
    if (Number.isNaN(anchor.getTime())) return this.matrixDates();

    if (this.matrixScale() === 'week') {
      const day = anchor.getDay();
      const diffToMonday = day === 0 ? -6 : 1 - day;
      const monday = new Date(anchor);
      monday.setDate(anchor.getDate() + diffToMonday);
      const out: string[] = [];
      for (let i = 0; i < 7; i++) {
        const d = new Date(monday);
        d.setDate(monday.getDate() + i);
        out.push(this.toIsoDate(d));
      }
      return out;
    }

    const year = anchor.getFullYear();
    const month = anchor.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const out: string[] = [];
    for (let dayNum = 1; dayNum <= daysInMonth; dayNum++) {
      out.push(this.toIsoDate(new Date(year, month, dayNum)));
    }
    return out;
  });

  protected readonly scaleRangeLabel = computed<string>(() => {
    const scale = this.matrixScale();
    if (scale === 'day') {
      return this.fmtDate(this.matrixAnchorDate());
    }
    const dates = this.scaleDates();
    if (dates.length === 0) return '';
    return `${this.fmtDate(dates[0])} – ${this.fmtDate(dates[dates.length - 1])}`;
  });

  protected shiftAnchor(step: number): void {
    const anchor = new Date(this.matrixAnchorDate() + 'T00:00:00');
    if (Number.isNaN(anchor.getTime())) return;
    const scale = this.matrixScale();
    if (scale === 'day') {
      anchor.setDate(anchor.getDate() + step);
    } else if (scale === 'week') {
      anchor.setDate(anchor.getDate() + step * 7);
    } else {
      anchor.setMonth(anchor.getMonth() + step);
    }
    this.matrixAnchorDate.set(this.toIsoDate(anchor));
  }

  protected formatHour(hour: number): string {
    return `${String(hour).padStart(2, '0')}:00`;
  }

  protected dayOfMonthLabel(isoDate: string): string {
    return isoDate.slice(8, 10);
  }

  protected shiftLeftPercent(startTime: string): number {
    const minutes = this.parseMinutes(startTime);
    const startBound = 8 * 60;
    const totalSpan = 13 * 60;
    const clamped = Math.max(startBound, Math.min(startBound + totalSpan, minutes));
    return ((clamped - startBound) / totalSpan) * 100;
  }

  protected shiftWidthPercent(startTime: string, endTime: string): number {
    const start = this.parseMinutes(startTime);
    const end = this.parseMinutes(endTime);
    const startBound = 8 * 60;
    const endBound = 21 * 60;
    const clampedStart = Math.max(startBound, Math.min(endBound, start));
    const clampedEnd = Math.max(clampedStart + 30, Math.min(endBound, end));
    return ((clampedEnd - clampedStart) / (13 * 60)) * 100;
  }

  private parseMinutes(hhmm: string): number {
    const [h, m] = (hhmm || '09:00').split(':').map((v) => Number(v) || 0);
    return h * 60 + m;
  }

  private toIsoDate(d: Date): string {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }
}
