export interface AuditLogDto {
  id: string;
  tenantId: string | null;
  actorUserId: string | null;
  correlationId: string;
  moduleKey: string;
  entityName: string;
  entityId: string | null;
  action: string;
  oldValues: string | null;
  newValues: string | null;
  ipAddress: string | null;
  occurredAt: string;
}

export interface RoleDto {
  id: string;
  code: string;
  name: string;
  isSystem: boolean;
  permissionKeys: string[];
  parentRoleIds?: string[];
}

export interface PermissionDto {
  id: string;
  moduleKey: string;
  permissionKey: string;
  description: string;
}

export interface UserRoleAssignmentDto {
  id: string;
  roleId: string;
  roleCode: string;
  roleName: string;
  companyId: string | null;
  branchId: string | null;
}

export interface TenantUserDto {
  id: string;
  email: string;
  displayName: string;
  userType: string;
  status: string;
  lastLoginAt: string | null;
  accessExpiresAt?: string | null;
  roles: UserRoleAssignmentDto[];
}

export interface DocumentSequenceDto {
  id: string;
  companyId: string;
  docType: string;
  prefix: string;
  dateFormat: string;
  lastNumber: number;
  version: number;
}

export interface SystemConfigDto {
  id: string;
  companyId: string | null;
  configKey: string;
  configValueJson: string;
  effectiveFrom: string;
  version: number;
}

export interface TenantApiKeyDto {
  id: string;
  name: string;
  keyPrefix: string;
  scopesJson: string;
  expiresAt: string | null;
  revokedAt: string | null;
  lastUsedAt: string | null;
  createdAt: string;
}

export interface CreateTenantApiKeyResultDto {
  key: TenantApiKeyDto;
  rawApiKey: string;
}

export interface TenantWebhookDto {
  id: string;
  name: string;
  endpointUrl: string;
  eventsJson: string;
  isActive: boolean;
  createdAt: string;
}

export interface CreateTenantWebhookResultDto {
  webhook: TenantWebhookDto;
  rawSigningSecret: string;
}

export interface SaasInvoiceDto {
  id: string;
  tenantId: string;
  tenantName?: string;
  invoiceNumber: string;
  planCode: string;
  billingPeriodStart: string;
  billingPeriodEnd: string;
  amount: number;
  currencyCode: string;
  status: string;
  dueDate: string;
  paidAt: string | null;
}
