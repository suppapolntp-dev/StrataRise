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
import { ActivatedRoute } from '@angular/router';
import { CoreApi } from '../../../api/core.api';
import { ComboOption, SelectDropdownComponent } from '../../../component/select-dropdown/select-dropdown.component';
import { StatusIndicatorComponent } from '../../../component/status-indicator/status-indicator.component';
import { UnderlineTabItem, UnderlineTabsComponent } from '../../../component/underline-tabs/underline-tabs.component';
import { LanguageService } from '../../../core/i18n/language.service';
import { ThemeService } from '../../../core/theme/theme.service';
import { formatDateShort, statusLabelTh, statusToneOf } from '../../../core/utils/core-format';
import { UserSettingsDto } from '../../../types/core/core.types';

@Component({
  selector: 'app-core-settings-page',
  imports: [FormsModule, UnderlineTabsComponent, SelectDropdownComponent, StatusIndicatorComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="sr-page">
      <header class="sr-page-header">
        <div class="sr-page-heading">
          <h1 class="sr-page-title">{{ isThai() ? 'ตั้งค่าบัญชีและความเป็นส่วนตัว' : 'Settings & Preferences' }}</h1>
          <p class="sr-page-subtitle">
            {{ isThai() ? 'จัดการข้อมูลส่วนตัว คำขอแก้ไขข้อมูล ธีม ภาษา และการแจ้งเตือน' : 'Manage profile details, data change requests, appearance, and notifications' }}
          </p>
        </div>
      </header>

      <app-underline-tabs [tabs]="tabs()" [activeId]="activeTab()" (tabSelect)="activeTab.set($event)" />

      @if (errorMessage()) {
        <div class="sr-error-banner" role="alert">
          <app-status-indicator tone="danger" [label]="isThai() ? 'โหลดการตั้งค่าไม่สำเร็จ' : 'Failed to load settings'" />
          <p class="sr-error-banner__detail">{{ errorMessage() }}</p>
          <div>
            <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="load()">
              {{ isThai() ? 'ลองใหม่อีกครั้ง' : 'Retry' }}
            </button>
          </div>
        </div>
      } @else if (isLoading() && !settings()) {
        <div class="skeleton-block" style="height: 280px; border-radius: 12px;"></div>
      } @else if (settings(); as s) {
        @if (activeTab() === 'profile') {
          <div class="sr-fieldset-stack">
            <article class="sr-panel">
              <div class="sr-panel__header">
                <div>
                  <h2 class="sr-panel__title">{{ isThai() ? 'ข้อมูลติดต่อและผู้ติดต่อฉุกเฉิน' : 'Contact & Emergency Info' }}</h2>
                  <p class="sr-panel__subtitle">{{ s.displayName }} · {{ s.email }}</p>
                </div>
              </div>
              <div class="sr-panel__body sr-form-stack">
                <div class="sr-form-grid-2">
                  <div>
                    <label class="sr-field-label">{{ isThai() ? 'เบอร์โทรศัพท์' : 'Phone number' }}</label>
                    <input class="sr-field-input tabular-nums" type="text" [(ngModel)]="phone" name="phone" />
                  </div>
                  <div>
                    <label class="sr-field-label">{{ isThai() ? 'ชื่อผู้ติดต่อฉุกเฉิน' : 'Emergency contact' }}</label>
                    <input class="sr-field-input" type="text" [(ngModel)]="emergencyName" name="emergencyName" />
                  </div>
                </div>
                <div class="sr-form-grid-2">
                  <div>
                    <label class="sr-field-label">{{ isThai() ? 'เบอร์ผู้ติดต่อฉุกเฉิน' : 'Emergency phone' }}</label>
                    <input class="sr-field-input tabular-nums" type="text" [(ngModel)]="emergencyPhone" name="emergencyPhone" />
                  </div>
                  <div>
                    <label class="sr-field-label">{{ isThai() ? 'ที่อยู่ปัจจุบัน' : 'Address' }}</label>
                    <input class="sr-field-input" type="text" [(ngModel)]="addressText" name="addressText" />
                  </div>
                </div>
              </div>
              <div class="sr-panel__footer">
                <span>{{ isThai() ? 'ข้อมูลนี้ใช้สำหรับการติดต่อภายในองค์กร' : 'Used for internal contact and emergencies.' }}</span>
                <button type="button" class="sr-btn sr-btn--primary sr-btn--sm" [disabled]="isSaving()" (click)="savePrefs()">
                  {{ isSaving() ? (isThai() ? 'กำลังบันทึก...' : 'Saving...') : (isThai() ? 'บันทึกการตั้งค่า' : 'Save Changes') }}
                </button>
              </div>
            </article>

            <article class="sr-panel">
              <div class="sr-panel__header">
                <div>
                  <h2 class="sr-panel__title">{{ isThai() ? 'ยื่นคำขอแก้ไขข้อมูลส่วนตัว (รอ HR อนุมัติ)' : 'Personal Data Change Request' }}</h2>
                  <p class="sr-panel__subtitle">{{ isThai() ? 'สำหรับแก้เลขบัญชีธนาคาร เบอร์หลัก หรือชื่อ-นามสกุลทางการ' : 'For bank account, legal name, or primary ID updates' }}</p>
                </div>
              </div>
              <div class="sr-panel__body sr-form-stack">
                <div class="sr-form-grid-2">
                  <div>
                    <label class="sr-field-label">{{ isThai() ? 'ฟิลด์ที่ต้องการแก้' : 'Field' }}</label>
                    <app-select-dropdown
                      [options]="changeFieldOptions()"
                      [value]="chgField"
                      [ariaLabel]="isThai() ? 'เลือกฟิลด์ที่ต้องการแก้ไข' : 'Select field to update'"
                      (valueChange)="chgField = $event"
                    />
                  </div>
                  <div>
                    <label class="sr-field-label">{{ isThai() ? 'ค่าใหม่ที่ต้องการเปลี่ยน' : 'New value' }}</label>
                    <input class="sr-field-input" type="text" [(ngModel)]="chgNew" name="chgNew" />
                  </div>
                </div>
                <div>
                  <label class="sr-field-label">{{ isThai() ? 'เหตุผล' : 'Reason' }}</label>
                  <input class="sr-field-input" type="text" [(ngModel)]="chgReason" name="chgReason" />
                </div>
              </div>
              <div class="sr-panel__footer">
                <span>{{ isThai() ? 'ส่งเข้ากล่องอนุมัติ HR (/hrm/approvals)' : 'Routed to HR Approval Inbox (/hrm/approvals)' }}</span>
                <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" [disabled]="isSaving() || !chgNew.trim()" (click)="submitChange()">
                  {{ isThai() ? 'ส่งคำขอแก้ไข' : 'Submit Request' }}
                </button>
              </div>
            </article>

            @if (s.changeRequests.length > 0) {
              <div class="sr-table-panel">
                <div class="sr-table-scroll">
                  <table class="sr-table">
                    <thead>
                      <tr>
                        <th>{{ isThai() ? 'ฟิลด์' : 'Field' }}</th>
                        <th>{{ isThai() ? 'ค่าเดิม → ค่าใหม่' : 'Change' }}</th>
                        <th>{{ isThai() ? 'เหตุผล' : 'Reason' }}</th>
                        <th class="col-numeric">{{ isThai() ? 'วันที่ส่ง' : 'Submitted' }}</th>
                        <th>{{ isThai() ? 'สถานะ' : 'Status' }}</th>
                      </tr>
                    </thead>
                    <tbody>
                      @for (c of s.changeRequests; track c.id) {
                        <tr>
                          <td class="sr-mono-id">{{ c.fieldName }}</td>
                          <td>{{ c.oldValue }} → {{ c.newValue }}</td>
                          <td>{{ c.reason }}</td>
                          <td class="col-numeric">{{ fmtDate(c.createdAt) }}</td>
                          <td><app-status-indicator [tone]="toneOf(c.status)" [label]="labelOf(c.status)" /></td>
                        </tr>
                      }
                    </tbody>
                  </table>
                </div>
              </div>
            }
          </div>
        } @else if (activeTab() === 'appearance') {
          <article class="sr-panel">
            <div class="sr-panel__header">
              <div>
                <h2 class="sr-panel__title">{{ isThai() ? 'ธีมและภาษาที่แสดงผล' : 'Appearance & Language' }}</h2>
                <p class="sr-panel__subtitle">{{ isThai() ? 'ซิงก์ทันทีบนหน้าจอและบันทึกไว้ในบัญชีของคุณ' : 'Applied immediately and saved to your account' }}</p>
              </div>
            </div>
            <div class="sr-panel__body sr-form-stack">
              <div>
                <div class="sr-field-label" style="margin-bottom: 8px;">{{ isThai() ? 'โหมดสี (Theme)' : 'Theme mode' }}</div>
                <div class="sr-choicebox-grid">
                  <button type="button" class="sr-choicebox" [class.is-selected]="theme === 'light'" (click)="pickTheme('light')">
                    <span class="sr-choicebox__title">{{ isThai() ? 'สว่าง (Light)' : 'Light' }}</span>
                    <span class="sr-choicebox__desc">{{ isThai() ? 'พื้นสว่างคมชัด เหมาะกับงานเอกสารกลางวัน' : 'Crisp daylight monochrome canvas' }}</span>
                  </button>
                  <button type="button" class="sr-choicebox" [class.is-selected]="theme === 'dark'" (click)="pickTheme('dark')">
                    <span class="sr-choicebox__title">{{ isThai() ? 'มืด (Dark)' : 'Dark' }}</span>
                    <span class="sr-choicebox__desc">{{ isThai() ? 'ถนอมสายตาในที่แสงน้อย' : 'Low-glare dark workspace' }}</span>
                  </button>
                </div>
              </div>
              <div>
                <div class="sr-field-label" style="margin-bottom: 8px;">{{ isThai() ? 'ภาษา (Language)' : 'Display language' }}</div>
                <div class="sr-choicebox-grid">
                  <button type="button" class="sr-choicebox" [class.is-selected]="language === 'th'" (click)="pickLang('th')">
                    <span class="sr-choicebox__title">ภาษาไทย (TH)</span>
                    <span class="sr-choicebox__desc">{{ isThai() ? 'แสดงเมนูและป้ายกำกับเป็นภาษาไทย' : 'Thai interface labels' }}</span>
                  </button>
                  <button type="button" class="sr-choicebox" [class.is-selected]="language === 'en'" (click)="pickLang('en')">
                    <span class="sr-choicebox__title">English (EN)</span>
                    <span class="sr-choicebox__desc">{{ isThai() ? 'แสดงเมนูและป้ายกำกับเป็นภาษาอังกฤษ' : 'English interface labels' }}</span>
                  </button>
                </div>
              </div>
            </div>
            <div class="sr-panel__footer">
              <span>{{ isThai() ? 'บันทึกค่าเริ่มต้นไว้ในฐานข้อมูล' : 'Persists across devices.' }}</span>
              <button type="button" class="sr-btn sr-btn--primary sr-btn--sm" [disabled]="isSaving()" (click)="savePrefs()">
                {{ isThai() ? 'บันทึกการตั้งค่า' : 'Save Preferences' }}
              </button>
            </div>
          </article>
        } @else if (activeTab() === 'notifications') {
          <article class="sr-panel">
            <div class="sr-panel__header">
              <h2 class="sr-panel__title">{{ isThai() ? 'การแจ้งเตือน' : 'Notification Preferences' }}</h2>
            </div>
            <div class="sr-panel__body">
              <div class="sr-toggle-row">
                <div>
                  <div style="font-weight: 500; font-size: 0.875rem;">{{ isThai() ? 'แจ้งเตือนทางอีเมล' : 'Email notifications' }}</div>
                  <div class="sr-text-muted" style="font-size: 0.75rem;">{{ isThai() ? 'รับสรุปเมื่อมีการอนุมัติหรือเอกสารใหม่' : 'Updates on approvals and new documents' }}</div>
                </div>
                <input type="checkbox" class="sr-toggle-input" [(ngModel)]="emailNotif" />
              </div>
              <div class="sr-toggle-row">
                <div>
                  <div style="font-weight: 500; font-size: 0.875rem;">{{ isThai() ? 'แจ้งเตือนรายการรออนุมัติ' : 'Approval alerts' }}</div>
                  <div class="sr-text-muted" style="font-size: 0.75rem;">{{ isThai() ? 'เตือนทันทีเมื่อมีคำขอใหม่เข้ากล่องอนุมัติ' : 'Instant alerts for new inbox items' }}</div>
                </div>
                <input type="checkbox" class="sr-toggle-input" [(ngModel)]="approvalAlerts" />
              </div>
              <div class="sr-toggle-row">
                <div>
                  <div style="font-weight: 500; font-size: 0.875rem;">{{ isThai() ? 'สรุปภาพรวมรายสัปดาห์' : 'Weekly digest' }}</div>
                  <div class="sr-text-muted" style="font-size: 0.75rem;">{{ isThai() ? 'ส่งสรุป KPI และงานค้างทุกเช้าวันจันทร์' : 'Every Monday morning summary' }}</div>
                </div>
                <input type="checkbox" class="sr-toggle-input" [(ngModel)]="weeklyDigest" />
              </div>
            </div>
            <div class="sr-panel__footer">
              <span>{{ isThai() ? 'สามารถปรับเปลี่ยนได้ตลอดเวลา' : 'Update anytime.' }}</span>
              <button type="button" class="sr-btn sr-btn--primary sr-btn--sm" [disabled]="isSaving()" (click)="savePrefs()">
                {{ isThai() ? 'บันทึกการตั้งค่า' : 'Save Notifications' }}
              </button>
            </div>
          </article>
        } @else {
          <article class="sr-panel">
            <div class="sr-panel__header">
              <h2 class="sr-panel__title">{{ isThai() ? 'ความปลอดภัยและ Session' : 'Security & Active Session' }}</h2>
            </div>
            <div class="sr-panel__body">
              <dl class="sr-desc-grid">
                <div class="sr-desc-item">
                  <dt>{{ isThai() ? 'บัญชีอีเมล' : 'Account email' }}</dt>
                  <dd>{{ s.email }}</dd>
                </div>
                <div class="sr-desc-item">
                  <dt>{{ isThai() ? 'รูปแบบการยืนยันตัวตน' : 'Auth mode' }}</dt>
                  <dd>HttpOnly Cookie + CSRF Protection</dd>
                </div>
              </dl>
            </div>
            <div class="sr-panel__footer">
              <span>{{ isThai() ? 'แนะนำให้เปลี่ยนรหัสผ่านทุก 180 วัน และออกจากระบบเมื่อใช้งานเครื่องสาธารณะ' : 'Rotate passwords every 180 days.' }}</span>
              <app-status-indicator tone="success" [label]="isThai() ? 'Session ปลอดภัย' : 'Protected session'" />
            </div>
          </article>
        }
      }

      @if (toast()) {
        <div class="sr-toast-bar" role="status">{{ toast() }}</div>
      }
    </section>
  `,
})
export class CoreSettingsPageComponent implements OnInit {
  private readonly coreApi = inject(CoreApi);
  private readonly destroyRef = inject(DestroyRef);
  private readonly route = inject(ActivatedRoute);
  protected readonly languageService = inject(LanguageService);
  protected readonly themeService = inject(ThemeService);

  protected readonly isThai = computed(() => this.languageService.language() === 'th');
  protected readonly activeTab = signal('profile');
  protected readonly settings = signal<UserSettingsDto | null>(null);
  protected readonly isLoading = signal(false);
  protected readonly isSaving = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly toast = signal<string | null>(null);

  protected theme: 'light' | 'dark' = 'light';
  protected language: 'th' | 'en' = 'th';
  protected emailNotif = true;
  protected pushNotif = true;
  protected approvalAlerts = true;
  protected weeklyDigest = false;
  protected phone = '';
  protected emergencyName = '';
  protected emergencyPhone = '';
  protected addressText = '';

  protected chgField = 'PHONE';
  protected chgNew = '';
  protected chgReason = '';

  protected readonly changeFieldOptions = computed<ComboOption[]>(() => [
    { value: 'PHONE', label: this.isThai() ? 'เบอร์โทรศัพท์หลัก' : 'Primary Phone' },
    { value: 'BANK_ACCOUNT', label: this.isThai() ? 'เลขบัญชีรับเงินเดือน' : 'Payroll Bank Account' },
    { value: 'EMERGENCY_CONTACT', label: this.isThai() ? 'ผู้ติดต่อฉุกเฉิน' : 'Emergency Contact' },
    { value: 'LEGAL_NAME', label: this.isThai() ? 'ชื่อ-นามสกุลทางการ' : 'Legal Name' },
  ]);

  protected readonly tabs = computed<UnderlineTabItem[]>(() => [
    { id: 'profile', label: this.isThai() ? 'ข้อมูลส่วนตัว & คำขอแก้ไข' : 'Profile & Data Change' },
    { id: 'appearance', label: this.isThai() ? 'ธีม & ภาษา' : 'Theme & Language' },
    { id: 'notifications', label: this.isThai() ? 'การแจ้งเตือน' : 'Notifications' },
    { id: 'security', label: this.isThai() ? 'ความปลอดภัย' : 'Security' },
  ]);

  protected readonly fmtDate = formatDateShort;
  protected readonly toneOf = statusToneOf;
  protected readonly labelOf = statusLabelTh;

  ngOnInit(): void {
    this.route.queryParamMap
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((params) => {
        const requested = params.get('tab');
        if (requested && ['profile', 'appearance', 'notifications', 'security'].includes(requested)) {
          this.activeTab.set(requested);
        }
      });
    this.load();
  }

  protected load(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);
    this.coreApi.getSettings().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (s) => {
        this.settings.set(s);
        this.theme = s.theme === 'dark' ? 'dark' : 'light';
        this.language = s.language === 'en' ? 'en' : 'th';
        this.emailNotif = s.emailNotifications;
        this.pushNotif = s.pushNotifications;
        this.approvalAlerts = s.approvalAlerts;
        this.weeklyDigest = s.weeklyDigest;
        this.phone = s.phone ?? '';
        this.emergencyName = s.emergencyContactName ?? '';
        this.emergencyPhone = s.emergencyContactPhone ?? '';
        this.addressText = s.addressText ?? '';
        this.isLoading.set(false);
      },
      error: (err) => {
        this.errorMessage.set(err?.error?.detail ?? err?.error?.title ?? 'Failed to load settings');
        this.isLoading.set(false);
      },
    });
  }

  protected pickTheme(mode: 'light' | 'dark'): void {
    this.theme = mode;
    if (this.themeService.theme() !== mode) this.themeService.toggle();
  }

  protected pickLang(lang: 'th' | 'en'): void {
    this.language = lang;
    if (this.languageService.language() !== lang) this.languageService.toggle();
  }

  protected savePrefs(): void {
    this.isSaving.set(true);
    this.coreApi.updatePreferences({
      theme: this.theme,
      language: this.language,
      emailNotifications: this.emailNotif,
      pushNotifications: this.pushNotif,
      approvalAlerts: this.approvalAlerts,
      weeklyDigest: this.weeklyDigest,
      phone: this.phone || null,
      emergencyContactName: this.emergencyName || null,
      emergencyContactPhone: this.emergencyPhone || null,
      addressText: this.addressText || null,
    }).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (updated) => {
        this.settings.set(updated);
        this.isSaving.set(false);
        this.showToast(this.isThai() ? 'บันทึกการตั้งค่าเรียบร้อยแล้ว' : 'Settings saved');
      },
      error: (err) => { this.isSaving.set(false); this.errorMessage.set(err?.error?.detail ?? 'Save failed'); },
    });
  }

  protected submitChange(): void {
    if (!this.chgNew.trim()) return;
    this.isSaving.set(true);
    this.coreApi.createPersonalChangeRequest({
      fieldName: this.chgField,
      oldValue: this.chgField === 'PHONE' ? (this.phone || '—') : '—',
      newValue: this.chgNew.trim(),
      reason: this.chgReason.trim() || 'ขอแก้ไขข้อมูลส่วนตัว',
    }).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.isSaving.set(false);
        this.chgNew = '';
        this.chgReason = '';
        this.showToast(this.isThai() ? 'ส่งคำขอแก้ไขข้อมูลเรียบร้อยแล้ว' : 'Change request submitted');
        this.load();
      },
      error: (err) => { this.isSaving.set(false); this.errorMessage.set(err?.error?.detail ?? 'Request failed'); },
    });
  }

  private showToast(msg: string): void {
    this.toast.set(msg);
    setTimeout(() => this.toast.set(null), 2600);
  }
}
