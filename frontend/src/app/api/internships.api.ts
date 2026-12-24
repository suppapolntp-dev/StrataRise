import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { APP_CONFIG } from '../core/config/app-config.token';
import {
  HrReviewInternRequest,
  HrmInternshipCertificateDto,
  HrmInternshipConfigDto,
  HrmInternshipDto,
  IssueCertificateRequest,
  SubmitInternEvaluationRequest,
  UpsertHrmInternshipRequest,
} from '../types/hrm/internship.types';

@Injectable({ providedIn: 'root' })
export class InternshipsApi {
  private readonly http = inject(HttpClient);
  private readonly config = inject(APP_CONFIG);
  private readonly hrmBase = `${this.config.apiBaseUrl}/hrm/internships`;
  private readonly coreBase = `${this.config.apiBaseUrl}/core/interns`;

  getConfig(): Observable<HrmInternshipConfigDto> {
    return this.http.get<HrmInternshipConfigDto>(`${this.hrmBase}/config`);
  }

  updateConfig(payload: HrmInternshipConfigDto): Observable<HrmInternshipConfigDto> {
    return this.http.put<HrmInternshipConfigDto>(`${this.hrmBase}/config`, payload);
  }

  list(params?: { status?: string; search?: string; mine?: boolean }): Observable<HrmInternshipDto[]> {
    let httpParams = new HttpParams();
    if (params?.status) httpParams = httpParams.set('status', params.status);
    if (params?.search) httpParams = httpParams.set('search', params.search);
    if (params?.mine) httpParams = httpParams.set('mine', 'true');
    return this.http.get<HrmInternshipDto[]>(this.hrmBase, { params: httpParams });
  }

  create(payload: UpsertHrmInternshipRequest): Observable<HrmInternshipDto> {
    return this.http.post<HrmInternshipDto>(this.hrmBase, payload);
  }

  update(id: string, payload: UpsertHrmInternshipRequest): Observable<HrmInternshipDto> {
    return this.http.put<HrmInternshipDto>(`${this.hrmBase}/${id}`, payload);
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${this.hrmBase}/${id}`);
  }

  hrReview(id: string, payload: HrReviewInternRequest): Observable<HrmInternshipDto> {
    return this.http.post<HrmInternshipDto>(`${this.hrmBase}/${id}/review`, payload);
  }

  issueCertificate(id: string, payload: IssueCertificateRequest = {}): Observable<HrmInternshipCertificateDto> {
    return this.http.post<HrmInternshipCertificateDto>(`${this.hrmBase}/${id}/certificate`, payload);
  }

  getCertificate(id: string, print = false): Observable<HrmInternshipCertificateDto> {
    const params = print ? new HttpParams().set('print', 'true') : undefined;
    return this.http.get<HrmInternshipCertificateDto>(`${this.hrmBase}/${id}/certificate`, { params });
  }

  // Core (Mentor / Team Lead)
  getCoreConfig(): Observable<HrmInternshipConfigDto> {
    return this.http.get<HrmInternshipConfigDto>(`${this.coreBase}/config`);
  }

  listForMentor(): Observable<HrmInternshipDto[]> {
    return this.http.get<HrmInternshipDto[]>(this.coreBase);
  }

  submitEvaluation(id: string, payload: SubmitInternEvaluationRequest): Observable<HrmInternshipDto> {
    return this.http.post<HrmInternshipDto>(`${this.coreBase}/${id}/evaluate`, payload);
  }
}
