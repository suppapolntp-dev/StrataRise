import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  input,
  output,
  signal,
  untracked,
} from '@angular/core';
import { initialsOf } from '../../../core/utils/core-format';
import { DirectoryEmployeeDto } from '../../../types/core/core.types';

interface OrgTreeNode {
  employee: DirectoryEmployeeDto;
  children: OrgTreeNode[];
}

@Component({
  selector: 'app-core-org-chart',
  imports: [NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="org-chart-shell" [class.is-fullscreen]="isFullscreen()" [attr.aria-label]="isThai() ? 'ผังโครงสร้างองค์กร' : 'Organization chart'">
      <div
        class="org-canvas"
        [class.is-panning]="isPanning()"
        (pointerdown)="onPointerDown($event)"
        (pointermove)="onPointerMove($event)"
        (pointerup)="onPointerUp($event)"
        (pointercancel)="onPointerUp($event)"
        (wheel)="onWheel($event)"
      >
        <div class="org-floating-toolbar">
          <label class="org-search-wrap">
            <svg class="org-search-icon" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.75" aria-hidden="true">
              <circle cx="11" cy="11" r="7" />
              <path stroke-linecap="round" d="m20 20-3.5-3.5" />
            </svg>
            <input
              type="search"
              class="org-search-input"
              [placeholder]="isThai() ? 'ค้นหาชื่อ ตำแหน่ง หรือแผนก...' : 'Search name, role, or dept...'"
              [value]="treeSearch()"
              (input)="treeSearch.set($any($event.target).value)"
            />
          </label>

          <div class="org-toolbar-right">
            <div class="org-tool-group" role="group">
              <button type="button" class="org-tool-btn" (click)="expandAll()">
                {{ isThai() ? 'ขยายทั้งหมด' : 'Expand' }}
              </button>
              <button type="button" class="org-tool-btn" (click)="collapseAll()">
                {{ isThai() ? 'ยุบทั้งหมด' : 'Collapse' }}
              </button>
              <button type="button" class="org-tool-btn" (click)="resetViewport()">
                {{ isThai() ? 'จัดกลาง' : 'Center' }}
              </button>
              <button
                type="button"
                class="org-tool-btn"
                (click)="isFullscreen.set(!isFullscreen())"
                [attr.aria-label]="isFullscreen() ? 'Exit fullscreen' : 'Fullscreen'"
                [title]="isFullscreen() ? (isThai() ? 'ออกเต็มจอ' : 'Exit fullscreen') : (isThai() ? 'เต็มจอ' : 'Fullscreen')"
              >
                <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" />
                </svg>
              </button>
            </div>
          </div>
        </div>

        <div class="org-canvas-hint" aria-hidden="true">
          {{ isThai() ? 'ลากเพื่อเลื่อนผัง · เลื่อนเมาส์เพื่อซูม' : 'Drag to pan · Scroll to zoom' }}
        </div>

        <div class="org-bottom-zoom" role="group" [attr.aria-label]="isThai() ? 'ซูมผังองค์กร' : 'Zoom controls'">
          <button type="button" class="org-zoom-btn" (click)="zoomOut()" aria-label="Zoom out">−</button>
          <button type="button" class="org-zoom-val tabular-nums" (click)="zoomPercent.set(100)">{{ zoomPercent() }}%</button>
          <button type="button" class="org-zoom-btn" (click)="zoomIn()" aria-label="Zoom in">+</button>
        </div>

        <div
          class="org-tree-stage"
          [class.is-panning]="isPanning()"
          [style.transform]="'translate(' + panX() + 'px, ' + panY() + 'px) scale(' + zoomPercent() / 100 + ')'"
        >
          <div class="org-root-wrap">
            <div class="org-root-card">
              <div class="org-node-avatar is-root" aria-hidden="true">
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M3 21h18M5 21V7l7-4 7 4v14M9 10h2M13 10h2M9 14h2M13 14h2" />
                </svg>
              </div>
              <div class="org-root-copy">
                <div class="org-root-title">{{ organizationName() }}</div>
                <div class="org-root-meta tabular-nums">
                  {{ deptCount() }} {{ isThai() ? 'แผนก' : 'depts' }} · {{ employees().length }} {{ isThai() ? 'คน' : 'people' }}
                </div>
              </div>
            </div>
            @if (filteredRoots().length > 0) {
              <div class="org-stem-down" aria-hidden="true"></div>
            }
          </div>

          @if (filteredRoots().length === 0) {
            <div class="org-empty-filter">{{ isThai() ? 'ไม่พบพนักงานที่ตรงกับคำค้นหา' : 'No matching employees' }}</div>
          } @else {
            <ul class="org-row-children">
              @for (node of filteredRoots(); track node.employee.id) {
                <ng-container
                  [ngTemplateOutlet]="nodeTpl"
                  [ngTemplateOutletContext]="{ $implicit: node, depth: 0, layout: 'row' }"
                />
              }
            </ul>
          }
        </div>
      </div>

      <ng-template #nodeTpl let-node let-depth="depth" let-layout="layout">
        <li [class.org-row-item]="layout === 'row'" [class.org-spine-item]="layout === 'spine'">
          <span [class.org-arrow-down]="layout === 'row'" [class.org-arrow-right]="layout === 'spine'" aria-hidden="true"></span>

          <div class="org-node-wrap">
            <div class="org-node-card" [class.has-toggle]="node.children.length > 0">
              <button type="button" class="org-node-hit" (click)="selectEmployee.emit(node.employee)">
                <span class="org-node-avatar" aria-hidden="true">
                  <span>{{ initials(node.employee.fullNameTh) }}</span>
                  @if (node.employee.employmentStatus === 'ACTIVE') {
                    <span class="org-online-dot"></span>
                  }
                </span>
                <span class="org-node-copy">
                  <span class="org-node-name" [title]="isThai() ? node.employee.fullNameTh : node.employee.fullNameEn">
                    {{ isThai() ? node.employee.fullNameTh : node.employee.fullNameEn }}
                  </span>
                  <span class="org-node-sub" [title]="node.employee.positionTitle">
                    {{ node.employee.positionTitle }}
                  </span>
                  <span class="org-node-sub tabular-nums">
                    {{ node.employee.departmentName }} · {{ node.employee.employeeCode }}
                  </span>
                </span>
              </button>

              @if (node.children.length > 0) {
                <button
                  type="button"
                  class="org-stem-toggle tabular-nums"
                  [attr.aria-expanded]="isExpanded(node.employee.id)"
                  [title]="isExpanded(node.employee.id) ? (isThai() ? 'ยุบสายงาน' : 'Collapse') : (isThai() ? 'ขยายสายงาน' : 'Expand')"
                  (click)="toggleNode(node.employee.id)"
                >
                  {{ isExpanded(node.employee.id) ? '−' : '+' + node.children.length }}
                </button>
              }
            </div>

            @if (isExpanded(node.employee.id) && depth >= 2 && node.children.length > 0) {
              <ul class="org-spine-list">
                @for (child of node.children; track child.employee.id) {
                  <ng-container
                    [ngTemplateOutlet]="nodeTpl"
                    [ngTemplateOutletContext]="{ $implicit: child, depth: depth + 1, layout: 'spine' }"
                  />
                }
              </ul>
            }
          </div>

          @if (isExpanded(node.employee.id) && depth < 2 && node.children.length > 0) {
            <div class="org-stem-down" aria-hidden="true"></div>
            <ul class="org-row-children">
              @for (child of node.children; track child.employee.id) {
                <ng-container
                  [ngTemplateOutlet]="nodeTpl"
                  [ngTemplateOutletContext]="{ $implicit: child, depth: depth + 1, layout: 'row' }"
                />
              }
            </ul>
          }
        </li>
      </ng-template>
    </section>
  `,
})
export class CoreOrgChartComponent {
  readonly organizationName = input<string>('StrataRise');
  readonly employees = input.required<DirectoryEmployeeDto[]>();
  readonly isThai = input<boolean>(true);
  readonly selectEmployee = output<DirectoryEmployeeDto>();

  protected readonly treeSearch = signal('');
  protected readonly zoomPercent = signal(100);
  protected readonly panX = signal(0);
  protected readonly panY = signal(0);
  protected readonly isPanning = signal(false);
  protected readonly isFullscreen = signal(false);
  protected readonly expandedIds = signal<Set<string>>(new Set());

  private hasAutoExpanded = false;
  private dragStartX = 0;
  private dragStartY = 0;
  private originPanX = 0;
  private originPanY = 0;

  protected readonly deptCount = computed(() => new Set(this.employees().map((e) => e.departmentName)).size);

  protected readonly treeRoots = computed<OrgTreeNode[]>(() => {
    const list = this.employees();
    const map = new Map<string, OrgTreeNode>();
    for (const emp of list) map.set(emp.id, { employee: emp, children: [] });
    const roots: OrgTreeNode[] = [];
    for (const emp of list) {
      const node = map.get(emp.id)!;
      if (emp.managerProfileId && map.has(emp.managerProfileId)) {
        map.get(emp.managerProfileId)!.children.push(node);
      } else {
        roots.push(node);
      }
    }
    return roots;
  });

  protected readonly filteredRoots = computed<OrgTreeNode[]>(() => {
    const q = this.treeSearch().trim().toLowerCase();
    if (!q) return this.treeRoots();
    return this.filterNodes(this.treeRoots(), q);
  });

  protected readonly initials = initialsOf;

  constructor() {
    effect(() => {
      const roots = this.treeRoots();
      if (roots.length > 0 && !this.hasAutoExpanded) {
        this.hasAutoExpanded = true;
        untracked(() => this.expandAll());
      }
    });
  }

  protected isExpanded(id: string): boolean {
    if (this.treeSearch().trim().length > 0) return true;
    return this.expandedIds().has(id);
  }

  protected toggleNode(id: string): void {
    const next = new Set(this.expandedIds());
    if (next.has(id)) next.delete(id);
    else next.add(id);
    this.expandedIds.set(next);
  }

  protected expandAll(): void {
    const next = new Set<string>();
    const walk = (nodes: OrgTreeNode[]): void => {
      for (const n of nodes) {
        next.add(n.employee.id);
        if (n.children.length > 0) walk(n.children);
      }
    };
    walk(this.treeRoots());
    this.expandedIds.set(next);
  }

  protected collapseAll(): void {
    this.expandedIds.set(new Set());
  }

  protected zoomOut(): void {
    this.zoomPercent.update((z) => Math.max(40, z - 10));
  }

  protected zoomIn(): void {
    this.zoomPercent.update((z) => Math.min(160, z + 10));
  }

  protected resetViewport(): void {
    this.zoomPercent.set(100);
    this.panX.set(0);
    this.panY.set(0);
  }

  protected onPointerDown(event: PointerEvent): void {
    const target = event.target as HTMLElement | null;
    if (target && target.closest('button, input, a')) return;
    (event.currentTarget as HTMLElement | null)?.setPointerCapture(event.pointerId);
    this.isPanning.set(true);
    this.dragStartX = event.clientX;
    this.dragStartY = event.clientY;
    this.originPanX = this.panX();
    this.originPanY = this.panY();
  }

  protected onPointerMove(event: PointerEvent): void {
    if (!this.isPanning()) return;
    this.panX.set(this.originPanX + (event.clientX - this.dragStartX));
    this.panY.set(this.originPanY + (event.clientY - this.dragStartY));
  }

  protected onPointerUp(event: PointerEvent): void {
    if (!this.isPanning()) return;
    this.isPanning.set(false);
    const canvas = event.currentTarget as HTMLElement | null;
    if (canvas?.hasPointerCapture(event.pointerId)) {
      canvas.releasePointerCapture(event.pointerId);
    }
  }

  protected onWheel(event: WheelEvent): void {
    event.preventDefault();
    if (event.deltaY < 0) this.zoomIn();
    else if (event.deltaY > 0) this.zoomOut();
  }

  private filterNodes(nodes: OrgTreeNode[], query: string): OrgTreeNode[] {
    const out: OrgTreeNode[] = [];
    for (const node of nodes) {
      const e = node.employee;
      const matches =
        e.fullNameTh.toLowerCase().includes(query) ||
        e.fullNameEn.toLowerCase().includes(query) ||
        e.positionTitle.toLowerCase().includes(query) ||
        e.departmentName.toLowerCase().includes(query) ||
        e.employeeCode.toLowerCase().includes(query);
      const kids = this.filterNodes(node.children, query);
      if (matches || kids.length > 0) {
        out.push({ employee: e, children: kids });
      }
    }
    return out;
  }
}
