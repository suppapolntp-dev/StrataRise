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
import { HrmApi } from '../../../api/hrm.api';
import { SlideOverDrawerComponent } from '../../../component/drawer/slide-over-drawer.component';
import { EmptyStateComponent } from '../../../component/empty-state/empty-state.component';
import { KpiCardComponent } from '../../../component/kpi-card/kpi-card.component';
import { ComboOption, SelectDropdownComponent } from '../../../component/select-dropdown/select-dropdown.component';
import { StatusIndicatorComponent, StatusTone } from '../../../component/status-indicator/status-indicator.component';
import { UnderlineTabItem, UnderlineTabsComponent } from '../../../component/underline-tabs/underline-tabs.component';
import { LanguageService } from '../../../core/i18n/language.service';
import { formatDateShort } from '../../../core/utils/core-format';
import {
  HrmKpiCriterionDto,
  HrmKpiCycleDto,
  HrmKpiScoreboardDto,
  HrmKpiSubmissionDto,
} from '../../../types/hrm/hrm.types';

type KpiTabId = 'criteria' | 'scoreboard' | 'submissions';

@Component({
  selector: 'app-hrm-kpi-page',
  imports: [
    FormsModule,
    KpiCardComponent,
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
          <div class="sr-title-row">
            <h1 class="sr-page-title">{{ isThai() ? 'เกณฑ์ & ประเมิน KPI รวม' : 'KPI Criteria & Composite Score' }}</h1>
            <span class="sr-title-count">{{ cycles().length }}</span>
          </div>
          <p class="sr-page-subtitle">
            {{
              isThai()
                ? 'กำหนดรอบประเมินและเกณฑ์การโหวต พร้อมคำนวณคะแนนรวมจากเวลาเข้างาน งานที่ทำจริง และผลโหวตอัตโนมัติ'
                : 'Configure evaluation cycles and voting criteria blended with real attendance and work task history'
            }}
          </p>
        </div>
        <div class="sr-header-actions">
          <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="loadCycles()">
            {{ isThai() ? 'รีเฟรช' : 'Refresh' }}
          </button>
          <button type="button" class="sr-btn sr-btn--primary sr-btn--sm" (click)="openCycleCreate()">
            {{ isThai() ? 'สร้างรอบประเมิน' : 'New Cycle' }}
          </button>
        </div>
      </header>

      @if (errorMessage()) {
        <div class="sr-error-banner" role="alert">
          <app-status-indicator tone="danger" [label]="isThai() ? 'โหลดข้อมูล KPI ไม่สำเร็จ' : 'Failed to load KPI data'" />
          <p class="sr-error-banner__detail">{{ errorMessage() }}</p>
          <div>
            <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="loadCycles()">
              {{ isThai() ? 'ลองใหม่' : 'Retry' }}
            </button>
          </div>
        </div>
      } @else {
        <div class="sr-kpi-band sr-kpi-band--4">
          <app-kpi-card
            [label]="isThai() ? 'รอบประเมินทั้งหมด' : 'Evaluation cycles'"
            [value]="'' + cycles().length"
            [meta]="selectedCycle() ? selectedCycle()!.cycleCode : '-'"
          />
          <app-kpi-card
            [label]="isThai() ? 'เกณฑ์โหวตในรอบนี้' : 'Criteria count'"
            [value]="'' + criteria().length"
            [meta]="isThai() ? 'รวมน้ำหนัก ' + totalCriteriaWeight() + '%' : 'Total weight ' + totalCriteriaWeight() + '%'"
          />
          <app-kpi-card
            [label]="isThai() ? 'จำนวนผลโหวต' : 'Vote submissions'"
            [value]="'' + submissions().length"
            [meta]="isThai() ? 'บันทึกในรอบนี้' : 'Recorded in cycle'"
          />
          <app-kpi-card
            [label]="isThai() ? 'คะแนนรวมเฉลี่ย' : 'Avg composite score'"
            [value]="avgCompositeScore() + ''"
            [meta]="isThai() ? 'เต็ม 100 (เข้างาน+งาน+โหวต)' : 'Out of 100 (blended)'"
          />
        </div>

        <app-underline-tabs [tabs]="tabs()" [activeId]="activeTab()" (tabSelect)="onTabChange($event)" />

        @if (activeTab() === 'criteria') {
          <div class="kpi-split-grid">
            <!-- Left: Cycle Selector -->
            <div class="sr-panel" style="padding: 14px; display: flex; flex-direction: column; gap: 10px;">
              <div style="display: flex; align-items: center; justify-content: space-between;">
                <strong style="font-size: 0.875rem;">{{ isThai() ? 'รอบประเมิน' : 'Cycles' }}</strong>
                <button type="button" class="sr-link-btn" (click)="openCycleCreate()">
                  {{ isThai() ? '+ เพิ่มรอบ' : '+ Add' }}
                </button>
              </div>
              @if (isLoading() && cycles().length === 0) {
                <div class="skeleton-block skeleton-row"></div>
                <div class="skeleton-block skeleton-row"></div>
              } @else if (cycles().length === 0) {
                <app-empty-state
                  [title]="isThai() ? 'ยังไม่มีรอบประเมิน KPI' : 'No KPI cycles yet'"
                  [actionLabel]="isThai() ? 'สร้างรอบแรก' : 'Create Cycle'"
                  (action)="openCycleCreate()"
                />
              } @else {
                @for (cycle of cycles(); track cycle.id) {
                  <button
                    type="button"
                    class="kpi-cycle-card"
                    [class.is-selected]="selectedCycleId() === cycle.id"
                    (click)="selectCycle(cycle.id)"
                  >
                    <div style="display: flex; align-items: center; justify-content: space-between; width: 100%; gap: 8px;">
                      <span class="sr-mono-id">{{ cycle.cycleCode }}</span>
                      <app-status-indicator [tone]="cycleTone(cycle.status)" [label]="cycle.status" />
                    </div>
                    <span style="font-weight: 600; font-size: 0.875rem; color: var(--text-primary);">{{ cycle.title }}</span>
                    <span class="sr-cell-sub">
                      {{ cycle.criteriaCount }} {{ isThai() ? 'เกณฑ์' : 'criteria' }} · {{ cycle.totalWeightPercent }}% · {{ cycle.evaluationMode }}
                    </span>
                  </button>
                }
              }
            </div>

            <!-- Right: Criteria Table for Selected Cycle -->
            <div class="sr-table-panel">
              <div class="sr-table-toolbar">
                <div>
                  <strong style="font-size: 0.9375rem;">
                    {{ selectedCycle() ? selectedCycle()!.title : (isThai() ? 'เลือกหรือสร้างรอบประเมิน' : 'Select a cycle') }}
                  </strong>
                  @if (selectedCycle()) {
                    <div class="sr-cell-sub">
                      {{ fmtDate(selectedCycle()!.startDate) }} – {{ fmtDate(selectedCycle()!.endDate) }} ·
                      <span [style.color]="totalCriteriaWeight() === 100 ? 'var(--status-success)' : 'var(--status-warning)'">
                        {{ isThai() ? 'รวมน้ำหนักเกณฑ์โหวต:' : 'Total weight:' }} {{ totalCriteriaWeight() }}%
                      </span>
                    </div>
                  }
                </div>
                @if (selectedCycle()) {
                  <div class="sr-toolbar__right">
                    <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="openCycleEdit(selectedCycle()!)">
                      {{ isThai() ? 'ตั้งค่ารอบ' : 'Edit Cycle' }}
                    </button>
                    <button type="button" class="sr-btn sr-btn--primary sr-btn--sm" (click)="openCriterionCreate()">
                      {{ isThai() ? 'เพิ่มเกณฑ์โหวต' : 'Add Criterion' }}
                    </button>
                  </div>
                }
              </div>

              @if (!selectedCycle()) {
                <app-empty-state [title]="isThai() ? 'กรุณาเลือกรอบประเมินด้านซ้าย' : 'Select a cycle on the left'" />
              } @else if (criteria().length === 0) {
                <app-empty-state
                  [title]="isThai() ? 'ยังไม่ได้กำหนดเกณฑ์โหวตในรอบนี้' : 'No criteria defined yet'"
                  [actionLabel]="isThai() ? 'เพิ่มเกณฑ์แรก' : 'Add Criterion'"
                  (action)="openCriterionCreate()"
                />
              } @else {
                <div class="sr-table-scroll">
                  <table class="sr-table">
                    <thead>
                      <tr>
                        <th>{{ isThai() ? 'ลำดับ' : '#' }}</th>
                        <th>{{ isThai() ? 'เกณฑ์การประเมิน / โหวต' : 'Criterion' }}</th>
                        <th class="col-numeric">{{ isThai() ? 'น้ำหนัก (%)' : 'Weight (%)' }}</th>
                        <th class="col-numeric">{{ isThai() ? 'คะแนนเต็ม' : 'Max Score' }}</th>
                        <th class="col-actions">{{ isThai() ? 'จัดการ' : 'Actions' }}</th>
                      </tr>
                    </thead>
                    <tbody>
                      @for (crit of criteria(); track crit.id) {
                        <tr>
                          <td class="col-code">{{ crit.sortOrder }}</td>
                          <td>
                            <div style="font-weight: 500;">{{ crit.title }}</div>
                            <div class="sr-cell-sub">{{ crit.description || '-' }}</div>
                          </td>
                          <td class="col-numeric">{{ crit.weightPercent }}%</td>
                          <td class="col-numeric">{{ crit.maxScore }}</td>
                          <td class="col-actions">
                            <button type="button" class="sr-link-btn" (click)="openCriterionEdit(crit)">
                              {{ isThai() ? 'แก้ไข' : 'Edit' }}
                            </button>
                            <button type="button" class="sr-link-btn" (click)="removeCriterion(crit.id)">
                              {{ isThai() ? 'ลบ' : 'Delete' }}
                            </button>
                          </td>
                        </tr>
                      }
                    </tbody>
                  </table>
                </div>
                <div class="sr-pagination">
                  <span class="sr-pagination__meta">
                    {{ isThai() ? 'รวมน้ำหนักทั้งหมด' : 'Total weight' }}: <strong>{{ totalCriteriaWeight() }}%</strong>
                    {{ totalCriteriaWeight() === 100 ? (isThai() ? '(ครบ 100%)' : '(Balanced)') : (isThai() ? '(แนะนำให้รวมเท่ากับ 100%)' : '(Target: 100%)') }}
                  </span>
                </div>
              }
            </div>
          </div>
        } @else if (activeTab() === 'scoreboard') {
          <div style="display: flex; flex-direction: column; gap: 12px;">
            <!-- 100%-Locked Coupled Weight Allocation Card -->
            <div class="kpi-alloc-card">
              <div class="kpi-alloc-card__head">
                <div>
                  <strong style="font-size: 0.9375rem;">
                    {{ isThai() ? 'สัดส่วนน้ำหนักคะแนนรวม (ล็อกรวม 100%)' : 'Composite Score Weights (Locked at 100%)' }}
                  </strong>
                  <div class="sr-cell-sub">
                    {{ isThai() ? 'ปรับค่าใดค่าหนึ่ง ระบบจะเกลี่ยส่วนที่เหลือให้อัตโนมัติเพื่อให้ผลรวมเท่ากับ 100% เสมอ' : 'Adjusting any weight auto-rebalances the others to always sum to 100%.' }}
                  </div>
                </div>
                <div class="sr-segmented" role="group" [attr.aria-label]="isThai() ? 'ชุดสัดส่วนสำเร็จรูป' : 'Presets'">
                  <button type="button" class="sr-segmented__btn" [class.is-active]="voteWeight() === 60 && attendanceWeight() === 30 && workWeight() === 10" (click)="applyPreset(60, 30, 10)">60 / 30 / 10</button>
                  <button type="button" class="sr-segmented__btn" [class.is-active]="voteWeight() === 50 && attendanceWeight() === 25 && workWeight() === 25" (click)="applyPreset(50, 25, 25)">50 / 25 / 25</button>
                  <button type="button" class="sr-segmented__btn" [class.is-active]="voteWeight() === 70 && attendanceWeight() === 20 && workWeight() === 10" (click)="applyPreset(70, 20, 10)">70 / 20 / 10</button>
                  <button type="button" class="sr-segmented__btn" [class.is-active]="voteWeight() === 40 && attendanceWeight() === 30 && workWeight() === 30" (click)="applyPreset(40, 30, 30)">40 / 30 / 30</button>
                </div>
              </div>

              <div class="kpi-alloc-bar" aria-label="Weight allocation bar">
                <div class="kpi-alloc-seg kpi-alloc-seg--vote" [style.width.%]="voteWeight()" [title]="'โหวต ' + voteWeight() + '%'"></div>
                <div class="kpi-alloc-seg kpi-alloc-seg--att" [style.width.%]="attendanceWeight()" [title]="'เข้างาน ' + attendanceWeight() + '%'"></div>
                <div class="kpi-alloc-seg kpi-alloc-seg--work" [style.width.%]="workWeight()" [title]="'งานที่ทำ ' + workWeight() + '%'"></div>
              </div>

              <div class="kpi-alloc-legend">
                <div class="kpi-alloc-field">
                  <div class="kpi-alloc-field__head">
                    <span><span class="kpi-alloc-dot" style="background: var(--text-primary);"></span>{{ isThai() ? 'ผลโหวต (เกณฑ์ KPI)' : 'Voting Criteria' }}</span>
                    <span class="kpi-alloc-input-wrap"><input type="number" class="kpi-alloc-input tabular-nums" min="0" max="100" [ngModel]="voteWeight()" (ngModelChange)="setCoupledWeight('vote', +$event)" /><span class="sr-cell-sub">%</span></span>
                  </div>
                </div>
                <div class="kpi-alloc-field">
                  <div class="kpi-alloc-field__head">
                    <span><span class="kpi-alloc-dot" style="background: var(--text-secondary);"></span>{{ isThai() ? 'เวลาเข้างาน' : 'Attendance' }}</span>
                    <span class="kpi-alloc-input-wrap"><input type="number" class="kpi-alloc-input tabular-nums" min="0" max="100" [ngModel]="attendanceWeight()" (ngModelChange)="setCoupledWeight('att', +$event)" /><span class="sr-cell-sub">%</span></span>
                  </div>
                </div>
                <div class="kpi-alloc-field">
                  <div class="kpi-alloc-field__head">
                    <span><span class="kpi-alloc-dot" style="background: var(--text-muted);"></span>{{ isThai() ? 'งานที่ทำจริง' : 'Work Tasks' }}</span>
                    <span class="kpi-alloc-input-wrap"><input type="number" class="kpi-alloc-input tabular-nums" min="0" max="100" [ngModel]="workWeight()" (ngModelChange)="setCoupledWeight('work', +$event)" /><span class="sr-cell-sub">%</span></span>
                  </div>
                </div>
              </div>
            </div>

            <div class="sr-table-panel">
              <div class="sr-table-toolbar">
                <span class="sr-cell-sub">
                  {{
                    isThai()
                      ? 'ระบบ Normalize สัดส่วนอัตโนมัติ (ปัจจุบันรวม: ' + (voteWeight() + attendanceWeight() + workWeight()) + '%) ดึงจากเวลาเข้างานจริง งานที่ตรวจรับผ่านจริง และคะแนนโหวตในรอบนี้'
                      : 'Weights normalize automatically. Scores pull live from attendance records, completed work tasks, and cycle votes.'
                  }}
                </span>
                <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="loadScoreboard()">
                  {{ isThai() ? 'คำนวณใหม่' : 'Recalculate' }}
                </button>
              </div>
              @if (!scoreboard() || scoreboard()!.rows.length === 0) {
                <app-empty-state [title]="isThai() ? 'ยังไม่มีข้อมูลคะแนนรวมในรอบนี้' : 'No scoreboard rows yet'" />
              } @else {
                <div class="sr-table-scroll">
                  <table class="sr-table">
                    <thead>
                      <tr>
                        <th>{{ isThai() ? 'รหัส' : 'Code' }}</th>
                        <th>{{ isThai() ? 'พนักงาน' : 'Employee' }}</th>
                        <th class="col-numeric">{{ isThai() ? 'เข้างาน' : 'Attendance' }}</th>
                        <th class="col-numeric">{{ isThai() ? 'งานที่ทำ' : 'Work Tasks' }}</th>
                        <th class="col-numeric">{{ isThai() ? 'ผลโหวต' : 'Voting' }}</th>
                        <th class="col-numeric">{{ isThai() ? 'คะแนนรวม' : 'Total' }}</th>
                        <th class="col-status">{{ isThai() ? 'เกรด' : 'Grade' }}</th>
                      </tr>
                    </thead>
                    <tbody>
                      @for (row of scoreboard()!.rows; track row.employeeId) {
                        <tr>
                          <td class="col-code"><span class="sr-mono-id">{{ row.employeeCode }}</span></td>
                          <td>
                            <div style="font-weight: 500;">{{ row.fullNameTh }}</div>
                            <div class="sr-cell-sub">{{ row.departmentName }} · {{ row.positionTitle }}</div>
                          </td>
                          <td class="col-numeric">
                            <div>{{ row.attendanceScore }}</div>
                            <div class="sr-cell-sub">{{ row.attendanceOnTimeDays }}/{{ row.attendanceDays }} {{ isThai() ? 'ตรงเวลา' : 'on-time' }}</div>
                          </td>
                          <td class="col-numeric">
                            <div>{{ row.workTaskScore }}</div>
                            <div class="sr-cell-sub">{{ row.workOnTimeCount }}/{{ row.workCompletedCount }} {{ isThai() ? 'ตรงเวลา' : 'done' }}</div>
                          </td>
                          <td class="col-numeric">
                            <div>{{ row.votingScore }}</div>
                            <div class="sr-cell-sub">{{ row.voteCount }} {{ isThai() ? 'โหวต' : 'votes' }}</div>
                          </td>
                          <td class="col-numeric">
                            <span class="kpi-score-bar"><span class="kpi-score-bar__fill" [style.width.%]="row.totalScore"></span></span>
                            <strong>{{ row.totalScore }}</strong>
                          </td>
                          <td class="col-status">
                            <app-status-indicator [tone]="gradeTone(row.grade)" [label]="row.grade" />
                          </td>
                        </tr>
                      }
                    </tbody>
                  </table>
                </div>
                <div class="sr-pagination">
                  <span class="sr-pagination__meta">{{ scoreboard()!.rows.length }} {{ isThai() ? 'พนักงาน' : 'employees' }}</span>
                </div>
              }
            </div>
          </div>
        } @else {
          <!-- KPI Leaderboard & Department Dashboard + Vote History -->
          <div class="kpi-dash-grid">
            <section class="sr-panel" style="padding: 16px;">
              <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px;">
                <strong style="font-size: 0.9375rem;">{{ isThai() ? 'อันดับคะแนน KPI สูงสุด (Top 5)' : 'Top KPI Performers' }}</strong>
                <span class="sr-cell-sub tabular-nums">{{ voteWeight() }}/{{ attendanceWeight() }}/{{ workWeight() }}</span>
              </div>
              @if (topPerformers().length === 0) {
                <app-empty-state [title]="isThai() ? 'ยังไม่มีข้อมูลคะแนน KPI' : 'No KPI scores yet'" />
              } @else {
                <div class="kpi-rank-list">
                  @for (row of topPerformers(); track row.employeeId; let idx = $index) {
                    <div class="kpi-rank-row">
                      <span class="kpi-rank-num">#{{ idx + 1 }}</span>
                      <div style="flex: 1; min-width: 0;">
                        <div class="sr-cell-strong">{{ row.fullNameTh }}</div>
                        <div class="sr-cell-sub">{{ row.departmentName }} · {{ row.positionTitle }}</div>
                      </div>
                      <div style="display: flex; align-items: center; gap: 10px; flex-shrink: 0;">
                        <span class="kpi-score-bar"><span class="kpi-score-bar__fill" [style.width.%]="row.totalScore"></span></span>
                        <strong class="tabular-nums" style="min-width: 38px; text-align: right;">{{ row.totalScore }}</strong>
                        <app-status-indicator [tone]="gradeTone(row.grade)" [label]="row.grade" />
                      </div>
                    </div>
                  }
                </div>
              }
            </section>

            <section class="sr-panel" style="padding: 16px;">
              <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px;">
                <strong style="font-size: 0.9375rem;">{{ isThai() ? 'คะแนนเฉลี่ยแยกตามแผนก' : 'Department Averages' }}</strong>
                <span class="sr-cell-sub tabular-nums">{{ departmentStats().length }} {{ isThai() ? 'แผนก' : 'departments' }}</span>
              </div>
              @if (departmentStats().length === 0) {
                <app-empty-state [title]="isThai() ? 'ยังไม่มีข้อมูลแผนก' : 'No department stats yet'" />
              } @else {
                <div class="kpi-rank-list">
                  @for (dept of departmentStats(); track dept.departmentName) {
                    <div class="kpi-dept-row">
                      <div class="kpi-dept-row__head">
                        <strong style="font-weight: 600;">{{ dept.departmentName }} <span class="sr-cell-sub">({{ dept.count }} {{ isThai() ? 'คน' : 'emp' }})</span></strong>
                        <strong class="tabular-nums">{{ dept.avgTotal }} / 100</strong>
                      </div>
                      <div class="kpi-dept-bar"><div class="kpi-dept-bar__fill" [style.width.%]="dept.avgTotal"></div></div>
                      <div class="sr-cell-sub tabular-nums">
                        {{ isThai() ? 'เข้างาน:' : 'Att:' }} {{ dept.avgAtt }} · {{ isThai() ? 'งาน:' : 'Work:' }} {{ dept.avgWork }} · {{ isThai() ? 'โหวต:' : 'Vote:' }} {{ dept.avgVote }}
                      </div>
                    </div>
                  }
                </div>
              }
            </section>
          </div>

          <div class="sr-table-panel">
            <div class="sr-table-toolbar">
              <strong style="font-size: 0.9375rem;">{{ isThai() ? 'ประวัติรายการโหวตในรอบนี้' : 'Vote Submission History' }}</strong>
            </div>
            @if (submissions().length === 0) {
              <app-empty-state [title]="isThai() ? 'ยังไม่มีรายการโหวตในรอบนี้' : 'No vote submissions yet'" />
            } @else {
              <div class="sr-table-scroll">
                <table class="sr-table">
                  <thead>
                    <tr>
                      <th>{{ isThai() ? 'เกณฑ์' : 'Criterion' }}</th>
                      <th>{{ isThai() ? 'ผู้ถูกประเมิน' : 'Evaluatee' }}</th>
                      <th>{{ isThai() ? 'ผู้โหวต' : 'Evaluator' }}</th>
                      <th>{{ isThai() ? 'ความสัมพันธ์' : 'Relation' }}</th>
                      <th class="col-numeric">{{ isThai() ? 'คะแนน' : 'Score' }}</th>
                      <th class="col-date">{{ isThai() ? 'วันที่' : 'Date' }}</th>
                    </tr>
                  </thead>
                  <tbody>
                    @for (sub of submissions(); track sub.id) {
                      <tr>
                        <td>{{ sub.criterionTitle }}</td>
                        <td style="font-weight: 500;">{{ sub.evaluateeName }}</td>
                        <td>{{ sub.evaluatorName }}</td>
                        <td><span class="sr-mono-id">{{ sub.relationType }}</span></td>
                        <td class="col-numeric">{{ sub.score }} / {{ sub.maxScore }}</td>
                        <td class="col-date">{{ fmtDate(sub.submittedAt) }}</td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
              <div class="sr-pagination">
                <span class="sr-pagination__meta">{{ submissions().length }} {{ isThai() ? 'รายการ' : 'submissions' }}</span>
              </div>
            }
          </div>
        }
      }

      <!-- Cycle Drawer -->
      <app-slide-over-drawer
        [open]="cycleDrawerOpen()"
        [title]="editingCycleId() ? (isThai() ? 'แก้ไขรอบประเมิน KPI' : 'Edit KPI Cycle') : (isThai() ? 'สร้างรอบประเมิน KPI' : 'New KPI Cycle')"
        (close)="cycleDrawerOpen.set(false)"
      >
        <form class="sr-form-stack" (ngSubmit)="saveCycle()">
          @if (!editingCycleId()) {
            <div>
              <label class="sr-field-label">{{ isThai() ? 'รหัสรอบ *' : 'Cycle Code *' }}</label>
              <input type="text" class="sr-field-input" [(ngModel)]="cycleCode" name="cycleCode" placeholder="KPI-2027-Q1" required />
            </div>
          }
          <div>
            <label class="sr-field-label">{{ isThai() ? 'ชื่อรอบประเมิน *' : 'Title *' }}</label>
            <input type="text" class="sr-field-input" [(ngModel)]="cycleTitle" name="cycleTitle" required />
          </div>
          <div>
            <label class="sr-field-label">{{ isThai() ? 'คำอธิบาย' : 'Description' }}</label>
            <textarea class="sr-field-textarea" rows="3" [(ngModel)]="cycleDescription" name="cycleDescription"></textarea>
          </div>
          <div class="sr-form-grid-2">
            <div>
              <label class="sr-field-label">{{ isThai() ? 'วันเริ่มต้น *' : 'Start Date *' }}</label>
              <input type="date" class="sr-field-input" [(ngModel)]="cycleStart" name="cycleStart" required />
            </div>
            <div>
              <label class="sr-field-label">{{ isThai() ? 'วันสิ้นสุด *' : 'End Date *' }}</label>
              <input type="date" class="sr-field-input" [(ngModel)]="cycleEnd" name="cycleEnd" required />
            </div>
          </div>
          <div class="sr-form-grid-2">
            <div>
              <label class="sr-field-label">{{ isThai() ? 'สถานะ' : 'Status' }}</label>
              <app-select-dropdown
                [options]="cycleStatusOptions"
                [value]="cycleStatus"
                (valueChange)="cycleStatus = $event"
                ariaLabel="Cycle Status"
              />
            </div>
            <div>
              <label class="sr-field-label">{{ isThai() ? 'รูปแบบโหวต' : 'Mode' }}</label>
              <app-select-dropdown
                [options]="cycleModeOptions"
                [value]="cycleMode"
                (valueChange)="cycleMode = $event"
                ariaLabel="Evaluation Mode"
              />
            </div>
          </div>
          <div class="sr-panel" style="padding: 12px; display: flex; flex-direction: column; gap: 10px;">
            <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap;">
              <div style="font-size: 0.78rem; font-weight: 600;">
                {{ isThai() ? 'น้ำหนักผลกระทบของรอบนี้ (รวม 100%)' : 'Cycle Score Weight Split (100%)' }}
              </div>
              <span class="sr-cell-sub tabular-nums" [style.color]="voteWeight() + attendanceWeight() + workWeight() === 100 ? 'var(--status-success)' : 'var(--status-warning)'">
                {{ isThai() ? 'รวม' : 'Total' }} {{ voteWeight() + attendanceWeight() + workWeight() }}%
              </span>
            </div>
            <div class="sr-form-grid-3">
              <div>
                <label class="sr-field-label" style="font-size: 0.75rem;">{{ isThai() ? 'โหวต (%)' : 'Vote (%)' }}</label>
                <input type="number" class="sr-field-input tabular-nums" min="0" max="100" name="cycleVoteWeight" [ngModel]="voteWeight()" (ngModelChange)="setCoupledWeight('vote', +$event)" />
              </div>
              <div>
                <label class="sr-field-label" style="font-size: 0.75rem;">{{ isThai() ? 'เข้างาน (%)' : 'Attendance (%)' }}</label>
                <input type="number" class="sr-field-input tabular-nums" min="0" max="100" name="cycleAttWeight" [ngModel]="attendanceWeight()" (ngModelChange)="setCoupledWeight('att', +$event)" />
              </div>
              <div>
                <label class="sr-field-label" style="font-size: 0.75rem;">{{ isThai() ? 'งานที่ทำจริง (%)' : 'Work Tasks (%)' }}</label>
                <input type="number" class="sr-field-input tabular-nums" min="0" max="100" name="cycleWorkWeight" [ngModel]="workWeight()" (ngModelChange)="setCoupledWeight('work', +$event)" />
              </div>
            </div>
            <div class="sr-segmented">
              <button type="button" class="sr-segmented__btn" [class.is-active]="voteWeight() === 60 && attendanceWeight() === 30 && workWeight() === 10" (click)="applyPreset(60, 30, 10)">60/30/10</button>
              <button type="button" class="sr-segmented__btn" [class.is-active]="voteWeight() === 50 && attendanceWeight() === 25 && workWeight() === 25" (click)="applyPreset(50, 25, 25)">50/25/25</button>
              <button type="button" class="sr-segmented__btn" [class.is-active]="voteWeight() === 70 && attendanceWeight() === 20 && workWeight() === 10" (click)="applyPreset(70, 20, 10)">70/20/10</button>
            </div>
          </div>
          <div class="sr-header-actions" style="justify-content: flex-end;">
            <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="cycleDrawerOpen.set(false)">
              {{ isThai() ? 'ยกเลิก' : 'Cancel' }}
            </button>
            <button type="submit" class="sr-btn sr-btn--primary sr-btn--sm" [disabled]="isSaving() || !cycleTitle.trim()">
              {{ isThai() ? 'บันทึก' : 'Save' }}
            </button>
          </div>
        </form>
      </app-slide-over-drawer>

      <!-- Criterion Drawer -->
      <app-slide-over-drawer
        [open]="criterionDrawerOpen()"
        [title]="editingCriterionId() ? (isThai() ? 'แก้ไขเกณฑ์โหวต' : 'Edit Criterion') : (isThai() ? 'เพิ่มเกณฑ์โหวต KPI' : 'Add KPI Criterion')"
        (close)="criterionDrawerOpen.set(false)"
      >
        <form class="sr-form-stack" (ngSubmit)="saveCriterion()">
          <div>
            <label class="sr-field-label">{{ isThai() ? 'ชื่อเกณฑ์ *' : 'Criterion Title *' }}</label>
            <input type="text" class="sr-field-input" [(ngModel)]="critTitle" name="critTitle" required [placeholder]="isThai() ? 'เช่น คุณภาพงานและความรับผิดชอบ' : 'e.g. Quality & Ownership'" />
          </div>
          <div>
            <label class="sr-field-label">{{ isThai() ? 'รายละเอียด / ตัวชี้วัด' : 'Description' }}</label>
            <textarea class="sr-field-textarea" rows="3" [(ngModel)]="critDesc" name="critDesc"></textarea>
          </div>
          <div class="sr-form-grid-2">
            <div>
              <label class="sr-field-label">{{ isThai() ? 'น้ำหนัก (%)' : 'Weight (%)' }}</label>
              <input type="number" class="sr-field-input" [(ngModel)]="critWeight" name="critWeight" min="1" max="100" />
            </div>
            <div>
              <label class="sr-field-label">{{ isThai() ? 'คะแนนเต็ม' : 'Max Score' }}</label>
              <input type="number" class="sr-field-input" [(ngModel)]="critMaxScore" name="critMaxScore" min="1" max="100" />
            </div>
          </div>
          <div>
            <label class="sr-field-label">{{ isThai() ? 'ลำดับแสดงผล' : 'Sort Order' }}</label>
            <input type="number" class="sr-field-input" [(ngModel)]="critOrder" name="critOrder" min="1" />
          </div>
          <div class="sr-header-actions" style="justify-content: flex-end;">
            <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="criterionDrawerOpen.set(false)">
              {{ isThai() ? 'ยกเลิก' : 'Cancel' }}
            </button>
            <button type="submit" class="sr-btn sr-btn--primary sr-btn--sm" [disabled]="isSaving() || !critTitle.trim()">
              {{ isThai() ? 'บันทึกเกณฑ์' : 'Save Criterion' }}
            </button>
          </div>
        </form>
      </app-slide-over-drawer>
    </section>
  `,
})
export class HrmKpiPageComponent implements OnInit {
  private readonly api = inject(HrmApi);
  private readonly destroyRef = inject(DestroyRef);
  private readonly languageService = inject(LanguageService);
  protected readonly isThai = computed(() => this.languageService.language() === 'th');

  protected readonly cycleStatusOptions: ComboOption[] = [
    { value: 'DRAFT', label: 'DRAFT' },
    { value: 'OPEN', label: 'OPEN' },
    { value: 'CLOSED', label: 'CLOSED' },
  ];

  protected readonly cycleModeOptions: ComboOption[] = [
    { value: '360', label: '360' },
    { value: 'MANAGER', label: 'MANAGER' },
    { value: 'SELF', label: 'SELF' },
  ];

  protected readonly activeTab = signal<KpiTabId>('criteria');
  protected readonly cycles = signal<HrmKpiCycleDto[]>([]);
  protected readonly selectedCycleId = signal<string | null>(null);
  protected readonly criteria = signal<HrmKpiCriterionDto[]>([]);
  protected readonly submissions = signal<HrmKpiSubmissionDto[]>([]);
  protected readonly scoreboard = signal<HrmKpiScoreboardDto | null>(null);

  protected readonly voteWeight = signal(60);
  protected readonly attendanceWeight = signal(30);
  protected readonly workWeight = signal(10);

  protected readonly isLoading = signal(false);
  protected readonly isSaving = signal(false);
  protected readonly errorMessage = signal<string | null>(null);

  protected readonly cycleDrawerOpen = signal(false);
  protected readonly editingCycleId = signal<string | null>(null);
  protected readonly criterionDrawerOpen = signal(false);
  protected readonly editingCriterionId = signal<string | null>(null);

  protected cycleCode = '';
  protected cycleTitle = '';
  protected cycleDescription = '';
  protected cycleStart = '2026-10-01';
  protected cycleEnd = '2026-12-31';
  protected cycleStatus = 'OPEN';
  protected cycleMode = '360';

  protected critTitle = '';
  protected critDesc = '';
  protected critWeight = 25;
  protected critMaxScore = 5;
  protected critOrder = 1;

  protected readonly fmtDate = formatDateShort;

  protected readonly selectedCycle = computed(() =>
    this.cycles().find((c) => c.id === this.selectedCycleId()) ?? null,
  );

  protected readonly totalCriteriaWeight = computed(() =>
    this.criteria().reduce((acc, c) => acc + (Number(c.weightPercent) || 0), 0),
  );

  protected readonly avgCompositeScore = computed(() => {
    const rows = this.scoreboard()?.rows ?? [];
    if (rows.length === 0) return 0;
    const sum = rows.reduce((acc, r) => acc + (Number(r.totalScore) || 0), 0);
    return Math.round((sum / rows.length) * 10) / 10;
  });

  protected readonly tabs = computed<UnderlineTabItem[]>(() => [
    { id: 'criteria', label: this.isThai() ? 'รอบประเมิน & เกณฑ์โหวต' : 'Cycles & Criteria', count: this.criteria().length },
    { id: 'scoreboard', label: this.isThai() ? 'คะแนนรวม (เข้างาน+งาน+โหวต)' : 'Composite Scoreboard', count: this.scoreboard()?.rows.length ?? 0 },
    { id: 'submissions', label: this.isThai() ? 'Dashboard & ประวัติโหวต' : 'Dashboard & Votes', count: this.submissions().length },
  ]);

  protected readonly topPerformers = computed(() =>
    [...(this.scoreboard()?.rows ?? [])]
      .sort((a, b) => b.totalScore - a.totalScore)
      .slice(0, 5),
  );

  protected readonly departmentStats = computed(() => {
    const rows = this.scoreboard()?.rows ?? [];
    const map = new Map<string, { count: number; total: number; att: number; work: number; vote: number }>();
    for (const r of rows) {
      const key = r.departmentName || '-';
      const cur = map.get(key) ?? { count: 0, total: 0, att: 0, work: 0, vote: 0 };
      cur.count += 1;
      cur.total += Number(r.totalScore) || 0;
      cur.att += Number(r.attendanceScore) || 0;
      cur.work += Number(r.workTaskScore) || 0;
      cur.vote += Number(r.votingScore) || 0;
      map.set(key, cur);
    }
    return Array.from(map.entries())
      .map(([departmentName, v]) => ({
        departmentName,
        count: v.count,
        avgTotal: Math.round((v.total / v.count) * 10) / 10,
        avgAtt: Math.round((v.att / v.count) * 10) / 10,
        avgWork: Math.round((v.work / v.count) * 10) / 10,
        avgVote: Math.round((v.vote / v.count) * 10) / 10,
      }))
      .sort((a, b) => b.avgTotal - a.avgTotal);
  });

  protected applyPreset(vote: number, att: number, work: number): void {
    this.voteWeight.set(vote);
    this.attendanceWeight.set(att);
    this.workWeight.set(work);
    this.loadScoreboard();
  }

  protected setCoupledWeight(field: 'vote' | 'att' | 'work', rawVal: number): void {
    const val = Math.max(0, Math.min(100, Math.round(Number.isFinite(rawVal) ? rawVal : 0)));
    const remaining = 100 - val;

    if (field === 'vote') {
      const otherSum = this.attendanceWeight() + this.workWeight();
      const att = otherSum > 0 ? Math.round((this.attendanceWeight() / otherSum) * remaining) : Math.round(remaining / 2);
      const work = remaining - att;
      this.voteWeight.set(val);
      this.attendanceWeight.set(att);
      this.workWeight.set(work);
    } else if (field === 'att') {
      const otherSum = this.voteWeight() + this.workWeight();
      const vote = otherSum > 0 ? Math.round((this.voteWeight() / otherSum) * remaining) : Math.round(remaining / 2);
      const work = remaining - vote;
      this.attendanceWeight.set(val);
      this.voteWeight.set(vote);
      this.workWeight.set(work);
    } else {
      const otherSum = this.voteWeight() + this.attendanceWeight();
      const vote = otherSum > 0 ? Math.round((this.voteWeight() / otherSum) * remaining) : Math.round(remaining / 2);
      const att = remaining - vote;
      this.workWeight.set(val);
      this.voteWeight.set(vote);
      this.attendanceWeight.set(att);
    }
    this.loadScoreboard();
  }

  ngOnInit(): void {
    this.loadCycles();
  }

  protected onTabChange(id: string): void {
    if (id === 'criteria' || id === 'scoreboard' || id === 'submissions') {
      this.activeTab.set(id);
    }
  }

  protected loadCycles(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);
    this.api.getKpiCycles()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (rows) => {
          this.cycles.set(rows);
          this.isLoading.set(false);
          const current = this.selectedCycleId();
          const targetId = current && rows.some((r) => r.id === current) ? current : (rows[0]?.id ?? null);
          if (targetId) {
            this.selectCycle(targetId);
          }
        },
        error: (err) => {
          this.errorMessage.set(err?.error?.detail ?? err?.error?.title ?? err?.message ?? 'API error');
          this.isLoading.set(false);
        },
      });
  }

  protected selectCycle(cycleId: string): void {
    this.selectedCycleId.set(cycleId);
    this.api.getKpiCriteria(cycleId).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (rows) => this.criteria.set(rows),
      error: () => this.criteria.set([]),
    });
    this.api.getKpiSubmissions(cycleId).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (rows) => this.submissions.set(rows),
      error: () => this.submissions.set([]),
    });
    this.loadScoreboard(cycleId);
  }

  protected loadScoreboard(explicitCycleId?: string): void {
    const id = explicitCycleId ?? this.selectedCycleId();
    if (!id) return;
    this.api.getKpiScoreboard(id, this.voteWeight(), this.attendanceWeight(), this.workWeight())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => this.scoreboard.set(res),
        error: () => this.scoreboard.set(null),
      });
  }

  protected openCycleCreate(): void {
    this.editingCycleId.set(null);
    this.cycleCode = `KPI-${new Date().getFullYear()}-Q${Math.ceil((new Date().getMonth() + 1) / 3)}`;
    this.cycleTitle = '';
    this.cycleDescription = '';
    this.cycleStatus = 'OPEN';
    this.cycleMode = '360';
    this.cycleDrawerOpen.set(true);
  }

  protected openCycleEdit(cycle: HrmKpiCycleDto): void {
    this.editingCycleId.set(cycle.id);
    this.cycleCode = cycle.cycleCode;
    this.cycleTitle = cycle.title;
    this.cycleDescription = cycle.description;
    this.cycleStart = cycle.startDate;
    this.cycleEnd = cycle.endDate;
    this.cycleStatus = cycle.status;
    this.cycleMode = cycle.evaluationMode;
    this.cycleDrawerOpen.set(true);
  }

  protected saveCycle(): void {
    if (!this.cycleTitle.trim()) return;
    this.isSaving.set(true);
    const id = this.editingCycleId();
    const req$ = id
      ? this.api.updateKpiCycle(id, {
          title: this.cycleTitle.trim(),
          description: this.cycleDescription.trim(),
          startDate: this.cycleStart,
          endDate: this.cycleEnd,
          status: this.cycleStatus,
          evaluationMode: this.cycleMode,
          targetDepartment: 'ALL',
        })
      : this.api.createKpiCycle({
          cycleCode: this.cycleCode.trim(),
          title: this.cycleTitle.trim(),
          description: this.cycleDescription.trim(),
          startDate: this.cycleStart,
          endDate: this.cycleEnd,
          status: this.cycleStatus,
          evaluationMode: this.cycleMode,
          targetDepartment: 'ALL',
        });

    req$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (saved) => {
        this.isSaving.set(false);
        this.cycleDrawerOpen.set(false);
        this.selectedCycleId.set(saved.id);
        this.loadCycles();
      },
      error: (err) => {
        this.errorMessage.set(err?.error?.detail ?? err?.error?.title ?? 'Save cycle failed');
        this.isSaving.set(false);
      },
    });
  }

  protected openCriterionCreate(): void {
    this.editingCriterionId.set(null);
    this.critTitle = '';
    this.critDesc = '';
    this.critWeight = 25;
    this.critMaxScore = 5;
    this.critOrder = this.criteria().length + 1;
    this.criterionDrawerOpen.set(true);
  }

  protected openCriterionEdit(crit: HrmKpiCriterionDto): void {
    this.editingCriterionId.set(crit.id);
    this.critTitle = crit.title;
    this.critDesc = crit.description;
    this.critWeight = crit.weightPercent;
    this.critMaxScore = crit.maxScore;
    this.critOrder = crit.sortOrder;
    this.criterionDrawerOpen.set(true);
  }

  protected saveCriterion(): void {
    const cycleId = this.selectedCycleId();
    if (!cycleId || !this.critTitle.trim()) return;
    this.isSaving.set(true);
    const critId = this.editingCriterionId();
    const payload = {
      title: this.critTitle.trim(),
      description: this.critDesc.trim(),
      weightPercent: Number(this.critWeight) || 0,
      maxScore: Number(this.critMaxScore) || 5,
      sortOrder: Number(this.critOrder) || 1,
    };
    const req$ = critId
      ? this.api.updateKpiCriterion(critId, payload)
      : this.api.createKpiCriterion(cycleId, payload);

    req$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.isSaving.set(false);
        this.criterionDrawerOpen.set(false);
        this.selectCycle(cycleId);
      },
      error: (err) => {
        this.errorMessage.set(err?.error?.detail ?? err?.error?.title ?? 'Save criterion failed');
        this.isSaving.set(false);
      },
    });
  }

  protected removeCriterion(id: string): void {
    const cycleId = this.selectedCycleId();
    if (!cycleId) return;
    this.api.deleteKpiCriterion(id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => this.selectCycle(cycleId),
      error: (err) => this.errorMessage.set(err?.error?.detail ?? 'Delete failed'),
    });
  }

  protected cycleTone(status: string): StatusTone {
    if (status === 'OPEN') return 'success';
    if (status === 'CLOSED') return 'neutral';
    return 'warning';
  }

  protected gradeTone(grade: string): StatusTone {
    if (grade === 'A' || grade === 'B+') return 'success';
    if (grade === 'B') return 'info';
    if (grade === 'C') return 'warning';
    return 'danger';
  }
}
