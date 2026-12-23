import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthApi } from '../../../api/auth.api';
import { FormFieldComponent } from '../../../component/form-field/form-field.component';
import { StatusIndicatorComponent } from '../../../component/status-indicator/status-indicator.component';
import { LanguageService } from '../../../core/i18n/language.service';
import { ThemeService } from '../../../core/theme/theme.service';
import { AuthMeDto } from '../../../types/auth/auth.types';
import { ProblemDetails } from '../../../types/common/api-response.types';

interface LoginHighlight {
  title: string;
  description: string;
}

interface LoginCopy {
  brandSubtitle: string;
  panelHeadline: string;
  panelDescription: string;
  panelHighlights: LoginHighlight[];
  panelFooter: string;
  heading: string;
  subheading: string;
  emailLabel: string;
  emailPlaceholder: string;
  emailRequired: string;
  emailInvalid: string;
  passwordLabel: string;
  passwordPlaceholder: string;
  passwordRequired: string;
  showPassword: string;
  hidePassword: string;
  submitLabel: string;
  submittingLabel: string;
  retryLabel: string;
  refLabel: string;
  themeDark: string;
  themeLight: string;
  footerNote: string;
  invalidCredentialsTitle: string;
  invalidCredentialsDetail: string;
  rateLimitedTitle: string;
  rateLimitedDetail: string;
  serverErrorTitle: string;
  serverErrorDetail: string;
  fallbackErrorTitle: string;
  fallbackErrorDetail: string;
}

const TH_COPY: LoginCopy = {
  brandSubtitle: 'Multi-Tenant Enterprise ERP',
  panelHeadline: 'แพลตฟอร์มบริหารองค์กรที่ชัดเจนและเป็นหนึ่งเดียว',
  panelDescription: 'รวมการจัดการบริษัทในเครือ สาขา สิทธิ์การเข้าถึง และข้อมูลบุคลากรไว้ในพื้นที่ทำงานเดียว',
  panelHighlights: [
    {
      title: 'แยกข้อมูลระดับองค์กร',
      description: 'ควบคุมขอบเขตบริษัทและสาขาผ่าน Tenant Isolation ที่ปลอดภัย',
    },
    {
      title: 'สิทธิ์การเข้าถึงแบบยืดหยุ่น',
      description: 'กำหนดบทบาทและสิทธิ์รายโมดูลตามโครงสร้างการทำงานจริง',
    },
    {
      title: 'ตรวจสอบย้อนหลังได้ทุกขั้นตอน',
      description: 'บันทึก Session และประวัติการทำงานสำคัญพร้อมรหัสอ้างอิง',
    },
  ],
  panelFooter: 'HttpOnly Session · CSRF Protection · Tenant RLS',
  heading: 'เข้าสู่ระบบ',
  subheading: 'ใช้อีเมลองค์กรของคุณเพื่อเข้าถึงพื้นที่ทำงาน StrataRise',
  emailLabel: 'อีเมล',
  emailPlaceholder: 'name@company.com',
  emailRequired: 'กรุณากรอกอีเมล',
  emailInvalid: 'รูปแบบอีเมลไม่ถูกต้อง',
  passwordLabel: 'รหัสผ่าน',
  passwordPlaceholder: 'กรอกรหัสผ่านของคุณ',
  passwordRequired: 'กรุณากรอกรหัสผ่าน',
  showPassword: 'แสดงรหัสผ่าน',
  hidePassword: 'ซ่อนรหัสผ่าน',
  submitLabel: 'เข้าสู่ระบบ',
  submittingLabel: 'กำลังตรวจสอบข้อมูล...',
  retryLabel: 'ลองใหม่อีกครั้ง',
  refLabel: 'รหัสอ้างอิง',
  themeDark: 'โหมดมืด',
  themeLight: 'โหมดสว่าง',
  footerNote: 'การเชื่อมต่อนี้ได้รับการคุ้มครองด้วย HttpOnly Session Cookie และ CSRF Verification',
  invalidCredentialsTitle: 'อีเมลหรือรหัสผ่านไม่ถูกต้อง',
  invalidCredentialsDetail: 'กรุณาตรวจสอบอีเมลและรหัสผ่านของคุณแล้วลองใหม่อีกครั้ง',
  rateLimitedTitle: 'พยายามเข้าสู่ระบบถี่เกินไป',
  rateLimitedDetail: 'กรุณารอสักครู่แล้วลองเข้าสู่ระบบใหม่อีกครั้ง',
  serverErrorTitle: 'ระบบขัดข้องชั่วคราว',
  serverErrorDetail: 'ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้ในขณะนี้ กรุณาลองใหม่อีกครั้งในภายหลัง',
  fallbackErrorTitle: 'ไม่สามารถเข้าสู่ระบบได้',
  fallbackErrorDetail: 'กรุณาตรวจสอบข้อมูลและลองใหม่อีกครั้ง',
};

