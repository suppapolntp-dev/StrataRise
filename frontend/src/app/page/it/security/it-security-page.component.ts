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
import { AuthSessionStore } from '../../../core/auth/auth-session.store';
import { LanguageService } from '../../../core/i18n/language.service';
import { formatDateShort } from '../../../core/utils/core-format';
import {
  DocumentSequenceDto,
  PermissionDto,
  RoleDto,
  SystemConfigDto,
  TenantUserDto,
} from '../../../types/admin/admin.types';

@Component({
  selector: 'app-it-security-page',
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
            {{
              isThai()
                ? 'ความปลอดภัย สิทธิ์ RBAC และการตั้งค่า'
                : 'RBAC Security & Tenant Config'
            }}
          </h1>
          <p class="sr-page-subtitle">
            {{
              isThai()
                ? 'กำหนดบทบาทและสิทธิ์การเข้าถึงระดับโมดูล ผู้ใช้งาน เลขรันเอกสาร และนโยบายระบบ'
                : 'Manage roles, permission matrix, user assignments, document numbering, and tenant configs'
            }}
          </p>
        </div>
        <div class="sr-header-actions">
          @if (activeTab() === 'rbac') {
            <button
              type="button"
              class="sr-btn sr-btn--primary sr-btn--sm"
              (click)="roleDrawerOpen.set(true)"
            >
              {{ isThai() ? 'สร้างบทบาทใหม่' : 'Create Role' }}
            </button>
          } @else if (activeTab() === 'users') {
            <button
              type="button"
              class="sr-btn sr-btn--primary sr-btn--sm"
              (click)="openCreateUser()"
            >
              {{ isThai() ? 'เพิ่มผู้ใช้งาน' : 'Create User' }}
            </button>
          } @else if (activeTab() === 'sequences') {
            <button
              type="button"
              class="sr-btn sr-btn--primary sr-btn--sm"
              (click)="openCreateSequence()"
            >
              {{ isThai() ? 'เพิ่มเลขรันเอกสาร' : 'Add Sequence' }}
            </button>
          } @else if (activeTab() === 'configs') {
            <button
              type="button"
              class="sr-btn sr-btn--primary sr-btn--sm"
              (click)="openCreateConfig()"
            >
              {{ isThai() ? 'เพิ่มค่า Config' : 'Add Config' }}
            </button>
          }
        </div>
      </header>

      <app-underline-tabs
        [tabs]="tabs()"
        [activeId]="activeTab()"
        (tabSelect)="onTab($event)"
      />

      @if (errorMessage()) {
        <div class="sr-error-banner" role="alert">
          <app-status-indicator
            tone="danger"
            [label]="isThai() ? 'โหลดข้อมูลไม่สำเร็จ' : 'Failed to load security data'"
          />
          <p class="sr-error-banner__detail">{{ errorMessage() }}</p>
          <div>
            <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="loadAll()">
              {{ isThai() ? 'ลองใหม่อีกครั้ง' : 'Retry' }}
            </button>
          </div>
        </div>
      } @else if (activeTab() === 'rbac') {
        @if (roles().length === 0) {
          <div class="sr-panel">
            <app-empty-state
              [title]="isThai() ? 'ยังไม่มีบทบาทในระบบ' : 'No roles defined yet'"
              [actionLabel]="isThai() ? 'สร้างบทบาทแรก' : 'Create Role'"
              (action)="roleDrawerOpen.set(true)"
            />
          </div>
        } @else {
          <!-- Secondary Sidebar Role Tree + Scoped Permission Grid -->
          <div class="sr-split-pane sr-split-pane--wiki">
            <div class="sr-split-list">
              <div class="sr-panel__header">
                <span class="sr-kpi-card__label">
                  {{ isThai() ? 'ผังบทบาท (' + roles().length + ')' : 'Role Tree (' + roles().length + ')' }}
                </span>
              </div>
              <div class="sr-entity-list">
                @for (node of roleTreeRows(); track node.trackKey) {
                  <button
                    type="button"
                    class="sr-entity-row is-clickable"
                    [class.is-selected]="selectedRole()?.id === node.role.id"
                    [style.paddingLeft.px]="12 + node.depth * 18"
                    (click)="selectRole(node.role)"
                  >
                    <div class="sr-entity-main">
                      <span class="sr-entity-title">
                        @if (node.depth > 0) {
                          <span class="sr-cell-sub" style="margin-right: 4px;">└</span>
                        }
                        {{ node.role.name }}
                      </span>
                      <span class="sr-entity-meta tabular-nums">
                        <span class="sr-mono-id">{{ node.role.code }}</span> · {{ node.role.permissionKeys.length }} / {{ roleCeilingCount(node.role) }}
                        @if ((node.role.parentRoleIds?.length ?? 0) > 1) {
                          · +{{ node.role.parentRoleIds?.length }} {{ isThai() ? 'แม่' : 'parents' }}
                        }
                      </span>
                    </div>
                  </button>
                }
              </div>
            </div>

            <div class="sr-split-detail">
              @if (selectedRole(); as role) {
                <div class="sr-panel__header">
                  <div>
                    <div class="sr-mono-id">{{ role.code }} @if (role.isSystem) { · SYSTEM }</div>
                    <h2 class="sr-panel__title">{{ role.name }}</h2>
                    <div class="sr-cell-sub tabular-nums" style="margin-top: 2px;">
                      @if (hasSelectedParents()) {
                        {{ isThai() ? 'สืบทอดจาก:' : 'Inherits from:' }} {{ parentNamesText(role) }}
                        · {{ isThai() ? 'แสดงเฉพาะ' : 'showing' }} {{ scopedCeilingKeys().size }} {{ isThai() ? 'สิทธิ์ที่อนุญาต' : 'allowed' }}
                      } @else {
                        {{ isThai() ? 'บทบาทหลัก (Root): เห็นสิทธิ์ทั้งระบบ' : 'Root role: all system permissions' }}
                        ({{ permissions().length }})
                      }
                    </div>
                  </div>
                  <div class="sr-row-inline">
                    <button
                      type="button"
                      class="sr-btn sr-btn--secondary sr-btn--sm"
                      [disabled]="isSaving()"
                      (click)="openEditRole(role)"
                    >
                      {{ isThai() ? 'แก้ไขบทบาท' : 'Edit Role' }}
                    </button>
                    <button
                      type="button"
                      class="sr-btn sr-btn--primary sr-btn--sm"
                      [disabled]="isSaving()"
                      (click)="saveRolePermissions()"
                    >
                      {{ isSaving() ? (isThai() ? 'กำลังบันทึก...' : 'Saving...') : (isThai() ? 'บันทึกสิทธิ์' : 'Save Permissions') }}
                    </button>
                  </div>
                </div>

                <div class="sr-split-detail__body">
                  <div class="sr-stack-gap">
                    @if (scopedGroupedPermissions().length === 0) {
                      <div class="sr-panel">
                        <app-empty-state
                          [title]="isThai() ? 'บทบาทแม่ยังไม่ได้เปิดสิทธิ์ใดๆ' : 'Parent roles have no enabled permissions yet'"
                        />
                      </div>
                    } @else {
                      @for (group of scopedGroupedPermissions(); track group.moduleKey) {
                        <div>
                          <div class="sr-row-between" style="margin-bottom: 8px;">
                            <span class="sr-cell-strong">{{ moduleDisplayLabel(group.moduleKey) }}</span>
                            <span class="sr-cell-sub tabular-nums">
                              {{ countSelectedInGroup(group.items) }} / {{ group.items.length }}
                            </span>
                          </div>
                          <div class="sr-panel">
                            <div class="sr-entity-list">
                              @for (perm of group.items; track perm.id) {
                                <label class="sr-entity-row is-clickable">
                                  <div class="sr-entity-main">
                                    <span class="sr-entity-title">{{ permDisplayTitle(perm) }}</span>
                                    <span class="sr-entity-meta">
                                      <span class="sr-mono-id">{{ perm.permissionKey }}</span>
                                      @if (perm.description) { · {{ perm.description }} }
                                    </span>
                                  </div>
                                  <input
                                    type="checkbox"
                                    class="sr-matrix-checkbox"
                                    [checked]="draftPermKeys().has(perm.permissionKey)"
                                    (change)="togglePerm(perm.permissionKey)"
                                  />
                                </label>
                              }
                            </div>
                          </div>
                        </div>
                      }
                    }
                  </div>
                </div>
              } @else {
                <app-empty-state
                  [title]="
                    isThai()
                      ? 'เลือกบทบาททางซ้ายเพื่อจัดการสิทธิ์'
                      : 'Select a role to edit permissions'
                  "
                />
              }
            </div>
          </div>
        }
      } @else if (activeTab() === 'users') {
        <div class="sr-toolbar">
          <div class="sr-toolbar__left">
            <input
              type="search"
              class="sr-field-input sr-toolbar__search--wide"
              [(ngModel)]="userSearch"
              (keyup.enter)="userPage.set(1); loadUsers()"
              [placeholder]="isThai() ? 'ค้นหาชื่อหรืออีเมลผู้ใช้...' : 'Search name or email...'"
            />
            <button
              type="button"
              class="sr-btn sr-btn--secondary sr-btn--sm"
              (click)="userPage.set(1); loadUsers()"
            >
              {{ isThai() ? 'ค้นหา' : 'Search' }}
            </button>
          </div>
        </div>

        <div class="sr-table-panel">
          @if (users().length === 0) {
            <app-empty-state
              [title]="isThai() ? 'ไม่พบผู้ใช้งาน' : 'No users found'"
              [actionLabel]="isThai() ? 'เพิ่มผู้ใช้งานคนแรก' : 'Create User'"
              (action)="openCreateUser()"
            />
          } @else {
            <div class="sr-table-scroll">
              <table class="sr-table">
                <thead>
                  <tr>
                    <th>{{ isThai() ? 'ชื่อผู้ใช้' : 'Display Name' }}</th>
                    <th>{{ isThai() ? 'อีเมล' : 'Email' }}</th>
                    <th>{{ isThai() ? 'บทบาท' : 'Roles' }}</th>
                    <th>{{ isThai() ? 'สถานะ' : 'Status' }}</th>
                    <th class="col-numeric">{{ isThai() ? 'เข้าใช้ล่าสุด' : 'Last Login' }}</th>
                    <th class="col-numeric">{{ isThai() ? 'จัดการ' : 'Action' }}</th>
                  </tr>
                </thead>
                <tbody>
                  @for (u of users(); track u.id) {
                    <tr>
                      <td class="sr-cell-strong">{{ u.displayName }}</td>
                      <td class="sr-mono-id">{{ u.email }}</td>
                      <td>{{ roleNames(u) }}</td>
                      <td>
                        <app-status-indicator
                          [tone]="u.status === 'ACTIVE' ? 'success' : 'neutral'"
                          [label]="u.status"
                        />
                      </td>
                      <td class="col-numeric">{{ u.lastLoginAt ? fmtDate(u.lastLoginAt) : '—' }}</td>
                      <td class="col-numeric">
                        <button type="button" class="sr-link-btn" (click)="openUserRolesDrawer(u)">
                          {{ isThai() ? 'จัดการบทบาท' : 'Roles' }}
                        </button>
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </div>

        @if (userTotalCount() > 0) {
          <nav class="sr-pager" aria-label="Users pagination">
            <span class="sr-pager__summary">
              {{
                isThai()
                  ? 'ทั้งหมด ' + userTotalCount() + ' บัญชี'
                  : 'Total ' + userTotalCount() + ' users'
              }}
            </span>
            <div class="sr-pager__controls">
              <button
                type="button"
                class="sr-btn sr-btn--secondary sr-btn--sm"
                [disabled]="userPage() <= 1"
                (click)="goUserPage(userPage() - 1)"
              >
                ‹
              </button>
              <span class="tabular-nums">{{ userPage() }} / {{ userTotalPages() }}</span>
              <button
                type="button"
                class="sr-btn sr-btn--secondary sr-btn--sm"
                [disabled]="userPage() >= userTotalPages()"
                (click)="goUserPage(userPage() + 1)"
              >
                ›
              </button>
            </div>
          </nav>
        }
      } @else if (activeTab() === 'sequences') {
        <div class="sr-table-panel">
          @if (sequences().length === 0) {
            <app-empty-state
              [title]="isThai() ? 'ยังไม่มีรูปแบบเลขรันเอกสาร' : 'No document sequences'"
              [description]="
                isThai()
                  ? 'กำหนด Prefix และรูปแบบวันที่สำหรับออกเลขเอกสารอัตโนมัติ เช่น QT-202604-0001'
                  : 'Define prefixes and date formats for automatic document numbering.'
              "
              [actionLabel]="isThai() ? 'เพิ่มเลขรันเอกสาร' : 'Add Sequence'"
              (action)="openCreateSequence()"
            />
          } @else {
            <div class="sr-table-scroll">
              <table class="sr-table">
                <thead>
                  <tr>
                    <th>{{ isThai() ? 'ประเภทเอกสาร' : 'Doc Type' }}</th>
                    <th>{{ isThai() ? 'Prefix' : 'Prefix' }}</th>
                    <th>{{ isThai() ? 'รูปแบบวันที่' : 'Date Format' }}</th>
                    <th>{{ isThai() ? 'ตัวอย่างถัดไป' : 'Next Preview' }}</th>
                    <th class="col-numeric">{{ isThai() ? 'เลขล่าสุด' : 'Last Number' }}</th>
                    <th class="col-numeric">{{ isThai() ? 'เวอร์ชัน' : 'Version' }}</th>
                    <th class="col-numeric">{{ isThai() ? 'จัดการ' : 'Action' }}</th>
                  </tr>
                </thead>
                <tbody>
                  @for (s of sequences(); track s.id) {
                    <tr>
                      <td class="sr-mono-id sr-cell-strong">{{ s.docType }}</td>
                      <td class="sr-mono-id">{{ s.prefix }}</td>
                      <td class="sr-mono-id">{{ s.dateFormat }}</td>
                      <td class="sr-mono-id">{{ formatPreview(s.prefix, s.dateFormat, s.lastNumber + 1) }}</td>
                      <td class="col-numeric">{{ s.lastNumber }}</td>
                      <td class="col-numeric">v{{ s.version }}</td>
                      <td class="col-numeric">
                        <button type="button" class="sr-link-btn" (click)="openEditSequence(s)">
                          {{ isThai() ? 'แก้ไข' : 'Edit' }}
                        </button>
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
          @if (configs().length === 0) {
            <app-empty-state
              [title]="isThai() ? 'ยังไม่มีค่า System Config' : 'No system configs'"
              [actionLabel]="isThai() ? 'เพิ่มค่า Config' : 'Add Config'"
              (action)="openCreateConfig()"
            />
          } @else {
            <div class="sr-table-scroll">
              <table class="sr-table">
                <thead>
                  <tr>
                    <th>{{ isThai() ? 'การตั้งค่า' : 'Setting' }}</th>
                    <th>{{ isThai() ? 'ค่าปัจจุบัน' : 'Current Value' }}</th>
                    <th class="col-numeric">{{ isThai() ? 'มีผลตั้งแต่' : 'Effective From' }}</th>
                    <th class="col-numeric">{{ isThai() ? 'เวอร์ชัน' : 'Version' }}</th>
                    <th class="col-numeric">{{ isThai() ? 'จัดการ' : 'Action' }}</th>
                  </tr>
                </thead>
                <tbody>
                  @for (c of configs(); track c.id) {
                    <tr>
                      <td>
                        <div class="sr-cell-strong">{{ configDisplayLabel(c.configKey) }}</div>
                        <div class="sr-cell-sub sr-mono-id">{{ c.configKey }}</div>
                      </td>
                      <td class="sr-cell-wrap tabular-nums">
                        {{ formatConfigValue(c.configValueJson) }}
                      </td>
                      <td class="col-numeric">{{ fmtDate(c.effectiveFrom) }}</td>
                      <td class="col-numeric">v{{ c.version }}</td>
                      <td class="col-numeric">
                        <button type="button" class="sr-link-btn" (click)="openEditConfig(c)">
                          {{ isThai() ? 'แก้ไข' : 'Edit' }}
                        </button>
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </div>
      }

      <!-- Create Role Drawer -->
      <app-slide-over-drawer
        [open]="roleDrawerOpen()"
        [title]="isThai() ? 'สร้างบทบาทใหม่ (Role)' : 'Create New Role'"
        (close)="roleDrawerOpen.set(false)"
      >
        <form class="sr-form-stack" (ngSubmit)="createRole()">
          <div>
            <label class="sr-field-label">Role Code</label>
            <input
              class="sr-field-input"
              type="text"
              [(ngModel)]="newRoleCode"
              name="newRoleCode"
              required
              placeholder="e.g. AUDITOR"
            />
          </div>
          <div>
            <label class="sr-field-label">Role Name</label>
            <input
              class="sr-field-input"
              type="text"
              [(ngModel)]="newRoleName"
              name="newRoleName"
              required
              placeholder="e.g. Internal Auditor"
            />
          </div>
          <div>
            <label class="sr-field-label">{{ isThai() ? 'สืบทอดสิทธิ์จากบทบาทแม่ (ไม่บังคับ)' : 'Inherit From Parent Roles (Optional)' }}</label>
            <div class="sr-panel" style="padding: 10px 12px; display: flex; flex-direction: column; gap: 6px; max-height: 200px; overflow-y: auto;">
              @for (r of roles(); track r.id) {
                <label style="display: inline-flex; align-items: center; gap: 8px; font-size: 0.8125rem; cursor: pointer;">
                  <input
                    type="checkbox"
                    class="sr-matrix-checkbox"
                    [checked]="newRoleParentIds().has(r.id)"
                    (change)="toggleNewRoleParent(r.id)"
                  />
                  <span>{{ r.name }} <span class="sr-cell-sub tabular-nums">({{ r.permissionKeys.length }})</span></span>
                </label>
              } @empty {
                <span class="sr-cell-sub">{{ isThai() ? 'ยังไม่มีบทบาท' : 'No roles yet' }}</span>
              }
            </div>
          </div>
          <div class="sr-drawer-footer">
            <button
              type="button"
              class="sr-btn sr-btn--secondary sr-btn--sm"
              (click)="roleDrawerOpen.set(false)"
            >
              {{ isThai() ? 'ยกเลิก' : 'Cancel' }}
            </button>
            <button
              type="submit"
              class="sr-btn sr-btn--primary sr-btn--sm"
              [disabled]="isSaving()"
            >
              {{ isThai() ? 'สร้างบทบาท' : 'Create' }}
            </button>
          </div>
        </form>
      </app-slide-over-drawer>

      <!-- Edit Role Drawer (Name, Parent Roles, Delete) -->
      <app-slide-over-drawer
        [open]="editRoleDrawerOpen()"
        [title]="isThai() ? 'แก้ไขบทบาท' : 'Edit Role'"
        [subtitle]="selectedRole()?.code ?? null"
        (close)="editRoleDrawerOpen.set(false)"
      >
        @if (selectedRole(); as role) {
          <form class="sr-form-stack" (ngSubmit)="saveEditedRole()">
            <div>
              <label class="sr-field-label">{{ isThai() ? 'ชื่อบทบาท' : 'Role Name' }}</label>
              <input
                class="sr-field-input"
                type="text"
                [(ngModel)]="editRoleName"
                name="editRoleName"
                required
              />
            </div>
            <div>
              <label class="sr-field-label">{{ isThai() ? 'สืบทอดสิทธิ์จากบทบาทแม่ (เลือกได้หลายบทบาท)' : 'Inherit From Parent Roles (Multi-Parent)' }}</label>
              <div class="sr-panel" style="padding: 10px 12px; display: flex; flex-direction: column; gap: 6px; max-height: 220px; overflow-y: auto;">
                @for (cand of candidateParentRoles(); track cand.id) {
                  <label style="display: inline-flex; align-items: center; gap: 8px; font-size: 0.8125rem; cursor: pointer;">
                    <input
                      type="checkbox"
                      class="sr-matrix-checkbox"
                      [checked]="draftParentIds().has(cand.id)"
                      (change)="toggleDraftParent(cand.id)"
                    />
                    <span>{{ cand.name }} <span class="sr-cell-sub tabular-nums">({{ cand.permissionKeys.length }})</span></span>
                  </label>
                } @empty {
                  <span class="sr-cell-sub">{{ isThai() ? 'ไม่มีบทบาทอื่นให้สืบทอด' : 'No other roles available' }}</span>
                }
              </div>
            </div>
            <div class="sr-drawer-footer" style="justify-content: space-between;">
              @if (!role.isSystem) {
                <button
                  type="button"
                  class="sr-btn sr-btn--secondary sr-btn--sm sr-link-btn--danger"
                  [disabled]="isSaving()"
                  (click)="deleteSelectedRole(role)"
                >
                  {{ isThai() ? 'ลบบทบาท' : 'Delete Role' }}
                </button>
              } @else {
                <span class="sr-cell-sub">{{ isThai() ? 'บทบาทระบบลบไม่ได้' : 'System role cannot be deleted' }}</span>
              }
              <div class="sr-row-inline">
                <button
                  type="button"
                  class="sr-btn sr-btn--secondary sr-btn--sm"
                  (click)="editRoleDrawerOpen.set(false)"
                >
                  {{ isThai() ? 'ยกเลิก' : 'Cancel' }}
                </button>
                <button
                  type="submit"
                  class="sr-btn sr-btn--primary sr-btn--sm"
                  [disabled]="isSaving() || !editRoleName.trim()"
                >
                  {{ isThai() ? 'บันทึก' : 'Save' }}
                </button>
              </div>
            </div>
          </form>
        }
      </app-slide-over-drawer>

      <!-- Create User Drawer -->
      <app-slide-over-drawer
        [open]="userDrawerOpen()"
        [title]="isThai() ? 'เพิ่มผู้ใช้งานใหม่' : 'Create Tenant User'"
        (close)="userDrawerOpen.set(false)"
      >
        <form class="sr-form-stack" (ngSubmit)="createUser()">
          <div>
            <label class="sr-field-label">{{ isThai() ? 'ชื่อที่แสดง' : 'Display Name' }}</label>
            <input
              class="sr-field-input"
              type="text"
              [(ngModel)]="newUserDisplayName"
              name="newUserDisplayName"
              required
            />
          </div>
          <div>
            <label class="sr-field-label">{{ isThai() ? 'อีเมล' : 'Email' }}</label>
            <input
              class="sr-field-input"
              type="email"
              [(ngModel)]="newUserEmail"
              name="newUserEmail"
              required
            />
          </div>
          <div>
            <label class="sr-field-label">{{ isThai() ? 'รหัสผ่านเริ่มต้น' : 'Initial Password' }}</label>
            <input
              class="sr-field-input"
              type="password"
              [(ngModel)]="newUserPassword"
              name="newUserPassword"
              required
              minlength="8"
            />
          </div>
          <div>
            <label class="sr-field-label">{{ isThai() ? 'วันหมดอายุบัญชี (ไม่บังคับ)' : 'Access Expires On (optional)' }}</label>
            <input
              class="sr-field-input"
              type="date"
              [(ngModel)]="newUserExpiresDate"
              name="newUserExpiresDate"
            />
          </div>
          <div>
            <label class="sr-field-label">{{ isThai() ? 'บทบาทเริ่มต้น (ไม่บังคับ)' : 'Initial Role (optional)' }}</label>
            <app-select-dropdown
              [options]="initialRoleOptions()"
              [value]="newUserRoleId"
              (valueChange)="newUserRoleId = $event"
              [searchable]="true"
              [ariaLabel]="isThai() ? 'บทบาทเริ่มต้น' : 'Initial Role'"
            />
          </div>
          <div class="sr-drawer-footer">
            <button
              type="button"
              class="sr-btn sr-btn--secondary sr-btn--sm"
              (click)="userDrawerOpen.set(false)"
            >
              {{ isThai() ? 'ยกเลิก' : 'Cancel' }}
            </button>
            <button
              type="submit"
              class="sr-btn sr-btn--primary sr-btn--sm"
              [disabled]="isSaving()"
            >
              {{ isThai() ? 'สร้างผู้ใช้' : 'Create User' }}
            </button>
          </div>
        </form>
      </app-slide-over-drawer>

      <!-- Manage User Roles Drawer -->
      <app-slide-over-drawer
        [open]="selectedUser() !== null"
        [title]="selectedUser()?.displayName ?? ''"
        [subtitle]="selectedUser()?.email ?? null"
        (close)="selectedUser.set(null)"
      >
        @if (selectedUser(); as u) {
          <div class="sr-form-stack">
            <div class="sr-panel">
              <div class="sr-panel__header">
                <h3 class="sr-panel__title">{{ isThai() ? 'บทบาทปัจจุบัน' : 'Assigned Roles' }}</h3>
              </div>
              @if (u.roles.length === 0) {
                <div class="sr-panel__body sr-text-muted">
                  {{ isThai() ? 'ยังไม่ได้กำหนดบทบาท' : 'No roles assigned.' }}
                </div>
              } @else {
                <div class="sr-entity-list">
                  @for (ur of u.roles; track ur.id) {
                    <div class="sr-entity-row">
                      <div class="sr-entity-main">
                        <span class="sr-entity-title">{{ ur.roleName }}</span>
                        <span class="sr-mono-id">{{ ur.roleCode }}</span>
                      </div>
                      <button
                        type="button"
                        class="sr-link-btn"
                        [disabled]="isSaving()"
                        (click)="removeRoleFromUser(u.id, ur.id)"
                      >
                        {{ isThai() ? 'นำออก' : 'Remove' }}
                      </button>
                    </div>
                  }
                </div>
              }
            </div>

            <div class="sr-fieldset">
              <div class="sr-fieldset__body">
                <h4 class="sr-fieldset__title">{{ isThai() ? 'เพิ่มบทบาทให้ผู้ใช้' : 'Assign Role' }}</h4>
                <app-select-dropdown
                  [options]="assignRoleOptions()"
                  [value]="assignRoleId"
                  (valueChange)="assignRoleId = $event"
                  [searchable]="true"
                  [placeholder]="isThai() ? 'เลือกบทบาท...' : 'Select role...'"
                  [ariaLabel]="isThai() ? 'เพิ่มบทบาทให้ผู้ใช้' : 'Assign Role'"
                />
              </div>
              <div class="sr-fieldset__footer">
                <span>{{ isThai() ? 'มีผลทันทีหลังบันทึก' : 'Applies immediately' }}</span>
                <button
                  type="button"
                  class="sr-btn sr-btn--primary sr-btn--sm"
                  [disabled]="!assignRoleId || isSaving()"
                  (click)="assignRoleToUser(u.id)"
                >
                  {{ isThai() ? 'เพิ่มบทบาท' : 'Assign' }}
                </button>
              </div>
            </div>
          </div>
        }
      </app-slide-over-drawer>

      <!-- Document Sequence Create/Edit Drawer (Geist Fieldset + Live Preview) -->
      <app-slide-over-drawer
        [open]="seqDrawerOpen()"
        [title]="
          editingSeqId()
            ? (isThai() ? 'แก้ไขเลขรันเอกสาร' : 'Edit Document Sequence')
            : (isThai() ? 'เพิ่มเลขรันเอกสาร' : 'Create Document Sequence')
        "
        (close)="seqDrawerOpen.set(false)"
      >
        <form class="sr-form-stack" (ngSubmit)="saveSequence()">
          <div class="sr-preview-box">
            <span class="sr-preview-box__label">{{ isThai() ? 'ตัวอย่างเลขเอกสาร' : 'Live Preview' }}</span>
            <span class="sr-preview-box__value">
              {{ formatPreview(seqPrefix || 'DOC', seqDateFormat || 'yyyyMM', 1) }}
            </span>
          </div>
          <div>
            <label class="sr-field-label">{{ isThai() ? 'ประเภทเอกสาร (Doc Type)' : 'Doc Type' }}</label>
            <input
              class="sr-field-input"
              type="text"
              [(ngModel)]="seqDocType"
              name="seqDocType"
              [disabled]="editingSeqId() !== null"
              required
              placeholder="e.g. QUOTATION"
            />
          </div>
          <div class="sr-form-grid-2">
            <div>
              <label class="sr-field-label">Prefix</label>
              <input
                class="sr-field-input"
                type="text"
                [(ngModel)]="seqPrefix"
                name="seqPrefix"
                required
                placeholder="e.g. QT"
              />
            </div>
            <div>
              <label class="sr-field-label">{{ isThai() ? 'รูปแบบวันที่' : 'Date Format' }}</label>
              <app-select-dropdown
                [options]="seqDateFormatOptions"
                [value]="seqDateFormat"
                (valueChange)="seqDateFormat = $event"
                [ariaLabel]="isThai() ? 'รูปแบบวันที่' : 'Date Format'"
              />
            </div>
          </div>
          <div class="sr-drawer-footer">
            <button
              type="button"
              class="sr-btn sr-btn--secondary sr-btn--sm"
              (click)="seqDrawerOpen.set(false)"
            >
              {{ isThai() ? 'ยกเลิก' : 'Cancel' }}
            </button>
            <button
              type="submit"
              class="sr-btn sr-btn--primary sr-btn--sm"
              [disabled]="isSaving()"
            >
              {{ isThai() ? 'บันทึก' : 'Save' }}
            </button>
          </div>
        </form>
      </app-slide-over-drawer>

      <!-- System Config Create/Edit Drawer -->
      <app-slide-over-drawer
        [open]="cfgDrawerOpen()"
        [title]="cfgEditingKey() ? configDisplayLabel(cfgKey) : (isThai() ? 'เพิ่มค่าการตั้งค่าระบบ' : 'Add System Config')"
        [subtitle]="cfgEditingKey() ? cfgKey : null"
        (close)="cfgDrawerOpen.set(false)"
      >
        <form class="sr-form-stack" (ngSubmit)="saveConfig()">
          @if (!cfgEditingKey()) {
            <div>
              <label class="sr-field-label">{{ isThai() ? 'รหัสการตั้งค่า (Config Key)' : 'Config Key' }}</label>
              <input
                class="sr-field-input"
                type="text"
                [(ngModel)]="cfgKey"
                name="cfgKey"
                required
                placeholder="e.g. approval.timeout_hours"
              />
            </div>
          }
          @if (cfgFields().length > 0) {
            @for (field of cfgFields(); track field.key) {
              <div>
                <label class="sr-field-label">{{ configFieldLabel(field.key) }}</label>
                @if (field.kind === 'boolean') {
                  <label style="display: inline-flex; align-items: center; gap: 8px; font-size: 0.875rem; cursor: pointer;">
                    <input
                      type="checkbox"
                      class="sr-matrix-checkbox"
                      [checked]="field.value === 'true'"
                      (change)="updateCfgField(field.key, $any($event.target).checked ? 'true' : 'false')"
                    />
                    <span>{{ field.value === 'true' ? (isThai() ? 'เปิดใช้งาน' : 'Enabled') : (isThai() ? 'ปิดใช้งาน' : 'Disabled') }}</span>
                  </label>
                } @else {
                  <input
                    class="sr-field-input"
                    [type]="field.kind === 'number' ? 'number' : 'text'"
                    [ngModel]="field.value"
                    (ngModelChange)="updateCfgField(field.key, $event)"
                    [name]="'cfg_' + field.key"
                  />
                }
              </div>
            }
          } @else {
            <div>
              <label class="sr-field-label">{{ isThai() ? 'ค่า' : 'Value' }}</label>
              <input
                class="sr-field-input"
                type="text"
                [(ngModel)]="cfgSingleValue"
                name="cfgSingleValue"
                required
              />
            </div>
          }
          @if (cfgValidationError()) {
            <p class="sr-cell-sub" style="color: var(--status-danger); margin: 4px 0 0;">
              {{ cfgValidationError() }}
            </p>
          }
          <div class="sr-drawer-footer">
            <button
              type="button"
              class="sr-btn sr-btn--secondary sr-btn--sm"
              (click)="cfgDrawerOpen.set(false)"
            >
              {{ isThai() ? 'ยกเลิก' : 'Cancel' }}
            </button>
            <button
              type="submit"
              class="sr-btn sr-btn--primary sr-btn--sm"
              [disabled]="isSaving()"
            >
              {{ isThai() ? 'บันทึก' : 'Save' }}
            </button>
          </div>
        </form>
      </app-slide-over-drawer>

      @if (toast()) {
        <div class="sr-toast-bar" role="status">{{ toast() }}</div>
      }
    </section>
  `,
})
export class ItSecurityPageComponent implements OnInit {
  private readonly adminApi = inject(AdminApi);
  private readonly sessionStore = inject(AuthSessionStore);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly languageService = inject(LanguageService);

  protected readonly isThai = computed(() => this.languageService.language() === 'th');

  protected readonly initialRoleOptions = computed<ComboOption[]>(() => [
    { value: '', label: this.isThai() ? '— ไม่ระบุ —' : '— None —' },
    ...this.roles().map((r) => ({ value: r.id, label: r.name, hint: r.code })),
  ]);

  protected readonly assignRoleOptions = computed<ComboOption[]>(() => [
    { value: '', label: this.isThai() ? 'เลือกบทบาท...' : 'Select role...' },
    ...this.roles().map((r) => ({ value: r.id, label: r.name, hint: r.code })),
  ]);

  protected readonly seqDateFormatOptions: ComboOption[] = [
    { value: 'yyyyMM', label: 'yyyyMM (202612)' },
    { value: 'yyyy', label: 'yyyy (2026)' },
    { value: 'yyMM', label: 'yyMM (2612)' },
  ];
  protected readonly activeTab = signal('rbac');
  protected readonly rbacView = signal<'MATRIX' | 'SPLIT'>('SPLIT');

  protected readonly roles = signal<RoleDto[]>([]);
  protected readonly permissions = signal<PermissionDto[]>([]);
  protected readonly users = signal<TenantUserDto[]>([]);
  protected readonly userTotalCount = signal(0);
  protected readonly userPage = signal(1);
  protected readonly sequences = signal<DocumentSequenceDto[]>([]);
  protected readonly configs = signal<SystemConfigDto[]>([]);

  // Matrix & Split RBAC draft state
  protected readonly matrixDraft = signal<Record<string, Set<string>>>({});
  protected readonly dirtyRoleIds = signal<string[]>([]);
  protected readonly selectedRole = signal<RoleDto | null>(null);
  protected readonly draftPermKeys = signal<Set<string>>(new Set());
  protected readonly draftParentIds = signal<Set<string>>(new Set());
  protected readonly newRoleParentIds = signal<Set<string>>(new Set());

  // Drawers
  protected readonly roleDrawerOpen = signal(false);
  protected readonly editRoleDrawerOpen = signal(false);
  protected readonly cfgFields = signal<Array<{ key: string; kind: 'string' | 'number' | 'boolean'; value: string }>>([]);
  protected editRoleName = '';
  protected cfgSingleValue = '';
  protected readonly userDrawerOpen = signal(false);
  protected readonly selectedUser = signal<TenantUserDto | null>(null);
  protected readonly seqDrawerOpen = signal(false);
  protected readonly editingSeqId = signal<string | null>(null);
  protected readonly cfgDrawerOpen = signal(false);
  protected readonly cfgEditingKey = signal(false);
  protected readonly cfgValidationError = signal<string | null>(null);

  protected readonly isSaving = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly toast = signal<string | null>(null);

  protected newRoleCode = '';
  protected newRoleName = '';
  protected userSearch = '';
  protected newUserDisplayName = '';
  protected newUserEmail = '';
  protected newUserPassword = '';
  protected newUserRoleId = '';
  protected newUserExpiresDate = '';
  protected assignRoleId = '';

  protected seqDocType = '';
  protected seqPrefix = '';
  protected seqDateFormat = 'yyyyMM';

  protected cfgKey = '';
  protected cfgValueJson = '{}';

  protected readonly userTotalPages = computed(() =>
    Math.max(1, Math.ceil(this.userTotalCount() / 20)),
  );

  protected readonly tabs = computed<UnderlineTabItem[]>(() => [
    {
      id: 'rbac',
      label: this.isThai() ? 'ตารางสิทธิ์ (RBAC)' : 'Permission Matrix',
      count: this.roles().length,
    },
    {
      id: 'users',
      label: this.isThai() ? 'ผู้ใช้งานและบทบาท' : 'Users & Roles',
      count: this.userTotalCount(),
    },
    {
      id: 'sequences',
      label: this.isThai() ? 'เลขรันเอกสาร' : 'Doc Numbering',
      count: this.sequences().length,
    },
    {
      id: 'configs',
      label: this.isThai() ? 'ตั้งค่าระบบ (Config)' : 'System Config',
      count: this.configs().length,
    },
  ]);

  protected readonly groupedPermissions = computed(() => {
    const map = new Map<string, PermissionDto[]>();
    for (const p of this.permissions()) {
      const list = map.get(p.moduleKey) ?? [];
      list.push(p);
      map.set(p.moduleKey, list);
    }
    return [...map.entries()].map(([moduleKey, items]) => ({ moduleKey, items }));
  });

  protected readonly roleTreeRows = computed(() => {
    const all = this.roles();
    const byId = new Map(all.map((r) => [r.id, r]));
    const childrenByParent = new Map<string, RoleDto[]>();
    const roots: RoleDto[] = [];

    for (const role of all) {
      const validParents = (role.parentRoleIds ?? []).filter((pid) => byId.has(pid));
      if (validParents.length === 0) {
        roots.push(role);
      } else {
        for (const pid of validParents) {
          const list = childrenByParent.get(pid) ?? [];
          list.push(role);
          childrenByParent.set(pid, list);
        }
      }
    }

    const rows: Array<{ role: RoleDto; depth: number; trackKey: string }> = [];
    const visit = (role: RoleDto, depth: number, path: string, ancestors: Set<string>): void => {
      if (ancestors.has(role.id) || depth > 6) return;
      const trackKey = `${path}/${role.id}`;
      rows.push({ role, depth, trackKey });
      const nextAnc = new Set(ancestors);
      nextAnc.add(role.id);
      const kids = childrenByParent.get(role.id) ?? [];
      for (const kid of kids) {
        visit(kid, depth + 1, trackKey, nextAnc);
      }
    };

    for (const root of roots) {
      visit(root, 0, 'root', new Set());
    }
    return rows;
  });

  protected readonly candidateParentRoles = computed(() => {
    const sel = this.selectedRole();
    if (!sel) return [];
    return this.roles().filter((r) => r.id !== sel.id);
  });

  protected readonly hasSelectedParents = computed(() => {
    const sel = this.selectedRole();
    return !!sel && (sel.parentRoleIds?.length ?? 0) > 0;
  });

  protected readonly scopedCeilingKeys = computed<Set<string>>(() => {
    const sel = this.selectedRole();
    if (!sel) return new Set();
    const parentIds = sel.parentRoleIds ?? [];
    if (parentIds.length === 0) {
      return new Set(this.permissions().map((p) => p.permissionKey));
    }
    const byId = new Map(this.roles().map((r) => [r.id, r]));
    const allowed = new Set<string>();
    for (const pid of parentIds) {
      const parent = byId.get(pid);
      if (parent) {
        for (const k of parent.permissionKeys) allowed.add(k);
      }
    }
    return allowed;
  });

  protected readonly scopedGroupedPermissions = computed(() => {
    const ceiling = this.scopedCeilingKeys();
    const hasParents = this.hasSelectedParents();
    const map = new Map<string, PermissionDto[]>();
    for (const p of this.permissions()) {
      if (hasParents && !ceiling.has(p.permissionKey)) continue;
      const list = map.get(p.moduleKey) ?? [];
      list.push(p);
      map.set(p.moduleKey, list);
    }
    return [...map.entries()].map(([moduleKey, items]) => ({ moduleKey, items }));
  });

  protected readonly fmtDate = formatDateShort;

  ngOnInit(): void {
    const qTab = this.route.snapshot.queryParamMap.get('tab');
    if (qTab === 'rbac' || qTab === 'users' || qTab === 'sequences' || qTab === 'configs') {
      this.activeTab.set(qTab);
    }
    this.loadAll();
  }

  protected onTab(id: string): void {
    this.activeTab.set(id);
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { tab: id },
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }

  protected loadAll(): void {
    this.errorMessage.set(null);
    this.adminApi
      .getRoles()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (roles) => {
          this.roles.set(roles);
          this.resetMatrixDraft(roles);
          if (roles.length > 0 && !this.selectedRole()) {
            this.selectRole(roles[0]);
          }
        },
        error: (err) =>
          this.errorMessage.set(
            err?.error?.detail ?? err?.error?.title ?? 'Failed to load RBAC roles',
          ),
      });
    this.adminApi
      .getPermissions()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (p) => this.permissions.set(p),
        error: () => void 0,
      });
    this.loadUsers();
    this.adminApi
      .getDocumentSequences()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (rows) => this.sequences.set(rows),
        error: () => void 0,
      });
    this.adminApi
      .getConfigs()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (rows) => this.configs.set(rows),
        error: () => void 0,
      });
  }

  protected loadUsers(): void {
    this.adminApi
      .getUsers(this.userPage(), 20, this.userSearch.trim() || undefined)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          this.users.set(res.items);
          this.userTotalCount.set(res.totalCount);
          const currentSelected = this.selectedUser();
          if (currentSelected) {
            const refreshed = res.items.find((u) => u.id === currentSelected.id);
            if (refreshed) this.selectedUser.set(refreshed);
          }
        },
        error: () => void 0,
      });
  }

  protected goUserPage(next: number): void {
    if (next < 1 || next > this.userTotalPages()) return;
    this.userPage.set(next);
    this.loadUsers();
  }

  // --- Matrix View Logic ---
  private resetMatrixDraft(roles: RoleDto[]): void {
    const draft: Record<string, Set<string>> = {};
    for (const r of roles) {
      draft[r.id] = new Set(r.permissionKeys);
    }
    this.matrixDraft.set(draft);
    this.dirtyRoleIds.set([]);
  }

  protected isMatrixChecked(roleId: string, permKey: string): boolean {
    return this.matrixDraft()[roleId]?.has(permKey) ?? false;
  }

  protected toggleMatrixCell(roleId: string, permKey: string): void {
    const draft = { ...this.matrixDraft() };
    const nextSet = new Set(draft[roleId] ?? []);
    if (nextSet.has(permKey)) nextSet.delete(permKey);
    else nextSet.add(permKey);
    draft[roleId] = nextSet;
    this.matrixDraft.set(draft);

    const original = this.roles().find((r) => r.id === roleId);
    const origSet = new Set(original?.permissionKeys ?? []);
    const isSame =
      origSet.size === nextSet.size && [...origSet].every((k) => nextSet.has(k));

    this.dirtyRoleIds.update((list) => {
      const set = new Set(list);
      if (isSame) set.delete(roleId);
      else set.add(roleId);
      return [...set];
    });
  }

  protected discardMatrixDraft(): void {
    this.resetMatrixDraft(this.roles());
  }

  protected saveAllMatrixChanges(): void {
    const ids = [...this.dirtyRoleIds()];
    if (ids.length === 0) return;

    this.isSaving.set(true);
    let remaining = ids.length;
    const draft = this.matrixDraft();

    for (const roleId of ids) {
      const perms = [...(draft[roleId] ?? [])];
      this.adminApi
        .updateRolePermissions(roleId, perms)
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: (updated) => {
            this.roles.update((list) => list.map((r) => (r.id === updated.id ? updated : r)));
            remaining -= 1;
            if (remaining === 0) {
              this.isSaving.set(false);
              this.resetMatrixDraft(this.roles());
              this.showToast(
                this.isThai() ? 'บันทึกตารางสิทธิ์ทั้งหมดเรียบร้อยแล้ว' : 'Matrix permissions saved',
              );
            }
          },
          error: (err) => {
            this.isSaving.set(false);
            this.errorMessage.set(err?.error?.detail ?? 'Failed to save permissions');
          },
        });
    }
  }

  // --- Split-Pane Role Tree View ---
  protected selectRole(role: RoleDto): void {
    this.selectedRole.set(role);
    this.draftPermKeys.set(new Set(role.permissionKeys));
    this.draftParentIds.set(new Set(role.parentRoleIds ?? []));
  }

  protected roleCeilingCount(role: RoleDto): number {
    const pids = role.parentRoleIds ?? [];
    if (pids.length === 0) return this.permissions().length;
    const byId = new Map(this.roles().map((r) => [r.id, r]));
    const union = new Set<string>();
    for (const pid of pids) {
      const p = byId.get(pid);
      if (p) {
        for (const k of p.permissionKeys) union.add(k);
      }
    }
    return union.size;
  }

  protected toggleDraftParent(parentId: string): void {
    const next = new Set(this.draftParentIds());
    if (next.has(parentId)) next.delete(parentId);
    else next.add(parentId);
    this.draftParentIds.set(next);
  }

  protected toggleNewRoleParent(parentId: string): void {
    const next = new Set(this.newRoleParentIds());
    if (next.has(parentId)) next.delete(parentId);
    else next.add(parentId);
    this.newRoleParentIds.set(next);
  }

  protected saveRoleParents(): void {
    const role = this.selectedRole();
    if (!role) return;
    this.isSaving.set(true);
    this.adminApi
      .updateRoleParents(role.id, [...this.draftParentIds()])
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.isSaving.set(false);
          this.reloadRolesPreserving(role.id);
          this.showToast(this.isThai() ? 'บันทึกสายบังคับบัญชาและปรับเพดานสิทธิ์แล้ว' : 'Parent roles updated');
        },
        error: (err) => {
          this.isSaving.set(false);
          this.errorMessage.set(err?.error?.detail ?? 'Failed to update parent roles');
        },
      });
  }

  private reloadRolesPreserving(selectedId: string): void {
    this.adminApi
      .getRoles()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (roles) => {
          this.roles.set(roles);
          this.resetMatrixDraft(roles);
          const found = roles.find((r) => r.id === selectedId) ?? roles[0];
          if (found) this.selectRole(found);
        },
      });
  }

  protected togglePerm(key: string): void {
    const next = new Set(this.draftPermKeys());
    if (next.has(key)) next.delete(key);
    else next.add(key);
    this.draftPermKeys.set(next);
  }

  protected countSelectedInGroup(items: PermissionDto[]): number {
    const set = this.draftPermKeys();
    return items.filter((i) => set.has(i.permissionKey)).length;
  }

  protected saveRolePermissions(): void {
    const role = this.selectedRole();
    if (!role) return;
    const allowed = this.scopedCeilingKeys();
    const keysToSave = this.hasSelectedParents()
      ? [...this.draftPermKeys()].filter((k) => allowed.has(k))
      : [...this.draftPermKeys()];
    this.isSaving.set(true);
    this.adminApi
      .updateRolePermissions(role.id, keysToSave)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.isSaving.set(false);
          this.reloadRolesPreserving(role.id);
          this.showToast(
            this.isThai() ? 'บันทึกสิทธิ์บทบาทและปรับสิทธิ์ลูกหลานเรียบร้อยแล้ว' : 'Permissions saved',
          );
        },
        error: (err) => {
          this.isSaving.set(false);
          this.errorMessage.set(err?.error?.detail ?? 'Failed to save permissions');
        },
      });
  }

  protected createRole(): void {
    if (!this.newRoleCode.trim() || !this.newRoleName.trim()) return;
    this.isSaving.set(true);
    this.adminApi
      .createRole(
        this.newRoleCode.trim().toUpperCase(),
        this.newRoleName.trim(),
        [...this.newRoleParentIds()],
      )
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (created) => {
          this.isSaving.set(false);
          this.roleDrawerOpen.set(false);
          this.newRoleCode = '';
          this.newRoleName = '';
          this.newRoleParentIds.set(new Set());
          this.reloadRolesPreserving(created.id);
          this.showToast(this.isThai() ? 'สร้างบทบาทใหม่เรียบร้อยแล้ว' : 'Role created');
        },
        error: (err) => {
          this.isSaving.set(false);
          this.errorMessage.set(err?.error?.detail ?? 'Failed to create role');
        },
      });
  }

  // --- Users & Role Assignment ---
  protected openCreateUser(): void {
    this.newUserDisplayName = '';
    this.newUserEmail = '';
    this.newUserPassword = '';
    this.newUserRoleId = '';
    this.newUserExpiresDate = '';
    this.userDrawerOpen.set(true);
  }

  protected createUser(): void {
    if (!this.newUserEmail.trim() || !this.newUserDisplayName.trim() || !this.newUserPassword) {
      return;
    }
    this.isSaving.set(true);
    this.adminApi
      .createUser({
        email: this.newUserEmail.trim(),
        password: this.newUserPassword,
        displayName: this.newUserDisplayName.trim(),
        roleId: this.newUserRoleId || null,
        companyId: this.sessionStore.user()?.activeCompanyId ?? null,
        accessExpiresAt: this.newUserExpiresDate ? `${this.newUserExpiresDate}T23:59:59+07:00` : null,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.isSaving.set(false);
          this.userDrawerOpen.set(false);
          this.showToast(this.isThai() ? 'เพิ่มผู้ใช้งานแล้ว' : 'User created');
          this.loadUsers();
        },
        error: (err) => {
          this.isSaving.set(false);
          this.errorMessage.set(err?.error?.detail ?? 'Failed to create user');
        },
      });
  }

  protected openUserRolesDrawer(user: TenantUserDto): void {
    this.selectedUser.set(user);
    this.assignRoleId = '';
  }

  protected assignRoleToUser(userId: string): void {
    if (!this.assignRoleId) return;
    this.isSaving.set(true);
    this.adminApi
      .assignUserRole(userId, this.assignRoleId, this.sessionStore.user()?.activeCompanyId ?? null)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (updated) => {
          this.isSaving.set(false);
          this.selectedUser.set(updated);
          this.assignRoleId = '';
          this.showToast(this.isThai() ? 'เพิ่มบทบาทให้ผู้ใช้แล้ว' : 'Role assigned');
          this.loadUsers();
        },
        error: (err) => {
          this.isSaving.set(false);
          this.errorMessage.set(err?.error?.detail ?? 'Failed to assign role');
        },
      });
  }

  protected removeRoleFromUser(userId: string, userRoleId: string): void {
    this.isSaving.set(true);
    this.adminApi
      .removeUserRole(userId, userRoleId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.isSaving.set(false);
          this.showToast(this.isThai() ? 'นำบทบาทออกแล้ว' : 'Role removed');
          this.loadUsers();
        },
        error: (err) => {
          this.isSaving.set(false);
          this.errorMessage.set(err?.error?.detail ?? 'Failed to remove role');
        },
      });
  }

  // --- Document Sequences ---
  protected openCreateSequence(): void {
    this.editingSeqId.set(null);
    this.seqDocType = '';
    this.seqPrefix = '';
    this.seqDateFormat = 'yyyyMM';
    this.seqDrawerOpen.set(true);
  }

  protected openEditSequence(seq: DocumentSequenceDto): void {
    this.editingSeqId.set(seq.id);
    this.seqDocType = seq.docType;
    this.seqPrefix = seq.prefix;
    this.seqDateFormat = seq.dateFormat;
    this.seqDrawerOpen.set(true);
  }

  protected saveSequence(): void {
    if (!this.seqPrefix.trim()) return;
    const id = this.editingSeqId();
    this.isSaving.set(true);

    if (id) {
      this.adminApi
        .updateDocumentSequence(id, this.seqPrefix.trim().toUpperCase(), this.seqDateFormat)
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: () => {
            this.isSaving.set(false);
            this.seqDrawerOpen.set(false);
            this.showToast(this.isThai() ? 'อัปเดตเลขรันเอกสารแล้ว' : 'Sequence updated');
            this.loadAll();
          },
          error: (err) => {
            this.isSaving.set(false);
            this.errorMessage.set(err?.error?.detail ?? 'Failed to update sequence');
          },
        });
    } else {
      const companyId = this.sessionStore.user()?.activeCompanyId;
      if (!companyId || !this.seqDocType.trim()) {
        this.isSaving.set(false);
        this.errorMessage.set(
          this.isThai() ? 'กรุณาเลือกบริษัทและระบุประเภทเอกสาร' : 'Active company and Doc Type required',
        );
        return;
      }
      this.adminApi
        .createDocumentSequence({
          companyId,
          docType: this.seqDocType.trim().toUpperCase(),
          prefix: this.seqPrefix.trim().toUpperCase(),
          dateFormat: this.seqDateFormat,
        })
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: () => {
            this.isSaving.set(false);
            this.seqDrawerOpen.set(false);
            this.showToast(this.isThai() ? 'เพิ่มเลขรันเอกสารแล้ว' : 'Sequence created');
            this.loadAll();
          },
          error: (err) => {
            this.isSaving.set(false);
            this.errorMessage.set(err?.error?.detail ?? 'Failed to create sequence');
          },
        });
    }
  }

  protected formatPreview(prefix: string, dateFormat: string, num: number): string {
    const now = new Date();
    const yyyy = String(now.getFullYear());
    const yy = yyyy.slice(2);
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const datePart =
      dateFormat === 'yyyy' ? yyyy : dateFormat === 'yyMM' ? `${yy}${mm}` : `${yyyy}${mm}`;
    return `${prefix.toUpperCase()}-${datePart}-${String(num).padStart(4, '0')}`;
  }

  // --- System Configs ---
  protected openEditRole(role: RoleDto): void {
    this.editRoleName = role.name;
    this.draftParentIds.set(new Set(role.parentRoleIds ?? []));
    this.editRoleDrawerOpen.set(true);
  }

  protected parentNamesText(role: RoleDto): string {
    const byId = new Map(this.roles().map((r) => [r.id, r.name]));
    return (role.parentRoleIds ?? [])
      .map((id) => byId.get(id))
      .filter((n): n is string => !!n)
      .join(', ');
  }

  protected saveEditedRole(): void {
    const role = this.selectedRole();
    if (!role || !this.editRoleName.trim()) return;
    this.isSaving.set(true);
    this.adminApi
      .updateRole(role.id, this.editRoleName.trim())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.adminApi
            .updateRoleParents(role.id, [...this.draftParentIds()])
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe({
              next: () => {
                this.isSaving.set(false);
                this.editRoleDrawerOpen.set(false);
                this.reloadRolesPreserving(role.id);
                this.showToast(this.isThai() ? 'บันทึกบทบาทและสายบังคับบัญชาแล้ว' : 'Role updated');
              },
              error: (err) => {
                this.isSaving.set(false);
                this.errorMessage.set(err?.error?.detail ?? 'Failed to update parent roles');
              },
            });
        },
        error: (err) => {
          this.isSaving.set(false);
          this.errorMessage.set(err?.error?.detail ?? 'Failed to update role');
        },
      });
  }

  protected deleteSelectedRole(role: RoleDto): void {
    if (role.isSystem) return;
    const confirmed = window.confirm(
      this.isThai() ? `ยืนยันการลบบทบาท "${role.name}" ?` : `Delete role "${role.name}"?`,
    );
    if (!confirmed) return;
    this.isSaving.set(true);
    this.adminApi
      .deleteRole(role.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.isSaving.set(false);
          this.editRoleDrawerOpen.set(false);
          this.selectedRole.set(null);
          this.reloadRolesPreserving('');
          this.showToast(this.isThai() ? 'ลบบทบาทแล้ว' : 'Role deleted');
        },
        error: (err) => {
          this.isSaving.set(false);
          this.errorMessage.set(err?.error?.detail ?? 'Failed to delete role');
        },
      });
  }

  protected moduleDisplayLabel(moduleKey: string): string {
    const mapTh: Record<string, string> = {
      accounting: 'บัญชี & การเงิน',
      audit: 'ตรวจสอบภายใน (Audit)',
      core: 'หน้าหลักพนักงาน (Core)',
      creative: 'คอนเทนต์ & ครีเอทีฟ',
      executive: 'ผู้บริหาร (Executive BI)',
      facility: 'อาคาร & ยานพาหนะ',
      'hr-payroll': 'ฝ่ายบุคคล & เงินเดือน (HRM)',
      integrations: 'การเชื่อมต่อ (API / Webhook)',
      inventory: 'คลังสินค้า (WMS)',
      'it-admin': 'IT & ความปลอดภัย',
      legal: 'กฎหมาย & PDPA',
      marketing: 'การตลาด',
      'platform-saas': 'แพลตฟอร์ม SaaS',
      pmo: 'บริหารโครงการ (PMO)',
      pos: 'ขายหน้าร้าน (POS)',
      procurement: 'ฝ่ายจัดซื้อ',
      production: 'ฝ่ายผลิต & MRP',
      quality: 'คุณภาพ & EHS',
      sales: 'ฝ่ายขาย & CRM',
      service: 'บริการหลังการขาย',
    };
    return this.isThai() ? (mapTh[moduleKey] ?? moduleKey) : moduleKey;
  }

  protected permDisplayTitle(perm: PermissionDto): string {
    const mapTh: Record<string, string> = {
      'accounting.manage': 'จัดการบัญชี (สมุดรายวัน, AR/AP, ภาษี, งบประมาณ)',
      'audit.logs.read': 'ดูประวัติการใช้งานและตรวจสอบภายใน',
      'core.approvals.manage': 'อนุมัติคำขอในกล่องข้อความกลาง',
      'core.dashboard.view': 'หน้าหลักพนักงาน',
      'core.interns.evaluate': 'ประเมินฝึกงาน & ทดลองงาน',
      'core.requests.catalog.manage': 'จัดการรายการเบิก/ยืมอุปกรณ์',
      'core.requests.manage': 'ส่งคำร้องและติดตามสถานะ',
      'core.settings.manage': 'ตั้งค่าส่วนตัว (ภาษา & ธีม)',
      'creative.manage': 'คอนเทนต์ & ครีเอทีฟ',
      'executive.view': 'แดชบอร์ดผู้บริหาร (BI)',
      'facility.manage': 'จองห้องประชุม รถ & ซ่อมบำรุง',
      'hrm.attendance.manage': 'เวลาทำงาน ตารางกะ & ปฏิทิน',
      'hrm.employees.manage': 'ทะเบียนพนักงาน สรรหา & ประเมิน',
      'hrm.internships.certificate.issue': 'ออกใบรับรองการฝึกงาน',
      'hrm.internships.config': 'ตั้งค่าเกณฑ์ประเมินฝึกงาน',
      'hrm.internships.manage': 'จัดการข้อมูลนักศึกษาฝึกงาน',
      'hrm.payroll.run': 'คำนวณเงินเดือน & สลิป',
      'integrations.manage': 'จัดการ API Keys & Webhooks',
      'inventory.manage': 'SKU รับ-เบิก-โอน & ตรวจนับสต็อก',
      'it.config.manage': 'ตั้งค่าระบบและเลขรันเอกสาร',
      'it.organizations.manage': 'จัดการบริษัทและสาขา',
      'it.rbac.manage': 'จัดการบทบาท สิทธิ์ & ผู้ใช้',
      'legal.manage': 'คลังสัญญา ใบอนุญาต & PDPA',
      'marketing.manage': 'แคมเปญการตลาด & ราคา',
      'platform.billing.manage': 'บิลค่าบริการแพลตฟอร์ม SaaS',
      'platform.tenants.manage': 'จัดการผู้เช่า (Tenants)',
      'pmo.manage': 'บริหารโครงการ & ทรัพยากร',
      'pos.manage': 'หน้าจอขายหน้าร้าน (POS)',
      'procurement.manage': 'คู่ค้า PR/RFQ & ใบสั่งซื้อ (PO)',
      'production.manage': 'สูตร BOM แผน MRP & ใบสั่งผลิต',
      'quality.manage': 'ตรวจคุณภาพ QC & ความปลอดภัย',
      'sales.manage': 'ฝ่ายขาย & CRM (ลูกค้า, ดีล, ใบเสนอราคา, SO)',
      'service.manage': 'ตั๋วซัพพอร์ต RMA & คิวช่าง',
    };
    return this.isThai()
      ? (mapTh[perm.permissionKey] ?? perm.description ?? perm.permissionKey)
      : (perm.description || perm.permissionKey);
  }

  protected configDisplayLabel(key: string): string {
    const mapTh: Record<string, string> = {
      'auth.session_timeout_minutes': 'อายุการเข้าสู่ระบบ (นาที)',
      'auth.session_ttl_hours': 'อายุการเข้าสู่ระบบ (ชั่วโมง)',
      'auth.max_failed_attempts': 'จำนวนครั้งล็อกอินผิดสูงสุด',
      'approval.timeout_hours': 'ระยะเวลารออนุมัติ (ชั่วโมง)',
      'payroll.default_vat_rate': 'อัตราภาษีมูลค่าเพิ่ม (%)',
      'tax.vat_rate': 'อัตราภาษีมูลค่าเพิ่ม (%)',
      'security.password_min_length': 'ความยาวรหัสผ่านขั้นต่ำ',
      'system.default_language': 'ภาษาเริ่มต้นของระบบ',
      'system.default_timezone': 'เขตเวลาเริ่มต้น',
      'system.default_currency': 'สกุลเงินหลัก',
    };
    if (this.isThai() && mapTh[key]) return mapTh[key];
    return key
      .replace(/[._-]+/g, ' ')
      .replace(/\b\w/g, (c) => c.toUpperCase());
  }

  protected configFieldLabel(fieldKey: string): string {
    const mapTh: Record<string, string> = {
      hours: 'ชั่วโมง',
      minutes: 'นาที',
      days: 'วัน',
      rate: 'อัตรา (%)',
      enabled: 'เปิดใช้งาน',
      maxAttempts: 'จำนวนครั้งสูงสุด',
      max_attempts: 'จำนวนครั้งสูงสุด',
      minLength: 'ความยาวขั้นต่ำ',
      defaultValue: 'ค่าเริ่มต้น',
      value: 'ค่า',
    };
    return this.isThai() ? (mapTh[fieldKey] ?? fieldKey) : fieldKey;
  }

  protected formatConfigValue(raw: string): string {
    try {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return Object.entries(parsed)
          .map(([k, v]) => `${this.configFieldLabel(k)}: ${v === true ? 'เปิด' : v === false ? 'ปิด' : String(v)}`)
          .join(' · ');
      }
      if (typeof parsed === 'boolean') return parsed ? (this.isThai() ? 'เปิดใช้งาน' : 'Enabled') : (this.isThai() ? 'ปิดใช้งาน' : 'Disabled');
      return String(parsed);
    } catch {
      return raw;
    }
  }

  protected updateCfgField(key: string, value: string): void {
    this.cfgFields.update((list) => list.map((f) => (f.key === key ? { ...f, value } : f)));
  }

  protected openEditConfig(cfg: SystemConfigDto): void {
    this.cfgEditingKey.set(true);
    this.cfgKey = cfg.configKey;
    this.cfgValidationError.set(null);
    try {
      const parsed = JSON.parse(cfg.configValueJson);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        this.cfgFields.set(
          Object.entries(parsed).map(([k, v]) => ({
            key: k,
            kind: typeof v === 'boolean' ? 'boolean' : typeof v === 'number' ? 'number' : 'string',
            value: String(v ?? ''),
          })),
        );
        this.cfgSingleValue = '';
      } else {
        this.cfgFields.set([]);
        this.cfgSingleValue = String(parsed ?? '');
      }
    } catch {
      this.cfgFields.set([]);
      this.cfgSingleValue = cfg.configValueJson;
    }
    this.cfgDrawerOpen.set(true);
  }

  protected openCreateConfig(): void {
    this.cfgEditingKey.set(false);
    this.cfgKey = '';
    this.cfgFields.set([]);
    this.cfgSingleValue = '';
    this.cfgValidationError.set(null);
    this.cfgDrawerOpen.set(true);
  }

  protected saveConfig(): void {
    if (!this.cfgKey.trim()) return;
    let payloadJson: string;
    const fields = this.cfgFields();
    if (fields.length > 0) {
      const obj: Record<string, string | number | boolean> = {};
      for (const f of fields) {
        obj[f.key] =
          f.kind === 'boolean'
            ? f.value === 'true'
            : f.kind === 'number'
              ? Number(f.value)
              : f.value;
      }
      payloadJson = JSON.stringify(obj);
    } else {
      const raw = this.cfgSingleValue.trim();
      if (raw === 'true' || raw === 'false') payloadJson = raw;
      else if (raw !== '' && !Number.isNaN(Number(raw))) payloadJson = String(Number(raw));
      else payloadJson = JSON.stringify(raw);
    }

    this.cfgValidationError.set(null);
    this.isSaving.set(true);
    this.adminApi
      .upsertConfig(
        this.cfgKey.trim(),
        payloadJson,
        this.sessionStore.user()?.activeCompanyId ?? null,
      )
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.isSaving.set(false);
          this.cfgDrawerOpen.set(false);
          this.showToast(this.isThai() ? 'บันทึกค่าการตั้งค่าแล้ว' : 'Config saved');
          this.loadAll();
        },
        error: (err) => {
          this.isSaving.set(false);
          this.errorMessage.set(err?.error?.detail ?? 'Failed to save config');
        },
      });
  }

  protected roleNames(u: TenantUserDto): string {
    return u.roles.length > 0 ? u.roles.map((r) => r.roleCode).join(', ') : '—';
  }

  private showToast(msg: string): void {
    this.toast.set(msg);
    setTimeout(() => {
      if (this.toast() === msg) this.toast.set(null);
    }, 2600);
  }
}
