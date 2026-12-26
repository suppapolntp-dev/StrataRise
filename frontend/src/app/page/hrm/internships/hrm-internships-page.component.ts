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
import { RouterLink } from '@angular/router';
import { HrmApi } from '../../../api/hrm.api';
import { InternshipsApi } from '../../../api/internships.api';
import { AvatarComponent } from '../../../component/avatar/avatar.component';
import { SlideOverDrawerComponent } from '../../../component/drawer/slide-over-drawer.component';
import { EmptyStateComponent } from '../../../component/empty-state/empty-state.component';
import { KpiCardComponent } from '../../../component/kpi-card/kpi-card.component';
import { ComboOption, SelectDropdownComponent } from '../../../component/select-dropdown/select-dropdown.component';
import { StatusIndicatorComponent, StatusTone } from '../../../component/status-indicator/status-indicator.component';
import { LanguageService } from '../../../core/i18n/language.service';
import { formatCurrencyThb } from '../../../core/utils/core-format';
import {
  HrmInternshipConfigDto,
  HrmInternshipDto,
  InternshipStatus,
  InternshipType,
} from '../../../types/hrm/internship.types';

@Component({
  selector: 'app-hrm-internships-page',
  imports: [
    FormsModule,
    RouterLink,
    AvatarComponent,
    KpiCardComponent,
    EmptyStateComponent,
    StatusIndicatorComponent,
    SlideOverDrawerComponent,
    SelectDropdownComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="sr-page">
      <header class="sr-page-header" style="display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; margin-bottom: 16px; flex-wrap: wrap;">
        <div>
          <h1 class="sr-page-title">{{ isThai() ? 'นักศึกษาฝึกงาน & ใบรับรอง' : 'Internships & Certificates' }}</h1>
          <p class="sr-page-subtitle">{{ isThai() ? 'ทะเบียนฝึกงาน/สหกิจ ผูกพี่เลี้ยง & HR ประจำตัว ตรวจผลประเมิน และออกใบรับรอง A4' : 'Manage interns, mentors, HR owners, evaluation criteria, and printable certificates' }}</p>
        </div>
        <div class="sr-header-actions">
          <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="openConfig()">
            {{ isThai() ? 'ตั้งค่าเกณฑ์ & ใบรับรอง' : 'Criteria & Cert Config' }}
          </button>
          <button type="button" class="sr-btn sr-btn--primary sr-btn--sm" (click)="openCreate()">
            {{ isThai() ? 'เพิ่มนักศึกษาฝึกงาน' : 'Add Intern' }}
          </button>
        </div>
      </header>

      <div class="sr-kpi-band sr-kpi-band--4" style="margin-bottom: 16px;">
        <app-kpi-card
          [label]="isThai() ? 'นักศึกษาทั้งหมด' : 'Total interns'"
          [value]="'' + items().length"
          [meta]="isThai() ? 'ในทะเบียนปัจจุบัน' : 'Active cohort'"
        />
        <app-kpi-card
          [label]="isThai() ? 'กำลังฝึกงาน' : 'Active'"
          [value]="'' + activeCount()"
          [meta]="isThai() ? 'สถานะ ACTIVE' : 'ACTIVE'"
        />
        <app-kpi-card
          [label]="isThai() ? 'รอ HR ตรวจผล' : 'HR review'"
          [value]="'' + reviewCount()"
          [meta]="isThai() ? 'สถานะ HR_REVIEW' : 'HR_REVIEW'"
        />
        <app-kpi-card
          [label]="isThai() ? 'ผ่านฝึกงานแล้ว' : 'Passed'"
          [value]="'' + passedCount()"
          [meta]="isThai() ? 'ออกใบรับรองได้' : 'Ready for cert'"
        />
      </div>

      @if (errorMessage()) {
        <div class="sr-alert sr-alert--danger" role="alert">
          <span>{{ errorMessage() }}</span>
          <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="load()">{{ isThai() ? 'ลองใหม่' : 'Retry' }}</button>
        </div>
      }

      @if (toastMessage()) {
        <div class="sr-alert sr-alert--info" role="status">{{ toastMessage() }}</div>
      }

      <div class="sr-table-panel">
        <div class="sr-table-toolbar sr-panel-toolbar-divider" style="display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap;">
          <div style="display: flex; align-items: center; gap: 10px; flex-wrap: wrap; flex: 1; min-width: 260px;">
            <input
              type="search"
              class="sr-field-input"
              style="width: 260px; max-width: 100%; height: 36px;"
              [ngModel]="search()"
              (ngModelChange)="search.set($event)"
              (keyup.enter)="load()"
              [placeholder]="isThai() ? 'ค้นหาชื่อ / รหัส / มหาวิทยาลัย...' : 'Search name, code, university...'"
            />
            <div style="width: 190px; flex-shrink: 0;">
              <app-select-dropdown
                [options]="statusFilterOptions()"
                [value]="statusFilter()"
                (valueChange)="statusFilter.set($event); load()"
                [ariaLabel]="isThai() ? 'กรองสถานะ' : 'Filter status'"
              />
            </div>
          </div>
          <div class="sr-segmented" role="tablist" style="flex-shrink: 0;">
            <button type="button" class="sr-segmented__btn" [class.is-active]="!mineOnly()" (click)="mineOnly.set(false); load()">
              {{ isThai() ? 'ทั้งหมด' : 'All' }}
            </button>
            <button type="button" class="sr-segmented__btn" [class.is-active]="mineOnly()" (click)="mineOnly.set(true); load()">
              {{ isThai() ? 'น้องที่ฉันดูแล (HR)' : 'My Interns (HR)' }}
            </button>
          </div>
        </div>

        @if (loading()) {
          <div class="sr-table-empty" style="padding: 36px; text-align: center;">{{ isThai() ? 'กำลังโหลดข้อมูล...' : 'Loading...' }}</div>
        } @else if (items().length === 0) {
          <app-empty-state
            [title]="isThai() ? 'ยังไม่มีรายการนักศึกษาฝึกงาน' : 'No internships found'"
            [actionLabel]="isThai() ? 'เพิ่มนักศึกษาฝึกงาน' : 'Add Intern'"
            (action)="openCreate()"
          />
        } @else {
          <div class="sr-emp-card-grid" style="grid-template-columns: repeat(auto-fit, minmax(360px, 1fr));">
            @for (item of items(); track item.id) {
              <article class="sr-emp-card">
                <div class="sr-emp-card__head" style="align-items: center;">
                  <div class="sr-emp-cell" style="min-width: 0; flex: 1;">
                    <app-avatar [name]="item.fullNameTh || item.fullNameEn || 'I'" size="lg" shape="rounded" />
                    <div style="min-width: 0; flex: 1;">
                      <div class="sr-cell-strong sr-vote-truncate">{{ item.fullNameTh }}</div>
                      <div class="sr-mono-id">{{ item.internCode }} · {{ item.internshipType }}</div>
                    </div>
                  </div>
                  <app-status-indicator [tone]="toneOf(item.status)" [label]="item.status" />
                </div>

                <div class="sr-emp-card__meta">
                  <div style="min-width: 0;">
                    <div class="sr-cell-sub">{{ isThai() ? 'มหาวิทยาลัย' : 'University' }}</div>
                    <div class="sr-vote-truncate" [title]="item.university || '-'">{{ item.university || '-' }}</div>
                  </div>
                  <div style="min-width: 0;">
                    <div class="sr-cell-sub">{{ isThai() ? 'แผนก / ตำแหน่ง' : 'Dept / Role' }}</div>
                    <div class="sr-vote-truncate" [title]="(item.positionTitle || '-') + ' · ' + (item.departmentName || '-')">
                      {{ item.positionTitle || '-' }}
                    </div>
                    <div class="sr-cell-sub sr-vote-truncate">{{ item.departmentName || '-' }}</div>
                  </div>
                </div>

                <div class="sr-emp-card__meta" style="padding-top: 8px;">
                  <div style="min-width: 0;">
                    <div class="sr-cell-sub">{{ isThai() ? 'พี่เลี้ยง / HR ประจำตัว' : 'Mentor / HR Owner' }}</div>
                    <div class="sr-vote-truncate">{{ item.mentorName || '-' }}</div>
                    <div class="sr-cell-sub sr-vote-truncate">HR: {{ item.hrOwnerName || '-' }}</div>
                  </div>
                  <div style="text-align: right;">
                    <div class="sr-cell-sub">{{ isThai() ? 'คะแนนรวม' : 'Score' }}</div>
                    <div class="tabular-nums" style="font-size: 1.0625rem; font-weight: 600;">
                      {{ item.evalWeightedTotal !== null ? item.evalWeightedTotal : '—' }}
                    </div>
                    <div class="sr-cell-sub tabular-nums">{{ item.totalDays }} {{ isThai() ? 'วัน' : 'days' }}</div>
                  </div>
                </div>

                <div class="sr-emp-card__foot" style="flex-wrap: wrap; gap: 8px;">
                  <span class="sr-cell-sub tabular-nums">{{ item.startDate }} – {{ item.endDate }}</span>
                  <span class="sr-row-inline">
                    <button type="button" class="sr-link-btn" (click)="openReview(item)">{{ isThai() ? 'ตรวจผล' : 'Review' }}</button>
                    @if (item.status === 'PASSED') {
                      @if (item.hasCertificate) {
                        <a class="sr-link-btn" [routerLink]="['/hrm/internships', item.id, 'certificate']">{{ isThai() ? 'พิมพ์ใบรับรอง' : 'Print Cert' }}</a>
                      } @else {
                        <button type="button" class="sr-link-btn" (click)="issueCert(item)">{{ isThai() ? 'ออกใบรับรอง' : 'Issue Cert' }}</button>
                      }
                    }
                    <button type="button" class="sr-link-btn" (click)="openEdit(item)">{{ isThai() ? 'แก้ไข' : 'Edit' }}</button>
                    <button type="button" class="sr-link-btn" (click)="remove(item)">{{ isThai() ? 'ลบ' : 'Delete' }}</button>
                  </span>
                </div>
              </article>
            }
          </div>
        }
      </div>

      <!-- Create / Edit Drawer -->
      <app-slide-over-drawer
        [open]="formOpen()"
        [title]="editingId() ? (isThai() ? 'แก้ไขข้อมูลนักศึกษาฝึกงาน' : 'Edit Intern') : (isThai() ? 'เพิ่มนักศึกษาฝึกงาน' : 'Add Intern')"
        (close)="formOpen.set(false)"
      >
        <form class="sr-form-stack" (ngSubmit)="save()">
          <div class="sr-form-grid-2">
            <div>
              <label class="sr-field-label">{{ isThai() ? 'รหัสฝึกงาน' : 'Intern Code' }}</label>
              <input class="sr-field-input" [(ngModel)]="form.internCode" name="internCode" [disabled]="!!editingId()" placeholder="INT-2026-001" required />
            </div>
            <div>
              <label class="sr-field-label">{{ isThai() ? 'ประเภท' : 'Type' }}</label>
              <app-select-dropdown [options]="typeOptions" [value]="form.internshipType" (valueChange)="form.internshipType = $any($event)" ariaLabel="Internship Type" />
            </div>
          </div>
          <div class="sr-form-grid-2">
            <div>
              <label class="sr-field-label">{{ isThai() ? 'ชื่อ-นามสกุล (ไทย)' : 'Full Name (TH)' }}</label>
              <input class="sr-field-input" [(ngModel)]="form.fullNameTh" name="fullNameTh" required />
            </div>
            <div>
              <label class="sr-field-label">{{ isThai() ? 'ชื่อ-นามสกุล (อังกฤษ)' : 'Full Name (EN)' }}</label>
              <input class="sr-field-input" [(ngModel)]="form.fullNameEn" name="fullNameEn" />
            </div>
          </div>
          <div class="sr-form-grid-2">
            <div>
              <label class="sr-field-label">{{ isThai() ? 'มหาวิทยาลัย' : 'University' }}</label>
              <input class="sr-field-input" [(ngModel)]="form.university" name="university" required />
            </div>
            <div>
              <label class="sr-field-label">{{ isThai() ? 'คณะ/สาขา' : 'Faculty' }}</label>
              <input class="sr-field-input" [(ngModel)]="form.faculty" name="faculty" />
            </div>
          </div>
          <div class="sr-form-grid-3">
            <div>
              <label class="sr-field-label">{{ isThai() ? 'รหัสนักศึกษา' : 'Student Code' }}</label>
              <input class="sr-field-input" [(ngModel)]="form.studentCode" name="studentCode" />
            </div>
            <div>
              <label class="sr-field-label">{{ isThai() ? 'แผนก' : 'Department' }}</label>
              <input class="sr-field-input" [(ngModel)]="form.departmentName" name="departmentName" required />
            </div>
            <div>
              <label class="sr-field-label">{{ isThai() ? 'ตำแหน่ง' : 'Position' }}</label>
              <input class="sr-field-input" [(ngModel)]="form.positionTitle" name="positionTitle" required />
            </div>
          </div>
          <div>
            <label class="sr-field-label">{{ isThai() ? 'หัวข้อโปรเจกต์ / งานที่รับผิดชอบ' : 'Project Title' }}</label>
            <input class="sr-field-input" [(ngModel)]="form.projectTitle" name="projectTitle" />
          </div>
          <div class="sr-form-grid-3">
            <div>
              <label class="sr-field-label">{{ isThai() ? 'วันเริ่มฝึกงาน' : 'Start Date' }}</label>
              <input class="sr-field-input" type="date" [(ngModel)]="form.startDate" name="startDate" required />
            </div>
            <div>
              <label class="sr-field-label">{{ isThai() ? 'วันสิ้นสุด (วันหมดอายุ ID)' : 'End Date' }}</label>
              <input class="sr-field-input" type="date" [(ngModel)]="form.endDate" name="endDate" required />
            </div>
            <div>
              <label class="sr-field-label">{{ isThai() ? 'เบี้ยเลี้ยง/วัน (บาท)' : 'Daily Allowance' }}</label>
              <input class="sr-field-input" type="number" [(ngModel)]="form.dailyAllowance" name="dailyAllowance" min="0" />
            </div>
          </div>
          <div class="sr-form-grid-2">
            <div>
              <label class="sr-field-label">
                {{ isThai() ? 'พี่เลี้ยง (Mentor)' : 'Mentors' }}
                @if (selectedMentorIds().length > 0) {
                  <span class="sr-cell-sub">({{ selectedMentorIds().length }})</span>
                }
              </label>
              <div style="border: 1px solid var(--border-subtle); border-radius: var(--radius-sm); background: var(--bg-surface); max-height: 168px; overflow-y: auto; padding: 6px 8px; display: flex; flex-direction: column; gap: 4px;">
                @if (employeeList().length === 0) {
                  <span class="sr-cell-sub" style="padding: 4px;">{{ isThai() ? 'ไม่มีรายชื่อพนักงาน' : 'No employees' }}</span>
                } @else {
                  @for (emp of employeeList(); track emp.id) {
                    <label style="display: flex; align-items: center; gap: 8px; padding: 4px 6px; border-radius: var(--radius-sm); cursor: pointer; font-size: 0.84rem;">
                      <input
                        type="checkbox"
                        [checked]="selectedMentorIds().includes(emp.id)"
                        (change)="toggleAssignee('mentor', emp.id)"
                      />
                      <span style="min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">{{ emp.fullNameTh }}</span>
                    </label>
                  }
                }
              </div>
              @if (form.mentorName) {
                <div class="sr-cell-sub" style="margin-top: 4px;">{{ form.mentorName }}</div>
              }
            </div>

            <div>
              <label class="sr-field-label">
                {{ isThai() ? 'HR ประจำตัว (HR Owner)' : 'HR Owners' }}
                @if (selectedHrIds().length > 0) {
                  <span class="sr-cell-sub">({{ selectedHrIds().length }})</span>
                }
              </label>
              <div style="border: 1px solid var(--border-subtle); border-radius: var(--radius-sm); background: var(--bg-surface); max-height: 168px; overflow-y: auto; padding: 6px 8px; display: flex; flex-direction: column; gap: 4px;">
                @if (employeeList().length === 0) {
                  <span class="sr-cell-sub" style="padding: 4px;">{{ isThai() ? 'ไม่มีรายชื่อพนักงาน' : 'No employees' }}</span>
                } @else {
                  @for (emp of employeeList(); track emp.id) {
                    <label style="display: flex; align-items: center; gap: 8px; padding: 4px 6px; border-radius: var(--radius-sm); cursor: pointer; font-size: 0.84rem;">
                      <input
                        type="checkbox"
                        [checked]="selectedHrIds().includes(emp.id)"
                        (change)="toggleAssignee('hr', emp.id)"
                      />
                      <span style="min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">{{ emp.fullNameTh }}</span>
                    </label>
                  }
                }
              </div>
              @if (form.hrOwnerName) {
                <div class="sr-cell-sub" style="margin-top: 4px;">{{ form.hrOwnerName }}</div>
              }
            </div>
          </div>
          <div class="sr-form-grid-2">
            <div>
              <label class="sr-field-label">{{ isThai() ? 'อีเมล' : 'Email' }}</label>
              <input class="sr-field-input" type="email" [(ngModel)]="form.email" name="email" />
            </div>
            <div>
              <label class="sr-field-label">{{ isThai() ? 'เบอร์โทร' : 'Phone' }}</label>
              <input class="sr-field-input" [(ngModel)]="form.phone" name="phone" />
            </div>
          </div>
          <div class="sr-drawer-footer">
            <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="formOpen.set(false)">{{ isThai() ? 'ยกเลิก' : 'Cancel' }}</button>
            <button type="submit" class="sr-btn sr-btn--primary sr-btn--sm" [disabled]="saving()">{{ isThai() ? 'บันทึก' : 'Save' }}</button>
          </div>
        </form>
      </app-slide-over-drawer>

      <!-- HR Review / Override Drawer -->
      <app-slide-over-drawer
        [open]="!!reviewTarget()"
        [title]="reviewTarget() ? (isThai() ? 'ตรวจผลประเมิน: ' : 'HR Review: ') + reviewTarget()!.fullNameTh : ''"
        (close)="reviewTarget.set(null)"
      >
        @if (reviewTarget(); as t) {
          <form class="sr-form-stack" (ngSubmit)="submitReview()">
            <div class="sr-panel" style="padding: 12px 14px; font-size: 0.84rem;">
              <div><strong>{{ isThai() ? 'ผลจากพี่เลี้ยง:' : 'Mentor Evaluation:' }}</strong> {{ t.evalWeightedTotal ?? '-' }} / 100</div>
              <div class="sr-cell-sub">{{ t.evalSubmittedBy ? t.evalSubmittedBy + ' · ' : '' }}{{ t.evalComment || (isThai() ? 'ยังไม่มีผลประเมิน' : 'Not evaluated yet') }}</div>
            </div>
            <div>
              <label class="sr-field-label">{{ isThai() ? 'คำตัดสินของ HR' : 'Decision' }}</label>
              <app-select-dropdown [options]="decisionOptions()" [value]="reviewForm.decisionStatus" (valueChange)="reviewForm.decisionStatus = $any($event)" ariaLabel="Decision" />
            </div>
            <div class="sr-form-grid-3">
              <div>
                <label class="sr-field-label">{{ config().criterion1Label }} ({{ config().criterion1Weight }}%)</label>
                <input class="sr-field-input" type="number" min="0" max="100" [(ngModel)]="reviewForm.overrideScore1" name="os1" placeholder="-" />
              </div>
              <div>
                <label class="sr-field-label">{{ config().criterion2Label }} ({{ config().criterion2Weight }}%)</label>
                <input class="sr-field-input" type="number" min="0" max="100" [(ngModel)]="reviewForm.overrideScore2" name="os2" placeholder="-" />
              </div>
              <div>
                <label class="sr-field-label">{{ config().criterion3Label }} ({{ config().criterion3Weight }}%)</label>
                <input class="sr-field-input" type="number" min="0" max="100" [(ngModel)]="reviewForm.overrideScore3" name="os3" placeholder="-" />
              </div>
            </div>
            <div>
              <label class="sr-field-label">{{ isThai() ? 'เหตุผลหากแก้ไข/Override คะแนน' : 'Override Reason (if scores changed)' }}</label>
              <input class="sr-field-input" [(ngModel)]="reviewForm.overrideReason" name="overrideReason" />
            </div>
            <div>
              <label class="sr-field-label">{{ isThai() ? 'หมายเหตุถึงพี่เลี้ยง / บันทึก HR' : 'HR Review Note' }}</label>
              <textarea class="sr-field-input" rows="3" [(ngModel)]="reviewForm.reviewNote" name="reviewNote"></textarea>
            </div>
            <div class="sr-drawer-footer">
              <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="reviewTarget.set(null)">{{ isThai() ? 'ยกเลิก' : 'Cancel' }}</button>
              <button type="submit" class="sr-btn sr-btn--primary sr-btn--sm" [disabled]="saving()">{{ isThai() ? 'บันทึกผลตรวจ' : 'Save Review' }}</button>
            </div>
          </form>
        }
      </app-slide-over-drawer>

      <!-- Config Drawer -->
      <app-slide-over-drawer
        [open]="configOpen()"
        [title]="isThai() ? 'ตั้งค่าเกณฑ์ประเมิน & ใบรับรอง' : 'Evaluation & Certificate Config'"
        (close)="configOpen.set(false)"
      >
        <form class="sr-form-stack" (ngSubmit)="saveConfig()">
          <div class="sr-form-grid-2">
            <div><label class="sr-field-label">หัวข้อ 1</label><input class="sr-field-input" [(ngModel)]="configForm.criterion1Label" name="c1l" required /></div>
            <div><label class="sr-field-label">น้ำหนัก 1 (%)</label><input class="sr-field-input" type="number" [(ngModel)]="configForm.criterion1Weight" name="c1w" required /></div>
          </div>
          <div class="sr-form-grid-2">
            <div><label class="sr-field-label">หัวข้อ 2</label><input class="sr-field-input" [(ngModel)]="configForm.criterion2Label" name="c2l" required /></div>
            <div><label class="sr-field-label">น้ำหนัก 2 (%)</label><input class="sr-field-input" type="number" [(ngModel)]="configForm.criterion2Weight" name="c2w" required /></div>
          </div>
          <div class="sr-form-grid-2">
            <div><label class="sr-field-label">หัวข้อ 3</label><input class="sr-field-input" [(ngModel)]="configForm.criterion3Label" name="c3l" required /></div>
            <div><label class="sr-field-label">น้ำหนัก 3 (%)</label><input class="sr-field-input" type="number" [(ngModel)]="configForm.criterion3Weight" name="c3w" required /></div>
          </div>
          <div class="sr-form-grid-2">
            <div><label class="sr-field-label">เกณฑ์คะแนนผ่าน</label><input class="sr-field-input" type="number" [(ngModel)]="configForm.passScoreThreshold" name="pass" required /></div>
            <div><label class="sr-field-label">คำนำหน้าเลขใบรับรอง</label><input class="sr-field-input" [(ngModel)]="configForm.certificatePrefix" name="pfx" required /></div>
          </div>
          <div><label class="sr-field-label">ชื่อบริษัทบนใบรับรอง</label><input class="sr-field-input" [(ngModel)]="configForm.companyDisplayName" name="comp" required /></div>
          <div class="sr-form-grid-2">
            <div><label class="sr-field-label">ชื่อผู้ลงนาม</label><input class="sr-field-input" [(ngModel)]="configForm.defaultSignerName" name="sn" required /></div>
            <div><label class="sr-field-label">ตำแหน่งผู้ลงนาม</label><input class="sr-field-input" [(ngModel)]="configForm.defaultSignerTitle" name="st" required /></div>
          </div>
          <div class="sr-drawer-footer">
            <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="configOpen.set(false)">{{ isThai() ? 'ยกเลิก' : 'Cancel' }}</button>
            <button type="submit" class="sr-btn sr-btn--primary sr-btn--sm" [disabled]="saving()">{{ isThai() ? 'บันทึกการตั้งค่า' : 'Save Config' }}</button>
          </div>
        </form>
      </app-slide-over-drawer>
    </div>
  `,
})
export class HrmInternshipsPageComponent implements OnInit {
  private readonly api = inject(InternshipsApi);
  private readonly hrmApi = inject(HrmApi);
  private readonly destroyRef = inject(DestroyRef);
  private readonly lang = inject(LanguageService);
  protected readonly isThai = computed(() => this.lang.language() === 'th');
  protected readonly fmtMoney = formatCurrencyThb;

  protected readonly items = signal<HrmInternshipDto[]>([]);
  protected readonly activeCount = computed(() =>
    this.items().filter((i) => i.status === 'ACTIVE').length,
  );
  protected readonly reviewCount = computed(() =>
    this.items().filter((i) => i.status === 'HR_REVIEW').length,
  );
  protected readonly passedCount = computed(() =>
    this.items().filter((i) => i.status === 'PASSED').length,
  );
  protected readonly employeeList = signal<{ id: string; fullNameTh: string }[]>([]);
  protected readonly config = signal<HrmInternshipConfigDto>({
    criterion1Label: 'Technical',
    criterion1Weight: 40,
    criterion2Label: 'Responsibility',
    criterion2Weight: 30,
    criterion3Label: 'Teamwork',
    criterion3Weight: 30,
    passScoreThreshold: 60,
    certificatePrefix: 'CERT-INT',
    defaultSignerName: 'ฝ่ายทรัพยากรบุคคล',
    defaultSignerTitle: 'Head of People & HR',
    companyDisplayName: 'StrataRise Co., Ltd.',
  });

  protected readonly loading = signal(false);
  protected readonly saving = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly toastMessage = signal<string | null>(null);
  protected readonly search = signal('');
  protected readonly statusFilter = signal('ALL');
  protected readonly mineOnly = signal(false);

  protected readonly formOpen = signal(false);
  protected readonly editingId = signal<string | null>(null);
  protected readonly configOpen = signal(false);
  protected readonly reviewTarget = signal<HrmInternshipDto | null>(null);

  protected form = this.emptyForm();
  protected configForm: HrmInternshipConfigDto = { ...this.config() };
  protected reviewForm: {
    decisionStatus: 'PASSED' | 'FAILED' | 'PENDING_EVALUATION' | 'TERMINATED';
    reviewNote: string;
    overrideReason: string;
    overrideScore1: number | null;
    overrideScore2: number | null;
    overrideScore3: number | null;
  } = {
    decisionStatus: 'PASSED',
    reviewNote: '',
    overrideReason: '',
    overrideScore1: null,
    overrideScore2: null,
    overrideScore3: null,
  };

  protected readonly typeOptions: ComboOption[] = [
    { value: 'INTERNSHIP', label: 'INTERNSHIP (ฝึกงานทั่วไป)' },
    { value: 'CO_OP', label: 'CO_OP (สหกิจศึกษา)' },
  ];

  protected readonly statusFilterOptions = computed<ComboOption[]>(() => [
    { value: 'ALL', label: this.isThai() ? 'ทุกสถานะ' : 'All statuses' },
    { value: 'ACTIVE', label: 'ACTIVE' },
    { value: 'PENDING_EVALUATION', label: 'PENDING_EVALUATION' },
    { value: 'HR_REVIEW', label: 'HR_REVIEW' },
    { value: 'PASSED', label: 'PASSED' },
    { value: 'FAILED', label: 'FAILED' },
  ]);

  protected readonly decisionOptions = computed<ComboOption[]>(() => [
    { value: 'PASSED', label: this.isThai() ? 'PASSED (ผ่านฝึกงาน)' : 'PASSED' },
    { value: 'FAILED', label: this.isThai() ? 'FAILED (ไม่ผ่าน)' : 'FAILED' },
    { value: 'PENDING_EVALUATION', label: this.isThai() ? 'ส่งกลับให้พี่เลี้ยงแก้' : 'Return to Mentor' },
    { value: 'TERMINATED', label: this.isThai() ? 'TERMINATED (ยุติกลางคัน)' : 'TERMINATED' },
  ]);

  protected readonly employeeOptions = computed<ComboOption[]>(() => [
    { value: '', label: this.isThai() ? '-- ไม่ระบุ --' : '-- None --' },
    ...this.employeeList().map((e) => ({ value: e.id, label: e.fullNameTh })),
  ]);

  ngOnInit(): void {
    this.load();
    this.api.getConfig().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (c) => this.config.set(c),
      error: () => {},
    });
    this.hrmApi.getEmployees().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (list) => this.employeeList.set(list.map((e) => ({ id: e.id, fullNameTh: e.fullNameTh }))),
      error: () => {},
    });
  }

  protected load(): void {
    this.loading.set(true);
    this.errorMessage.set(null);
    this.api
      .list({
        status: this.statusFilter() === 'ALL' ? undefined : this.statusFilter(),
        search: this.search().trim() || undefined,
        mine: this.mineOnly(),
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (rows) => {
          this.items.set(rows);
          this.loading.set(false);
        },
        error: (err) => {
          this.loading.set(false);
          this.errorMessage.set(err?.error?.message || 'ไม่สามารถโหลดข้อมูลนักศึกษาฝึกงานได้');
        },
      });
  }

  protected readonly selectedMentorIds = signal<string[]>([]);
  protected readonly selectedHrIds = signal<string[]>([]);

  protected openCreate(): void {
    this.editingId.set(null);
    this.form = this.emptyForm();
    this.selectedMentorIds.set([]);
    this.selectedHrIds.set([]);
    this.formOpen.set(true);
  }

  protected openEdit(item: HrmInternshipDto): void {
    this.editingId.set(item.id);
    this.form = {
      internCode: item.internCode,
      fullNameTh: item.fullNameTh,
      fullNameEn: item.fullNameEn,
      email: item.email,
      phone: item.phone,
      university: item.university,
      faculty: item.faculty,
      studentCode: item.studentCode,
      internshipType: item.internshipType,
      departmentName: item.departmentName,
      positionTitle: item.positionTitle,
      projectTitle: item.projectTitle,
      startDate: item.startDate,
      endDate: item.endDate,
      dailyAllowance: item.dailyAllowance,
      mentorEmployeeId: item.mentorEmployeeId,
      mentorName: item.mentorName,
      teamLeadEmployeeId: item.teamLeadEmployeeId,
      teamLeadName: item.teamLeadName,
      hrOwnerEmployeeId: item.hrOwnerEmployeeId,
      hrOwnerName: item.hrOwnerName,
      status: item.status,
    };
    this.selectedMentorIds.set(this.resolveSelectedIds(item.mentorEmployeeId, item.mentorName));
    this.selectedHrIds.set(this.resolveSelectedIds(item.hrOwnerEmployeeId, item.hrOwnerName));
    this.formOpen.set(true);
  }

  private resolveSelectedIds(primaryId: string | null | undefined, namesCsv: string | null | undefined): string[] {
    const ids = new Set<string>();
    if (primaryId) ids.add(primaryId);
    const names = (namesCsv ?? '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    for (const n of names) {
      const match = this.employeeList().find((e) => e.fullNameTh.trim() === n);
      if (match) ids.add(match.id);
    }
    return Array.from(ids);
  }

  protected toggleAssignee(role: 'mentor' | 'hr', empId: string): void {
    const current = role === 'mentor' ? this.selectedMentorIds() : this.selectedHrIds();
    const next = current.includes(empId)
      ? current.filter((id) => id !== empId)
      : [...current, empId];
    const names = next
      .map((id) => this.employeeList().find((e) => e.id === id)?.fullNameTh)
      .filter((x): x is string => !!x);

    if (role === 'mentor') {
      this.selectedMentorIds.set(next);
      this.form.mentorEmployeeId = next[0] ?? null;
      this.form.mentorName = names.join(', ');
    } else {
      this.selectedHrIds.set(next);
      this.form.hrOwnerEmployeeId = next[0] ?? null;
      this.form.hrOwnerName = names.join(', ');
    }
  }

  protected save(): void {
    this.saving.set(true);
    this.errorMessage.set(null);
    const id = this.editingId();
    const req$ = id ? this.api.update(id, this.form) : this.api.create(this.form);
    req$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.saving.set(false);
        this.formOpen.set(false);
        this.toastMessage.set(id ? 'บันทึกการแก้ไขเรียบร้อย' : 'เพิ่มนักศึกษาฝึกงานเรียบร้อย');
        this.load();
      },
      error: (err) => {
        this.saving.set(false);
        this.errorMessage.set(err?.error?.message || 'บันทึกข้อมูลไม่สำเร็จ');
      },
    });
  }

  protected remove(item: HrmInternshipDto): void {
    this.api.delete(item.id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.toastMessage.set(`ลบ ${item.internCode} เรียบร้อย`);
        this.load();
      },
      error: (err) => this.errorMessage.set(err?.error?.message || 'ลบข้อมูลไม่สำเร็จ'),
    });
  }

  protected openReview(item: HrmInternshipDto): void {
    this.reviewTarget.set(item);
    this.reviewForm = {
      decisionStatus: item.status === 'FAILED' ? 'FAILED' : 'PASSED',
      reviewNote: item.hrReviewNote || '',
      overrideReason: item.overrideReason || '',
      overrideScore1: item.evalScore1,
      overrideScore2: item.evalScore2,
      overrideScore3: item.evalScore3,
    };
  }

  protected submitReview(): void {
    const t = this.reviewTarget();
    if (!t) return;
    this.saving.set(true);
    const changedScore =
      this.reviewForm.overrideScore1 !== t.evalScore1 ||
      this.reviewForm.overrideScore2 !== t.evalScore2 ||
      this.reviewForm.overrideScore3 !== t.evalScore3;

    this.api
      .hrReview(t.id, {
        decisionStatus: this.reviewForm.decisionStatus,
        reviewNote: this.reviewForm.reviewNote,
        overrideReason: this.reviewForm.overrideReason || null,
        overrideScore1: changedScore ? this.reviewForm.overrideScore1 : null,
        overrideScore2: changedScore ? this.reviewForm.overrideScore2 : null,
        overrideScore3: changedScore ? this.reviewForm.overrideScore3 : null,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.saving.set(false);
          this.reviewTarget.set(null);
          this.toastMessage.set('บันทึกผลการตรวจสอบเรียบร้อย');
          this.load();
        },
        error: (err) => {
          this.saving.set(false);
          this.errorMessage.set(err?.error?.message || 'บันทึกผลไม่สำเร็จ');
        },
      });
  }

  protected issueCert(item: HrmInternshipDto): void {
    this.api.issueCertificate(item.id, {}).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (cert) => {
        this.toastMessage.set(`ออกใบรับรอง ${cert.certificateNumber} เรียบร้อย`);
        this.load();
      },
      error: (err) => this.errorMessage.set(err?.error?.message || 'ไม่สามารถออกใบรับรองได้'),
    });
  }

  protected openConfig(): void {
    this.configForm = { ...this.config() };
    this.configOpen.set(true);
  }

  protected saveConfig(): void {
    this.saving.set(true);
    this.api.updateConfig(this.configForm).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (updated) => {
        this.saving.set(false);
        this.config.set(updated);
        this.configOpen.set(false);
        this.toastMessage.set('อัปเดตเกณฑ์การประเมินและใบรับรองแล้ว');
      },
      error: (err) => {
        this.saving.set(false);
        this.errorMessage.set(err?.error?.message || 'บันทึกการตั้งค่าไม่สำเร็จ');
      },
    });
  }

  protected toneOf(status: InternshipStatus): StatusTone {
    switch (status) {
      case 'PASSED':
        return 'success';
      case 'HR_REVIEW':
      case 'PENDING_EVALUATION':
        return 'warning';
      case 'FAILED':
      case 'TERMINATED':
        return 'danger';
      default:
        return 'info';
    }
  }

  private emptyForm() {
    const today = new Date().toISOString().slice(0, 10);
    return {
      internCode: '',
      fullNameTh: '',
      fullNameEn: '',
      email: '',
      phone: '',
      university: '',
      faculty: '',
      studentCode: '',
      internshipType: 'INTERNSHIP' as InternshipType,
      departmentName: '',
      positionTitle: '',
      projectTitle: '',
      startDate: today,
      endDate: today,
      dailyAllowance: 0,
      mentorEmployeeId: null as string | null,
      mentorName: '',
      teamLeadEmployeeId: null as string | null,
      teamLeadName: '',
      hrOwnerEmployeeId: null as string | null,
      hrOwnerName: '',
      status: 'ACTIVE' as InternshipStatus,
    };
  }
}
