export interface LoginRequestDto {
  email: string;
  password: string;
}

export interface CompanyOptionDto {
  id: string;
  code: string;
  nameTh: string;
  nameEn: string;
  isDefault: boolean;
}

export interface BranchOptionDto {
  id: string;
  companyId: string;
  code: string;
  nameTh: string;
  nameEn: string;
  isHq: boolean;
}

export interface AuthMeDto {
  userId: string;
  email: string;
  displayName: string;
  userType: string;
  tenantId: string | null;
  activeCompanyId: string | null;
  activeBranchId: string | null;
  preferredLang: string;
  preferredTheme: string;
  companies: CompanyOptionDto[];
  branches: BranchOptionDto[];
  enabledModules: string[];
  permissions: string[];
}

export interface SwitchContextRequestDto {
  companyId: string;
  branchId: string | null;
}
