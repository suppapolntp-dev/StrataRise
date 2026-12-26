import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { APP_CONFIG } from '../core/config/app-config.token';
import {
  AuditLogDto,
  CreateTenantApiKeyResultDto,
  CreateTenantWebhookResultDto,
  DocumentSequenceDto,
  PermissionDto,
  RoleDto,
  SaasInvoiceDto,
  SystemConfigDto,
  TenantApiKeyDto,
  TenantUserDto,
  TenantWebhookDto,
} from '../types/admin/admin.types';
import { PagedResult } from '../types/common/api-response.types';

@Injectable({ providedIn: 'root' })
export class AdminApi {
  private readonly http = inject(HttpClient);
  private readonly config = inject(APP_CONFIG);

  getAuditLogs(query: {
    page: number;
    pageSize: number;
    entityName?: string;
    action?: string;
    moduleKey?: string;
  }): Observable<PagedResult<AuditLogDto>> {
    let params = new HttpParams()
      .set('page', String(query.page))
      .set('pageSize', String(query.pageSize));
    if (query.entityName) params = params.set('entityName', query.entityName);
    if (query.action && query.action !== 'ALL') params = params.set('action', query.action);
    if (query.moduleKey && query.moduleKey !== 'ALL') params = params.set('moduleKey', query.moduleKey);
    return this.http.get<PagedResult<AuditLogDto>>(`${this.config.apiBaseUrl}/audit-logs`, { params });
  }

  getRoles(): Observable<RoleDto[]> {
    return this.http.get<RoleDto[]>(`${this.config.apiBaseUrl}/rbac/roles`);
  }

  createRole(code: string, name: string, parentRoleIds: string[] = []): Observable<RoleDto> {
    return this.http.post<RoleDto>(`${this.config.apiBaseUrl}/rbac/roles`, { code, name, parentRoleIds });
  }

  updateRoleParents(roleId: string, parentRoleIds: string[]): Observable<RoleDto> {
    return this.http.put<RoleDto>(`${this.config.apiBaseUrl}/rbac/roles/${roleId}/parents`, { parentRoleIds });
  }

  updateRole(roleId: string, name: string): Observable<RoleDto> {
    return this.http.put<RoleDto>(`${this.config.apiBaseUrl}/rbac/roles/${roleId}`, { name });
  }

  deleteRole(roleId: string): Observable<void> {
    return this.http.delete<void>(`${this.config.apiBaseUrl}/rbac/roles/${roleId}`);
  }

  getPermissions(): Observable<PermissionDto[]> {
    return this.http.get<PermissionDto[]>(`${this.config.apiBaseUrl}/rbac/permissions`);
  }

  updateRolePermissions(roleId: string, permissionKeys: string[]): Observable<RoleDto> {
    return this.http.put<RoleDto>(`${this.config.apiBaseUrl}/rbac/roles/${roleId}/permissions`, { permissionKeys });
  }

  getUsers(page = 1, pageSize = 20, search?: string): Observable<PagedResult<TenantUserDto>> {
    let params = new HttpParams().set('page', String(page)).set('pageSize', String(pageSize));
    if (search) params = params.set('search', search);
    return this.http.get<PagedResult<TenantUserDto>>(`${this.config.apiBaseUrl}/rbac/users`, { params });
  }

  createUser(payload: {
    email: string;
    password: string;
    displayName: string;
    roleId?: string | null;
    companyId?: string | null;
    branchId?: string | null;
    accessExpiresAt?: string | null;
  }): Observable<TenantUserDto> {
    return this.http.post<TenantUserDto>(`${this.config.apiBaseUrl}/rbac/users`, payload);
  }

  assignUserRole(userId: string, roleId: string, companyId?: string | null, branchId?: string | null): Observable<TenantUserDto> {
    return this.http.post<TenantUserDto>(`${this.config.apiBaseUrl}/rbac/users/${userId}/roles`, {
      roleId,
      companyId: companyId ?? null,
      branchId: branchId ?? null,
    });
  }

