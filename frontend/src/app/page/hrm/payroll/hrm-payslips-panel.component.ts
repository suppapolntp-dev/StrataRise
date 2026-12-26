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
import { AuthApi } from '../../../api/auth.api';
import { HrmApi } from '../../../api/hrm.api';
import { AvatarComponent } from '../../../component/avatar/avatar.component';
import { SlideOverDrawerComponent } from '../../../component/drawer/slide-over-drawer.component';
import { EmptyStateComponent } from '../../../component/empty-state/empty-state.component';
import { ModalDialogComponent } from '../../../component/modal-dialog/modal-dialog.component';
import { ComboOption, SelectDropdownComponent } from '../../../component/select-dropdown/select-dropdown.component';
import { StatusIndicatorComponent } from '../../../component/status-indicator/status-indicator.component';
import { LanguageService } from '../../../core/i18n/language.service';
import { formatCurrencyThb } from '../../../core/utils/core-format';
import { HrmEmployeePayslipDto } from '../../../types/hrm/hrm.types';

@Component({
  selector: 'app-hrm-payslips-panel',
  imports: [
    FormsModule,
    AvatarComponent,
    EmptyStateComponent,
    StatusIndicatorComponent,
    SlideOverDrawerComponent,
    ModalDialogComponent,
    SelectDropdownComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div style="display: flex; flex-direction: column; gap: 14px;">
      <!-- Period & Generate Controls (supports Monthly & Daily/Intern) -->
      <div class="sr-table-panel" style="padding: 16px 20px;">
        <div style="display: flex; flex-wrap: wrap; align-items: flex-end; gap: 12px; justify-content: space-between;">
          <div style="display: flex; flex-wrap: wrap; align-items: flex-end; gap: 10px;">
            <div>
              <label class="sr-field-label">{{ isThai() ? 'งวดเงินเดือน' : 'Period' }}</label>
              <input
                type="text"
                class="sr-field-input"
                style="width: 120px; height: 36px;"
                [ngModel]="periodCode()"
                (ngModelChange)="periodCode.set($event)"
                placeholder="2026-12"
              />
            </div>
            <div>
              <label class="sr-field-label">{{ isThai() ? 'รูปแบบคิดค่าจ้าง' : 'Pay Basis' }}</label>
              <div style="width: 190px;">
                <app-select-dropdown
                  [options]="basisOptions()"
                  [value]="payBasis()"
                  (valueChange)="payBasis.set($event)"
                  [ariaLabel]="isThai() ? 'รูปแบบคิดค่าจ้าง' : 'Pay basis'"
                />
              </div>
            </div>
            @if (payBasis() === 'DAILY') {
              <div>
                <label class="sr-field-label">{{ isThai() ? 'ค่าแรง/วัน' : 'Daily Rate' }}</label>
                <input type="number" class="sr-field-input" style="width: 110px; height: 36px;" [(ngModel)]="defaultDailyRate" />
              </div>
              <div>
                <label class="sr-field-label">{{ isThai() ? 'จำนวนวัน' : 'Days' }}</label>
                <input type="number" class="sr-field-input" style="width: 90px; height: 36px;" [(ngModel)]="defaultDaysWorked" />
              </div>
            }
            <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="load()">
              {{ isThai() ? 'โหลดงวด' : 'Load' }}
            </button>
          </div>

          <div style="display: flex; flex-wrap: wrap; gap: 8px; align-items: center;">
            <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" [disabled]="saving() || !periodCode().trim()" (click)="generate()">
              {{ isThai() ? 'สร้างดราฟต์รายคน' : 'Generate Drafts' }}
            </button>
            <button type="button" class="sr-btn sr-btn--primary sr-btn--sm" [disabled]="saving() || unlockedCount() === 0" (click)="lockAll()">
              {{ isThai() ? 'ล็อกงวดทั้งหมด (' + unlockedCount() + ')' : 'Lock All (' + unlockedCount() + ')' }}
            </button>
          </div>
        </div>
      </div>

      @if (errorMessage()) {
        <div class="sr-error-banner" role="alert">
          <app-status-indicator tone="danger" [label]="errorMessage()!" />
        </div>
      }
      @if (toastMessage()) {
        <div class="sr-panel" style="padding: 10px 16px;">
          <app-status-indicator tone="success" [label]="toastMessage()!" />
        </div>
      }

      <div class="sr-table-panel">
        <div class="sr-table-toolbar sr-panel-toolbar-divider">
          <div style="display: flex; flex-wrap: wrap; align-items: center; gap: 10px;">
            <input
              type="search"
              class="sr-field-input"
              style="min-width: 240px; max-width: 340px;"
              [ngModel]="search()"
              (ngModelChange)="search.set($event)"
              [placeholder]="isThai() ? 'ค้นหารหัส ชื่อ หรือแผนก...' : 'Search code, name, or department...'"
            />
            @if (unlockedIds().size > 0) {
              <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="lockSalaryView()">
                {{ isThai() ? 'ซ่อนยอดเงินทั้งหมด' : 'Hide All' }}
              </button>
            }
          </div>
          <span class="sr-cell-sub tabular-nums">
            {{ filteredPayslips().length }} {{ isThai() ? 'คน' : 'employees' }} ·
            {{ isThai() ? 'รวมจ่ายสุทธิ' : 'Total Net' }}:
            <strong>••••••</strong>
          </span>
        </div>

        @if (loading()) {
          <div style="padding: 16px; display: flex; flex-direction: column; gap: 8px;">
            <div class="skeleton-block skeleton-row"></div>
            <div class="skeleton-block skeleton-row"></div>
          </div>
        } @else if (payslips().length === 0) {
          <app-empty-state
            [title]="isThai() ? 'ยังไม่มีสลิปรายคนในงวด ' + periodCode() : 'No payslips generated for ' + periodCode()"
            [actionLabel]="isThai() ? 'สร้างดราฟต์รายคนอัตโนมัติ' : 'Generate Drafts'"
            (action)="generate()"
          />
        } @else if (filteredPayslips().length === 0) {
          <app-empty-state
            [title]="isThai() ? 'ไม่พบพนักงานที่ตรงกับคำค้นหา' : 'No matching employees'"
          />
        } @else {
          <div class="sr-emp-card-grid" style="grid-template-columns: repeat(auto-fit, minmax(320px, 1fr));">
            @for (p of filteredPayslips(); track p.id) {
              <article
                class="sr-emp-card"
                style="cursor: pointer;"
                role="button"
                tabindex="0"
                (click)="onCardClick(p)"
                (keydown.enter)="onCardClick(p)"
                (keydown.space)="$event.preventDefault(); onCardClick(p)"
              >
                <div class="sr-emp-card__head" style="align-items: center;">
                  <div class="sr-emp-cell" style="min-width: 0; flex: 1;">
                    <app-avatar [name]="p.fullNameTh" size="lg" shape="rounded" />
                    <div style="min-width: 0; flex: 1;">
                      <div class="sr-cell-strong sr-vote-truncate">{{ p.fullNameTh }}</div>
                      <div class="sr-mono-id">{{ p.employeeCode }} · {{ p.departmentName }}</div>
                    </div>
                  </div>
                  <app-status-indicator
                    [tone]="p.isLocked ? 'success' : 'warning'"
                    [label]="p.isLocked ? (isThai() ? 'ล็อกแล้ว' : 'Locked') : (isThai() ? 'ร่าง' : 'Draft')"
                  />
                </div>

                <div class="sr-emp-card__meta">
                  <div>
                    <div class="sr-cell-sub">{{ isThai() ? 'รายได้รวม' : 'Gross' }}</div>
                    <div class="tabular-nums">{{ isCardUnlocked(p.id) ? '฿' + fmtMoney(p.grossIncome) : '••••••' }}</div>
                  </div>
                  <div>
                    <div class="sr-cell-sub">{{ isThai() ? 'หักรวม' : 'Deductions' }}</div>
                    <div class="tabular-nums">{{ isCardUnlocked(p.id) ? '฿' + fmtMoney(p.totalDeductions) : '••••••' }}</div>
                  </div>
                </div>

                <div class="sr-emp-card__meta" style="padding-top: 8px; align-items: flex-end;">
                  <div>
                    <div class="sr-cell-sub">{{ isThai() ? 'ฐาน / ค่าจ้าง' : 'Base' }}</div>
                    <div class="sr-cell-sub tabular-nums">{{ isCardUnlocked(p.id) ? '฿' + fmtMoney(p.baseSalary) : '••••••' }}</div>
                  </div>
                  <div style="text-align: right;">
                    <div class="sr-cell-sub">{{ isThai() ? 'สุทธิ (Net Pay)' : 'Net Pay' }}</div>
                    <div class="tabular-nums" style="font-size: 1.0625rem; font-weight: 600;">
                      {{ isCardUnlocked(p.id) ? '฿' + fmtMoney(p.netPay) : '••••••' }}
                    </div>
                  </div>
                </div>

                <div class="sr-emp-card__foot">
                  <span class="sr-cell-sub tabular-nums">{{ isThai() ? 'งวด ' : 'Period ' }}{{ p.periodCode }}</span>
                  <span class="sr-cell-sub">
                    {{
                      isCardUnlocked(p.id)
                        ? (p.isLocked ? (isThai() ? 'คลิกเพื่อดูรายละเอียด' : 'Click to view') : (isThai() ? 'คลิกเพื่อดู / แก้ไข' : 'Click to view / edit'))
                        : (isThai() ? 'ยืนยันรหัสเพื่อดู' : 'Verify to view')
                    }}
                  </span>
                </div>
              </article>
            }
          </div>
          <div class="sr-pagination">
            <span class="sr-pagination__meta">
              {{ payslips().length }} {{ isThai() ? 'คน' : 'employees' }} ·
              {{ isThai() ? 'รวมจ่ายสุทธิ' : 'Total Net' }}:
              <strong>••••••</strong>
            </span>
          </div>
        }
      </div>

      <!-- View / Edit Individual Payslip Drawer (includes Daily/Intern Calculator) -->
      <app-slide-over-drawer
        [open]="!!editing()"
        [title]="editing() ? (editing()!.isLocked ? (isThai() ? 'รายละเอียดสลิป: ' : 'Payslip Detail: ') : (isThai() ? 'แก้ไขสลิป: ' : 'Edit Payslip: ')) + editing()!.fullNameTh : ''"
        [subtitle]="editing() ? editing()!.employeeCode + ' · ' + editing()!.departmentName + ' · ' + (isThai() ? 'งวด ' : 'Period ') + editing()!.periodCode : ''"
        (close)="editing.set(null)"
      >
        @if (editing(); as item) {
          @if (item.isLocked) {
            <div class="sr-form-stack">
              <div class="sr-panel" style="padding: 12px 14px; display: flex; justify-content: space-between; align-items: center;">
                <app-status-indicator tone="success" [label]="isThai() ? 'ล็อกงวดแล้ว (แก้ไขไม่ได้)' : 'Locked (read-only)'" />
                <span class="sr-cell-sub tabular-nums">{{ item.payDate }}</span>
              </div>

              <div class="sr-panel" style="padding: 14px; display: flex; flex-direction: column; gap: 10px;">
                <div style="font-size: 0.8125rem; font-weight: 600;">{{ isThai() ? 'รายได้' : 'Earnings' }}</div>
                <div style="display: flex; justify-content: space-between;"><span class="sr-cell-sub">{{ isThai() ? 'ฐานเงินเดือน / ค่าจ้าง' : 'Base Salary' }}</span><span class="tabular-nums">฿{{ fmtMoney(item.baseSalary) }}</span></div>
                <div style="display: flex; justify-content: space-between;"><span class="sr-cell-sub">{{ isThai() ? 'ค่าล่วงเวลา (OT)' : 'Overtime Pay' }}</span><span class="tabular-nums">฿{{ fmtMoney(item.overtimePay) }}</span></div>
                <div style="display: flex; justify-content: space-between;"><span class="sr-cell-sub">{{ isThai() ? 'เบี้ยเลี้ยง / โบนัส' : 'Allowance' }}</span><span class="tabular-nums">฿{{ fmtMoney(item.allowancePay) }}</span></div>
                <div style="display: flex; justify-content: space-between; padding-top: 8px; border-top: 1px solid var(--border-subtle);"><strong>{{ isThai() ? 'รายได้รวม' : 'Gross Income' }}</strong><strong class="tabular-nums">฿{{ fmtMoney(item.grossIncome) }}</strong></div>
              </div>

              <div class="sr-panel" style="padding: 14px; display: flex; flex-direction: column; gap: 10px;">
                <div style="font-size: 0.8125rem; font-weight: 600;">{{ isThai() ? 'รายการหัก' : 'Deductions' }}</div>
                <div style="display: flex; justify-content: space-between;">
                  <span class="sr-cell-sub">{{ isThai() ? 'หักสาย / ขาด / LWP' : 'Attendance Ded.' }}</span>
                  <span class="tabular-nums">฿{{ fmtMoney(item.attendanceDeduction || 0) }}</span>
                </div>
                <div style="display: flex; justify-content: space-between;"><span class="sr-cell-sub">{{ isThai() ? 'ประกันสังคม (สปส.)' : 'SSO' }}</span><span class="tabular-nums">฿{{ fmtMoney(item.socialSecurityDeduction) }}</span></div>
                <div style="display: flex; justify-content: space-between;"><span class="sr-cell-sub">{{ isThai() ? 'ภาษี (ภ.ง.ด.1)' : 'Tax' }}</span><span class="tabular-nums">฿{{ fmtMoney(item.taxDeduction) }}</span></div>
                <div style="display: flex; justify-content: space-between;"><span class="sr-cell-sub">{{ isThai() ? 'กองทุน PVD' : 'PVD' }}</span><span class="tabular-nums">฿{{ fmtMoney(item.providentFundDeduction) }}</span></div>
                <div style="display: flex; justify-content: space-between; padding-top: 8px; border-top: 1px solid var(--border-subtle);"><strong>{{ isThai() ? 'หักรวม' : 'Total Deductions' }}</strong><strong class="tabular-nums">฿{{ fmtMoney(item.totalDeductions) }}</strong></div>
              </div>

              <div class="sr-panel" style="padding: 14px; display: flex; justify-content: space-between; align-items: center;">
                <span class="sr-cell-sub">{{ isThai() ? 'ยอดจ่ายสุทธิ (Net Pay)' : 'Net Pay' }}</span>
                <strong class="tabular-nums" style="font-size: 1.25rem;">฿{{ fmtMoney(item.netPay) }}</strong>
              </div>

              <div class="sr-header-actions" style="justify-content: flex-end;">
                <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="editing.set(null)">
                  {{ isThai() ? 'ปิด' : 'Close' }}
                </button>
              </div>
            </div>
          } @else {
            <form class="sr-form-stack" (ngSubmit)="saveEdit()">
              <div class="sr-panel" style="padding: 12px 14px;">
                <div style="font-size: 0.78rem; font-weight: 600; margin-bottom: 8px;">
                  {{ isThai() ? 'ตัวช่วยคิดค่าจ้างรายวัน (สำหรับเด็กฝึกงาน / พาร์ทไทม์)' : 'Daily / Intern Pay Calculator' }}
                </div>
                <div style="display: grid; grid-template-columns: 1fr 1fr auto; gap: 8px; align-items: end;">
                  <div>
                    <label class="sr-field-label">{{ isThai() ? 'ต่อวัน (บาท)' : 'Rate/Day' }}</label>
                    <input type="number" class="sr-field-input" [(ngModel)]="calcDailyRate" name="calcDailyRate" />
                  </div>
                  <div>
                    <label class="sr-field-label">{{ isThai() ? 'จำนวนวัน' : 'Days' }}</label>
                    <input type="number" class="sr-field-input" [(ngModel)]="calcDays" name="calcDays" />
                  </div>
                  <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="applyDailyCalc()">
                    {{ isThai() ? 'ใช้ค่านี้' : 'Apply' }}
                  </button>
                </div>
              </div>

              <div class="sr-form-grid-2">
                <div>
                  <label class="sr-field-label">{{ isThai() ? 'ฐานเงินเดือน / ค่าจ้าง' : 'Base Salary' }}</label>
                  <input type="number" class="sr-field-input" [(ngModel)]="editForm.baseSalary" name="baseSalary" />
                </div>
                <div>
                  <label class="sr-field-label">{{ isThai() ? 'ค่าล่วงเวลา (OT)' : 'Overtime Pay' }}</label>
                  <input type="number" class="sr-field-input" [(ngModel)]="editForm.overtimePay" name="overtimePay" />
                </div>
                <div>
                  <label class="sr-field-label">{{ isThai() ? 'เบี้ยเลี้ยง / โบนัส' : 'Allowance' }}</label>
                  <input type="number" class="sr-field-input" [(ngModel)]="editForm.allowancePay" name="allowancePay" />
                </div>
                <div>
                  <label class="sr-field-label">{{ isThai() ? 'ภาษี (ภ.ง.ด.1)' : 'Tax' }}</label>
                  <input type="number" class="sr-field-input" [(ngModel)]="editForm.taxDeduction" name="taxDeduction" />
                </div>
                <div>
                  <label class="sr-field-label">{{ isThai() ? 'ประกันสังคม (สปส.)' : 'SSO' }}</label>
                  <input type="number" class="sr-field-input" [(ngModel)]="editForm.socialSecurityDeduction" name="sso" />
                </div>
                <div>
                  <label class="sr-field-label">{{ isThai() ? 'กองทุน PVD' : 'PVD' }}</label>
                  <input type="number" class="sr-field-input" [(ngModel)]="editForm.providentFundDeduction" name="pvd" />
                </div>
                <div>
                  <label class="sr-field-label">{{ isThai() ? 'หักสาย/ขาด/LWP' : 'Attendance Ded.' }}</label>
                  <input type="number" class="sr-field-input" [(ngModel)]="editForm.attendanceDeduction" name="attendanceDeduction" />
                </div>
              </div>

              @if (item.lateMinutes || item.absentDays || item.lwpDays) {
                <div class="sr-cell-sub tabular-nums">
                  {{ isThai() ? 'สรุปเวลาเข้างาน:' : 'Attendance:' }} {{ item.lateMinutes || 0 }}m / {{ item.absentDays || 0 }}d / {{ item.lwpDays || 0 }}lwp
                </div>
              }

              <div class="sr-panel" style="padding: 12px 14px; display: flex; justify-content: space-between; align-items: center;">
                <span class="sr-cell-sub">{{ isThai() ? 'ยอดจ่ายสุทธิ (Net Pay)' : 'Estimated Net Pay' }}</span>
                <strong class="tabular-nums" style="font-size: 1.125rem;">฿{{ fmtMoney(previewNet()) }}</strong>
              </div>

              <div class="sr-header-actions" style="justify-content: flex-end;">
                <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="editing.set(null)">
                  {{ isThai() ? 'ยกเลิก' : 'Cancel' }}
                </button>
                <button type="submit" class="sr-btn sr-btn--primary sr-btn--sm" [disabled]="saving()">
                  {{ isThai() ? 'บันทึกยอด' : 'Save Payslip' }}
                </button>
              </div>
            </form>
          }
        }
      </app-slide-over-drawer>

      <!-- Password Verification Modal for Sensitive Salary Data -->
      <app-modal-dialog
        [open]="unlockModalOpen()"
        [title]="isThai() ? 'ยืนยันตัวตนเพื่อดูข้อมูลเงินเดือน' : 'Verify Identity to View Salary Data'"
        [subtitle]="isThai() ? 'กรอกรหัสผ่านบัญชี HR / หัวหน้าแผนก / บัญชีของคุณเพื่อปลดล็อกยอดเงินในหน้านี้' : 'Enter your HR / Manager / Accounting password to unlock amounts in this session'"
        width="440px"
        (close)="closeUnlockModal()"
      >
        <form class="sr-form-stack" (ngSubmit)="submitUnlock()">
          @if (unlockError()) {
            <div class="sr-error-banner" role="alert">
              <app-status-indicator tone="danger" [label]="unlockError()!" />
            </div>
          }

          <div>
            <label class="sr-field-label" for="payslip-unlock-pw">
              {{ isThai() ? 'รหัสผ่าน' : 'Password' }}
            </label>
            <input
              id="payslip-unlock-pw"
              type="password"
              class="sr-field-input"
              [(ngModel)]="unlockPassword"
              name="unlockPassword"
              autocomplete="current-password"
              [placeholder]="isThai() ? 'กรอกรหัสผ่านเพื่อปลดล็อก...' : 'Enter password...'"
              required
            />
          </div>

          <div class="sr-header-actions" style="justify-content: flex-end; margin-top: 8px;">
            <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="closeUnlockModal()">
              {{ isThai() ? 'ยกเลิก' : 'Cancel' }}
            </button>
            <button type="submit" class="sr-btn sr-btn--primary sr-btn--sm" [disabled]="unlocking() || !unlockPassword.trim()">
              {{ unlocking() ? (isThai() ? 'กำลังตรวจสอบ...' : 'Verifying...') : (isThai() ? 'ยืนยันปลดล็อก' : 'Unlock') }}
            </button>
          </div>
        </form>
      </app-modal-dialog>
    </div>
  `,
})
export class HrmPayslipsPanelComponent implements OnInit {
  private readonly authApi = inject(AuthApi);
  private readonly hrmApi = inject(HrmApi);
  private readonly destroyRef = inject(DestroyRef);
  private readonly languageService = inject(LanguageService);
  protected readonly isThai = computed(() => this.languageService.language() === 'th');

  protected readonly periodCode = signal('2026-12');
  protected readonly payBasis = signal('MONTHLY');
  protected readonly search = signal('');
  protected defaultDailyRate = 500;
  protected defaultDaysWorked = 22;

  protected readonly payslips = signal<HrmEmployeePayslipDto[]>([]);
  protected readonly loading = signal(false);
  protected readonly saving = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly toastMessage = signal<string | null>(null);
  protected readonly editing = signal<HrmEmployeePayslipDto | null>(null);

  protected readonly unlockedIds = signal<Set<string>>(new Set());
  protected readonly unlockModalOpen = signal(false);
  protected readonly unlocking = signal(false);
  protected readonly unlockError = signal<string | null>(null);
  protected unlockPassword = '';
  private pendingCard: HrmEmployeePayslipDto | null = null;

  protected calcDailyRate = 500;
  protected calcDays = 22;
  protected editForm = {
    baseSalary: 0,
    overtimePay: 0,
    allowancePay: 0,
    taxDeduction: 0,
    socialSecurityDeduction: 0,
    providentFundDeduction: 0,
    attendanceDeduction: 0,
  };

  protected readonly fmtMoney = formatCurrencyThb;

  protected readonly basisOptions = computed<ComboOption[]>(() => [
    { value: 'MONTHLY', label: this.isThai() ? 'รายเดือน (พนักงานประจำ)' : 'Monthly' },
    { value: 'DAILY', label: this.isThai() ? 'รายวัน (เด็กฝึกงาน/ชั่วคราว)' : 'Daily / Intern' },
  ]);

  protected readonly unlockedCount = computed(() => this.payslips().filter((p) => !p.isLocked).length);
  protected readonly totalNet = computed(() => this.payslips().reduce((acc, p) => acc + p.netPay, 0));
  protected readonly filteredPayslips = computed(() => {
    const q = this.search().trim().toLowerCase();
    if (!q) return this.payslips();
    return this.payslips().filter(
      (p) =>
        p.employeeCode.toLowerCase().includes(q) ||
        p.fullNameTh.toLowerCase().includes(q) ||
        p.departmentName.toLowerCase().includes(q),
    );
  });
  protected readonly filteredTotalNet = computed(() =>
    this.filteredPayslips().reduce((acc, p) => acc + p.netPay, 0),
  );

  ngOnInit(): void {
    this.load();
  }

  protected load(preserveUnlock = false): void {
    const code = this.periodCode().trim();
    if (!code) return;
    if (!preserveUnlock) {
      this.unlockedIds.set(new Set());
    }
    this.editing.set(null);
    this.loading.set(true);
    this.errorMessage.set(null);
    this.hrmApi
      .getPeriodPayslips(code)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (rows) => {
          this.payslips.set(rows);
          this.loading.set(false);
        },
        error: (err) => {
          this.errorMessage.set(err?.error?.detail ?? err?.message ?? 'Load failed');
          this.loading.set(false);
        },
      });
  }

  protected generate(): void {
    const code = this.periodCode().trim();
    if (!code) return;
    this.saving.set(true);
    this.errorMessage.set(null);
    this.toastMessage.set(null);
    this.hrmApi
      .generatePeriodPayslips(code, {
        payDate: `${code}-28`,
        payBasis: this.payBasis(),
        defaultDailyRate: Number(this.defaultDailyRate) || 500,
        defaultDaysWorked: Number(this.defaultDaysWorked) || 22,
        pvdPercent: this.payBasis() === 'DAILY' ? 0 : 5,
        includeSso: this.payBasis() !== 'DAILY',
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (rows) => {
          this.payslips.set(rows);
          this.saving.set(false);
          this.toastMessage.set(this.isThai() ? `สร้างดราฟต์สลิปเรียบร้อย (${rows.length} คน)` : `Generated ${rows.length} payslips`);
        },
        error: (err) => {
          this.errorMessage.set(err?.error?.detail ?? err?.message ?? 'Generate failed');
          this.saving.set(false);
        },
      });
  }

  protected lockAll(): void {
    const code = this.periodCode().trim();
    if (!code) return;
    this.saving.set(true);
    this.hrmApi
      .lockPeriodPayslips(code)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          this.saving.set(false);
          this.toastMessage.set(this.isThai() ? `ล็อกงวดเรียบร้อย ${res.lockedCount} รายการ` : `Locked ${res.lockedCount} payslips`);
          this.load(true);
        },
        error: (err) => {
          this.errorMessage.set(err?.error?.detail ?? err?.message ?? 'Lock failed');
          this.saving.set(false);
        },
      });
  }

  protected isCardUnlocked(id: string): boolean {
    return this.unlockedIds().has(id);
  }

  protected onCardClick(p: HrmEmployeePayslipDto): void {
    if (this.isCardUnlocked(p.id)) {
      this.openEdit(p);
      return;
    }
    this.openUnlockModal(p);
  }

  protected openUnlockModal(target: HrmEmployeePayslipDto): void {
    this.pendingCard = target;
    this.unlockPassword = '';
    this.unlockError.set(null);
    this.unlockModalOpen.set(true);
  }

  protected closeUnlockModal(): void {
    this.unlockModalOpen.set(false);
    this.unlockPassword = '';
    this.unlockError.set(null);
    this.pendingCard = null;
  }

  protected lockSalaryView(): void {
    this.unlockedIds.set(new Set());
    this.editing.set(null);
  }

  protected submitUnlock(): void {
    const pw = this.unlockPassword;
    if (!pw.trim()) return;
    this.unlocking.set(true);
    this.unlockError.set(null);
    this.authApi
      .verifyPassword(pw)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.unlocking.set(false);
          const target = this.pendingCard;
          if (target) {
            const next = new Set(this.unlockedIds());
            next.add(target.id);
            this.unlockedIds.set(next);
          }
          this.closeUnlockModal();
          if (target) {
            this.openEdit(target);
          }
        },
        error: (err) => {
          this.unlocking.set(false);
          this.unlockError.set(
            err?.error?.detail ?? (this.isThai() ? 'รหัสผ่านไม่ถูกต้อง' : 'Incorrect password'),
          );
        },
      });
  }

  protected openEdit(p: HrmEmployeePayslipDto): void {
    this.editing.set(p);
    this.editForm = {
      baseSalary: p.baseSalary,
      overtimePay: p.overtimePay,
      allowancePay: p.allowancePay,
      taxDeduction: p.taxDeduction,
      socialSecurityDeduction: p.socialSecurityDeduction,
      providentFundDeduction: p.providentFundDeduction,
      attendanceDeduction: p.attendanceDeduction ?? 0,
    };
  }

  protected applyDailyCalc(): void {
    this.editForm.baseSalary = Math.max(0, (Number(this.calcDailyRate) || 0) * (Number(this.calcDays) || 0));
  }

  protected previewNet(): number {
    const gross =
      (Number(this.editForm.baseSalary) || 0) +
      (Number(this.editForm.overtimePay) || 0) +
      (Number(this.editForm.allowancePay) || 0);
    const ded =
      (Number(this.editForm.taxDeduction) || 0) +
      (Number(this.editForm.socialSecurityDeduction) || 0) +
      (Number(this.editForm.providentFundDeduction) || 0) +
      (Number(this.editForm.attendanceDeduction) || 0);
    return Math.round(Math.max(0, gross - ded) * 100) / 100;
  }

  protected saveEdit(): void {
    const item = this.editing();
    if (!item) return;
    this.saving.set(true);
    this.hrmApi
      .updateEmployeePayslip(item.id, {
        baseSalary: Number(this.editForm.baseSalary) || 0,
        overtimePay: Number(this.editForm.overtimePay) || 0,
        allowancePay: Number(this.editForm.allowancePay) || 0,
        taxDeduction: Number(this.editForm.taxDeduction) || 0,
        socialSecurityDeduction: Number(this.editForm.socialSecurityDeduction) || 0,
        providentFundDeduction: Number(this.editForm.providentFundDeduction) || 0,
        attendanceDeduction: Number(this.editForm.attendanceDeduction) || 0,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.saving.set(false);
          this.editing.set(null);
          this.toastMessage.set(this.isThai() ? 'บันทึกยอดสลิปเรียบร้อย' : 'Payslip updated');
          this.load(true);
        },
        error: (err) => {
          this.errorMessage.set(err?.error?.detail ?? err?.message ?? 'Save failed');
          this.saving.set(false);
        },
      });
  }
}
