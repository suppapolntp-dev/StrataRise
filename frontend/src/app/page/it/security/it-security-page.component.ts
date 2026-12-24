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
            <div class="sr-mode-chips" role="group">
              <button
                type="button"
                class="sr-mode-chip"
                [class.is-active]="rbacView() === 'MATRIX'"
                (click)="rbacView.set('MATRIX')"
              >
                {{ isThai() ? 'ตารางรวม' : 'Matrix' }}
              </button>
              <button
                type="button"
                class="sr-mode-chip"
                [class.is-active]="rbacView() === 'SPLIT'"
                (click)="rbacView.set('SPLIT')"
              >
                {{ isThai() ? 'รายบทบาท' : 'By Role' }}
              </button>
            </div>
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
        } @else if (rbacView() === 'MATRIX') {
          <!-- Geist / Clerk Permission Matrix View -->
          <div class="sr-matrix-wrap">
            <table class="sr-matrix-table">
              <thead>
                <tr>
                  <th>{{ isThai() ? 'สิทธิ์การใช้งาน (Permission)' : 'Permission' }}</th>
                  @for (role of roles(); track role.id) {
                    <th>
                      <span>{{ role.name }}</span>
                      <span class="sr-matrix-role-sub">
                        {{ role.code }}@if (role.isSystem) { · SYS}
                      </span>
                    </th>
                  }
                </tr>
              </thead>
              <tbody>
                @for (group of groupedPermissions(); track group.moduleKey) {
                  <tr class="sr-matrix-group">
                    <td [attr.colspan]="roles().length + 1">
                      {{ group.moduleKey }} · {{ group.items.length }}
                      {{ isThai() ? 'สิทธิ์' : 'permissions' }}
                    </td>
                  </tr>
                  @for (perm of group.items; track perm.id) {
                    <tr>
                      <td>
                        <span class="sr-matrix-perm-key">{{ perm.permissionKey }}</span>
                        <span class="sr-matrix-perm-desc">{{ perm.description }}</span>
                      </td>
                      @for (role of roles(); track role.id) {
                        <td>
                          <input
                            type="checkbox"
                            class="sr-matrix-checkbox"
                            [checked]="isMatrixChecked(role.id, perm.permissionKey)"
                            [disabled]="isSaving()"
                            [attr.aria-label]="role.name + ' - ' + perm.permissionKey"
                            (change)="toggleMatrixCell(role.id, perm.permissionKey)"
                          />
                        </td>
                      }
                    </tr>
                  }
                }
              </tbody>
            </table>
          </div>

          @if (dirtyRoleIds().length > 0) {
            <div class="sr-dirty-bar" role="status">
              <span class="sr-dirty-bar__text">
                {{
                  isThai()
                    ? 'มีการแก้ไขสิทธิ์ที่ยังไม่บันทึก ' + dirtyRoleIds().length + ' บทบาท'
                    : dirtyRoleIds().length + ' role(s) have unsaved permission changes'
                }}
              </span>
              <div class="sr-row-inline">
                <button
                  type="button"
                  class="sr-btn sr-btn--secondary sr-btn--sm"
                  (click)="discardMatrixDraft()"
                >
                  {{ isThai() ? 'ยกเลิกการแก้' : 'Discard' }}
                </button>
                <button
                  type="button"
                  class="sr-btn sr-btn--primary sr-btn--sm"
                  [disabled]="isSaving()"
                  (click)="saveAllMatrixChanges()"
                >
                  {{ isSaving() ? (isThai() ? 'กำลังบันทึก...' : 'Saving...') : (isThai() ? 'บันทึกทั้งหมด' : 'Save Changes') }}
                </button>
              </div>
            </div>
          }
        } @else {
          <!-- Split-Pane By-Role View -->
          <div class="sr-split-pane sr-split-pane--wiki">
            <div class="sr-split-list">
              <div class="sr-panel__header">
                <span class="sr-kpi-card__label">
                  {{ isThai() ? 'บทบาททั้งหมด (' + roles().length + ')' : 'Roles (' + roles().length + ')' }}
                </span>
              </div>
              <div class="sr-entity-list">
                @for (role of roles(); track role.id) {
                  <button
                    type="button"
                    class="sr-entity-row is-clickable"
                    [class.is-selected]="selectedRole()?.id === role.id"
                    (click)="selectRole(role)"
                  >
                    <div class="sr-entity-main">
                      <span class="sr-entity-title">{{ role.name }}</span>
                      <span class="sr-entity-meta">
                        <span class="sr-mono-id">{{ role.code }}</span> · {{ role.permissionKeys.length }}
                        {{ isThai() ? 'สิทธิ์' : 'perms' }}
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
                  </div>
                  <button
                    type="button"
                    class="sr-btn sr-btn--primary sr-btn--sm"
                    [disabled]="isSaving()"
                    (click)="saveRolePermissions()"
                  >
                    {{ isSaving() ? (isThai() ? 'กำลังบันทึก...' : 'Saving...') : (isThai() ? 'บันทึกสิทธิ์' : 'Save Permissions') }}
                  </button>
                </div>
                <div class="sr-split-detail__body">
                  <div class="sr-stack-gap">
                    @for (group of groupedPermissions(); track group.moduleKey) {
                      <div>
                        <div class="sr-row-between" style="margin-bottom: 8px;">
                          <span class="sr-mono-id sr-cell-strong">{{ group.moduleKey }}</span>
                          <span class="sr-cell-sub tabular-nums">
                            {{ countSelectedInGroup(group.items) }} / {{ group.items.length }}
                          </span>
                        </div>
                        <div class="sr-panel">
                          <div class="sr-entity-list">
                            @for (perm of group.items; track perm.id) {
                              <label class="sr-entity-row is-clickable">
                                <div class="sr-entity-main">
                                  <span class="sr-matrix-perm-key">{{ perm.permissionKey }}</span>
                                  <span class="sr-entity-meta">{{ perm.description }}</span>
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
                    <th>Config Key</th>
                    <th>{{ isThai() ? 'ค่า (JSON)' : 'Value (JSON)' }}</th>
                    <th class="col-numeric">{{ isThai() ? 'มีผลตั้งแต่' : 'Effective From' }}</th>
                    <th class="col-numeric">{{ isThai() ? 'เวอร์ชัน' : 'Version' }}</th>
                    <th class="col-numeric">{{ isThai() ? 'จัดการ' : 'Action' }}</th>
                  </tr>
                </thead>
                <tbody>
                  @for (c of configs(); track c.id) {
                    <tr>
                      <td class="sr-mono-id sr-cell-strong">{{ c.configKey }}</td>
                      <td class="sr-mono-id sr-cell-wrap" [title]="c.configValueJson">
                        {{ c.configValueJson }}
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
        [title]="isThai() ? 'ตั้งค่าระบบ (System Config)' : 'Upsert System Config'"
        (close)="cfgDrawerOpen.set(false)"
      >
        <form class="sr-form-stack" (ngSubmit)="saveConfig()">
          <div>
            <label class="sr-field-label">Config Key</label>
            <input
              class="sr-field-input"
              type="text"
              [(ngModel)]="cfgKey"
              name="cfgKey"
              [disabled]="cfgEditingKey()"
              required
              placeholder="e.g. approval.timeout_hours"
            />
          </div>
          <div>
            <label class="sr-field-label">Value (JSON)</label>
            <textarea
              class="sr-field-textarea sr-mono-id"
              [(ngModel)]="cfgValueJson"
              name="cfgValueJson"
              required
              placeholder='{"hours": 48}'
            ></textarea>
            @if (cfgValidationError()) {
              <p class="sr-cell-sub" style="color: var(--status-danger); margin: 4px 0 0;">
                {{ cfgValidationError() }}
              </p>
            }
          </div>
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
  protected readonly rbacView = signal<'MATRIX' | 'SPLIT'>('MATRIX');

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

  // Drawers
  protected readonly roleDrawerOpen = signal(false);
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

  // --- Split-Pane Role View ---
  protected selectRole(role: RoleDto): void {
    this.selectedRole.set(role);
    this.draftPermKeys.set(new Set(role.permissionKeys));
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
    this.isSaving.set(true);
    this.adminApi
      .updateRolePermissions(role.id, [...this.draftPermKeys()])
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (updated) => {
          this.isSaving.set(false);
          this.roles.update((list) => list.map((r) => (r.id === updated.id ? updated : r)));
          this.selectedRole.set(updated);
          this.resetMatrixDraft(this.roles());
          this.showToast(
            this.isThai() ? 'บันทึกสิทธิ์บทบาทเรียบร้อยแล้ว' : 'Permissions saved',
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
      .createRole(this.newRoleCode.trim().toUpperCase(), this.newRoleName.trim())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (created) => {
          this.isSaving.set(false);
          this.roleDrawerOpen.set(false);
          this.newRoleCode = '';
          this.newRoleName = '';
          this.roles.update((list) => [...list, created]);
          this.resetMatrixDraft(this.roles());
          this.selectRole(created);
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
  protected openCreateConfig(): void {
    this.cfgEditingKey.set(false);
    this.cfgKey = '';
    this.cfgValueJson = '{}';
    this.cfgValidationError.set(null);
    this.cfgDrawerOpen.set(true);
  }

  protected openEditConfig(cfg: SystemConfigDto): void {
    this.cfgEditingKey.set(true);
    this.cfgKey = cfg.configKey;
    try {
      this.cfgValueJson = JSON.stringify(JSON.parse(cfg.configValueJson), null, 2);
    } catch {
      this.cfgValueJson = cfg.configValueJson;
    }
    this.cfgValidationError.set(null);
    this.cfgDrawerOpen.set(true);
  }

  protected saveConfig(): void {
    if (!this.cfgKey.trim()) return;
    try {
      JSON.parse(this.cfgValueJson);
    } catch {
      this.cfgValidationError.set(
        this.isThai() ? 'รูปแบบ JSON ไม่ถูกต้อง' : 'Invalid JSON syntax',
      );
      return;
    }

    this.cfgValidationError.set(null);
    this.isSaving.set(true);
    this.adminApi
      .upsertConfig(
        this.cfgKey.trim(),
        this.cfgValueJson,
        this.sessionStore.user()?.activeCompanyId ?? null,
      )
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.isSaving.set(false);
          this.cfgDrawerOpen.set(false);
          this.showToast(this.isThai() ? 'บันทึกค่า Config แล้ว' : 'Config saved');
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
