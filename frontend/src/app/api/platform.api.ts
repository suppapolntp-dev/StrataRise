import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { APP_CONFIG } from '../core/config/app-config.token';
import { PagedResult } from '../types/common/api-response.types';
import {
  CloneSandboxRequestDto,
  CreateTenantRequestDto,
  PlatformOverviewDto,
  TenantSummaryDto,
  TenantUsageDto,
  UpdateEntitlementsRequestDto,
  UpdateTenantRequestDto,
} from '../types/platform/platform.types';

export interface TenantQueryParams {
  page: number;
  pageSize: number;
  search?: string;
  status?: string;
}

@Injectable({ providedIn: 'root' })
export class PlatformApi {
  private readonly http = inject(HttpClient);
  private readonly config = inject(APP_CONFIG);

  getOverview(): Observable<PlatformOverviewDto> {
    return this.http.get<PlatformOverviewDto>(`${this.config.apiBaseUrl}/platform/overview`);
  }

  getTenants(query: TenantQueryParams): Observable<PagedResult<TenantSummaryDto>> {
    let params = new HttpParams()
      .set('page', String(query.page))
      .set('pageSize', String(query.pageSize));

    if (query.search && query.search.trim().length > 0) {
      params = params.set('search', query.search.trim());
    }
    if (query.status && query.status !== 'ALL') {
      params = params.set('status', query.status);
    }

    return this.http.get<PagedResult<TenantSummaryDto>>(
      `${this.config.apiBaseUrl}/platform/tenants`,
      { params },
    );
  }

  getTenantById(tenantId: string): Observable<TenantSummaryDto> {
    return this.http.get<TenantSummaryDto>(
      `${this.config.apiBaseUrl}/platform/tenants/${tenantId}`,
    );
  }

  createTenant(request: CreateTenantRequestDto): Observable<TenantSummaryDto> {
    return this.http.post<TenantSummaryDto>(
      `${this.config.apiBaseUrl}/platform/tenants`,
      request,
    );
  }

  updateTenant(tenantId: string, request: UpdateTenantRequestDto): Observable<TenantSummaryDto> {
    return this.http.put<TenantSummaryDto>(
      `${this.config.apiBaseUrl}/platform/tenants/${tenantId}`,
      request,
    );
  }

  updateEntitlements(
    tenantId: string,
    request: UpdateEntitlementsRequestDto,
  ): Observable<TenantSummaryDto> {
    return this.http.put<TenantSummaryDto>(
      `${this.config.apiBaseUrl}/platform/tenants/${tenantId}/entitlements`,
      request,
    );
  }

  getTenantUsage(tenantId: string): Observable<TenantUsageDto> {
    return this.http.get<TenantUsageDto>(
      `${this.config.apiBaseUrl}/platform/tenants/${tenantId}/usage`,
    );
  }

  cloneSandbox(tenantId: string, request: CloneSandboxRequestDto): Observable<TenantSummaryDto> {
    return this.http.post<TenantSummaryDto>(
      `${this.config.apiBaseUrl}/platform/tenants/${tenantId}/clone-sandbox`,
      request,
    );
  }
}
