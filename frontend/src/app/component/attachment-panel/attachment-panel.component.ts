import { ChangeDetectionStrategy, Component, DestroyRef, computed, effect, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { AttachmentsApi } from '../../api/attachments.api';
import { LanguageService } from '../../core/i18n/language.service';
import { formatDateShort } from '../../core/utils/core-format';
import {
  ATTACHMENT_KIND_OPTIONS,
  DocumentAttachmentDto,
  DocumentAttachmentKind,
} from '../../types/common/attachment.types';
import { EmptyStateComponent } from '../empty-state/empty-state.component';
import { ComboOption, SelectDropdownComponent } from '../select-dropdown/select-dropdown.component';
import { StatusIndicatorComponent } from '../status-indicator/status-indicator.component';

@Component({
  selector: 'app-attachment-panel',
  imports: [FormsModule, StatusIndicatorComponent, EmptyStateComponent, SelectDropdownComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="sr-form-stack">
      <div class="sr-form-grid-2">
        <div>
          <label class="sr-field-label">{{ isThai() ? 'ประเภทเอกสารรับรอง' : 'Document Kind' }}</label>
          <app-select-dropdown
            [options]="kindComboOptions()"
            [value]="docKind"
            (valueChange)="docKind = $any($event)"
            [ariaLabel]="isThai() ? 'ประเภทเอกสารรับรอง' : 'Document Kind'"
          />
        </div>
        <div>
          <label class="sr-field-label">{{ isThai() ? 'เลือกไฟล์ (สูงสุด 10 MB)' : 'Select File (max 10 MB)' }}</label>
          <input
            type="file"
            class="sr-field-input"
            accept=".pdf,.png,.jpg,.jpeg,.webp,.docx,.xlsx,.txt,.csv"
            (change)="onFileSelected($event)" />
        </div>
      </div>

      <div>
        <label class="sr-field-label">{{ isThai() ? 'ระบุรายละเอียด (ยืมอะไร / เอาไปใช้อะไร / ทำอะไร) *' : 'Purpose Note (what was borrowed/used/done) *' }}</label>
        <textarea
          class="sr-field-textarea"
          rows="2"
          [(ngModel)]="purposeNote"
          name="attPurpose"
          [placeholder]="isThai() ? 'เช่น ยืมโน้ตบุ๊ก Dell XPS ไปพรีเซนต์ลูกค้าบริษัท ABC วันที่ 23-24 ธ.ค.' : 'e.g. Borrowed Dell XPS for onsite client demo'"></textarea>
      </div>

      <div class="sr-header-actions" style="justify-content: flex-end;">
        <button
          type="button"
          class="sr-btn sr-btn--primary sr-btn--sm"
          [disabled]="isUploading() || !selectedFile() || !purposeNote.trim()"
          (click)="upload()">
          {{ isUploading() ? (isThai() ? 'กำลังอัปโหลด...' : 'Uploading...') : (isThai() ? 'แนบเอกสารรับรอง' : 'Upload Attachment') }}
        </button>
      </div>

      @if (errorMessage()) {
        <div class="sr-error-banner" role="alert">
          <app-status-indicator tone="danger" [label]="errorMessage()!" />
          <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="load()">
            {{ isThai() ? 'ลองใหม่' : 'Retry' }}
          </button>
        </div>
      }

      @if (isLoading()) {
        <p class="sr-cell-sub">{{ isThai() ? 'กำลังโหลดรายการเอกสารแนบ...' : 'Loading attachments...' }}</p>
      } @else if (items().length === 0) {
        <app-empty-state [title]="isThai() ? 'ยังไม่มีเอกสารแนบ' : 'No attachments yet'" />
      } @else {
        <div class="sr-entity-list">
          @for (item of items(); track item.id) {
            <div class="sr-entity-row" style="align-items: flex-start; gap: 12px;">
              <div style="flex: 1; min-width: 0;">
                <div class="sr-cell-strong">{{ item.fileName }}</div>
                <div class="sr-cell-sub">{{ kindLabel(item.docKind) }} · {{ fmtSize(item.sizeBytes) }} · {{ fmtDate(item.createdAt) }} · {{ item.uploadedByName }}</div>
                <div class="sr-cell-wrap" style="margin-top: 4px; font-size: 13px;">{{ item.purposeNote }}</div>
              </div>
              <div style="display: flex; gap: 8px; flex-shrink: 0;">
                <a class="sr-link-btn" [href]="downloadUrl(item.id)" target="_blank" rel="noopener">
                  {{ isThai() ? 'ดาวน์โหลด' : 'Download' }}
                </a>
                <button type="button" class="sr-link-btn" (click)="remove(item.id)">
                  {{ isThai() ? 'ลบ' : 'Delete' }}
                </button>
              </div>
            </div>
          }
        </div>
      }
    </div>
  `,
})
export class AttachmentPanelComponent {
  private readonly api = inject(AttachmentsApi);
  private readonly destroyRef = inject(DestroyRef);
  private readonly languageService = inject(LanguageService);
  protected readonly isThai = computed(() => this.languageService.language() === 'th');

  readonly entityType = input.required<string>();
  readonly entityId = input.required<string>();
  readonly defaultKind = input<DocumentAttachmentKind>('BORROW_FORM');

  protected readonly kindOptions = ATTACHMENT_KIND_OPTIONS;
  protected readonly kindComboOptions = computed<ComboOption[]>(() =>
    this.kindOptions.map((opt) => ({
      value: opt.value,
      label: this.isThai() ? opt.labelTh : opt.labelEn,
    })),
  );
  protected readonly items = signal<DocumentAttachmentDto[]>([]);
  protected readonly selectedFile = signal<File | null>(null);
  protected readonly isLoading = signal(false);
  protected readonly isUploading = signal(false);
  protected readonly errorMessage = signal<string | null>(null);

  protected docKind: DocumentAttachmentKind = 'BORROW_FORM';
  protected purposeNote = '';
  protected readonly fmtDate = formatDateShort;

  constructor() {
    effect(() => {
      const k = this.defaultKind();
      this.docKind = k;
    });
    effect(() => {
      const type = this.entityType();
      const id = this.entityId();
      if (type && id) {
        this.load();
      }
    });
  }

  protected kindLabel(kind: string): string {
    const found = this.kindOptions.find((x) => x.value === kind);
    if (!found) return kind;
    return this.isThai() ? found.labelTh : found.labelEn;
  }

  protected fmtSize(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }

  protected onFileSelected(event: Event): void {
    const inputEl = event.target as HTMLInputElement;
    this.selectedFile.set(inputEl.files?.[0] ?? null);
  }

  protected downloadUrl(id: string): string {
    return this.api.downloadUrl(id);
  }

  protected load(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);
    this.api
      .list(this.entityType(), this.entityId())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (rows) => {
          this.items.set(rows);
          this.isLoading.set(false);
        },
        error: (err) => {
          this.errorMessage.set(err?.error?.detail ?? err?.error?.title ?? 'Failed to load attachments');
          this.isLoading.set(false);
        },
      });
  }

  protected upload(): void {
    const file = this.selectedFile();
    if (!file || !this.purposeNote.trim()) return;
    this.isUploading.set(true);
    this.errorMessage.set(null);
    this.api
      .upload({
        entityType: this.entityType(),
        entityId: this.entityId(),
        docKind: this.docKind,
        purposeNote: this.purposeNote.trim(),
        file,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.isUploading.set(false);
          this.selectedFile.set(null);
          this.purposeNote = '';
          this.load();
        },
        error: (err) => {
          this.isUploading.set(false);
          this.errorMessage.set(err?.error?.detail ?? err?.error?.title ?? 'Upload failed');
        },
      });
  }

  protected remove(id: string): void {
    this.errorMessage.set(null);
    this.api
      .delete(id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => this.load(),
        error: (err) => {
          this.errorMessage.set(err?.error?.detail ?? err?.error?.title ?? 'Delete failed');
        },
      });
  }
}
