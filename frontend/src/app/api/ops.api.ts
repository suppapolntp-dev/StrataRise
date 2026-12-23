import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { APP_CONFIG } from '../core/config/app-config.token';
import {
  ExecutiveBiSummaryDto, OpsBomRoutingDto, OpsCreativeItemDto, OpsFacilityRecordDto,
  OpsLegalRecordDto, OpsMarketingItemDto, OpsPosTransactionDto, OpsProjectItemDto,
  OpsQualityRecordDto, OpsSupportTicketDto, OpsWorkOrderDto,
} from '../types/ops/ops.types';

@Injectable({ providedIn: 'root' })
export class OpsApi {
  private readonly http = inject(HttpClient);
  private readonly config = inject(APP_CONFIG);
  private get base(): string { return `${this.config.apiBaseUrl}/ops`; }

  getTickets(kind?: string): Observable<OpsSupportTicketDto[]> {
    return this.http.get<OpsSupportTicketDto[]>(`${this.base}/tickets`, { params: kind ? new HttpParams().set('kind', kind) : new HttpParams() });
  }
  createTicket(p: Record<string, unknown>): Observable<OpsSupportTicketDto> { return this.http.post<OpsSupportTicketDto>(`${this.base}/tickets`, p); }
  updateTicketStatus(id: string, status: string): Observable<OpsSupportTicketDto> { return this.http.put<OpsSupportTicketDto>(`${this.base}/tickets/${id}/status`, { status }); }

  getBoms(): Observable<OpsBomRoutingDto[]> { return this.http.get<OpsBomRoutingDto[]>(`${this.base}/boms`); }
  createBom(p: Record<string, unknown>): Observable<OpsBomRoutingDto> { return this.http.post<OpsBomRoutingDto>(`${this.base}/boms`, p); }

  getWorkOrders(orderType?: string): Observable<OpsWorkOrderDto[]> {
    return this.http.get<OpsWorkOrderDto[]>(`${this.base}/work-orders`, { params: orderType ? new HttpParams().set('orderType', orderType) : new HttpParams() });
  }
  createWorkOrder(p: Record<string, unknown>): Observable<OpsWorkOrderDto> { return this.http.post<OpsWorkOrderDto>(`${this.base}/work-orders`, p); }
  updateWorkOrderProgress(id: string, completedQty: number, scrapQty: number, status: string): Observable<OpsWorkOrderDto> {
    return this.http.put<OpsWorkOrderDto>(`${this.base}/work-orders/${id}/progress`, { completedQty, scrapQty, status });
  }

  getQuality(type?: string): Observable<OpsQualityRecordDto[]> {
    return this.http.get<OpsQualityRecordDto[]>(`${this.base}/quality-records`, { params: type ? new HttpParams().set('type', type) : new HttpParams() });
  }
  createQuality(p: Record<string, unknown>): Observable<OpsQualityRecordDto> { return this.http.post<OpsQualityRecordDto>(`${this.base}/quality-records`, p); }
  updateQualityStatus(id: string, status: string): Observable<OpsQualityRecordDto> { return this.http.put<OpsQualityRecordDto>(`${this.base}/quality-records/${id}/status`, { status }); }

  getLegal(type?: string): Observable<OpsLegalRecordDto[]> {
    return this.http.get<OpsLegalRecordDto[]>(`${this.base}/legal-records`, { params: type ? new HttpParams().set('type', type) : new HttpParams() });
  }
  createLegal(p: Record<string, unknown>): Observable<OpsLegalRecordDto> { return this.http.post<OpsLegalRecordDto>(`${this.base}/legal-records`, p); }
  updateLegalStatus(id: string, status: string): Observable<OpsLegalRecordDto> { return this.http.put<OpsLegalRecordDto>(`${this.base}/legal-records/${id}/status`, { status }); }

  getFacility(type?: string): Observable<OpsFacilityRecordDto[]> {
    return this.http.get<OpsFacilityRecordDto[]>(`${this.base}/facility-records`, { params: type ? new HttpParams().set('type', type) : new HttpParams() });
  }
  createFacility(p: Record<string, unknown>): Observable<OpsFacilityRecordDto> { return this.http.post<OpsFacilityRecordDto>(`${this.base}/facility-records`, p); }
  updateFacilityStatus(id: string, status: string): Observable<OpsFacilityRecordDto> { return this.http.put<OpsFacilityRecordDto>(`${this.base}/facility-records/${id}/status`, { status }); }

  getMarketing(type?: string): Observable<OpsMarketingItemDto[]> {
    return this.http.get<OpsMarketingItemDto[]>(`${this.base}/marketing-items`, { params: type ? new HttpParams().set('type', type) : new HttpParams() });
  }
  createMarketing(p: Record<string, unknown>): Observable<OpsMarketingItemDto> { return this.http.post<OpsMarketingItemDto>(`${this.base}/marketing-items`, p); }

