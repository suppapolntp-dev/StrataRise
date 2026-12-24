import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { PublicApi, PublicCareersBoardDto, PublicJobOpeningDto } from '../../../api/public.api';
import { SlideOverDrawerComponent } from '../../../component/drawer/slide-over-drawer.component';
import { EmptyStateComponent } from '../../../component/empty-state/empty-state.component';
import { StatusIndicatorComponent } from '../../../component/status-indicator/status-indicator.component';

@Component({
  selector: 'app-public-careers-page',
  imports: [FormsModule, EmptyStateComponent, StatusIndicatorComponent, SlideOverDrawerComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="sr-page">
      @if (loading()) {
        <div class="sr-panel" style="padding: 24px; display: flex; flex-direction: column; gap: 10px;">
          <div class="skeleton-block skeleton-row"></div>
          <div class="skeleton-block skeleton-row"></div>
        </div>
      } @else if (errorMessage()) {
        <div class="sr-error-banner" role="alert">
          <app-status-indicator tone="danger" [label]="errorMessage()!" />
        </div>
      } @else if (board(); as data) {
        <header class="sr-page-header">
          <div class="sr-page-heading">
            <div class="sr-title-row">
              <h1 class="sr-page-title">{{ data.tenantName }} — เปิดรับสมัครงาน</h1>
              <span class="sr-title-count">{{ data.openings.length }}</span>
            </div>
            <p class="sr-page-subtitle">เลือกตำแหน่งที่สนใจและส่งใบสมัครพร้อมแนบ Resume (PDF / DOCX ไม่เกิน 5 MB)</p>
          </div>
        </header>

        @if (successMessage()) {
          <div class="sr-panel" style="padding: 14px 18px; margin-bottom: 16px;">
            <app-status-indicator tone="success" [label]="successMessage()!" />
          </div>
        }

        @if (data.openings.length === 0) {
          <div class="sr-panel">
            <app-empty-state title="ยังไม่มีตำแหน่งเปิดรับสมัครในขณะนี้" />
          </div>
        } @else {
          <div class="sr-card-grid">
            @for (job of data.openings; track job.id) {
              <article class="sr-panel" style="padding: 20px; display: flex; flex-direction: column; gap: 10px;">
                <div style="display: flex; justify-content: space-between; align-items: center;">
                  <span class="sr-mono-id">{{ job.openingCode }}</span>
                  <app-status-indicator tone="success" label="OPEN" />
                </div>
                <h2 style="margin: 0; font-size: 1.05rem; font-weight: 600;">{{ job.title }}</h2>
                <p class="sr-text-muted" style="margin: 0; font-size: 0.85rem;">
                  แผนก {{ job.departmentName }} · รับ {{ job.headcount }} อัตรา
                </p>
                <div style="margin-top: auto; padding-top: 8px;">
                  <button type="button" class="sr-btn sr-btn--primary sr-btn--sm" (click)="openApply(job)">
                    สมัครตำแหน่งนี้
                  </button>
                </div>
              </article>
            }
          </div>
        }
      }

      <app-slide-over-drawer
        [open]="!!selectedJob()"
        [title]="selectedJob() ? 'สมัครงาน: ' + selectedJob()!.title : ''"
        (closeDrawer)="selectedJob.set(null)"
      >
        @if (selectedJob(); as job) {
          <form class="sr-form-stack" (ngSubmit)="submitApply()">
            <div>
              <label class="sr-field-label">ชื่อ-นามสกุล *</label>
              <input class="sr-field-input" required [(ngModel)]="fullName" name="fullName" />
            </div>
            <div>
              <label class="sr-field-label">อีเมล *</label>
              <input type="email" class="sr-field-input" required [(ngModel)]="email" name="email" />
            </div>
            <div>
              <label class="sr-field-label">เบอร์โทรศัพท์</label>
              <input class="sr-field-input" [(ngModel)]="phone" name="phone" />
            </div>
            <div>
              <label class="sr-field-label">แนบ Resume (PDF / DOCX ไม่เกิน 5 MB)</label>
              <input type="file" accept=".pdf,.docx" class="sr-field-input" (change)="onFileChange($event)" />
            </div>
            <div>
              <label class="sr-field-label">ข้อความแนะนำตัว</label>
              <textarea class="sr-field-input" rows="3" style="height: auto; padding: 10px;" [(ngModel)]="notes" name="notes"></textarea>
            </div>
            @if (applyError()) {
              <app-status-indicator tone="danger" [label]="applyError()!" />
            }
            <div class="sr-header-actions" style="justify-content: flex-end;">
              <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="selectedJob.set(null)">ยกเลิก</button>
              <button type="submit" class="sr-btn sr-btn--primary sr-btn--sm" [disabled]="submitting()">
                {{ submitting() ? 'กำลังส่ง...' : 'ส่งใบสมัคร' }}
              </button>
            </div>
          </form>
        }
      </app-slide-over-drawer>
    </section>
  `,
})
export class PublicCareersPageComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly publicApi = inject(PublicApi);
  private readonly destroyRef = inject(DestroyRef);

  protected tenantSlug = '';
  protected readonly board = signal<PublicCareersBoardDto | null>(null);
  protected readonly loading = signal(true);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly successMessage = signal<string | null>(null);
  protected readonly selectedJob = signal<PublicJobOpeningDto | null>(null);
  protected readonly submitting = signal(false);
  protected readonly applyError = signal<string | null>(null);

  protected fullName = '';
  protected email = '';
  protected phone = '';
  protected notes = '';
  protected resumeFile: File | null = null;

  ngOnInit(): void {
    this.tenantSlug = this.route.snapshot.paramMap.get('tenantSlug') ?? '';
    this.publicApi.getCareers(this.tenantSlug)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (data) => {
          this.board.set(data);
          this.loading.set(false);
        },
        error: (err) => {
          this.errorMessage.set(err?.error?.title ?? 'ไม่พบหน้าเปิดรับสมัครงานของบริษัทนี้');
          this.loading.set(false);
        },
      });
  }

  protected openApply(job: PublicJobOpeningDto): void {
    this.selectedJob.set(job);
    this.applyError.set(null);
    this.successMessage.set(null);
    this.resumeFile = null;
  }

  protected onFileChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.resumeFile = input.files?.[0] ?? null;
  }

  protected submitApply(): void {
    const job = this.selectedJob();
    if (!job || !this.fullName.trim() || !this.email.trim()) return;

    const formData = new FormData();
    formData.append('jobOpeningId', job.id);
    formData.append('fullName', this.fullName.trim());
    formData.append('email', this.email.trim());
    formData.append('phone', this.phone.trim());
    formData.append('notes', this.notes.trim());
    if (this.resumeFile) {
      formData.append('resume', this.resumeFile);
    }

    this.submitting.set(true);
    this.applyError.set(null);
    this.publicApi.applyForJob(this.tenantSlug, formData)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          this.submitting.set(false);
          this.selectedJob.set(null);
          this.successMessage.set(`ส่งใบสมัครตำแหน่ง ${res.openingTitle} เรียบร้อยแล้ว`);
          this.fullName = '';
          this.email = '';
          this.phone = '';
          this.notes = '';
          this.resumeFile = null;
        },
        error: (err) => {
          this.submitting.set(false);
          this.applyError.set(err?.error?.detail ?? err?.error?.title ?? 'ส่งใบสมัครไม่สำเร็จ');
        },
      });
  }
}