const EN_COPY: LoginCopy = {
  brandSubtitle: 'Multi-Tenant Enterprise ERP',
  panelHeadline: 'Unified operations for modern enterprises.',
  panelDescription: 'Manage companies, branches, dynamic permissions, and core teams in one calm workspace.',
  panelHighlights: [
    {
      title: 'Multi-tenant isolation',
      description: 'Strict company and branch boundaries backed by row-level security.',
    },
    {
      title: 'Dynamic access control',
      description: 'Permission-driven workspaces matched to real organizational roles.',
    },
    {
      title: 'Auditable by default',
      description: 'Tracked sessions and critical actions with correlation reference IDs.',
    },
  ],
  panelFooter: 'HttpOnly Session · CSRF Protection · Tenant RLS',
  heading: 'Sign in',
  subheading: 'Use your organization email to access your StrataRise workspace.',
  emailLabel: 'Email',
  emailPlaceholder: 'name@company.com',
  emailRequired: 'Email is required.',
  emailInvalid: 'Enter a valid email address.',
  passwordLabel: 'Password',
  passwordPlaceholder: 'Enter your password',
  passwordRequired: 'Password is required.',
  showPassword: 'Show password',
  hidePassword: 'Hide password',
  submitLabel: 'Sign in',
  submittingLabel: 'Verifying credentials...',
  retryLabel: 'Try again',
  refLabel: 'Ref',
  themeDark: 'Dark',
  themeLight: 'Light',
  footerNote: 'Protected with HttpOnly session cookies and CSRF token verification.',
  invalidCredentialsTitle: 'Invalid email or password',
  invalidCredentialsDetail: 'Please check your email and password and try again.',
  rateLimitedTitle: 'Too many sign-in attempts',
  rateLimitedDetail: 'Please wait a moment before trying again.',
  serverErrorTitle: 'Service temporarily unavailable',
  serverErrorDetail: 'We could not reach the server right now. Please try again later.',
  fallbackErrorTitle: 'Unable to sign in',
  fallbackErrorDetail: 'Please check your details and try again.',
};

type LoginErrorKind = 'auth' | 'rate-limit' | 'server' | 'request' | null;

