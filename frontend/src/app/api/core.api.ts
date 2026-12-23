import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { APP_CONFIG } from '../core/config/app-config.token';
import {
  ApprovalInboxItemDto,
  AttendanceItemDto,
  ColleagueOptionDto,
  CoreDashboardDto,
  DelegationDto,
  DirectoryEmployeeDto,
  EmployeePayslipDto,
  ExpenseClaimDto,
  ExpensesOverviewDto,
  GoalItemDto,
  HelpGuideItemDto,
  KnowledgeArticleDto,
  LeaveRequestDto,
  LeavesOverviewDto,
  MyRequestsOverviewDto,
  OvertimeRequestDto,
  PersonalChangeRequestDto,
  ServiceRequestDto,
  ServiceResourceItemDto,
  ShiftSwapDto,
  UserSettingsDto,
  VaultDocumentDto,
} from '../types/core/core.types';

@Injectable({ providedIn: 'root' })
export class CoreApi {
  private readonly http = inject(HttpClient);
  private readonly config = inject(APP_CONFIG);

  private get base(): string {
    return `${this.config.apiBaseUrl}/core`;
  }

  getDashboard(): Observable<CoreDashboardDto> {
    return this.http.get<CoreDashboardDto>(`${this.base}/dashboard`);
  }

  getAttendance(from?: string, to?: string): Observable<AttendanceItemDto[]> {
    let params = new HttpParams();
    if (from) params = params.set('from', from);
    if (to) params = params.set('to', to);
    return this.http.get<AttendanceItemDto[]>(`${this.base}/attendance`, { params });
  }

  clockIn(workMode: string, note?: string): Observable<AttendanceItemDto> {
    return this.http.post<AttendanceItemDto>(`${this.base}/attendance/clock-in`, { workMode, note });
  }

  clockOut(note?: string): Observable<AttendanceItemDto> {
    return this.http.post<AttendanceItemDto>(`${this.base}/attendance/clock-out`, { workMode: null, note });
  }

  getShiftSwaps(): Observable<ShiftSwapDto[]> {
    return this.http.get<ShiftSwapDto[]>(`${this.base}/shift-swaps`);
  }

  createShiftSwap(payload: {
    targetUserId: string | null;
    workDate: string;
    currentShiftCode: string;
    requestedShiftCode: string;
    reason: string;
  }): Observable<ShiftSwapDto> {
    return this.http.post<ShiftSwapDto>(`${this.base}/shift-swaps`, payload);
  }

  cancelShiftSwap(id: string): Observable<void> {
    return this.http.post<void>(`${this.base}/shift-swaps/${id}/cancel`, {});
  }

  getLeaves(status?: string): Observable<LeavesOverviewDto> {
    let params = new HttpParams();
    if (status && status !== 'ALL') params = params.set('status', status);
    return this.http.get<LeavesOverviewDto>(`${this.base}/leaves`, { params });
  }

  createLeave(payload: {
    leaveType: string;
    startDate: string;
    endDate: string;
    daysCount: number;
    reason: string;
  }): Observable<LeaveRequestDto> {
    return this.http.post<LeaveRequestDto>(`${this.base}/leaves`, payload);
  }

  cancelLeave(id: string): Observable<void> {
    return this.http.post<void>(`${this.base}/leaves/${id}/cancel`, {});
  }

  getMyRequests(itemType?: string, status?: string): Observable<MyRequestsOverviewDto> {
    let params = new HttpParams();
    if (itemType) params = params.set('itemType', itemType);
    if (status) params = params.set('status', status);
    return this.http.get<MyRequestsOverviewDto>(`${this.base}/my-requests`, { params });
  }

  getApprovals(itemType?: string, status?: string): Observable<ApprovalInboxItemDto[]> {
    let params = new HttpParams();
    if (itemType) params = params.set('itemType', itemType);
    if (status) params = params.set('status', status);
    return this.http.get<ApprovalInboxItemDto[]>(`${this.base}/approvals`, { params });
  }

