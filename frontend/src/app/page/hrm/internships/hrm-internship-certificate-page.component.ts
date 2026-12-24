import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { InternshipsApi } from '../../../api/internships.api';
import { HrmInternshipCertificateDto } from '../../../types/hrm/internship.types';

@Component({
  selector: 'app-hrm-internship-certificate-page',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    .cert-toolbar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 20px;
      gap: 12px;
    }
    .cert-sheet {
      background: #ffffff;
      color: #111827;
      max-width: 210mm;
      min-height: 270mm;
      margin: 0 auto;
      padding: 20mm 18mm;
      border: 1px solid #d1d5db;
      box-sizing: border-box;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
    }
    .cert-frame {
      border: 2px solid #1f2937;
      padding: 14mm 12mm;
      flex: 1;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      text-align: center;
    }
    .cert-header { font-size: 13px; letter-spacing: 0.14em; text-transform: uppercase; color: #4b5563; }
    .cert-company { font-size: 22px; font-weight: 700; margin-top: 6px; color: #111827; }
    .cert-title { font-size: 28px; font-weight: 700; margin: 22px 0 8px; color: #111827; }
    .cert-subtitle { font-size: 15px; color: #4b5563; }
    .cert-name { font-size: 30px; font-weight: 700; margin: 18px 0 6px; color: #0f172a; }
    .cert-body { font-size: 15px; line-height: 1.9; color: #374151; max-width: 560px; margin: 0 auto; }
    .cert-footer {
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      margin-top: 40px;
      padding-top: 16px;
      text-align: left;
      gap: 24px;
    }
    .cert-sign { text-align: center; min-width: 220px; }
    .cert-line { border-bottom: 1px solid #374151; height: 36px; margin-bottom: 8px; }
    .cert-meta { font-size: 12px; color: #6b7280; line-height: 1.7; }
    @media print {
      .cert-toolbar { display: none !important; }
      .cert-sheet {
        border: none;
        margin: 0;
        padding: 10mm;
        max-width: none;
        min-height: 0;
        width: 100%;
      }
      @page { size: A4 portrait; margin: 8mm; }
    }
  `,
  template: `
    <div class="sr-page">
      <div class="cert-toolbar">
        <a routerLink="/hrm/internships" class="sr-btn sr-btn--secondary sr-btn--sm">← กลับหน้าทะเบียนฝึกงาน</a>
        @if (cert()) {
          <div style="display: flex; align-items: center; gap: 10px;">
            <span class="sr-cell-sub">พิมพ์แล้ว {{ cert()!.printCount }} ครั้ง</span>
            <button type="button" class="sr-btn sr-btn--primary sr-btn--sm" (click)="printNow()">
              พิมพ์ / บันทึก PDF (A4)
            </button>
          </div>
        }
      </div>

      @if (errorMessage()) {
        <div class="sr-alert sr-alert--danger" role="alert">{{ errorMessage() }}</div>
      } @else if (cert(); as c) {
        <article class="cert-sheet">
          <div class="cert-frame">
            <div>
              <div class="cert-header">Certificate of Internship Completion</div>
              <div class="cert-company">{{ c.companyDisplayName }}</div>
              <div class="cert-title">ใบรับรองผ่านการฝึกงาน</div>
              <div class="cert-subtitle">ขอมอบใบรับรองฉบับนี้เพื่อแสดงว่า</div>

              <div class="cert-name">{{ c.internFullNameTh }}</div>
              @if (c.internFullNameEn) {
                <div class="cert-subtitle" style="margin-bottom: 18px;">{{ c.internFullNameEn }}</div>
              }

              <div class="cert-body">
                @if (c.studentCode) {
                  รหัสนักศึกษา <strong>{{ c.studentCode }}</strong>
                }
                @if (c.faculty || c.university) {
                  <div>{{ c.faculty }} {{ c.university }}</div>
                }
                <div style="margin-top: 10px;">
                  ได้ผ่านการ{{ c.internshipType === 'CO_OP' ? 'ปฏิบัติสหกิจศึกษา' : 'ฝึกงาน' }}ในตำแหน่ง
                  <strong>{{ c.positionTitle }}</strong>
                  แผนก <strong>{{ c.departmentName }}</strong>
                </div>
                <div>
                  ตั้งแต่วันที่ <strong>{{ c.startDate }}</strong> ถึงวันที่ <strong>{{ c.endDate }}</strong>
                  (รวมระยะเวลา <strong>{{ c.totalDays }}</strong> วัน)
                </div>
                @if (c.projectTitle) {
                  <div style="margin-top: 10px;">หัวข้อโครงงาน / งานที่รับผิดชอบ: <strong>{{ c.projectTitle }}</strong></div>
                }
              </div>
            </div>

            <div class="cert-footer">
              <div class="cert-meta">
                <div>เลขที่เอกสาร: <strong>{{ c.certificateNumber }}</strong></div>
                <div>รหัสตรวจสอบ: <strong>{{ c.verificationCode }}</strong></div>
                <div>ออกให้ ณ วันที่: {{ formatIssuedDate(c.issuedAt) }}</div>
                @if (c.finalScore !== null) {
                  <div>คะแนนประเมินรวม: {{ c.finalScore }} / 100</div>
                }
              </div>

              <div class="cert-sign">
                <div class="cert-line"></div>
                <div style="font-weight: 600; font-size: 14px;">({{ c.signerName }})</div>
                <div style="font-size: 12px; color: #4b5563;">{{ c.signerTitle }}</div>
              </div>
            </div>
          </div>
        </article>
      } @else {
        <div class="sr-panel" style="padding: 36px; text-align: center;">กำลังโหลดใบรับรอง...</div>
      }
    </div>
  `,
})
export class HrmInternshipCertificatePageComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly api = inject(InternshipsApi);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly cert = signal<HrmInternshipCertificateDto | null>(null);
  protected readonly errorMessage = signal<string | null>(null);

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) {
      this.errorMessage.set('ไม่พบรหัสนักศึกษาฝึกงาน');
      return;
    }

    this.api
      .getCertificate(id, false)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (data) => this.cert.set(data),
        error: () => this.errorMessage.set('ยังไม่ได้ออกใบรับรองสำหรับนักศึกษาคนนี้ กรุณากด "ออกใบรับรอง" จากหน้าทะเบียนฝึกงานก่อน'),
      });
  }

  protected printNow(): void {
    const c = this.cert();
    if (!c) return;
    this.api
      .getCertificate(c.internshipId, true)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (updated) => {
          this.cert.set(updated);
          setTimeout(() => window.print(), 80);
        },
        error: () => window.print(),
      });
  }

  protected formatIssuedDate(iso: string): string {
    return new Date(iso).toLocaleDateString('th-TH', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  }
}
