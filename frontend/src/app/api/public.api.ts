import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { APP_CONFIG } from '../core/config/app-config.token';

export interface PublicJobOpeningDto {
  id: string;
  openingCode: string;
  title: string;
  departmentName: string;
  headcount: number;
}

export interface PublicCareersBoardDto {
  tenantSlug: string;
  tenantName: string;
  openings: PublicJobOpeningDto[];
}

export interface PublicApplyResponseDto {
  candidateId: string;
  fullName: string;
  openingTitle: string;
  message: string;
}

export interface PublicJobOfferDto {
  id: string;
  companyName: string;
  candidateName: string;
  jobTitle: string;
  departmentName: string;
  offeredSalary: number;
  startDate: string;
  expiresAt: string;
  termsNote: string;
  status: string;
  signedByName: string | null;
  signedAt: string | null;
}

@Injectable({ providedIn: 'root' })
export class PublicApi {
  private readonly http = inject(HttpClient);
  private readonly config = inject(APP_CONFIG);

  private get base(): string {
    return `${this.config.apiBaseUrl}/public`;
  }

  getCareers(tenantSlug: string): Observable<PublicCareersBoardDto> {
    return this.http.get<PublicCareersBoardDto>(`${this.base}/careers/${encodeURIComponent(tenantSlug)}`);
  }

  applyForJob(tenantSlug: string, formData: FormData): Observable<PublicApplyResponseDto> {
    return this.http.post<PublicApplyResponseDto>(
      `${this.base}/careers/${encodeURIComponent(tenantSlug)}/apply`,
      formData,
    );
  }

  getOffer(token: string): Observable<PublicJobOfferDto> {
    return this.http.get<PublicJobOfferDto>(`${this.base}/offers/${encodeURIComponent(token)}`);
  }

  respondToOffer(
    token: string,
    payload: {
      accept: boolean;
      signedByName: string;
      signatureDataUrl?: string | null;
      note?: string | null;
    },
  ): Observable<PublicJobOfferDto> {
    return this.http.post<PublicJobOfferDto>(
      `${this.base}/offers/${encodeURIComponent(token)}/respond`,
      payload,
    );
  }
}