  processApproval(itemId: string, payload: { itemType: string; approve: boolean; comment?: string }): Observable<void> {
    return this.http.post<void>(`${this.base}/approvals/${itemId}/action`, payload);
  }

  getDelegations(): Observable<DelegationDto[]> {
    return this.http.get<DelegationDto[]>(`${this.base}/delegations`);
  }

  createDelegation(payload: {
    delegateUserId: string;
    startDate: string;
    endDate: string;
    moduleScope: string;
    reason: string;
  }): Observable<DelegationDto> {
    return this.http.post<DelegationDto>(`${this.base}/delegations`, payload);
  }

  deactivateDelegation(id: string): Observable<void> {
    return this.http.post<void>(`${this.base}/delegations/${id}/deactivate`, {});
  }

  getServiceRequests(category?: string, status?: string): Observable<ServiceRequestDto[]> {
    let params = new HttpParams();
    if (category && category !== 'ALL') params = params.set('category', category);
    if (status && status !== 'ALL') params = params.set('status', status);
    return this.http.get<ServiceRequestDto[]>(`${this.base}/requests`, { params });
  }

  createServiceRequest(payload: {
    category: string;
    title: string;
    description: string;
    priority: string;
    neededDate: string | null;
  }): Observable<ServiceRequestDto> {
    return this.http.post<ServiceRequestDto>(`${this.base}/requests`, payload);
  }

  getServiceResources(category?: string, includeInactive = false): Observable<ServiceResourceItemDto[]> {
    let params = new HttpParams().set('includeInactive', String(includeInactive));
    if (category && category !== 'ALL') params = params.set('category', category);
    return this.http.get<ServiceResourceItemDto[]>(`${this.base}/resources`, { params });
  }

  createServiceResource(payload: {
    category: string;
    code: string;
    name: string;
    description: string;
    quantityTotal: number;
  }): Observable<ServiceResourceItemDto> {
    return this.http.post<ServiceResourceItemDto>(`${this.base}/resources`, payload);
  }

  toggleServiceResource(id: string): Observable<ServiceResourceItemDto> {
    return this.http.post<ServiceResourceItemDto>(`${this.base}/resources/${id}/toggle`, {});
  }

  getExpenses(status?: string): Observable<ExpensesOverviewDto> {
    let params = new HttpParams();
    if (status && status !== 'ALL') params = params.set('status', status);
    return this.http.get<ExpensesOverviewDto>(`${this.base}/expenses`, { params });
  }

  createExpenseClaim(payload: {
    category: string;
    title: string;
    expenseDate: string;
    amount: number;
    receiptFileName: string | null;
    receiptSizeBytes: number | null;
    note: string | null;
  }): Observable<ExpenseClaimDto> {
    return this.http.post<ExpenseClaimDto>(`${this.base}/expenses`, payload);
  }

  getVaultDocuments(category?: string, search?: string): Observable<VaultDocumentDto[]> {
    let params = new HttpParams();
    if (category && category !== 'ALL') params = params.set('category', category);
    if (search) params = params.set('search', search);
    return this.http.get<VaultDocumentDto[]>(`${this.base}/vault`, { params });
  }

  acknowledgeVaultDocument(id: string): Observable<VaultDocumentDto> {
    return this.http.post<VaultDocumentDto>(`${this.base}/vault/${id}/acknowledge`, {});
  }

  getDirectory(search?: string, department?: string): Observable<DirectoryEmployeeDto[]> {
    let params = new HttpParams();
    if (search) params = params.set('search', search);
    if (department && department !== 'ALL') params = params.set('department', department);
    return this.http.get<DirectoryEmployeeDto[]>(`${this.base}/directory`, { params });
  }

  getColleagues(): Observable<ColleagueOptionDto[]> {
    return this.http.get<ColleagueOptionDto[]>(`${this.base}/colleagues`);
  }

