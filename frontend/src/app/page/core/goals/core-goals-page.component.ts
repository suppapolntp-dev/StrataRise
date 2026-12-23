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
import { CoreApi } from '../../../api/core.api';
import { AttachmentPanelComponent } from '../../../component/attachment-panel/attachment-panel.component';
import { SlideOverDrawerComponent } from '../../../component/drawer/slide-over-drawer.component';
import { EmptyStateComponent } from '../../../component/empty-state/empty-state.component';
import { KpiCardComponent } from '../../../component/kpi-card/kpi-card.component';
import { ComboOption, SelectDropdownComponent } from '../../../component/select-dropdown/select-dropdown.component';
import { StatusIndicatorComponent, StatusTone } from '../../../component/status-indicator/status-indicator.component';
import { UnderlineTabItem, UnderlineTabsComponent } from '../../../component/underline-tabs/underline-tabs.component';
import { LanguageService } from '../../../core/i18n/language.service';
import { formatDateShort } from '../../../core/utils/core-format';
import {
  WorkTaskAssigneeOptionDto,
  WorkTaskDto,
  WorkTaskKpiSummaryDto,
} from '../../../types/core/core.types';

type TaskTabId = 'inbox' | 'sent' | 'history';

@Component({
  selector: 'app-core-goals-page',
  imports: [
    FormsModule,
    KpiCardComponent,
    UnderlineTabsComponent,
    StatusIndicatorComponent,
    EmptyStateComponent,
    SlideOverDrawerComponent,
    AttachmentPanelComponent,
    SelectDropdownComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="sr-page">
      <header class="sr-page-header">
        <div class="sr-page-heading">
          <div class="sr-title-row">
            <h1 class="sr-page-title">{{ isThai() ? 'ได้รับงาน & ฝากตรวจ' : 'Work Inbox & Review' }}</h1>
            <span class="sr-title-count">{{ activeList().length }}</span>
          </div>
          <p class="sr-page-subtitle">
            {{
              isThai()
                ? 'รับงานจากหัวหน้า ฝากตรวจงานข้ามแผนก และแนบไฟล์ส่งงานเพื่อเก็บประวัติประกอบการประเมิน KPI'
                : 'Receive assignments, cross-department reviews, and submit evidence files for KPI history'
            }}
          </p>
        </div>
        <div class="sr-header-actions">
          <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="loadAll()">
            {{ isThai() ? 'รีเฟรช' : 'Refresh' }}
          </button>
          <button type="button" class="sr-btn sr-btn--primary sr-btn--sm" (click)="openCreate()">
            {{ isThai() ? 'ส่งงาน / ฝากตรวจ' : 'New Task / Review' }}
          </button>
        </div>
      </header>

      @if (errorMessage()) {
        <div class="sr-error-banner" role="alert">
          <app-status-indicator tone="danger" [label]="isThai() ? 'โหลดข้อมูลงานไม่สำเร็จ' : 'Failed to load work tasks'" />
          <p class="sr-error-banner__detail">{{ errorMessage() }}</p>
          <div>
            <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="loadAll()">
              {{ isThai() ? 'ลองใหม่อีกครั้ง' : 'Retry' }}
            </button>
          </div>
        </div>
      } @else {
        <div class="sr-kpi-band sr-kpi-band--4">
          <app-kpi-card
            [label]="isThai() ? 'งานที่ต้องทำ' : 'Open inbox'"
            [value]="'' + (summary()?.openInboxCount ?? 0)"
            [meta]="isThai() ? 'งานเปิดอยู่ / กำลังทำ / รอแก้' : 'Open, in progress or revision'"
          />
          <app-kpi-card
            [label]="isThai() ? 'รอฉันตรวจรับ' : 'Pending my review'"
            [value]="'' + (summary()?.pendingReviewCount ?? 0)"
            [meta]="isThai() ? 'งานที่คุณส่งไปและมีการส่งมอบแล้ว' : 'Submitted tasks waiting review'"
          />
          <app-kpi-card
            [label]="isThai() ? 'ส่งตรงเวลา (KPI)' : 'On-time rate (KPI)'"
            [value]="(summary()?.onTimeRatePercent ?? 100) + '%'"
            [meta]="isThai() ? 'เสร็จ ' + (summary()?.onTimeCompletedCount ?? 0) + ' / ' + (summary()?.completedCount ?? 0) + ' งาน' : (summary()?.onTimeCompletedCount ?? 0) + ' / ' + (summary()?.completedCount ?? 0) + ' completed'"
          />
          <app-kpi-card
            [label]="isThai() ? 'รอบแก้ไขเฉลี่ย' : 'Avg. revisions'"
            [value]="'' + (summary()?.averageRevisions ?? 0)"
            [meta]="isThai() ? 'รวมถูกตีกลับ ' + (summary()?.totalRevisions ?? 0) + ' ครั้ง' : 'Total revisions: ' + (summary()?.totalRevisions ?? 0)"
          />
        </div>

        <app-underline-tabs [tabs]="tabs()" [activeId]="activeTab()" (tabSelect)="onTabChange($event)" />

        <div class="sr-panel" style="padding: 12px 16px;">
          <div style="display: flex; flex-wrap: wrap; gap: 12px; align-items: center; justify-content: space-between; width: 100%;">
            <input
              type="search"
              class="sr-field-input"
              style="flex: 1 1 240px; max-width: 380px;"
              [ngModel]="searchQuery()"
              (ngModelChange)="searchQuery.set($event)"
              [placeholder]="isThai() ? 'ค้นหารหัส ชื่องาน หรือชื่อคน...' : 'Search code, title, or person...'"
            />
            <div style="display: flex; gap: 8px; flex-wrap: wrap; align-items: center;">
              <app-select-dropdown
                style="min-width: 175px;"
                size="sm"
                [options]="typeFilterOptions()"
                [value]="typeFilter()"
                (valueChange)="typeFilter.set($event)"
                [ariaLabel]="isThai() ? 'ประเภทงาน' : 'Task type'"
              />
              @if (activeTab() !== 'history') {
                <app-select-dropdown
                  style="min-width: 175px;"
                  size="sm"
                  [options]="statusFilterOptions()"
                  [value]="statusFilter()"
                  (valueChange)="statusFilter.set($event)"
                  [ariaLabel]="isThai() ? 'สถานะ' : 'Status'"
                />
              }
            </div>
          </div>
        </div>

        <div class="sr-panel">
          @if (isLoading() && activeList().length === 0) {
            <div style="padding: 16px; display: flex; flex-direction: column; gap: 8px;">
              <div class="skeleton-block skeleton-row"></div>
              <div class="skeleton-block skeleton-row"></div>
              <div class="skeleton-block skeleton-row"></div>
            </div>
          } @else if (filteredList().length === 0) {
            <app-empty-state
              [title]="emptyTitle()"
              [actionLabel]="activeTab() === 'sent' ? (isThai() ? 'ส่งงาน / ฝากตรวจ' : 'New Task / Review') : (isThai() ? 'รีเฟรช' : 'Refresh')"
              (action)="activeTab() === 'sent' ? openCreate() : loadAll()"
            />
          } @else {
            <div class="sr-entity-list">
              @for (task of filteredList(); track task.id) {
                <button
                  type="button"
                  class="sr-entity-row"
                  style="width: 100%; text-align: left; background: transparent; border-left: 0; border-right: 0; border-top: 0; cursor: pointer; align-items: flex-start; gap: 16px;"
                  (click)="openDetail(task)"
                >
                  <div class="sr-entity-main" style="gap: 6px;">
                    <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
                      <span class="sr-mono-id">{{ task.taskCode }}</span>
                      <span class="sr-mono-id">{{ typeLabel(task.taskType) }}</span>
                      <span class="sr-entity-title" style="white-space: normal;">{{ task.title }}</span>
                    </div>
                    <span class="sr-entity-meta">
                      @if (activeTab() === 'sent') {
                        {{ isThai() ? 'ส่งถึง:' : 'To:' }} {{ task.assigneeName }} ({{ task.assigneeDepartment }})
                      } @else {
                        {{ isThai() ? 'จาก:' : 'From:' }} {{ task.senderName }} ({{ task.senderDepartment }})
                      }
                      · {{ isThai() ? 'ความเร่งด่วน:' : 'Priority:' }} {{ priorityLabel(task.priority) }}
                      @if (task.dueAt) {
                        · {{ isThai() ? 'กำหนดส่ง:' : 'Due:' }} {{ fmtDate(task.dueAt) }}
                        @if (task.isOverdue) {
                          <strong style="color: var(--status-danger);"> ({{ isThai() ? 'เลยกำหนด' : 'Overdue' }})</strong>
                        }
                      }
                      @if (task.revisionCount > 0) {
                        · {{ isThai() ? 'แก้ไขแล้ว' : 'Revisions' }} {{ task.revisionCount }} {{ isThai() ? 'รอบ' : '' }}
                      }
                    </span>
                  </div>
                  <div class="sr-entity-right">
                    <app-status-indicator [tone]="statusTone(task.status)" [label]="statusLabel(task.status)" />
                    <span class="sr-link-btn">{{ isThai() ? 'เปิดดู' : 'Open' }}</span>
                  </div>
                </button>
              }
            </div>
          }
        </div>
      }

      <!-- Create Drawer -->
      <app-slide-over-drawer
        [open]="createOpen()"
        [title]="isThai() ? 'ส่งงาน / ฝากตรวจงานใหม่' : 'New Assignment / Review Request'"
        (closeDrawer)="createOpen.set(false)"
      >
        <form class="sr-form-stack" (ngSubmit)="submitCreate()">
          @if (actionError()) {
            <div class="sr-error-banner" role="alert">
              <app-status-indicator tone="danger" [label]="actionError()!" />
            </div>
          }

          <div>
            <label class="sr-field-label">{{ isThai() ? 'ประเภทงาน' : 'Task Type' }}</label>
            <app-select-dropdown
              [options]="formTypeOptions()"
              [value]="formType"
              (valueChange)="formType = $any($event)"
              [ariaLabel]="isThai() ? 'ประเภทงาน' : 'Task Type'"
            />
            @if (!canAssign()) {
              <p class="sr-cell-sub" style="margin-top: 4px;">
                {{ isThai() ? 'สิทธิ์มอบหมายงานสงวนไว้สำหรับหัวหน้างาน พนักงานทั่วไปสามารถส่งคำขอฝากตรวจข้ามแผนกได้' : 'Direct task assignment is reserved for managers; you can send review requests to colleagues.' }}
              </p>
            }
          </div>

          <div class="sr-form-grid-2">
            <div>
              <label class="sr-field-label">{{ isThai() ? 'ผู้รับผิดชอบ / ผู้ตรวจ *' : 'Assignee / Reviewer *' }}</label>
              <app-select-dropdown
                [options]="assigneeOptions()"
                [value]="formAssigneeUserId"
                (valueChange)="formAssigneeUserId = $event"
                [searchable]="true"
                [placeholder]="isThai() ? '-- เลือกพนักงาน --' : '-- Select colleague --'"
                [ariaLabel]="isThai() ? 'ผู้รับผิดชอบ / ผู้ตรวจ' : 'Assignee / Reviewer'"
              />
            </div>
            <div>
              <label class="sr-field-label">{{ isThai() ? 'ความสำคัญ' : 'Priority' }}</label>
              <app-select-dropdown
                [options]="priorityOptions()"
                [value]="formPriority"
                (valueChange)="formPriority = $any($event)"
                [ariaLabel]="isThai() ? 'ความสำคัญ' : 'Priority'"
              />
            </div>
          </div>

          <div>
            <label class="sr-field-label">{{ isThai() ? 'ชื่องาน / เรื่องที่ฝากตรวจ *' : 'Title *' }}</label>
            <input
              type="text"
              class="sr-field-input"
              [(ngModel)]="formTitle"
              name="title"
              required
              [placeholder]="isThai() ? 'เช่น ตรวจความถูกต้องรายงานงบไตรมาส Q4' : 'e.g. Review Q4 report figures'"
            />
          </div>

          <div>
            <label class="sr-field-label">{{ isThai() ? 'รายละเอียด / สิ่งที่ต้องส่งมอบ' : 'Description / Deliverables' }}</label>
            <textarea
              class="sr-field-textarea"
              rows="4"
              [(ngModel)]="formDescription"
              name="description"
              [placeholder]="isThai() ? 'ระบุขอบเขตงาน ไฟล์ที่ต้องแนบ หรือเกณฑ์ตรวจรับ...' : 'Describe scope, expected attachments, or acceptance criteria...'"
            ></textarea>
          </div>

          <div>
            <label class="sr-field-label">{{ isThai() ? 'กำหนดส่ง' : 'Due Date' }}</label>
            <input type="date" class="sr-field-input" [(ngModel)]="formDueDate" name="dueDate" />
          </div>

          <div class="sr-header-actions" style="justify-content: flex-end; margin-top: 8px;">
            <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="createOpen.set(false)">
              {{ isThai() ? 'ยกเลิก' : 'Cancel' }}
            </button>
            <button
              type="submit"
              class="sr-btn sr-btn--primary sr-btn--sm"
              [disabled]="isSaving() || !formTitle.trim() || !formAssigneeUserId"
            >
              {{ isSaving() ? (isThai() ? 'กำลังบันทึก...' : 'Saving...') : (isThai() ? 'สร้างและส่งงาน' : 'Send Task') }}
            </button>
          </div>
        </form>
      </app-slide-over-drawer>

      <!-- Detail & Submission Drawer -->
      <app-slide-over-drawer
        [open]="!!selectedTask()"
        [title]="selectedTask() ? selectedTask()!.taskCode + ' · ' + selectedTask()!.title : ''"
        (closeDrawer)="closeDetail()"
      >
        @if (selectedTask(); as task) {
          <div class="sr-form-stack">
            <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
              <app-status-indicator [tone]="statusTone(task.status)" [label]="statusLabel(task.status)" />
              <span class="sr-mono-id">{{ typeLabel(task.taskType) }}</span>
              <span class="sr-mono-id">{{ priorityLabel(task.priority) }}</span>
            </div>

            @if (actionError()) {
              <div class="sr-error-banner" role="alert">
                <app-status-indicator tone="danger" [label]="actionError()!" />
              </div>
            }

            <div class="sr-panel" style="padding: 12px; display: grid; grid-template-columns: 1fr 1fr; gap: 8px; font-size: 13px;">
              <div>
                <div class="sr-cell-sub">{{ isThai() ? 'ผู้สั่ง / ผู้ฝากตรวจ' : 'Sender' }}</div>
                <div class="sr-cell-strong">{{ task.senderName }} ({{ task.senderDepartment }})</div>
              </div>
              <div>
                <div class="sr-cell-sub">{{ isThai() ? 'ผู้รับผิดชอบ' : 'Assignee' }}</div>
                <div class="sr-cell-strong">{{ task.assigneeName }} ({{ task.assigneeDepartment }})</div>
              </div>
              <div>
                <div class="sr-cell-sub">{{ isThai() ? 'กำหนดส่ง' : 'Due date' }}</div>
                <div class="sr-cell-strong">{{ task.dueAt ? fmtDate(task.dueAt) : '-' }}</div>
              </div>
              <div>
                <div class="sr-cell-sub">{{ isThai() ? 'ประวัติรอบแก้ไข' : 'Revisions' }}</div>
                <div class="sr-cell-strong">{{ task.revisionCount }} {{ isThai() ? 'ครั้ง' : 'times' }}</div>
              </div>
            </div>

            <div>
              <div class="sr-field-label">{{ isThai() ? 'รายละเอียดงาน' : 'Description' }}</div>
              <p class="sr-cell-wrap" style="font-size: 14px; line-height: 1.5; margin: 0;">{{ task.description || '-' }}</p>
            </div>

            @if (task.submissionNote) {
              <div class="sr-panel" style="padding: 12px;">
                <div class="sr-cell-sub">{{ isThai() ? 'หมายเหตุส่งมอบงานล่าสุด' : 'Latest submission note' }} ({{ task.submittedAt ? fmtDate(task.submittedAt) : '' }})</div>
                <p style="margin: 4px 0 0; font-size: 13px;">{{ task.submissionNote }}</p>
              </div>
            }

            @if (task.reviewComment) {
              <div class="sr-panel" style="padding: 12px;">
                <div class="sr-cell-sub">{{ isThai() ? 'ความเห็นผู้ตรวจล่าสุด' : 'Latest review comment' }}</div>
                <p style="margin: 4px 0 0; font-size: 13px;">{{ task.reviewComment }}</p>
              </div>
            }

            @if (isSelectedInbox() && (task.status === 'OPEN' || task.status === 'IN_PROGRESS' || task.status === 'REVISION_REQUESTED')) {
              <div class="sr-panel" style="padding: 12px; display: flex; flex-direction: column; gap: 10px;">
                <label class="sr-field-label" style="margin: 0;">{{ isThai() ? 'บันทึกผลการทำ / สรุปส่งงาน' : 'Submission Note' }}</label>
                <textarea
                  class="sr-field-textarea"
                  rows="3"
                  [(ngModel)]="actionNote"
                  name="submissionNote"
                  [placeholder]="isThai() ? 'สรุปสิ่งที่ทำเสร็จแล้วก่อนกดส่งงานให้ตรวจ...' : 'Summarize work completed before submitting...'"
                ></textarea>
                <div class="sr-header-actions" style="justify-content: flex-end;">
                  @if (task.status === 'OPEN' || task.status === 'REVISION_REQUESTED') {
                    <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" [disabled]="isSaving()" (click)="runStart(task.id)">
                      {{ isThai() ? 'เริ่มทำงาน' : 'Start Work' }}
                    </button>
                  }
                  <button type="button" class="sr-btn sr-btn--primary sr-btn--sm" [disabled]="isSaving()" (click)="runSubmit(task.id)">
                    {{ isThai() ? 'ส่งงานให้ตรวจ' : 'Submit for Review' }}
                  </button>
                </div>
              </div>
            }

            @if (isSelectedSent() && task.status !== 'DONE' && task.status !== 'CANCELLED') {
              <div class="sr-panel" style="padding: 12px; display: flex; flex-direction: column; gap: 10px;">
                <label class="sr-field-label" style="margin: 0;">{{ isThai() ? 'ความเห็นผู้ตรวจ / เหตุผลตีกลับ' : 'Review Comment' }}</label>
                <textarea
                  class="sr-field-textarea"
                  rows="2"
                  [(ngModel)]="actionNote"
                  name="reviewComment"
                  [placeholder]="isThai() ? 'ระบุความเห็น หรือเหตุผลหากต้องตีกลับให้แก้ไข...' : 'Add comment or revision reason...'"
                ></textarea>
                <div class="sr-header-actions" style="justify-content: flex-end; flex-wrap: wrap;">
                  <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" [disabled]="isSaving()" (click)="runCancel(task.id)">
                    {{ isThai() ? 'ยกเลิกงาน' : 'Cancel Task' }}
                  </button>
                  @if (task.status === 'SUBMITTED') {
                    <button
                      type="button"
                      class="sr-btn sr-btn--secondary sr-btn--sm"
                      [disabled]="isSaving() || !actionNote.trim()"
                      (click)="runRevision(task.id)"
                    >
                      {{ isThai() ? 'ตีกลับแก้ไข' : 'Request Revision' }}
                    </button>
                    <button type="button" class="sr-btn sr-btn--primary sr-btn--sm" [disabled]="isSaving()" (click)="runApprove(task.id)">
                      {{ isThai() ? 'ตรวจรับผ่าน' : 'Approve & Close' }}
                    </button>
                  }
                </div>
              </div>
            }

            <div style="border-top: 1px solid var(--border-default); padding-top: 12px;">
              <h3 style="font-size: 14px; font-weight: 600; margin: 0 0 8px;">
                {{ isThai() ? 'ไฟล์แนบ / หลักฐานส่งงาน (เก็บประวัติ KPI)' : 'Work Attachments & Evidence' }}
              </h3>
              <app-attachment-panel entityType="CORE_WORK_TASK" [entityId]="task.id" defaultKind="EVIDENCE" />
            </div>
          </div>
        }
      </app-slide-over-drawer>
    </section>
  `,
})
export class CoreGoalsPageComponent implements OnInit {
  private readonly api = inject(CoreApi);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly languageService = inject(LanguageService);
  protected readonly isThai = computed(() => this.languageService.language() === 'th');

  protected readonly typeFilterOptions = computed<ComboOption[]>(() => [
    { value: 'ALL', label: this.isThai() ? 'ทุกประเภทงาน' : 'All types' },
    { value: 'ASSIGNED', label: this.isThai() ? 'หัวหน้ามอบหมาย' : 'Assigned by manager' },
    { value: 'REVIEW_REQUEST', label: this.isThai() ? 'ฝากตรวจข้ามแผนก' : 'Review request' },
  ]);

  protected readonly statusFilterOptions = computed<ComboOption[]>(() => [
    { value: 'ALL', label: this.isThai() ? 'ทุกสถานะ' : 'All statuses' },
    { value: 'OPEN', label: this.isThai() ? 'รอดำเนินการ' : 'Open' },
    { value: 'IN_PROGRESS', label: this.isThai() ? 'กำลังทำ' : 'In progress' },
    { value: 'SUBMITTED', label: this.isThai() ? 'ส่งตรวจแล้ว' : 'Submitted' },
    { value: 'REVISION_REQUESTED', label: this.isThai() ? 'รอแก้ไข' : 'Revision requested' },
  ]);

  protected readonly formTypeOptions = computed<ComboOption[]>(() => {
    const list: ComboOption[] = [];
    if (this.canAssign()) {
      list.push({ value: 'ASSIGNED', label: this.isThai() ? 'มอบหมายงาน (หัวหน้าสั่งลูกทีม)' : 'Assigned Task (Manager)' });
    }
    list.push({ value: 'REVIEW_REQUEST', label: this.isThai() ? 'ฝากตรวจงาน (ข้ามแผนก / เพื่อนร่วมงาน)' : 'Review Request (Cross-department)' });
    return list;
  });

  protected readonly assigneeOptions = computed<ComboOption[]>(() =>
    this.assignees().map((p) => ({
      value: p.userId,
      label: `${p.isDirectReport ? (this.isThai() ? '[ลูกทีม] ' : '[Report] ') : ''}${p.fullNameTh}`,
      hint: p.departmentName,
    })),
  );

  protected readonly priorityOptions = computed<ComboOption[]>(() => [
    { value: 'LOW', label: this.isThai() ? 'ต่ำ' : 'Low' },
    { value: 'MEDIUM', label: this.isThai() ? 'ปกติ' : 'Medium' },
    { value: 'HIGH', label: this.isThai() ? 'สูง' : 'High' },
    { value: 'URGENT', label: this.isThai() ? 'ด่วนมาก' : 'Urgent' },
  ]);

  protected readonly activeTab = signal<TaskTabId>('inbox');
  protected readonly inboxTasks = signal<WorkTaskDto[]>([]);
  protected readonly sentTasks = signal<WorkTaskDto[]>([]);
  protected readonly summary = signal<WorkTaskKpiSummaryDto | null>(null);
  protected readonly assignees = signal<WorkTaskAssigneeOptionDto[]>([]);
  protected readonly canAssign = signal(false);

  protected readonly isLoading = signal(false);
  protected readonly isSaving = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly actionError = signal<string | null>(null);

  protected readonly searchQuery = signal('');
  protected readonly typeFilter = signal('ALL');
  protected readonly statusFilter = signal('ALL');

  protected readonly createOpen = signal(false);
  protected readonly selectedTask = signal<WorkTaskDto | null>(null);
  protected readonly selectedFromTab = signal<TaskTabId>('inbox');

  protected formType: 'ASSIGNED' | 'REVIEW_REQUEST' = 'REVIEW_REQUEST';
  protected formPriority = 'MEDIUM';
  protected formAssigneeUserId = '';
  protected formTitle = '';
  protected formDescription = '';
  protected formDueDate = '';
  protected actionNote = '';

  protected readonly fmtDate = formatDateShort;

  protected readonly historyTasks = computed(() => {
    const merged = [...this.inboxTasks(), ...this.sentTasks()].filter(
      (t) => t.status === 'DONE' || t.status === 'CANCELLED',
    );
    const seen = new Set<string>();
    return merged.filter((t) => {
      if (seen.has(t.id)) return false;
      seen.add(t.id);
      return true;
    });
  });

  protected readonly tabs = computed<UnderlineTabItem[]>(() => [
    {
      id: 'inbox',
      label: this.isThai() ? 'งานที่ได้รับ' : 'Inbox',
      count: this.inboxTasks().filter((t) => t.status !== 'DONE' && t.status !== 'CANCELLED').length,
    },
    {
      id: 'sent',
      label: this.isThai() ? 'ที่ฉันมอบหมาย / ฝากตรวจ' : 'Sent / Assigned',
      count: this.sentTasks().filter((t) => t.status !== 'DONE' && t.status !== 'CANCELLED').length,
    },
    {
      id: 'history',
      label: this.isThai() ? 'ประวัติงาน (KPI)' : 'History (KPI)',
      count: this.historyTasks().length,
    },
  ]);

  protected readonly activeList = computed<WorkTaskDto[]>(() => {
    const tab = this.activeTab();
    if (tab === 'sent') return this.sentTasks();
    if (tab === 'history') return this.historyTasks();
    return this.inboxTasks();
  });

  protected readonly filteredList = computed<WorkTaskDto[]>(() => {
    const q = this.searchQuery().trim().toLowerCase();
    const type = this.typeFilter();
    const status = this.statusFilter();
    const tab = this.activeTab();

    return this.activeList().filter((t) => {
      if (type !== 'ALL' && t.taskType !== type) return false;
      if (tab !== 'history' && status !== 'ALL' && t.status !== status) return false;
      if (q) {
        const hay = `${t.taskCode} ${t.title} ${t.senderName} ${t.assigneeName} ${t.senderDepartment} ${t.assigneeDepartment}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  });

  protected readonly isSelectedInbox = computed(() => this.selectedFromTab() === 'inbox');
  protected readonly isSelectedSent = computed(() => this.selectedFromTab() === 'sent');

  ngOnInit(): void {
    const tabParam = this.route.snapshot.queryParamMap.get('tab');
    if (tabParam === 'sent' || tabParam === 'history' || tabParam === 'inbox') {
      this.activeTab.set(tabParam);
    }
    this.loadAll();
  }

  protected onTabChange(tabId: string): void {
    if (tabId !== 'inbox' && tabId !== 'sent' && tabId !== 'history') return;
    this.activeTab.set(tabId);
    this.statusFilter.set('ALL');
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { tab: tabId },
      queryParamsHandling: 'merge',
    });
  }

  protected loadAll(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    forkJoin({
      inbox: this.api.getWorkTasksInbox(),
      sent: this.api.getWorkTasksSent(),
      summary: this.api.getWorkTaskSummary(),
      assignees: this.api.getWorkTaskAssignees(),
      canAssign: this.api.getCanAssignTasks(),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          this.inboxTasks.set(res.inbox);
          this.sentTasks.set(res.sent);
          this.summary.set(res.summary);
          this.assignees.set(res.assignees);
          this.canAssign.set(res.canAssign.canAssign);
          this.isLoading.set(false);
          const sel = this.selectedTask();
          if (sel) {
            const updated = [...res.inbox, ...res.sent].find((t) => t.id === sel.id) ?? null;
            this.selectedTask.set(updated);
          }
        },
        error: (err) => {
          this.errorMessage.set(err?.error?.detail ?? err?.error?.title ?? err?.message ?? 'Unable to reach API.');
          this.isLoading.set(false);
        },
      });
  }

  protected openCreate(): void {
    this.actionError.set(null);
    this.formType = this.canAssign() ? 'ASSIGNED' : 'REVIEW_REQUEST';
    this.formPriority = 'MEDIUM';
    this.formAssigneeUserId = '';
    this.formTitle = '';
    this.formDescription = '';
    this.formDueDate = '';
    this.createOpen.set(true);
  }

  protected submitCreate(): void {
    if (!this.formTitle.trim() || !this.formAssigneeUserId) return;
    this.isSaving.set(true);
    this.actionError.set(null);

    const dueAt = this.formDueDate ? `${this.formDueDate}T17:00:00+07:00` : null;
    this.api
      .createWorkTask({
        taskType: this.formType,
        priority: this.formPriority,
        title: this.formTitle.trim(),
        description: this.formDescription.trim(),
        assigneeUserId: this.formAssigneeUserId,
        dueAt,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.isSaving.set(false);
          this.createOpen.set(false);
          this.onTabChange('sent');
          this.loadAll();
        },
        error: (err) => {
          this.actionError.set(err?.error?.detail ?? err?.error?.title ?? err?.message ?? 'Create failed.');
          this.isSaving.set(false);
        },
      });
  }

  protected openDetail(task: WorkTaskDto): void {
    this.actionError.set(null);
    this.actionNote = '';
    const tab = this.activeTab();
    if (tab === 'history') {
      this.selectedFromTab.set(this.inboxTasks().some((t) => t.id === task.id) ? 'inbox' : 'sent');
    } else {
      this.selectedFromTab.set(tab);
    }
    this.selectedTask.set(task);
  }

  protected closeDetail(): void {
    this.selectedTask.set(null);
    this.actionError.set(null);
    this.actionNote = '';
  }

  protected runStart(id: string): void {
    this.execAction(() => this.api.startWorkTask(id));
  }

  protected runSubmit(id: string): void {
    this.execAction(() => this.api.submitWorkTask(id, this.actionNote.trim() || null));
  }

  protected runApprove(id: string): void {
    this.execAction(() => this.api.approveWorkTask(id, this.actionNote.trim() || null));
  }

  protected runRevision(id: string): void {
    if (!this.actionNote.trim()) return;
    this.execAction(() => this.api.requestWorkTaskRevision(id, this.actionNote.trim()));
  }

  protected runCancel(id: string): void {
    this.execAction(() => this.api.cancelWorkTask(id, this.actionNote.trim() || null));
  }

  private execAction(call: () => ReturnType<CoreApi['startWorkTask']>): void {
    this.isSaving.set(true);
    this.actionError.set(null);
    call()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.isSaving.set(false);
          this.actionNote = '';
          this.loadAll();
        },
        error: (err) => {
          this.actionError.set(err?.error?.detail ?? err?.error?.title ?? err?.message ?? 'Action failed.');
          this.isSaving.set(false);
        },
      });
  }

  protected emptyTitle(): string {
    if (this.activeTab() === 'sent') {
      return this.isThai() ? 'ยังไม่มีงานที่คุณมอบหมายหรือฝากตรวจ' : 'No sent tasks yet';
    }
    if (this.activeTab() === 'history') {
      return this.isThai() ? 'ยังไม่มีประวัติงานที่ปิดแล้ว' : 'No completed task history yet';
    }
    return this.isThai() ? 'ยังไม่มีงานที่ได้รับในขณะนี้' : 'No tasks in your inbox';
  }

  protected typeLabel(type: string): string {
    if (type === 'ASSIGNED') return this.isThai() ? 'มอบหมาย' : 'Assigned';
    if (type === 'REVIEW_REQUEST') return this.isThai() ? 'ฝากตรวจ' : 'Review';
    return type;
  }

  protected priorityLabel(p: string): string {
    switch (p) {
      case 'URGENT': return this.isThai() ? 'ด่วนมาก' : 'Urgent';
      case 'HIGH': return this.isThai() ? 'สูง' : 'High';
      case 'LOW': return this.isThai() ? 'ต่ำ' : 'Low';
      default: return this.isThai() ? 'ปกติ' : 'Medium';
    }
  }

  protected statusLabel(s: string): string {
    switch (s) {
      case 'OPEN': return this.isThai() ? 'รอดำเนินการ' : 'Open';
      case 'IN_PROGRESS': return this.isThai() ? 'กำลังทำ' : 'In Progress';
      case 'SUBMITTED': return this.isThai() ? 'ส่งตรวจแล้ว' : 'Submitted';
      case 'REVISION_REQUESTED': return this.isThai() ? 'รอแก้ไข' : 'Revision';
      case 'DONE': return this.isThai() ? 'ตรวจรับผ่าน' : 'Done';
      case 'CANCELLED': return this.isThai() ? 'ยกเลิก' : 'Cancelled';
      default: return s;
    }
  }

  protected statusTone(s: string): StatusTone {
    switch (s) {
      case 'DONE': return 'success';
      case 'SUBMITTED': return 'info';
      case 'REVISION_REQUESTED': return 'warning';
      case 'CANCELLED': return 'neutral';
      case 'IN_PROGRESS': return 'info';
      default: return 'neutral';
    }
  }
}
