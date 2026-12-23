export type TenantStatusCode = 'ACTIVE' | 'GRACE_PERIOD' | 'READ_ONLY' | 'SUSPENDED';

export interface ModuleEntitlementDto {
  moduleKey: string;
  isEnabled: boolean;
  effectiveFrom: string;
}

export interface TenantSummaryDto {
  id: string;
  slug: string;
  name: string;
  status: TenantStatusCode;
  planCode: string;
  maxEmployees: number;
  modules: ModuleEntitlementDto[];
}

export interface PlatformOverviewDto {
  totalTenants: number;
  totalPermissions: number;
  totalRoles: number;
  totalActiveConfigs: number;
  tenants: TenantSummaryDto[];
}

export interface CreateTenantRequestDto {
  slug: string;
  name: string;
  planCode: string;
  maxEmployees: number;
  maxStorageMb: number;
  defaultCompanyCode: string;
  defaultCompanyNameTh: string;
  defaultCompanyNameEn: string;
  enabledModules: string[];
  adminEmail?: string | null;
  adminPassword?: string | null;
  adminDisplayName?: string | null;
}

export interface UpdateTenantRequestDto {
  name: string;
  planCode: string;
  status: TenantStatusCode;
  maxEmployees: number;
  maxStorageMb: number;
}

export interface EntitlementToggleItemDto {
  moduleKey: string;
  isEnabled: boolean;
  effectiveTo?: string | null;
}

export interface UpdateEntitlementsRequestDto {
  modules: EntitlementToggleItemDto[];
}

export interface TenantUsageDto {
  tenantId: string;
  slug: string;
  planCode: string;
  status: TenantStatusCode;
  maxEmployees: number;
  currentUsers: number;
  maxStorageMb: number;
  companyCount: number;
  branchCount: number;
  activeApiKeyCount: number;
  unpaidInvoiceCount: number;
}

export interface CloneSandboxRequestDto {
  sandboxSlug: string;
  sandboxName: string;
}

export const TENANT_MODULE_CATALOG: Array<{ key: string; labelTh: string; labelEn: string }> = [
  { key: 'core', labelTh: 'ระบบกลางพนักงาน (Core)', labelEn: 'Core Portal' },
  { key: 'hr-payroll', labelTh: 'บุคคลและเงินเดือน (HR & Payroll)', labelEn: 'HR & Payroll' },
  { key: 'it-admin', labelTh: 'ผู้ดูแลไอที (IT Admin)', labelEn: 'IT Admin' },
  { key: 'integrations', labelTh: 'การเชื่อมต่อ (Integrations)', labelEn: 'Integrations' },
  { key: 'audit', labelTh: 'ตรวจสอบระบบ (Audit)', labelEn: 'Audit Logs' },
  { key: 'sales', labelTh: 'ขายและลูกค้าสัมพันธ์ (Sales)', labelEn: 'Sales & CRM' },
  { key: 'procurement', labelTh: 'จัดซื้อ (Procurement)', labelEn: 'Procurement' },
  { key: 'inventory', labelTh: 'คลังสินค้า (Inventory)', labelEn: 'Inventory & WMS' },
  { key: 'accounting', labelTh: 'บัญชีและการเงิน (Accounting)', labelEn: 'Accounting & Finance' },
];