  getCreative(type?: string): Observable<OpsCreativeItemDto[]> {
    return this.http.get<OpsCreativeItemDto[]>(`${this.base}/creative-items`, { params: type ? new HttpParams().set('type', type) : new HttpParams() });
  }
  createCreative(p: Record<string, unknown>): Observable<OpsCreativeItemDto> { return this.http.post<OpsCreativeItemDto>(`${this.base}/creative-items`, p); }
  updateCreativeStage(id: string, stage: string): Observable<OpsCreativeItemDto> { return this.http.put<OpsCreativeItemDto>(`${this.base}/creative-items/${id}/stage`, { stage }); }

  getProjects(type?: string): Observable<OpsProjectItemDto[]> {
    return this.http.get<OpsProjectItemDto[]>(`${this.base}/project-items`, { params: type ? new HttpParams().set('type', type) : new HttpParams() });
  }
  createProject(p: Record<string, unknown>): Observable<OpsProjectItemDto> { return this.http.post<OpsProjectItemDto>(`${this.base}/project-items`, p); }

  getPos(): Observable<OpsPosTransactionDto[]> { return this.http.get<OpsPosTransactionDto[]>(`${this.base}/pos-transactions`); }
  createPos(p: Record<string, unknown>): Observable<OpsPosTransactionDto> { return this.http.post<OpsPosTransactionDto>(`${this.base}/pos-transactions`, p); }

  getExecutiveSummary(): Observable<ExecutiveBiSummaryDto> { return this.http.get<ExecutiveBiSummaryDto>(`${this.base}/executive-summary`); }

  updateTicket(id: string, p: Record<string, unknown>): Observable<OpsSupportTicketDto> { return this.http.put<OpsSupportTicketDto>(`${this.base}/tickets/${id}`, p); }
  deleteTicket(id: string): Observable<void> { return this.http.delete<void>(`${this.base}/tickets/${id}`); }

  updateBom(id: string, p: Record<string, unknown>): Observable<OpsBomRoutingDto> { return this.http.put<OpsBomRoutingDto>(`${this.base}/boms/${id}`, p); }
  deleteBom(id: string): Observable<void> { return this.http.delete<void>(`${this.base}/boms/${id}`); }

  updateWorkOrder(id: string, p: Record<string, unknown>): Observable<OpsWorkOrderDto> { return this.http.put<OpsWorkOrderDto>(`${this.base}/work-orders/${id}`, p); }
  deleteWorkOrder(id: string): Observable<void> { return this.http.delete<void>(`${this.base}/work-orders/${id}`); }

  updateQuality(id: string, p: Record<string, unknown>): Observable<OpsQualityRecordDto> { return this.http.put<OpsQualityRecordDto>(`${this.base}/quality-records/${id}`, p); }
  deleteQuality(id: string): Observable<void> { return this.http.delete<void>(`${this.base}/quality-records/${id}`); }

  updateLegal(id: string, p: Record<string, unknown>): Observable<OpsLegalRecordDto> { return this.http.put<OpsLegalRecordDto>(`${this.base}/legal-records/${id}`, p); }
  deleteLegal(id: string): Observable<void> { return this.http.delete<void>(`${this.base}/legal-records/${id}`); }

  updateFacility(id: string, p: Record<string, unknown>): Observable<OpsFacilityRecordDto> { return this.http.put<OpsFacilityRecordDto>(`${this.base}/facility-records/${id}`, p); }
  deleteFacility(id: string): Observable<void> { return this.http.delete<void>(`${this.base}/facility-records/${id}`); }

  updateMarketing(id: string, p: Record<string, unknown>): Observable<OpsMarketingItemDto> { return this.http.put<OpsMarketingItemDto>(`${this.base}/marketing-items/${id}`, p); }
  deleteMarketing(id: string): Observable<void> { return this.http.delete<void>(`${this.base}/marketing-items/${id}`); }

  updateCreative(id: string, p: Record<string, unknown>): Observable<OpsCreativeItemDto> { return this.http.put<OpsCreativeItemDto>(`${this.base}/creative-items/${id}`, p); }
  deleteCreative(id: string): Observable<void> { return this.http.delete<void>(`${this.base}/creative-items/${id}`); }

  updateProject(id: string, p: Record<string, unknown>): Observable<OpsProjectItemDto> { return this.http.put<OpsProjectItemDto>(`${this.base}/project-items/${id}`, p); }
  deleteProject(id: string): Observable<void> { return this.http.delete<void>(`${this.base}/project-items/${id}`); }

  deletePos(id: string): Observable<void> { return this.http.delete<void>(`${this.base}/pos-transactions/${id}`); }
}