@Component({
  selector: 'app-login-page',
  imports: [ReactiveFormsModule, FormFieldComponent, StatusIndicatorComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './login-page.component.css',
  templateUrl: './login-page.component.html',
})
export class LoginPageComponent {
  private readonly fb = inject(FormBuilder);
  private readonly authApi = inject(AuthApi);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly languageService = inject(LanguageService);
  protected readonly themeService = inject(ThemeService);

  protected readonly copy = computed<LoginCopy>(() => {
    return this.languageService.language() === 'en' ? EN_COPY : TH_COPY;
  });

  protected readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required]],
  });

  protected readonly isSubmitting = signal(false);
  protected readonly showPassword = signal(false);
  protected readonly hasAttemptedSubmit = signal(false);
  protected readonly credentialsInvalid = signal(false);
  protected readonly errorKind = signal<LoginErrorKind>(null);
  protected readonly errorTitle = signal<string | null>(null);
  protected readonly errorDetail = signal<string | null>(null);
  protected readonly correlationId = signal<string | null>(null);
  protected readonly serverEmailError = signal<string | null>(null);
  protected readonly serverPasswordError = signal<string | null>(null);

  constructor() {
    this.form.controls.email.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        if (this.serverEmailError() || this.credentialsInvalid()) {
          this.serverEmailError.set(null);
          this.clearError();
        }
      });

    this.form.controls.password.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        if (this.serverPasswordError() || this.credentialsInvalid()) {
          this.serverPasswordError.set(null);
          this.clearError();
        }
      });
  }

  protected getEmailError(): string | null {
    const serverError = this.serverEmailError();
    if (serverError) {
      return serverError;
    }

    const control = this.form.controls.email;
    if (!control.invalid || (!control.touched && !this.hasAttemptedSubmit())) {
      return null;
    }
    if (control.hasError('required')) {
      return this.copy().emailRequired;
    }
    if (control.hasError('email')) {
      return this.copy().emailInvalid;
    }
    return null;
  }

  protected getPasswordError(): string | null {
    const serverError = this.serverPasswordError();
    if (serverError) {
      return serverError;
    }

    const control = this.form.controls.password;
    if (!control.invalid || (!control.touched && !this.hasAttemptedSubmit())) {
      return null;
    }
    if (control.hasError('required')) {
      return this.copy().passwordRequired;
    }
    return null;
  }

  protected togglePasswordVisibility(): void {
    this.showPassword.update((current) => !current);
  }

  protected clearError(): void {
    this.errorKind.set(null);
    this.errorTitle.set(null);
    this.errorDetail.set(null);
    this.correlationId.set(null);
    this.credentialsInvalid.set(false);
    this.serverEmailError.set(null);
    this.serverPasswordError.set(null);
  }

  protected onSubmit(): void {
    this.hasAttemptedSubmit.set(true);
    this.clearError();

    if (this.form.invalid || this.isSubmitting()) {
      this.form.markAllAsTouched();
      return;
    }

    const raw = this.form.getRawValue();
    this.isSubmitting.set(true);

    this.authApi
      .login({
        email: raw.email.trim(),
        password: raw.password,
      })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isSubmitting.set(false)),
      )
      .subscribe({
        next: (me) => this.handleLoginSuccess(me),
        error: (err: HttpErrorResponse) => this.handleLoginError(err),
      });
  }

  private handleLoginSuccess(me: AuthMeDto): void {
    if (me.preferredLang === 'en' || me.preferredLang === 'th') {
      this.languageService.setLanguage(me.preferredLang);
    }
    if (me.preferredTheme === 'dark' || me.preferredTheme === 'light') {
      this.themeService.setTheme(me.preferredTheme);
    }

    if (me.companies.length > 1 && !me.activeCompanyId) {
      void this.router.navigateByUrl('/auth/select-company');
      return;
    }

    if (!me.tenantId && me.permissions.includes('platform.tenants.manage')) {
      void this.router.navigateByUrl('/platform/tenants');
      return;
    }

    void this.router.navigateByUrl('/core/dashboard');
  }

  private handleLoginError(error: HttpErrorResponse): void {
    const problem = error.error as Partial<ProblemDetails> | null;
    const status = problem?.status ?? error.status;
    const copy = this.copy();

    // Real technical details stay in server logs; the UI only exposes safe messages + optional Ref ID.
    const refId = problem?.correlationId ?? null;

    if (status === 400 && problem?.errors) {
      const emailErrors = problem.errors['email'] ?? problem.errors['Email'];
      const passwordErrors = problem.errors['password'] ?? problem.errors['Password'];
      if (emailErrors?.length) {
        this.serverEmailError.set(emailErrors[0]);
      }
      if (passwordErrors?.length) {
        this.serverPasswordError.set(passwordErrors[0]);
      }
      if (emailErrors?.length || passwordErrors?.length) {
        return;
      }
    }

    if (status === 401) {
      this.credentialsInvalid.set(true);
      this.errorKind.set('auth');
      this.errorTitle.set(copy.invalidCredentialsTitle);
      this.errorDetail.set(copy.invalidCredentialsDetail);
      this.correlationId.set(null);
      return;
    }

    if (status === 429) {
      this.errorKind.set('rate-limit');
      this.errorTitle.set(copy.rateLimitedTitle);
      this.errorDetail.set(copy.rateLimitedDetail);
      this.correlationId.set(refId);
      return;
    }

    if (status === 0 || status >= 500) {
      this.errorKind.set('server');
      this.errorTitle.set(copy.serverErrorTitle);
      this.errorDetail.set(copy.serverErrorDetail);
      this.correlationId.set(refId);
      return;
    }

    this.errorKind.set('request');
    this.errorTitle.set(copy.fallbackErrorTitle);
    this.errorDetail.set(problem?.detail || copy.fallbackErrorDetail);
    this.correlationId.set(refId);
  }
}
