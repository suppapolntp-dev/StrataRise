import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  OnInit,
  ViewChild,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { PublicApi, PublicJobOfferDto } from '../../../api/public.api';
import { StatusIndicatorComponent } from '../../../component/status-indicator/status-indicator.component';
import { formatCurrencyThb, formatDateShort } from '../../../core/utils/core-format';

@Component({
  selector: 'app-public-offer-page',
  imports: [FormsModule, StatusIndicatorComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    .sig-pad {
      width: 100%;
      height: 140px;
      border: 1px dashed var(--border-subtle);
      border-radius: var(--radius-md);
      background-color: var(--bg-surface);
      touch-action: none;
      cursor: crosshair;
    }
  `,
  template: `
    <section class="sr-page">
      @if (loading()) {
        <div class="sr-panel" style="padding: 24px;">
          <div class="skeleton-block skeleton-row"></div>
        </div>
      } @else if (errorMessage()) {
        <div class="sr-error-banner" role="alert">
          <app-status-indicator tone="danger" [label]="errorMessage()!" />
        </div>
      } @else if (offer(); as data) {
        <div class="sr-panel" style="padding: 28px; display: flex; flex-direction: column; gap: 20px;">
          <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; flex-wrap: wrap;">
            <div>
              <div class="sr-mono-id">{{ data.companyName }}</div>
              <h1 class="sr-page-title" style="margin-top: 4px;">ใบเสนอจ้างงาน (Job Offer)</h1>
              <p class="sr-page-subtitle">เรียนคุณ {{ data.candidateName }}</p>
            </div>
            <app-status-indicator
              [tone]="data.status === 'ACCEPTED' ? 'success' : data.status === 'SENT' ? 'warning' : 'danger'"
              [label]="data.status"
            />
          </div>

          <dl class="sr-desc-grid">
            <div class="sr-desc-item">
              <dt>ตำแหน่งงาน</dt>
              <dd>{{ data.jobTitle }}</dd>
            </div>
            <div class="sr-desc-item">
              <dt>แผนก</dt>
              <dd>{{ data.departmentName }}</dd>
            </div>
            <div class="sr-desc-item">
              <dt>เงินเดือนที่เสนอ</dt>
              <dd class="tabular-nums"><strong>฿{{ fmtMoney(data.offeredSalary) }}</strong> / เดือน</dd>
            </div>
            <div class="sr-desc-item">
              <dt>วันที่เริ่มงาน</dt>
              <dd class="tabular-nums">{{ fmtDate(data.startDate) }}</dd>
            </div>
            <div class="sr-desc-item">
              <dt>หมดเขตตอบรับ</dt>
              <dd class="tabular-nums">{{ fmtDate(data.expiresAt) }}</dd>
            </div>
          </dl>

          @if (data.termsNote) {
            <div class="sr-panel" style="padding: 14px 16px;">
              <div class="sr-field-label" style="margin-bottom: 6px;">เงื่อนไขและสวัสดิการเพิ่มเติม</div>
              <p style="margin: 0; white-space: pre-line; line-height: 1.6;">{{ data.termsNote }}</p>
            </div>
          }

          @if (data.status === 'SENT') {
            <div class="sr-form-stack" style="border-top: 1px solid var(--border-subtle); padding-top: 20px;">
              <div>
                <label class="sr-field-label">ชื่อ-นามสกุลผู้ลงนาม *</label>
                <input class="sr-field-input" [(ngModel)]="signedByName" [placeholder]="data.candidateName" />
              </div>

              <div>
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px;">
                  <label class="sr-field-label" style="margin: 0;">ลายมือชื่อ (E-Signature)</label>
                  <button type="button" class="sr-link-btn" (click)="clearSignature()">ล้างลายเซ็น</button>
                </div>
                <canvas
                  #sigCanvas
                  class="sig-pad"
                  width="640"
                  height="140"
                  (pointerdown)="startDraw($event)"
                  (pointermove)="draw($event)"
                  (pointerup)="endDraw()"
                  (pointerleave)="endDraw()"
                ></canvas>
              </div>

              <div>
                <label class="sr-field-label">หมายเหตุเพิ่มเติม (ถ้ามี)</label>
                <input class="sr-field-input" [(ngModel)]="note" />
              </div>

              @if (actionError()) {
                <app-status-indicator tone="danger" [label]="actionError()!" />
              }

              <div class="sr-header-actions" style="justify-content: flex-end;">
                <button type="button" class="sr-btn sr-btn--secondary" [disabled]="submitting()" (click)="respond(false)">
                  ปฏิเสธข้อเสนอ (Decline)
                </button>
                <button type="button" class="sr-btn sr-btn--primary" [disabled]="submitting() || !signedByName.trim()" (click)="respond(true)">
                  {{ submitting() ? 'กำลังบันทึก...' : 'ยอมรับและลงนาม (Accept)' }}
                </button>
              </div>
            </div>
          } @else {
            <div class="sr-panel" style="padding: 14px 16px;">
              @if (data.status === 'ACCEPTED') {
                <app-status-indicator tone="success" [label]="'คุณ ' + (data.signedByName || data.candidateName) + ' ตอบรับและลงนามแล้วเมื่อ ' + fmtDate(data.signedAt)" />
              } @else if (data.status === 'DECLINED') {
                <app-status-indicator tone="danger" [label]="'ข้อเสนอนี้ถูกปฏิเสธแล้วเมื่อ ' + fmtDate(data.signedAt)" />
              } @else {
                <app-status-indicator tone="warning" label="ลิงก์ข้อเสนอนี้หมดอายุแล้ว กรุณาติดต่อฝ่ายบุคคล" />
              }
            </div>
          }
        </div>
      }
    </section>
  `,
})
export class PublicOfferPageComponent implements OnInit {
  @ViewChild('sigCanvas') sigCanvas?: ElementRef<HTMLCanvasElement>;

  private readonly route = inject(ActivatedRoute);
  private readonly publicApi = inject(PublicApi);
  private readonly destroyRef = inject(DestroyRef);

  protected token = '';
  protected readonly offer = signal<PublicJobOfferDto | null>(null);
  protected readonly loading = signal(true);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly actionError = signal<string | null>(null);
  protected readonly submitting = signal(false);

  protected signedByName = '';
  protected note = '';
  private isDrawing = false;
  private hasDrawn = false;

  protected readonly fmtMoney = formatCurrencyThb;
  protected readonly fmtDate = formatDateShort;

  ngOnInit(): void {
    this.token = this.route.snapshot.paramMap.get('token') ?? '';
    this.publicApi.getOffer(this.token)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (data) => {
          this.offer.set(data);
          this.signedByName = data.candidateName;
          this.loading.set(false);
        },
        error: (err) => {
          this.errorMessage.set(err?.error?.title ?? 'ไม่พบลิงก์ข้อเสนองาน หรือลิงก์ไม่ถูกต้อง');
          this.loading.set(false);
        },
      });
  }

  protected startDraw(ev: PointerEvent): void {
    const canvas = this.sigCanvas?.nativeElement;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((ev.clientX - rect.left) / rect.width) * canvas.width;
    const y = ((ev.clientY - rect.top) / rect.height) * canvas.height;
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#111827';
    ctx.beginPath();
    ctx.moveTo(x, y);
    this.isDrawing = true;
    this.hasDrawn = true;
  }

  protected draw(ev: PointerEvent): void {
    if (!this.isDrawing) return;
    const canvas = this.sigCanvas?.nativeElement;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((ev.clientX - rect.left) / rect.width) * canvas.width;
    const y = ((ev.clientY - rect.top) / rect.height) * canvas.height;
    ctx.lineTo(x, y);
    ctx.stroke();
  }

  protected endDraw(): void {
    this.isDrawing = false;
  }

  protected clearSignature(): void {
    const canvas = this.sigCanvas?.nativeElement;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    this.hasDrawn = false;
  }

  protected respond(accept: boolean): void {
    this.submitting.set(true);
    this.actionError.set(null);
    const sig = accept && this.hasDrawn && this.sigCanvas
      ? this.sigCanvas.nativeElement.toDataURL('image/png')
      : null;

    this.publicApi.respondToOffer(this.token, {
      accept,
      signedByName: this.signedByName.trim() || this.offer()?.candidateName || '',
      signatureDataUrl: sig,
      note: this.note.trim() || null,
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (updated) => {
          this.offer.set(updated);
          this.submitting.set(false);
        },
        error: (err) => {
          this.actionError.set(err?.error?.detail ?? err?.error?.title ?? 'ดำเนินการไม่สำเร็จ');
          this.submitting.set(false);
        },
      });
  }
}
