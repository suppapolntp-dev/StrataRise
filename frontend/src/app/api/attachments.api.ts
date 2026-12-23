import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { APP_CONFIG } from '../core/config/app-config.token';
import { DocumentAttachmentDto, DocumentAttachmentKind } from '../types/common/attachment.types';

@Injectable({ providedIn: 'root' })
export class AttachmentsApi {
  private readonly http = inject(HttpClient);
  private readonly config = inject(APP_CONFIG);

  private get base(): string {
    return `${this.config.apiBaseUrl}/attachments`;
  }

  list(entityType?: string, entityId?: string, docKind?: string): Observable<DocumentAttachmentDto[]> {
    let params = new HttpParams();
    if (entityType) params = params.set('entityType', entityType);
    if (entityId) params = params.set('entityId', entityId);
    if (docKind) params = params.set('docKind', docKind);
    return this.http.get<DocumentAttachmentDto[]>(this.base, { params });
  }

  upload(payload: {
    entityType: string;
    entityId: string;
    docKind: DocumentAttachmentKind;
    purposeNote: string;
    file: File;
  }): Observable<DocumentAttachmentDto> {
    const form = new FormData();
    form.append('entityType', payload.entityType);
    form.append('entityId', payload.entityId);
    form.append('docKind', payload.docKind);
    form.append('purposeNote', payload.purposeNote);
    form.append('file', payload.file, payload.file.name);
    return this.http.post<DocumentAttachmentDto>(this.base, form);
  }

  downloadUrl(id: string): string {
    return `${this.base}/${id}/download`;
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${this.base}/${id}`);
  }
}