  removeUserRole(userId: string, userRoleId: string): Observable<void> {
    return this.http.delete<void>(`${this.config.apiBaseUrl}/rbac/users/${userId}/roles/${userRoleId}`);
  }

  getDocumentSequences(): Observable<DocumentSequenceDto[]> {
    return this.http.get<DocumentSequenceDto[]>(`${this.config.apiBaseUrl}/document-sequences`);
  }

  createDocumentSequence(payload: {
    companyId: string;
    docType: string;
    prefix: string;
    dateFormat: string;
  }): Observable<DocumentSequenceDto> {
    return this.http.post<DocumentSequenceDto>(`${this.config.apiBaseUrl}/document-sequences`, payload);
  }

  updateDocumentSequence(sequenceId: string, prefix: string, dateFormat: string): Observable<DocumentSequenceDto> {
    return this.http.put<DocumentSequenceDto>(`${this.config.apiBaseUrl}/document-sequences/${sequenceId}`, {
      prefix,
      dateFormat,
    });
  }

  getConfigs(): Observable<SystemConfigDto[]> {
    return this.http.get<SystemConfigDto[]>(`${this.config.apiBaseUrl}/configs`);
  }

  upsertConfig(configKey: string, configValueJson: string, companyId?: string | null): Observable<SystemConfigDto> {
    return this.http.put<SystemConfigDto>(`${this.config.apiBaseUrl}/configs/${encodeURIComponent(configKey)}`, {
      configValueJson,
      companyId: companyId ?? null,
    });
  }

  getApiKeys(): Observable<TenantApiKeyDto[]> {
    return this.http.get<TenantApiKeyDto[]>(`${this.config.apiBaseUrl}/integrations/api-keys`);
  }

  createApiKey(name: string, scopes: string[]): Observable<CreateTenantApiKeyResultDto> {
    return this.http.post<CreateTenantApiKeyResultDto>(`${this.config.apiBaseUrl}/integrations/api-keys`, {
      name,
      scopes,
    });
  }

  revokeApiKey(id: string): Observable<void> {
    return this.http.post<void>(`${this.config.apiBaseUrl}/integrations/api-keys/${id}/revoke`, {});
  }

  getWebhooks(): Observable<TenantWebhookDto[]> {
    return this.http.get<TenantWebhookDto[]>(`${this.config.apiBaseUrl}/integrations/webhooks`);
  }

  createWebhook(name: string, endpointUrl: string, events: string[]): Observable<CreateTenantWebhookResultDto> {
    return this.http.post<CreateTenantWebhookResultDto>(`${this.config.apiBaseUrl}/integrations/webhooks`, {
      name,
      endpointUrl,
      events,
      isActive: true,
    });
  }

  updateWebhook(
    id: string,
    payload: { name: string; endpointUrl: string; events: string[]; isActive: boolean },
  ): Observable<TenantWebhookDto> {
    return this.http.put<TenantWebhookDto>(`${this.config.apiBaseUrl}/integrations/webhooks/${id}`, payload);
  }

  deleteWebhook(id: string): Observable<void> {
    return this.http.delete<void>(`${this.config.apiBaseUrl}/integrations/webhooks/${id}`);
  }

  getInvoices(page = 1, pageSize = 20, status?: string): Observable<PagedResult<SaasInvoiceDto>> {
    let params = new HttpParams().set('page', String(page)).set('pageSize', String(pageSize));
    if (status && status !== 'ALL') params = params.set('status', status);
    return this.http.get<PagedResult<SaasInvoiceDto>>(`${this.config.apiBaseUrl}/platform/billing/invoices`, { params });
  }

  markInvoicePaid(invoiceId: string): Observable<SaasInvoiceDto> {
    return this.http.post<SaasInvoiceDto>(`${this.config.apiBaseUrl}/platform/billing/invoices/${invoiceId}/pay`, {});
  }
}