  getGoals(cycleCode?: string, level?: string): Observable<GoalItemDto[]> {
    let params = new HttpParams();
    if (cycleCode && cycleCode !== 'ALL') params = params.set('cycleCode', cycleCode);
    if (level && level !== 'ALL') params = params.set('level', level);
    return this.http.get<GoalItemDto[]>(`${this.base}/goals`, { params });
  }

  createGoal(payload: {
    cycleCode: string;
    level: string;
    title: string;
    metricUnit: string;
    targetValue: number;
    currentValue: number;
  }): Observable<GoalItemDto> {
    return this.http.post<GoalItemDto>(`${this.base}/goals`, payload);
  }

  checkInGoal(goalId: string, payload: { currentValue: number; statusOverride: string | null; note: string }): Observable<GoalItemDto> {
    return this.http.post<GoalItemDto>(`${this.base}/goals/${goalId}/check-in`, payload);
  }

  getKnowledgeArticles(category?: string, search?: string): Observable<KnowledgeArticleDto[]> {
    let params = new HttpParams();
    if (category && category !== 'ALL') params = params.set('category', category);
    if (search) params = params.set('search', search);
    return this.http.get<KnowledgeArticleDto[]>(`${this.base}/knowledge`, { params });
  }

  createKnowledgeArticle(payload: {
    category: string;
    title: string;
    summary: string;
    bodyMarkdown: string;
  }): Observable<KnowledgeArticleDto> {
    return this.http.post<KnowledgeArticleDto>(`${this.base}/knowledge`, payload);
  }

  updateKnowledgeArticle(
    id: string,
    payload: { category: string; title: string; summary: string; bodyMarkdown: string },
  ): Observable<KnowledgeArticleDto> {
    return this.http.put<KnowledgeArticleDto>(`${this.base}/knowledge/${id}`, payload);
  }

  getSettings(): Observable<UserSettingsDto> {
    return this.http.get<UserSettingsDto>(`${this.base}/settings`);
  }

  updatePreferences(payload: {
    theme: string;
    language: string;
    emailNotifications: boolean;
    pushNotifications: boolean;
    approvalAlerts: boolean;
    weeklyDigest: boolean;
    phone: string | null;
    emergencyContactName: string | null;
    emergencyContactPhone: string | null;
    addressText: string | null;
  }): Observable<UserSettingsDto> {
    return this.http.put<UserSettingsDto>(`${this.base}/settings/preferences`, payload);
  }

  createPersonalChangeRequest(payload: {
    fieldName: string;
    oldValue: string;
    newValue: string;
    reason: string;
  }): Observable<PersonalChangeRequestDto> {
    return this.http.post<PersonalChangeRequestDto>(`${this.base}/settings/change-requests`, payload);
  }

  getHelpGuides(itemType?: string, search?: string): Observable<HelpGuideItemDto[]> {
    let params = new HttpParams();
    if (itemType && itemType !== 'ALL') params = params.set('itemType', itemType);
    if (search) params = params.set('search', search);
    return this.http.get<HelpGuideItemDto[]>(`${this.base}/help`, { params });
  }

  getOvertimeRequests(): Observable<OvertimeRequestDto[]> {
    return this.http.get<OvertimeRequestDto[]>(`${this.base}/overtime`);
  }

  createOvertimeRequest(payload: {
    workDate: string;
    startTime: string;
    endTime: string;
    hours: number;
    reason: string;
  }): Observable<OvertimeRequestDto> {
    return this.http.post<OvertimeRequestDto>(`${this.base}/overtime`, payload);
  }

  cancelOvertimeRequest(id: string): Observable<void> {
    return this.http.post<void>(`${this.base}/overtime/${id}/cancel`, {});
  }

  getPayslips(): Observable<EmployeePayslipDto[]> {
    return this.http.get<EmployeePayslipDto[]>(`${this.base}/payslips`);
  }
}
