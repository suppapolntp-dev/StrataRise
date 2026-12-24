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
import { ComboOption, SelectDropdownComponent } from '../../../component/select-dropdown/select-dropdown.component';
import { StatusIndicatorComponent } from '../../../component/status-indicator/status-indicator.component';
import { LanguageService } from '../../../core/i18n/language.service';
import { formatCurrencyThb } from '../../../core/utils/core-format';
import { HrmEmployeePayslipDto } from '../../../types/hrm/hrm.types';

@Component({
  selector: 'app-hrm-payslips-panel',
  imports: [
    FormsModule,
    EmptyStateComponent,
    StatusIndicatorComponent,
    SlideOverDrawerComponent,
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
        } @else {
          <div class="sr-table-scroll">
            <table class="sr-table">
              <thead>
                <tr>
                  <th class="col-code">{{ isThai() ? 'รหัส' : 'Code' }}</th>
                  <th>{{ isThai() ? 'พนักงาน' : 'Employee' }}</th>
                  <th class="col-numeric">{{ isThai() ? 'ฐาน / ค่าจ้าง' : 'Base' }}</th>
                  <th class="col-numeric">{{ isThai() ? 'OT' : 'OT' }}</th>
                  <th class="col-numeric">{{ isThai() ? 'เบี้ยเลี้ยง' : 'Allowance' }}</th>
                  <th class="col-numeric">{{ isThai() ? 'รายได้รวม' : 'Gross' }}</th>
                  <th class="col-numeric">{{ isThai() ? 'หักสาย/ขาด/LWP' : 'Att. Ded.' }}</th>
                  <th class="col-numeric">{{ isThai() ? 'สปส.' : 'SSO' }}</th>
                  <th class="col-numeric">{{ isThai() ? 'ภาษี' : 'Tax' }}</th>
                  <th class="col-numeric">{{ isThai() ? 'PVD' : 'PVD' }}</th>
                  <th class="col-numeric pay-net-col">{{ isThai() ? 'สุทธิ (Net)' : 'Net' }}</th>
                  <th class="col-status">{{ isThai() ? 'สถานะ' : 'Status' }}</th>
                  <th class="col-actions">{{ isThai() ? 'จัดการ' : 'Actions' }}</th>
                </tr>
              </thead>
              <tbody>
                @for (p of payslips(); track p.id) {
                  <tr>
                    <td class="col-code"><span class="sr-mono-id">{{ p.employeeCode }}</span></td>
                    <td>
                      <div style="font-weight: 500; white-space: nowrap;">{{ p.fullNameTh }}</div>
                      <div class="sr-cell-sub">{{ p.departmentName }}</div>
                    </td>
                    <td class="col-numeric">฿{{ fmtMoney(p.baseSalary) }}</td>
                    <td class="col-numeric">฿{{ fmtMoney(p.overtimePay) }}</td>
                    <td class="col-numeric">฿{{ fmtMoney(p.allowancePay) }}</td>
                    <td class="col-numeric">฿{{ fmtMoney(p.grossIncome) }}</td>
                    <td class="col-numeric">
                      ฿{{ fmtMoney(p.attendanceDeduction || 0) }}
                      @if (p.lateMinutes || p.absentDays || p.lwpDays) {
                        <div class="sr-cell-sub tabular-nums">{{ p.lateMinutes || 0 }}m / {{ p.absentDays || 0 }}d / {{ p.lwpDays || 0 }}lwp</div>
                      }
                    </td>
                    <td class="col-numeric">฿{{ fmtMoney(p.socialSecurityDeduction) }}</td>
                    <td class="col-numeric">฿{{ fmtMoney(p.taxDeduction) }}</td>
                    <td class="col-numeric">฿{{ fmtMoney(p.providentFundDeduction) }}</td>
                    <td class="col-numeric pay-net-col"><strong>฿{{ fmtMoney(p.netPay) }}</strong></td>
                    <td class="col-status">
                      <app-status-indicator
                        [tone]="p.isLocked ? 'success' : 'warning'"
                        [label]="p.isLocked ? (isThai() ? 'ล็อกแล้ว' : 'Locked') : (isThai() ? 'ร่าง' : 'Draft')"
                      />
                    </td>
                    <td class="col-actions">
                      @if (!p.isLocked) {
                        <button type="button" class="sr-link-btn" (click)="openEdit(p)">
                          {{ isThai() ? 'แก้ไข' : 'Edit' }}
                        </button>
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
            <span class="sr-pagination__meta">
              {{ payslips().length }} {{ isThai() ? 'คน' : 'employees' }} ·
              {{ isThai() ? 'รวมจ่ายสุทธิ' : 'Total Net' }}: <strong>฿{{ fmtMoney(totalNet()) }}</strong>
            </span>
          </div>
        }
      </div>

      <!-- Edit Individual Payslip Drawer (includes Daily/Intern Calculator) -->
      <app-slide-over-drawer
        [open]="!!editing()"
        [title]="editing() ? (isThai() ? 'แก้ไขสลิป: ' : 'Edit Payslip: ') + editing()!.fullNameTh : ''"
        (closeDrawer)="editing.set(null)"
      >
        @if (editing(); as item) {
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
      </app-slide-over-drawer>
    </div>
  `,
})
export class HrmPayslipsPanelComponent implements OnInit {
  private readonly hrmApi = inject(HrmApi);
  private readonly destroyRef = inject(DestroyRef);
  private readonly languageService = inject(LanguageService);
  protected readonly isThai = computed(() => this.languageService.language() === 'th');

  protected readonly periodCode = signal('2026-12');
  protected readonly payBasis = signal('MONTHLY');
  protected defaultDailyRate = 500;
  protected defaultDaysWorked = 22;

  protected readonly payslips = signal<HrmEmployeePayslipDto[]>([]);
  protected readonly loading = signal(false);
  protected readonly saving = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly toastMessage = signal<string | null>(null);
  protected readonly editing = signal<HrmEmployeePayslipDto | null>(null);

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

  ngOnInit(): void {
    this.load();
  }

  protected load(): void {
    const code = this.periodCode().trim();
    if (!code) return;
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
          this.load();
        },
        error: (err) => {
          this.errorMessage.set(err?.error?.detail ?? err?.message ?? 'Lock failed');
          this.saving.set(false);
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
          this.load();
        },
        error: (err) => {
          this.errorMessage.set(err?.error?.detail ?? err?.message ?? 'Save failed');
          this.saving.set(false);
        },
      });
  }
}
