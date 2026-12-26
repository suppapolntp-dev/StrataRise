import { ChangeDetectionStrategy, Component, DestroyRef, computed, effect, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { AttachmentsApi } from '../../api/attachments.api';
import { LanguageService } from '../../core/i18n/language.service';
import { formatDateShort } from '../../core/utils/core-format';
import {
  ATTACHMENT_KIND_OPTIONS,
  DocumentAttachmentDto,
  DocumentAttachmentKind,
} from '../../types/common/attachment.types';
import { EmptyStateComponent } from '../empty-state/empty-state.component';
import { ModalDialogComponent } from '../modal-dialog/modal-dialog.component';
import { ComboOption, SelectDropdownComponent } from '../select-dropdown/select-dropdown.component';
import { StatusIndicatorComponent } from '../status-indicator/status-indicator.component';

@Component({
  selector: 'app-attachment-panel',
  imports: [FormsModule, StatusIndicatorComponent, EmptyStateComponent, SelectDropdownComponent, ModalDialogComponent],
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

      @if (selectedFile(); as sel) {
        <div class="sr-panel" style="padding: 10px 12px; display: flex; align-items: center; gap: 12px;">
          @if (selectedPreviewUrl()) {
            <img
              [src]="selectedPreviewUrl()!"
              [alt]="sel.name"
              style="width: 56px; height: 56px; object-fit: cover; border-radius: var(--radius-sm); border: 1px solid var(--border-subtle); flex-shrink: 0;"
            />
          }
          <div style="min-width: 0; flex: 1;">
            <div class="sr-cell-strong sr-vote-truncate">{{ sel.name }}</div>
            <div class="sr-cell-sub">{{ fmtSize(sel.size) }} · {{ isThai() ? 'พร้อมอัปโหลด' : 'Ready to upload' }}</div>
          </div>
          <button type="button" class="sr-btn sr-btn--secondary sr-btn--sm" (click)="openLocalPreview()">
            {{ isThai() ? 'ดูไฟล์' : 'Preview' }}
          </button>
        </div>
      }

      @if (isLoading()) {
        <p class="sr-cell-sub">{{ isThai() ? 'กำลังโหลดรายการเอกสารแนบ...' : 'Loading attachments...' }}</p>
      } @else if (items().length === 0) {
        <app-empty-state [title]="isThai() ? 'ยังไม่มีเอกสารแนบ' : 'No attachments yet'" />
      } @else {
        @if (imageItems().length > 0) {
          <div>
            <div class="sr-field-label" style="margin-bottom: 8px;">
              {{ isThai() ? 'รูปภาพที่แนบ (' + imageItems().length + ')' : 'Attached Images (' + imageItems().length + ')' }}
            </div>
            <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(112px, 1fr)); gap: 10px;">
              @for (img of imageItems(); track img.id) {
                <button
                  type="button"
                  (click)="previewItem.set(img)"
                  style="padding: 0; border: 1px solid var(--border-subtle); border-radius: var(--radius-md); overflow: hidden; background: var(--bg-surface); cursor: pointer; text-align: left;"
                  [attr.aria-label]="img.fileName"
                >
                  <img
                    [src]="downloadUrl(img.id)"
                    [alt]="img.fileName"
                    loading="lazy"
                    style="display: block; width: 100%; height: 92px; object-fit: cover;"
                  />
                  <div class="sr-cell-sub sr-vote-truncate" style="padding: 6px 8px;">{{ img.fileName }}</div>
                </button>
              }
            </div>
          </div>
        }

        <div class="sr-entity-list">
          @for (item of items(); track item.id) {
            <div class="sr-entity-row" style="align-items: flex-start; gap: 12px;">
              <div style="flex: 1; min-width: 0;">
                <div class="sr-cell-strong">{{ item.fileName }}</div>
                <div class="sr-cell-sub">{{ kindLabel(item.docKind) }} · {{ fmtSize(item.sizeBytes) }} · {{ fmtDate(item.createdAt) }} · {{ item.uploadedByName }}</div>
                <div class="sr-cell-wrap" style="margin-top: 4px; font-size: 13px;">{{ item.purposeNote }}</div>
              </div>
              <div style="display: flex; gap: 8px; flex-shrink: 0;">
                <button type="button" class="sr-link-btn" (click)="openItemPreview(item)">
                  {{ isThai() ? 'ดูไฟล์' : 'Preview' }}
                </button>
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

      <app-modal-dialog
        [open]="!!previewItem() || !!localPreviewMode()"
        [title]="activePreviewTitle()"
        [subtitle]="activePreviewSubtitle()"
        width="820px"
        (close)="closePreview()"
      >
        <div class="sr-form-stack">
          @if (activePreviewKind() === 'image') {
            <img
              [src]="activePreviewRawUrl()!"
              [alt]="activePreviewTitle()"
              style="display: block; max-width: 100%; max-height: 70vh; margin: 0 auto; border-radius: var(--radius-md); border: 1px solid var(--border-subtle);"
            />
          } @else if (activePreviewKind() === 'pdf' && activePreviewSafeUrl()) {
            <iframe
              [src]="activePreviewSafeUrl()!"
              [title]="activePreviewTitle()"
              style="width: 100%; height: 70vh; border: 1px solid var(--border-subtle); border-radius: var(--radius-md); background: var(--bg-surface);"
            ></iframe>
          } @else {
            <div class="sr-panel" style="padding: 28px; text-align: center; display: flex; flex-direction: column; align-items: center; gap: 10px;">
              <div class="sr-cell-strong">{{ activePreviewTitle() }}</div>
              <p class="sr-cell-sub" style="margin: 0;">
                {{ isThai() ? 'ไฟล์ประเภทนี้ไม่รองรับการแสดงตัวอย่างในหน้าต่าง สามารถดาวน์โหลดเพื่อเปิดดูได้' : 'Preview is not available for this file type. Download to view.' }}
              </p>
              @if (previewItem(); as f) {
                <a class="sr-btn sr-btn--primary sr-btn--sm" [href]="downloadUrl(f.id)" target="_blank" rel="noopener">
                  {{ isThai() ? 'ดาวน์โหลดไฟล์' : 'Download File' }}
                </a>
              }
            </div>
          }
          @if (previewItem()?.purposeNote) {
            <p class="sr-cell-sub" style="margin: 0;">{{ previewItem()!.purposeNote }}</p>
          }
        </div>
      </app-modal-dialog>
    </div>
  `,
})
export class AttachmentPanelComponent {
  private readonly api = inject(AttachmentsApi);
  private readonly sanitizer = inject(DomSanitizer);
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
  protected readonly selectedPreviewUrl = signal<string | null>(null);
  private localBlobUrl: string | null = null;
  protected readonly localPreviewMode = signal(false);
  protected readonly previewItem = signal<DocumentAttachmentDto | null>(null);
  protected readonly isLoading = signal(false);
  protected readonly isUploading = signal(false);
  protected readonly errorMessage = signal<string | null>(null);

  protected readonly imageItems = computed(() => this.items().filter((item) => this.isImage(item)));

  protected readonly activePreviewTitle = computed(() => {
    if (this.localPreviewMode()) return this.selectedFile()?.name ?? '';
    return this.previewItem()?.fileName ?? '';
  });

  protected readonly activePreviewSubtitle = computed(() => {
    if (this.localPreviewMode()) {
      const f = this.selectedFile();
      return f ? this.fmtSize(f.size) : null;
    }
    const item = this.previewItem();
    return item ? `${this.kindLabel(item.docKind)} · ${this.fmtSize(item.sizeBytes)}` : null;
  });

  protected readonly activePreviewKind = computed<'image' | 'pdf' | 'other'>(() => {
    if (this.localPreviewMode()) {
      const f = this.selectedFile();
      if (!f) return 'other';
      if (f.type.startsWith('image/') || /\.(png|jpe?g|webp|gif)$/i.test(f.name)) return 'image';
      if (f.type === 'application/pdf' || /\.pdf$/i.test(f.name)) return 'pdf';
      return 'other';
    }
    const item = this.previewItem();
    if (!item) return 'other';
    if (this.isImage(item)) return 'image';
    if (this.isPdf(item)) return 'pdf';
    return 'other';
  });

  protected readonly activePreviewRawUrl = computed<string | null>(() => {
    if (this.localPreviewMode()) return this.localBlobUrl;
    const item = this.previewItem();
    return item ? this.downloadUrl(item.id) : null;
  });

  protected readonly activePreviewSafeUrl = computed<SafeResourceUrl | null>(() => {
    const raw = this.activePreviewRawUrl();
    return raw ? this.sanitizer.bypassSecurityTrustResourceUrl(raw) : null;
  });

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

  protected isImage(item: DocumentAttachmentDto): boolean {
    if (item.mimeType?.toLowerCase().startsWith('image/')) return true;
    return /\.(png|jpe?g|webp|gif)$/i.test(item.fileName ?? '');
  }

  protected isPdf(item: DocumentAttachmentDto): boolean {
    if (item.mimeType?.toLowerCase() === 'application/pdf') return true;
    return /\.pdf$/i.test(item.fileName ?? '');
  }

  protected openItemPreview(item: DocumentAttachmentDto): void {
    this.localPreviewMode.set(false);
    this.previewItem.set(item);
  }

  protected openLocalPreview(): void {
    if (!this.selectedFile()) return;
    this.previewItem.set(null);
    this.localPreviewMode.set(true);
  }

  protected closePreview(): void {
    this.previewItem.set(null);
    this.localPreviewMode.set(false);
  }

  protected onFileSelected(event: Event): void {
    const inputEl = event.target as HTMLInputElement;
    const prevUrl = this.selectedPreviewUrl();
    if (prevUrl) {
      URL.revokeObjectURL(prevUrl);
      this.selectedPreviewUrl.set(null);
    }
    if (this.localBlobUrl) {
      URL.revokeObjectURL(this.localBlobUrl);
      this.localBlobUrl = null;
    }
    const file = inputEl.files?.[0] ?? null;
    this.selectedFile.set(file);
    if (file) {
      const objectUrl = URL.createObjectURL(file);
      this.localBlobUrl = objectUrl;
      if (file.type.startsWith('image/') || /\.(png|jpe?g|webp|gif)$/i.test(file.name)) {
        this.selectedPreviewUrl.set(objectUrl);
      }
      this.previewItem.set(null);
      this.localPreviewMode.set(true);
    }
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
          const prevUrl = this.selectedPreviewUrl();
          if (prevUrl) {
            URL.revokeObjectURL(prevUrl);
            this.selectedPreviewUrl.set(null);
          }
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
