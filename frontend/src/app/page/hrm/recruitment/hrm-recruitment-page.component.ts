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
  HrmCandidateDto,
  HrmJobOpeningDto,
  HrmOnboardingTaskDto,
} from '../../../types/hrm/hrm.types';

type RecruitmentTab = 'candidates' | 'openings' | 'onboarding';
type PipelineViewMode = 'table' | 'board';

const CANDIDATE_STAGES = ['APPLIED', 'SCREENING', 'INTERVIEW', 'OFFER', 'HIRED', 'REJECTED'] as const;

@Component({
  selector: 'app-hrm-recruitment-page',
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
            {{ isThai() ? 'สรรหาบุคลากร (ATS) และรับเข้า-ลาออก' : 'Recruitment ATS & Onboarding' }}
          </h1>
          <p class="sr-page-subtitle">
            {{
              isThai()
                ? 'ติดตามผู้สมัครงานแบบตารางหรือ Board ตำแหน่งที่เปิดรับ และ Checklist รับพนักงานใหม่หรือพ้นสภาพ'
                : 'Manage candidate pipeline in table or board view, open requisitions, and onboarding/offboarding checklists'
            }}
          </p>
        </div>
        <div class="sr-header-actions">
          <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="exportCsv()">
            {{ isThai() ? 'ส่งออก CSV' : 'Export CSV' }}
          </button>
          @if (activeTab() === 'openings') {
            <button type="button" class="sr-btn sr-btn--primary sr-btn--sm" (click)="openCreateOpening()">
              {{ isThai() ? 'เปิดรับสมัครตำแหน่ง' : 'New Opening' }}
            </button>
          } @else if (activeTab() === 'candidates') {
            <button type="button" class="sr-btn sr-btn--primary sr-btn--sm" [disabled]="openings().length === 0" (click)="openCreateCandidate()">
              {{ isThai() ? 'เพิ่มผู้สมัคร' : 'Add Candidate' }}
            </button>
          } @else {
            <button type="button" class="sr-btn sr-btn--primary sr-btn--sm" (click)="openCreateTask()">
              {{ isThai() ? 'เพิ่มรายการ Checklist' : 'Add Task' }}
            </button>
          }
        </div>
      </header>

      <div class="sr-kpi-band">
        <article class="sr-kpi-card">
          <div class="sr-kpi-card__body">
            <span class="sr-kpi-card__label">{{ isThai() ? 'ตำแหน่งที่เปิดรับ' : 'Open Requisitions' }}</span>
            <span class="sr-kpi-card__value">{{ openRequisitionCount() }}</span>
            <span class="sr-kpi-card__meta">{{ openings().length }} {{ isThai() ? 'ทั้งหมด' : 'total' }}</span>
          </div>
        </article>
        <article class="sr-kpi-card">
          <div class="sr-kpi-card__body">
            <span class="sr-kpi-card__label">{{ isThai() ? 'ผู้สมัครใน Pipeline' : 'Active Candidates' }}</span>
            <span class="sr-kpi-card__value">{{ candidates().length }}</span>
            <span class="sr-kpi-card__meta">{{ offerStageCount() }} {{ isThai() ? 'ขั้นตอน Offer' : 'in offer' }}</span>
          </div>
        </article>
        <article class="sr-kpi-card">
          <div class="sr-kpi-card__body">
            <span class="sr-kpi-card__label">{{ isThai() ? 'รับเข้าทำงานแล้ว' : 'Hired' }}</span>
            <span class="sr-kpi-card__value">{{ hiredCount() }}</span>
            <span class="sr-kpi-card__meta">{{ isThai() ? 'คน' : 'candidates' }}</span>
          </div>
        </article>
        <article class="sr-kpi-card">
          <div class="sr-kpi-card__body">
            <span class="sr-kpi-card__label">{{ isThai() ? 'Checklist สำเร็จ' : 'Checklist Done' }}</span>
            <span class="sr-kpi-card__value">{{ completedTaskCount() }}/{{ tasks().length }}</span>
            <span class="sr-kpi-card__meta">{{ isThai() ? 'รายการ' : 'tasks' }}</span>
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
            [placeholder]="isThai() ? 'ค้นหาชื่อผู้สมัคร ตำแหน่ง แผนก หรือรายการ Checklist...' : 'Search candidate, opening, department, task...'"
          />
          <div class="sr-toolbar__right">
            @if (activeTab() === 'candidates') {
              <div style="min-width: 170px;">
                <app-select-dropdown
                  [options]="stageFilterOptions()"
                  [value]="filterStage()"
                  (valueChange)="setStageFilter($event)"
                  [ariaLabel]="isThai() ? 'กรองขั้นตอนผู้สมัคร' : 'Filter candidate stage'"
                />
              </div>
              <div class="sr-segmented" role="group" [attr.aria-label]="isThai() ? 'สลับมุมมองผู้สมัคร' : 'Candidate view'">
                <button
                  type="button"
                  class="sr-segmented__btn"
                  [class.is-active]="viewMode() === 'table'"
                  (click)="setViewMode('table')"
                >
                  {{ isThai() ? 'ตาราง' : 'Table' }}
                </button>
                <button
                  type="button"
                  class="sr-segmented__btn"
                  [class.is-active]="viewMode() === 'board'"
                  (click)="setViewMode('board')"
                >
                  {{ isThai() ? 'Board' : 'Board' }}
                </button>
              </div>
            }
            <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="openFilterModal()">
              {{ isThai() ? 'ตัวกรอง' : 'Filters' }}
              @if (filterStage() !== 'ALL') { (1) }
            </button>
            @if (filterStage() !== 'ALL' || searchQuery()) {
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
          <app-status-indicator tone="danger" [label]="isThai() ? 'โหลดข้อมูลสรรหาไม่สำเร็จ' : 'Failed to load recruitment data'" />
          <p class="sr-error-banner__detail">{{ errorMessage() }}</p>
          <div>
            <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="loadAll()">
              {{ isThai() ? 'ลองใหม่' : 'Retry' }}
            </button>
          </div>
        </div>
      } @else if (activeTab() === 'candidates') {
        @if (filteredCandidates().length === 0) {
          <div class="sr-table-panel">
            <app-empty-state [title]="isThai() ? 'ไม่พบผู้สมัครตามเงื่อนไข' : 'No candidates found'" />
          </div>
        } @else if (viewMode() === 'board') {
          <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: var(--space-3);">
            @for (st of stageList; track st) {
              <section class="sr-table-panel" style="padding: var(--space-3);">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: var(--space-3);">
                  <app-status-indicator [tone]="toneOf(st)" [label]="st" />
                  <span class="sr-mono-id">{{ candidatesInStage(st).length }}</span>
                </div>
                <div style="display: flex; flex-direction: column; gap: var(--space-2);">
                  @for (c of candidatesInStage(st); track c.id) {
                    <article
                      style="border: 1px solid var(--border-subtle); border-radius: var(--radius-md); padding: var(--space-2) var(--space-3); background: var(--bg-surface);"
                    >
                      <button type="button" class="sr-link-btn sr-cell-strong" (click)="detailCandidate.set(c)">
                        {{ c.fullName }}
                      </button>
                      <div class="sr-cell-sub">{{ c.openingTitle }}</div>
                      <div style="display: flex; justify-content: space-between; margin-top: var(--space-2); align-items: center;">
                        <span class="sr-mono-id">{{ c.score }}/100</span>
                        <button type="button" class="sr-link-btn" (click)="openEditCandidate(c)">
                          {{ isThai() ? 'แก้ไข' : 'Edit' }}
                        </button>
                      </div>
                    </article>
                  } @empty {
                    <p class="sr-cell-sub">—</p>
                  }
                </div>
              </section>
            }
          </div>
        } @else {
          <div class="sr-table-panel">
            <div class="sr-table-scroll">
              <table class="sr-table">
                <thead>
                  <tr>
                    <th>{{ isThai() ? 'ผู้สมัคร' : 'Candidate' }}</th>
                    <th>{{ isThai() ? 'ตำแหน่งที่สมัคร' : 'Opening' }}</th>
                    <th class="col-numeric">{{ isThai() ? 'คะแนน' : 'Score' }}</th>
                    <th>{{ isThai() ? 'ขั้นตอน (Stage)' : 'Stage' }}</th>
                    <th>{{ isThai() ? 'หมายเหตุ' : 'Notes' }}</th>
                    <th class="col-numeric">{{ isThai() ? 'จัดการ' : 'Actions' }}</th>
                  </tr>
                </thead>
                <tbody>
                  @for (c of pagedCandidates(); track c.id) {
                    <tr>
                      <td>
                        <button type="button" class="sr-link-btn sr-cell-strong" (click)="detailCandidate.set(c)">
                          {{ c.fullName }}
                        </button>
                        <div class="sr-mono-id">{{ c.email }}</div>
                      </td>
                      <td>{{ c.openingTitle }}</td>
                      <td class="col-numeric">{{ c.score }}</td>
                      <td>
                        <app-select-dropdown
                          style="min-width: 140px;"
                          size="sm"
                          [options]="stageComboOptions()"
                          [value]="c.stage"
                          (valueChange)="changeStage(c, $event)"
                          ariaLabel="Candidate Stage"
                        />
                      </td>
                      <td class="sr-cell-wrap">{{ c.notes || '—' }}</td>
                      <td class="col-numeric">
                        <div class="sr-row-actions">
                          <button type="button" class="sr-link-btn" (click)="openEditCandidate(c)">
                            {{ isThai() ? 'แก้ไข' : 'Edit' }}
                          </button>
                          <button type="button" class="sr-link-btn sr-link-btn--danger" (click)="promptDelete('candidate', c.id, c.fullName)">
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
                {{ isThai() ? 'หน้า' : 'Page' }} {{ page() }} / {{ totalPages() }} · {{ filteredCandidates().length }} {{ isThai() ? 'คน' : 'candidates' }}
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
      } @else if (activeTab() === 'openings') {
        <div class="sr-table-panel">
          @if (filteredOpenings().length === 0) {
            <app-empty-state
              [title]="isThai() ? 'ยังไม่มีตำแหน่งที่เปิดรับ' : 'No job openings'"
              [actionLabel]="isThai() ? 'เปิดรับสมัคร' : 'New Opening'"
              (action)="openCreateOpening()"
            />
          } @else {
            <div class="sr-table-scroll">
              <table class="sr-table">
                <thead>
                  <tr>
                    <th>{{ isThai() ? 'รหัส' : 'Code' }}</th>
                    <th>{{ isThai() ? 'ตำแหน่ง' : 'Title' }}</th>
                    <th>{{ isThai() ? 'แผนก' : 'Department' }}</th>
                    <th class="col-numeric">{{ isThai() ? 'อัตรา' : 'Headcount' }}</th>
                    <th class="col-numeric">{{ isThai() ? 'ผู้สมัคร' : 'Candidates' }}</th>
                    <th>{{ isThai() ? 'สถานะ' : 'Status' }}</th>
                    <th class="col-numeric">{{ isThai() ? 'จัดการ' : 'Actions' }}</th>
                  </tr>
                </thead>
                <tbody>
                  @for (o of filteredOpenings(); track o.id) {
                    <tr>
                      <td class="sr-mono-id">{{ o.openingCode }}</td>
                      <td class="sr-cell-strong">{{ o.title }}</td>
                      <td>{{ o.departmentName }}</td>
                      <td class="col-numeric">{{ o.headcount }}</td>
                      <td class="col-numeric">{{ o.candidateCount }}</td>
                      <td><app-status-indicator [tone]="toneOf(o.status)" [label]="o.status" /></td>
                      <td class="col-numeric">
                        <div class="sr-row-actions">
                          <button type="button" class="sr-link-btn" (click)="openEditOpening(o)">
                            {{ isThai() ? 'แก้ไข' : 'Edit' }}
                          </button>
                          <button type="button" class="sr-link-btn sr-link-btn--danger" (click)="promptDelete('opening', o.id, o.openingCode)">
                            {{ isThai() ? 'ลบ' : 'Delete' }}
                          </button>
                        </div>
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
          @if (filteredTasks().length === 0) {
            <app-empty-state
              [title]="isThai() ? 'ยังไม่มีรายการ Checklist' : 'No onboarding/offboarding tasks'"
              [actionLabel]="isThai() ? 'เพิ่มรายการ' : 'Add Task'"
              (action)="openCreateTask()"
            />
          } @else {
            <div class="sr-table-scroll">
              <table class="sr-table">
                <thead>
                  <tr>
                    <th>{{ isThai() ? 'ประเภท' : 'Flow' }}</th>
                    <th>{{ isThai() ? 'พนักงาน' : 'Employee' }}</th>
                    <th>{{ isThai() ? 'รายการงาน' : 'Task' }}</th>
                    <th>{{ isThai() ? 'ผู้รับผิดชอบ' : 'Owner' }}</th>
                    <th class="col-numeric">{{ isThai() ? 'กำหนดเสร็จ' : 'Due Date' }}</th>
                    <th>{{ isThai() ? 'สถานะ' : 'Status' }}</th>
                    <th class="col-numeric">{{ isThai() ? 'จัดการ' : 'Actions' }}</th>
                  </tr>
                </thead>
                <tbody>
                  @for (t of filteredTasks(); track t.id) {
                    <tr>
                      <td class="sr-mono-id">{{ t.flowType }}</td>
                      <td class="sr-cell-strong">{{ t.employeeName }}</td>
                      <td>{{ t.taskTitle }}</td>
                      <td>{{ t.ownerRole }}</td>
                      <td class="col-numeric">{{ fmtDate(t.dueDate) }}</td>
                      <td>
                        <app-status-indicator
                          [tone]="t.isCompleted ? 'success' : 'warning'"
                          [label]="t.isCompleted ? (isThai() ? 'เสร็จสิ้น' : 'Done') : (isThai() ? 'รอดำเนินการ' : 'Pending')"
                        />
                      </td>
                      <td class="col-numeric">
                        <div class="sr-row-actions">
                          <button type="button" class="sr-link-btn" (click)="toggleTask(t)">
                            {{ t.isCompleted ? (isThai() ? 'เปิดใหม่' : 'Undo') : (isThai() ? 'ทำเสร็จ' : 'Complete') }}
                          </button>
                          <button type="button" class="sr-link-btn" (click)="openEditTask(t)">
                            {{ isThai() ? 'แก้ไข' : 'Edit' }}
                          </button>
                          <button type="button" class="sr-link-btn sr-link-btn--danger" (click)="promptDelete('task', t.id, t.taskTitle)">
                            {{ isThai() ? 'ลบ' : 'Delete' }}
                          </button>
                        </div>
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </div>
      }

      <!-- Candidate Detail Drawer -->
      <app-slide-over-drawer
        [open]="detailCandidate() !== null"
        [title]="isThai() ? 'รายละเอียดผู้สมัคร' : 'Candidate Inspector'"
        (close)="detailCandidate.set(null)"
      >
        @if (detailCandidate(); as c) {
          <div class="sr-form-stack">
            <div class="sr-detail-grid">
              <div><span class="sr-detail-label">{{ isThai() ? 'ชื่อ-นามสกุล' : 'Full Name' }}</span><div class="sr-detail-val">{{ c.fullName }}</div></div>
              <div><span class="sr-detail-label">{{ isThai() ? 'อีเมล' : 'Email' }}</span><div class="sr-detail-val sr-mono-id">{{ c.email }}</div></div>
              <div><span class="sr-detail-label">{{ isThai() ? 'ตำแหน่ง' : 'Opening' }}</span><div class="sr-detail-val">{{ c.openingTitle }}</div></div>
              <div><span class="sr-detail-label">{{ isThai() ? 'คะแนนประเมิน' : 'Score' }}</span><div class="sr-detail-val">{{ c.score }} / 100</div></div>
              <div><span class="sr-detail-label">{{ isThai() ? 'ขั้นตอน' : 'Stage' }}</span><app-status-indicator [tone]="toneOf(c.stage)" [label]="c.stage" /></div>
            </div>
            <div class="sr-field">
              <span class="sr-detail-label">{{ isThai() ? 'หมายเหตุสัมภาษณ์' : 'Interview Notes' }}</span>
              <p class="sr-page-subtitle">{{ c.notes || '—' }}</p>
            </div>
            <div class="sr-form-actions">
              <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="openEditCandidate(c); detailCandidate.set(null)">
                {{ isThai() ? 'แก้ไขข้อมูล / คะแนน' : 'Edit Profile / Score' }}
              </button>
            </div>
          </div>
        }
      </app-slide-over-drawer>

      <!-- Opening Create/Edit Drawer -->
      <app-slide-over-drawer
        [open]="openingDrawerOpen()"
        [title]="editingOpening() ? (isThai() ? 'แก้ไขตำแหน่งงาน' : 'Edit Job Opening') : (isThai() ? 'เปิดรับสมัครตำแหน่งใหม่' : 'New Job Opening')"
        (close)="openingDrawerOpen.set(false)"
      >
        <form class="sr-form-stack" (ngSubmit)="saveOpening()">
          @if (!editingOpening()) {
            <div class="sr-field">
              <label class="sr-field-label">{{ isThai() ? 'รหัสประกาศ' : 'Opening Code' }}</label>
              <input class="sr-field-input" [(ngModel)]="openingForm.openingCode" name="openingCode" required placeholder="JOB-2026-03" />
            </div>
          }
          <div class="sr-field">
            <label class="sr-field-label">{{ isThai() ? 'ชื่อตำแหน่ง' : 'Title' }}</label>
            <input class="sr-field-input" [(ngModel)]="openingForm.title" name="title" required />
          </div>
          <div class="sr-form-grid-2">
            <div class="sr-field">
              <label class="sr-field-label">{{ isThai() ? 'แผนก' : 'Department' }}</label>
              <input class="sr-field-input" [(ngModel)]="openingForm.departmentName" name="departmentName" required />
            </div>
            <div class="sr-field">
              <label class="sr-field-label">{{ isThai() ? 'จำนวนอัตรา' : 'Headcount' }}</label>
              <input class="sr-field-input" type="number" min="1" [(ngModel)]="openingForm.headcount" name="headcount" required />
            </div>
          </div>
          @if (editingOpening()) {
            <div class="sr-field">
              <label class="sr-field-label">{{ isThai() ? 'สถานะ' : 'Status' }}</label>
              <app-select-dropdown
                [options]="openingStatusOptions"
                [value]="openingForm.status"
                (valueChange)="openingForm.status = $event"
                ariaLabel="Opening Status"
              />
            </div>
          }
          <div class="sr-form-actions">
            <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="openingDrawerOpen.set(false)">
              {{ isThai() ? 'ยกเลิก' : 'Cancel' }}
            </button>
            <button type="submit" class="sr-btn sr-btn--primary sr-btn--sm" [disabled]="saving()">
              {{ isThai() ? 'บันทึกตำแหน่ง' : 'Save Opening' }}
            </button>
          </div>
        </form>
      </app-slide-over-drawer>

      <!-- Candidate Create/Edit Drawer -->
      <app-slide-over-drawer
        [open]="candDrawerOpen()"
        [title]="editingCandidate() ? (isThai() ? 'แก้ไขผู้สมัคร' : 'Edit Candidate') : (isThai() ? 'เพิ่มผู้สมัครใหม่' : 'Add Candidate')"
        (close)="candDrawerOpen.set(false)"
      >
        <form class="sr-form-stack" (ngSubmit)="saveCandidate()">
          @if (!editingCandidate()) {
            <div class="sr-field">
              <label class="sr-field-label">{{ isThai() ? 'ตำแหน่งที่สมัคร' : 'Job Opening' }}</label>
              <app-select-dropdown
                [options]="jobOpeningOptions()"
                [value]="candForm.jobOpeningId"
                (valueChange)="candForm.jobOpeningId = $event"
                [searchable]="true"
                ariaLabel="Job Opening"
              />
            </div>
          }
          <div class="sr-field">
            <label class="sr-field-label">{{ isThai() ? 'ชื่อ-นามสกุล' : 'Full Name' }}</label>
            <input class="sr-field-input" [(ngModel)]="candForm.fullName" name="fullName" required />
          </div>
          <div class="sr-form-grid-2">
            <div class="sr-field">
              <label class="sr-field-label">{{ isThai() ? 'อีเมล' : 'Email' }}</label>
              <input class="sr-field-input" type="email" [(ngModel)]="candForm.email" name="email" required />
            </div>
            <div class="sr-field">
              <label class="sr-field-label">{{ isThai() ? 'คะแนน (0-100)' : 'Score (0-100)' }}</label>
              <input class="sr-field-input" type="number" min="0" max="100" [(ngModel)]="candForm.score" name="score" />
            </div>
          </div>
          @if (editingCandidate()) {
            <div class="sr-field">
              <label class="sr-field-label">{{ isThai() ? 'ขั้นตอน' : 'Stage' }}</label>
              <app-select-dropdown
                [options]="stageComboOptions()"
                [value]="candForm.stage"
                (valueChange)="candForm.stage = $event"
                ariaLabel="Stage"
              />
            </div>
          }
          <div class="sr-field">
            <label class="sr-field-label">{{ isThai() ? 'หมายเหตุ' : 'Notes' }}</label>
            <textarea class="sr-field-textarea" rows="3" [(ngModel)]="candForm.notes" name="notes"></textarea>
          </div>
          <div class="sr-form-actions">
            <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="candDrawerOpen.set(false)">
              {{ isThai() ? 'ยกเลิก' : 'Cancel' }}
            </button>
            <button type="submit" class="sr-btn sr-btn--primary sr-btn--sm" [disabled]="saving()">
              {{ isThai() ? 'บันทึกผู้สมัคร' : 'Save Candidate' }}
            </button>
          </div>
        </form>
      </app-slide-over-drawer>

      <!-- Task Create/Edit Drawer -->
      <app-slide-over-drawer
        [open]="taskDrawerOpen()"
        [title]="editingTask() ? (isThai() ? 'แก้ไข Checklist' : 'Edit Task') : (isThai() ? 'เพิ่มรายการ Onboarding / Offboarding' : 'Add Checklist Task')"
        (close)="taskDrawerOpen.set(false)"
      >
        <form class="sr-form-stack" (ngSubmit)="saveTask()">
          <div class="sr-form-grid-2">
            <div class="sr-field">
              <label class="sr-field-label">{{ isThai() ? 'ประเภท' : 'Flow Type' }}</label>
              <app-select-dropdown
                [options]="flowTypeOptions"
                [value]="taskForm.flowType"
                (valueChange)="taskForm.flowType = $event"
                ariaLabel="Flow Type"
              />
            </div>
            <div class="sr-field">
              <label class="sr-field-label">{{ isThai() ? 'ผู้รับผิดชอบ' : 'Owner Role' }}</label>
              <app-select-dropdown
                [options]="ownerRoleOptions"
                [value]="taskForm.ownerRole"
                (valueChange)="taskForm.ownerRole = $event"
                ariaLabel="Owner Role"
              />
            </div>
          </div>
          <div class="sr-field">
            <label class="sr-field-label">{{ isThai() ? 'ชื่อพนักงาน' : 'Employee Name' }}</label>
            <input class="sr-field-input" [(ngModel)]="taskForm.employeeName" name="employeeName" required />
          </div>
          <div class="sr-field">
            <label class="sr-field-label">{{ isThai() ? 'รายการงาน' : 'Task Title' }}</label>
            <input class="sr-field-input" [(ngModel)]="taskForm.taskTitle" name="taskTitle" required />
          </div>
          <div class="sr-field">
            <label class="sr-field-label">{{ isThai() ? 'กำหนดเสร็จ' : 'Due Date' }}</label>
            <input class="sr-field-input" type="date" [(ngModel)]="taskForm.dueDate" name="dueDate" required />
          </div>
          <div class="sr-form-actions">
            <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="taskDrawerOpen.set(false)">
              {{ isThai() ? 'ยกเลิก' : 'Cancel' }}
            </button>
            <button type="submit" class="sr-btn sr-btn--primary sr-btn--sm" [disabled]="saving()">
              {{ isThai() ? 'บันทึกรายการ' : 'Save Task' }}
            </button>
          </div>
        </form>
      </app-slide-over-drawer>

      <!-- Filter Modal -->
      <app-modal-dialog
        [open]="filterModalOpen()"
        [title]="isThai() ? 'กรองขั้นตอนผู้สมัคร' : 'Filter Recruitment'"
        (close)="filterModalOpen.set(false)"
      >
        <div class="sr-form-stack">
          <div class="sr-field">
            <label class="sr-field-label">{{ isThai() ? 'ขั้นตอน / สถานะ' : 'Stage / Status' }}</label>
            <app-select-dropdown
              [options]="stageFilterOptions()"
              [value]="draftStage"
              (valueChange)="draftStage = $event"
              [ariaLabel]="isThai() ? 'ขั้นตอน / สถานะ' : 'Stage / Status'"
            />
          </div>
          <div class="sr-form-actions">
            <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="draftStage = 'ALL'">
              {{ isThai() ? 'รีเซ็ต' : 'Reset' }}
            </button>
            <button type="button" class="sr-btn sr-btn--primary sr-btn--sm" (click)="applyFilterModal()">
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
              {{ isThai() ? 'พิมพ์ "' + t.label + '" เพื่อยืนยันการลบ' : 'Type "' + t.label + '" to confirm deletion.' }}
            </p>
            <input class="sr-field-input" [(ngModel)]="deleteConfirmText" [placeholder]="t.label" />
            <div class="sr-form-actions">
              <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="deleteTarget.set(null)">
                {{ isThai() ? 'ยกเลิก' : 'Cancel' }}
              </button>
              <button
                type="button"
                class="sr-btn sr-btn--primary sr-btn--sm"
                [disabled]="deleteConfirmText.trim() !== t.label || saving()"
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
export class HrmRecruitmentPageComponent implements OnInit {
  private readonly hrmApi = inject(HrmApi);
  private readonly language = inject(LanguageService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly stageList = CANDIDATE_STAGES;
  protected readonly isThai = computed(() => this.language.language() === 'th');

  protected readonly openingStatusOptions: ComboOption[] = [
    { value: 'OPEN', label: 'OPEN' },
    { value: 'PAUSED', label: 'PAUSED' },
    { value: 'CLOSED', label: 'CLOSED' },
  ];

  protected readonly flowTypeOptions: ComboOption[] = [
    { value: 'ONBOARDING', label: 'ONBOARDING' },
    { value: 'OFFBOARDING', label: 'OFFBOARDING' },
  ];

  protected readonly ownerRoleOptions: ComboOption[] = [
    { value: 'HR', label: 'HR' },
    { value: 'IT', label: 'IT' },
    { value: 'MANAGER', label: 'MANAGER' },
    { value: 'FINANCE', label: 'FINANCE' },
  ];

  protected readonly stageComboOptions = computed<ComboOption[]>(() =>
    this.stageList.map((st) => ({ value: st, label: st })),
  );

  protected readonly stageFilterOptions = computed<ComboOption[]>(() => [
    { value: 'ALL', label: this.isThai() ? 'ทั้งหมด' : 'All' },
    ...this.stageComboOptions(),
  ]);

  protected readonly jobOpeningOptions = computed<ComboOption[]>(() =>
    this.openings().map((o) => ({ value: o.id, label: o.title, hint: o.openingCode })),
  );
  protected readonly activeTab = signal<RecruitmentTab>('candidates');
  protected readonly viewMode = signal<PipelineViewMode>('table');
  protected readonly loading = signal(false);
  protected readonly saving = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly toastMessage = signal<string | null>(null);

  protected readonly openings = signal<HrmJobOpeningDto[]>([]);
  protected readonly candidates = signal<HrmCandidateDto[]>([]);
  protected readonly tasks = signal<HrmOnboardingTaskDto[]>([]);

  protected readonly searchQuery = signal('');
  protected readonly filterStage = signal('ALL');
  protected readonly page = signal(1);
  protected readonly pageSize = 10;

  protected readonly detailCandidate = signal<HrmCandidateDto | null>(null);
  protected readonly openingDrawerOpen = signal(false);
  protected readonly editingOpening = signal<HrmJobOpeningDto | null>(null);
  protected readonly candDrawerOpen = signal(false);
  protected readonly editingCandidate = signal<HrmCandidateDto | null>(null);
  protected readonly taskDrawerOpen = signal(false);
  protected readonly editingTask = signal<HrmOnboardingTaskDto | null>(null);
  protected readonly filterModalOpen = signal(false);
  protected draftStage = 'ALL';

  protected readonly deleteTarget = signal<{ kind: 'opening' | 'candidate' | 'task'; id: string; label: string } | null>(null);
  protected deleteConfirmText = '';

  protected openingForm = { openingCode: '', title: '', departmentName: 'Engineering', headcount: 1, status: 'OPEN' };
  protected candForm = { jobOpeningId: '', fullName: '', email: '', stage: 'APPLIED', score: 75, notes: '' };
  protected taskForm = {
    flowType: 'ONBOARDING',
    ownerRole: 'IT',
    employeeName: '',
    taskTitle: '',
    dueDate: new Date().toISOString().slice(0, 10),
    isCompleted: false,
  };

  protected readonly tabs = computed<UnderlineTabItem[]>(() => [
    { id: 'candidates', label: this.isThai() ? 'ผู้สมัคร (ATS)' : 'Candidates', count: this.candidates().length },
    { id: 'openings', label: this.isThai() ? 'ตำแหน่งที่เปิดรับ' : 'Job Openings', count: this.openings().length },
    { id: 'onboarding', label: this.isThai() ? 'รับเข้า-พ้นสภาพ' : 'Onboarding / Offboarding', count: this.tasks().length },
  ]);

  protected stageLabel(stage: string): string {
    if (!this.isThai()) return stage;
    switch (stage) {
      case 'APPLIED': return 'ยื่นใบสมัคร';
      case 'SCREENING': return 'คัดกรอง';
      case 'INTERVIEW': return 'สัมภาษณ์';
      case 'OFFER': return 'ยื่นข้อเสนอ';
      case 'HIRED': return 'รับเข้าแล้ว';
      case 'REJECTED': return 'ไม่ผ่าน';
      default: return stage;
    }
  }

  protected readonly openRequisitionCount = computed(() => this.openings().filter((o) => o.status === 'OPEN').length);
  protected readonly offerStageCount = computed(() => this.candidates().filter((c) => c.stage === 'OFFER').length);
  protected readonly hiredCount = computed(() => this.candidates().filter((c) => c.stage === 'HIRED').length);
  protected readonly completedTaskCount = computed(() => this.tasks().filter((t) => t.isCompleted).length);

  protected readonly filteredCandidates = computed(() => {
    const q = this.searchQuery().trim().toLowerCase();
    const st = this.filterStage();
    return this.candidates().filter((c) => {
      if (st !== 'ALL' && c.stage !== st) return false;
      if (!q) return true;
      return (
        c.fullName.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.openingTitle.toLowerCase().includes(q) ||
        c.notes.toLowerCase().includes(q)
      );
    });
  });

  protected readonly filteredOpenings = computed(() => {
    const q = this.searchQuery().trim().toLowerCase();
    return this.openings().filter((o) => {
      if (!q) return true;
      return (
        o.openingCode.toLowerCase().includes(q) ||
        o.title.toLowerCase().includes(q) ||
        o.departmentName.toLowerCase().includes(q)
      );
    });
  });

  protected readonly filteredTasks = computed(() => {
    const q = this.searchQuery().trim().toLowerCase();
    return this.tasks().filter((t) => {
      if (!q) return true;
      return (
        t.employeeName.toLowerCase().includes(q) ||
        t.taskTitle.toLowerCase().includes(q) ||
        t.flowType.toLowerCase().includes(q)
      );
    });
  });

  protected readonly totalPages = computed(() => Math.max(1, Math.ceil(this.filteredCandidates().length / this.pageSize)));
  protected readonly pagedCandidates = computed(() => {
    const start = (this.page() - 1) * this.pageSize;
    return this.filteredCandidates().slice(start, start + this.pageSize);
  });

  ngOnInit(): void {
    const qp = this.route.snapshot.queryParamMap;
    const t = qp.get('tab');
    if (t === 'candidates' || t === 'openings' || t === 'onboarding') this.activeTab.set(t);
    const v = qp.get('view');
    if (v === 'table' || v === 'board') this.viewMode.set(v);
    if (qp.get('search')) this.searchQuery.set(qp.get('search') ?? '');
    if (qp.get('stage')) this.filterStage.set(qp.get('stage') ?? 'ALL');
    const p = Number(qp.get('page'));
    if (Number.isFinite(p) && p >= 1) this.page.set(p);
    this.loadAll();
  }

  protected loadAll(): void {
    this.loading.set(true);
    this.errorMessage.set(null);
    forkJoin({
      openings: this.hrmApi.getJobOpenings(),
      candidates: this.hrmApi.getCandidates(),
      tasks: this.hrmApi.getOnboardingTasks(),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          this.openings.set(res.openings);
          this.candidates.set(res.candidates);
          this.tasks.set(res.tasks);
          if (!this.candForm.jobOpeningId && res.openings.length > 0) {
            this.candForm.jobOpeningId = res.openings[0].id;
          }
          this.loading.set(false);
        },
        error: () => {
          this.errorMessage.set(
            this.isThai() ? 'ไม่สามารถเชื่อมต่อข้อมูลสรรหาบุคลากรได้' : 'Unable to load recruitment data.',
          );
          this.loading.set(false);
        },
      });
  }

  protected stageCount(stage: string): number {
    return this.candidates().filter((c) => c.stage === stage).length;
  }

  protected candidatesInStage(stage: string): HrmCandidateDto[] {
    return this.filteredCandidates().filter((c) => c.stage === stage);
  }

  protected selectTab(id: string): void {
    this.activeTab.set(id as RecruitmentTab);
    this.page.set(1);
    this.syncUrl();
  }

  protected setViewMode(mode: PipelineViewMode): void {
    this.viewMode.set(mode);
    this.syncUrl();
  }

  protected setStageFilter(stage: string): void {
    this.filterStage.set(stage);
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
    this.draftStage = this.filterStage();
    this.filterModalOpen.set(true);
  }

  protected applyFilterModal(): void {
    this.filterStage.set(this.draftStage);
    this.page.set(1);
    this.filterModalOpen.set(false);
    this.syncUrl();
  }

  protected clearFilters(): void {
    this.searchQuery.set('');
    this.filterStage.set('ALL');
    this.page.set(1);
    this.syncUrl();
  }

  protected openCreateOpening(): void {
    this.editingOpening.set(null);
    this.openingForm = { openingCode: '', title: '', departmentName: 'Engineering', headcount: 1, status: 'OPEN' };
    this.openingDrawerOpen.set(true);
  }

  protected openEditOpening(o: HrmJobOpeningDto): void {
    this.editingOpening.set(o);
    this.openingForm = {
      openingCode: o.openingCode,
      title: o.title,
      departmentName: o.departmentName,
      headcount: o.headcount,
      status: o.status,
    };
    this.openingDrawerOpen.set(true);
  }

  protected saveOpening(): void {
    this.saving.set(true);
    const editing = this.editingOpening();
    const req = editing
      ? this.hrmApi.updateJobOpening(editing.id, {
          title: this.openingForm.title,
          departmentName: this.openingForm.departmentName,
          headcount: Number(this.openingForm.headcount),
          status: this.openingForm.status,
        })
      : this.hrmApi.createJobOpening({
          openingCode: this.openingForm.openingCode,
          title: this.openingForm.title,
          departmentName: this.openingForm.departmentName,
          headcount: Number(this.openingForm.headcount),
        });
    req.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.saving.set(false);
        this.openingDrawerOpen.set(false);
        this.showToast(this.isThai() ? 'บันทึกตำแหน่งงานแล้ว' : 'Job opening saved.');
        this.loadAll();
      },
      error: () => {
        this.saving.set(false);
        this.errorMessage.set(this.isThai() ? 'บันทึกตำแหน่งงานไม่สำเร็จ' : 'Failed to save job opening.');
      },
    });
  }

  protected openCreateCandidate(): void {
    this.editingCandidate.set(null);
    this.candForm = {
      jobOpeningId: this.openings()[0]?.id ?? '',
      fullName: '',
      email: '',
      stage: 'APPLIED',
      score: 75,
      notes: '',
    };
    this.candDrawerOpen.set(true);
  }

  protected openEditCandidate(c: HrmCandidateDto): void {
    this.editingCandidate.set(c);
    this.candForm = {
      jobOpeningId: c.jobOpeningId,
      fullName: c.fullName,
      email: c.email,
      stage: c.stage,
      score: c.score,
      notes: c.notes,
    };
    this.candDrawerOpen.set(true);
  }

  protected saveCandidate(): void {
    this.saving.set(true);
    const editing = this.editingCandidate();
    const req = editing
      ? this.hrmApi.updateCandidate(editing.id, {
          fullName: this.candForm.fullName,
          email: this.candForm.email,
          stage: this.candForm.stage,
          score: Number(this.candForm.score),
          notes: this.candForm.notes,
        })
      : this.hrmApi.createCandidate({
          jobOpeningId: this.candForm.jobOpeningId,
          fullName: this.candForm.fullName,
          email: this.candForm.email,
          score: Number(this.candForm.score),
          notes: this.candForm.notes,
        });
    req.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.saving.set(false);
        this.candDrawerOpen.set(false);
        this.showToast(this.isThai() ? 'บันทึกผู้สมัครแล้ว' : 'Candidate saved.');
        this.loadAll();
      },
      error: () => {
        this.saving.set(false);
        this.errorMessage.set(this.isThai() ? 'บันทึกผู้สมัครไม่สำเร็จ' : 'Failed to save candidate.');
      },
    });
  }

  protected changeStage(c: HrmCandidateDto, stage: string): void {
    this.hrmApi
      .updateCandidateStage(c.id, { stage, score: null, notes: null })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.showToast(this.isThai() ? 'อัปเดตขั้นตอนแล้ว' : 'Stage updated.');
          this.loadAll();
        },
        error: () => {
          this.errorMessage.set(this.isThai() ? 'อัปเดตขั้นตอนไม่สำเร็จ' : 'Failed to update stage.');
        },
      });
  }

  protected openCreateTask(): void {
    this.editingTask.set(null);
    this.taskForm = {
      flowType: 'ONBOARDING',
      ownerRole: 'IT',
      employeeName: '',
      taskTitle: '',
      dueDate: new Date().toISOString().slice(0, 10),
      isCompleted: false,
    };
    this.taskDrawerOpen.set(true);
  }

  protected openEditTask(t: HrmOnboardingTaskDto): void {
    this.editingTask.set(t);
    this.taskForm = {
      flowType: t.flowType,
      ownerRole: t.ownerRole,
      employeeName: t.employeeName,
      taskTitle: t.taskTitle,
      dueDate: t.dueDate,
      isCompleted: t.isCompleted,
    };
    this.taskDrawerOpen.set(true);
  }

  protected saveTask(): void {
    this.saving.set(true);
    const editing = this.editingTask();
    const req = editing
      ? this.hrmApi.updateOnboardingTask(editing.id, { ...this.taskForm })
      : this.hrmApi.createOnboardingTask({
          flowType: this.taskForm.flowType,
          ownerRole: this.taskForm.ownerRole,
          employeeName: this.taskForm.employeeName,
          taskTitle: this.taskForm.taskTitle,
          dueDate: this.taskForm.dueDate,
        });
    req.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.saving.set(false);
        this.taskDrawerOpen.set(false);
        this.showToast(this.isThai() ? 'บันทึกรายการ Checklist แล้ว' : 'Task saved.');
        this.loadAll();
      },
      error: () => {
        this.saving.set(false);
        this.errorMessage.set(this.isThai() ? 'บันทึกรายการไม่สำเร็จ' : 'Failed to save task.');
      },
    });
  }

  protected toggleTask(t: HrmOnboardingTaskDto): void {
    this.hrmApi
      .toggleOnboardingTask(t.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => this.loadAll(),
        error: () => {
          this.errorMessage.set(this.isThai() ? 'อัปเดตสถานะงานไม่สำเร็จ' : 'Failed to toggle task.');
        },
      });
  }

  protected promptDelete(kind: 'opening' | 'candidate' | 'task', id: string, label: string): void {
    this.deleteConfirmText = '';
    this.deleteTarget.set({ kind, id, label });
  }

  protected confirmDelete(): void {
    const target = this.deleteTarget();
    if (!target) return;
    this.saving.set(true);
    const req =
      target.kind === 'opening'
        ? this.hrmApi.deleteJobOpening(target.id)
        : target.kind === 'candidate'
          ? this.hrmApi.deleteCandidate(target.id)
          : this.hrmApi.deleteOnboardingTask(target.id);
    req.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.saving.set(false);
        this.deleteTarget.set(null);
        this.showToast(this.isThai() ? 'ลบรายการแล้ว' : 'Deleted.');
        this.loadAll();
      },
      error: () => {
        this.saving.set(false);
        this.errorMessage.set(this.isThai() ? 'ลบรายการไม่สำเร็จ' : 'Failed to delete record.');
      },
    });
  }

  protected exportCsv(): void {
    const lines = this.filteredCandidates().map((c) =>
      [c.fullName, c.email, c.openingTitle, c.stage, c.score, c.notes]
        .map((v) => `"${String(v).replaceAll('"', '""')}"`)
        .join(','),
    );
    const blob = new Blob([['FullName,Email,Opening,Stage,Score,Notes', ...lines].join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'hrm-recruitment-candidates.csv';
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
        stage: this.filterStage() !== 'ALL' ? this.filterStage() : null,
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
