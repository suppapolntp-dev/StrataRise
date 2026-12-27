import { Routes } from '@angular/router';
import { guestOnlyGuard, sessionGuard, tenantPortalGuard } from './core/auth/auth.guard';
import { permissionGuard } from './core/auth/permission.guard';
import { AppShellComponent } from './core/layout/app-shell.component';
import { PublicShellComponent } from './core/layout/public-shell.component';

export const routes: Routes = [
  {
    path: 'public',
    component: PublicShellComponent,
    children: [
      {
        path: 'careers/:tenantSlug',
        loadComponent: () =>
          import('./page/public/careers/public-careers-page.component').then(
            (m) => m.PublicCareersPageComponent,
          ),
      },
      {
        path: 'offers/:token',
        loadComponent: () =>
          import('./page/public/offers/public-offer-page.component').then(
            (m) => m.PublicOfferPageComponent,
          ),
      },
    ],
  },
  {
    path: '',
    pathMatch: 'full',
    redirectTo: 'auth/login',
  },
  {
    path: 'auth/login',
    canActivate: [guestOnlyGuard],
    loadComponent: () =>
      import('./page/auth/login/login-page.component').then((m) => m.LoginPageComponent),
  },
  {
    path: 'auth/select-company',
    canActivate: [sessionGuard],
    loadComponent: () =>
      import('./page/auth/select-company/select-company-page.component').then(
        (m) => m.SelectCompanyPageComponent,
      ),
  },
  {
    path: '',
    component: AppShellComponent,
    canActivate: [sessionGuard],
    children: [
      // Zone B: Core Employee Portal (All 12 Pages — tenant-scoped users only)
      {
        path: 'core',
        canActivate: [tenantPortalGuard],
        children: [
          {
            path: '',
            pathMatch: 'full',
            redirectTo: 'dashboard',
          },
          {
            path: 'dashboard',
            loadComponent: () =>
              import('./page/core/dashboard/core-dashboard-page.component').then(
                (m) => m.CoreDashboardPageComponent,
              ),
          },
          {
            path: 'attendance',
            loadComponent: () =>
              import('./page/core/attendance/core-attendance-page.component').then(
                (m) => m.CoreAttendancePageComponent,
              ),
          },
          {
            path: 'calendar',
            loadComponent: () =>
              import('./page/core/calendar/core-calendar-page.component').then(
                (m) => m.CoreCalendarPageComponent,
              ),
          },
          {
            path: 'leaves',
            redirectTo: () => 'attendance?tab=leaves',
            pathMatch: 'full',
          },
          {
            path: 'approvals',
            loadComponent: () =>
              import('./page/core/approvals/core-approvals-page.component').then(
                (m) => m.CoreApprovalsPageComponent,
              ),
          },
          {
            path: 'requests',
            loadComponent: () =>
              import('./page/core/requests/core-requests-page.component').then(
                (m) => m.CoreRequestsPageComponent,
              ),
          },
          {
            path: 'expenses',
            loadComponent: () =>
              import('./page/core/expenses/core-expenses-page.component').then(
                (m) => m.CoreExpensesPageComponent,
              ),
          },
          {
            path: 'benefits',
            redirectTo: 'expenses?tab=benefits',
            pathMatch: 'full',
          },
          {
            path: 'vault',
            loadComponent: () =>
              import('./page/core/vault/core-vault-page.component').then(
                (m) => m.CoreVaultPageComponent,
              ),
          },
          {
            path: 'directory',
            loadComponent: () =>
              import('./page/core/directory/core-directory-page.component').then(
                (m) => m.CoreDirectoryPageComponent,
              ),
          },
          {
            path: 'goals',
            loadComponent: () =>
              import('./page/core/goals/core-goals-page.component').then(
                (m) => m.CoreGoalsPageComponent,
              ),
          },
          {
            path: 'kpi-vote',
            loadComponent: () =>
              import('./page/core/kpi-vote/core-kpi-vote-page.component').then(
                (m) => m.CoreKpiVotePageComponent,
              ),
          },
          {
            path: 'interns',
            canActivate: [permissionGuard('core.interns.evaluate')],
            loadComponent: () =>
              import('./page/core/interns/core-interns-page.component').then(
                (m) => m.CoreInternsPageComponent,
              ),
          },
          {
            path: 'knowledge',
            loadComponent: () =>
              import('./page/core/knowledge/core-knowledge-page.component').then(
                (m) => m.CoreKnowledgePageComponent,
              ),
          },
          {
            path: 'settings',
            loadComponent: () =>
              import('./page/core/settings/core-settings-page.component').then(
                (m) => m.CoreSettingsPageComponent,
              ),
          },
          {
            path: 'help',
            loadComponent: () =>
              import('./page/core/help/core-help-page.component').then(
                (m) => m.CoreHelpPageComponent,
              ),
          },
        ],
      },
      // Zone C: Human Resources (HRM — 6/6 Main Pages + Approval Inbox)
      {
        path: 'hrm/approvals',
        canActivate: [permissionGuard('core.approvals.manage')],
        loadComponent: () =>
          import('./page/hrm/approvals/hrm-approvals-page.component').then(
            (m) => m.HrmApprovalsPageComponent,
          ),
      },
      {
        path: 'hrm/employees',
        canActivate: [permissionGuard('hrm.employees.manage')],
        loadComponent: () =>
          import('./page/hrm/employees/hrm-employees-page.component').then(
            (m) => m.HrmEmployeesPageComponent,
          ),
      },
      {
        path: 'hrm/internships',
        canActivate: [permissionGuard('hrm.internships.manage')],
        loadComponent: () =>
          import('./page/hrm/internships/hrm-internships-page.component').then(
            (m) => m.HrmInternshipsPageComponent,
          ),
      },
      {
        path: 'hrm/internships/:id/certificate',
        canActivate: [permissionGuard('hrm.internships.manage')],
        loadComponent: () =>
          import('./page/hrm/internships/hrm-internship-certificate-page.component').then(
            (m) => m.HrmInternshipCertificatePageComponent,
          ),
      },
      {
        path: 'hrm/attendance',
        canActivate: [permissionGuard('hrm.attendance.manage')],
        loadComponent: () =>
          import('./page/hrm/attendance/hrm-attendance-page.component').then(
            (m) => m.HrmAttendancePageComponent,
          ),
      },
      {
        path: 'hrm/payroll',
        canActivate: [permissionGuard('hrm.payroll.run')],
        loadComponent: () =>
          import('./page/hrm/payroll/hrm-payroll-page.component').then(
            (m) => m.HrmPayrollPageComponent,
          ),
      },
      {
        path: 'hrm/recruitment',
        canActivate: [permissionGuard('hrm.employees.manage')],
        loadComponent: () =>
          import('./page/hrm/recruitment/hrm-recruitment-page.component').then(
            (m) => m.HrmRecruitmentPageComponent,
          ),
      },
      {
        path: 'hrm/talent',
        canActivate: [permissionGuard('hrm.employees.manage')],
        loadComponent: () =>
          import('./page/hrm/talent/hrm-talent-page.component').then(
            (m) => m.HrmTalentPageComponent,
          ),
      },
      {
        path: 'hrm/kpi',
        canActivate: [permissionGuard('hrm.employees.manage')],
        loadComponent: () =>
          import('./page/hrm/kpi/hrm-kpi-page.component').then(
            (m) => m.HrmKpiPageComponent,
          ),
      },
      {
        path: 'hrm/calendar',
        canActivate: [permissionGuard('hrm.attendance.manage')],
        loadComponent: () =>
          import('./page/hrm/calendar/hrm-calendar-page.component').then(
            (m) => m.HrmCalendarPageComponent,
          ),
      },
      {
        path: 'hrm/announcements',
        canActivate: [permissionGuard('hrm.employees.manage')],
        loadComponent: () =>
          import('./page/hrm/announcements/hrm-announcements-page.component').then(
            (m) => m.HrmAnnouncementsPageComponent,
          ),
      },
      {
        path: 'hrm/welfare-compliance',
        canActivate: [permissionGuard('hrm.employees.manage')],
        loadComponent: () =>
          import('./page/hrm/welfare-compliance/hrm-welfare-compliance-page.component').then(
            (m) => m.HrmWelfareCompliancePageComponent,
          ),
      },
      // Zone C: CRM & Sales (9 primary routes + detail pages + sales/* redirects)
      { path: 'crm', redirectTo: 'crm/dashboard', pathMatch: 'full' },
      { path: 'crm/dashboard', canActivate: [permissionGuard('sales.manage')], loadComponent: () => import('./page/crm/dashboard/crm-dashboard-page.component').then((m) => m.CrmDashboardPageComponent) },
      { path: 'crm/leads', canActivate: [permissionGuard('sales.manage')], loadComponent: () => import('./page/crm/leads/crm-leads-page.component').then((m) => m.CrmLeadsPageComponent) },
      { path: 'crm/customers', canActivate: [permissionGuard('sales.manage')], loadComponent: () => import('./page/crm/customers/crm-customers-page.component').then((m) => m.CrmCustomersPageComponent) },
      { path: 'crm/customers/:id', canActivate: [permissionGuard('sales.manage')], loadComponent: () => import('./page/crm/customers/crm-customer-detail-page.component').then((m) => m.CrmCustomerDetailPageComponent) },
      { path: 'crm/contacts', canActivate: [permissionGuard('sales.manage')], loadComponent: () => import('./page/crm/contacts/crm-contacts-page.component').then((m) => m.CrmContactsPageComponent) },
      { path: 'crm/activities', canActivate: [permissionGuard('sales.manage')], loadComponent: () => import('./page/crm/activities/crm-activities-page.component').then((m) => m.CrmActivitiesPageComponent) },
      { path: 'crm/pipeline', canActivate: [permissionGuard('sales.manage')], loadComponent: () => import('./page/sales/pipeline/sales-pipeline-page.component').then((m) => m.SalesPipelinePageComponent) },
      { path: 'crm/pipeline/:id', canActivate: [permissionGuard('sales.manage')], loadComponent: () => import('./page/crm/pipeline/crm-deal-detail-page.component').then((m) => m.CrmDealDetailPageComponent) },
      { path: 'crm/quotations', canActivate: [permissionGuard('sales.manage')], loadComponent: () => import('./page/sales/quotations/sales-quotations-page.component').then((m) => m.SalesQuotationsPageComponent) },
      { path: 'crm/quotations/:id', canActivate: [permissionGuard('sales.manage')], loadComponent: () => import('./page/crm/quotations/crm-quotation-detail-page.component').then((m) => m.CrmQuotationDetailPageComponent) },
      { path: 'crm/orders', canActivate: [permissionGuard('sales.manage')], loadComponent: () => import('./page/sales/orders/sales-orders-page.component').then((m) => m.SalesOrdersPageComponent) },
      { path: 'crm/targets', canActivate: [permissionGuard('sales.manage')], loadComponent: () => import('./page/sales/targets/sales-targets-page.component').then((m) => m.SalesTargetsPageComponent) },
      { path: 'crm/expenses', canActivate: [permissionGuard('sales.manage')], loadComponent: () => import('./page/crm/expenses/crm-expenses-page.component').then((m) => m.CrmExpensesPageComponent) },
      { path: 'sales/pipeline', redirectTo: 'crm/pipeline', pathMatch: 'full' },
      { path: 'sales/quotations', redirectTo: 'crm/quotations', pathMatch: 'full' },
      { path: 'sales/orders', redirectTo: 'crm/orders', pathMatch: 'full' },
      { path: 'sales/targets', redirectTo: 'crm/targets', pathMatch: 'full' },

      { path: 'procurement/vendors', canActivate: [permissionGuard('procurement.manage')], loadComponent: () => import('./page/procurement/vendors/procurement-vendors-page.component').then((m) => m.ProcurementVendorsPageComponent) },
      { path: 'procurement/rfq', canActivate: [permissionGuard('procurement.manage')], loadComponent: () => import('./page/procurement/rfq/procurement-rfq-page.component').then((m) => m.ProcurementRfqPageComponent) },
      { path: 'procurement/orders', canActivate: [permissionGuard('procurement.manage')], loadComponent: () => import('./page/procurement/orders/procurement-orders-page.component').then((m) => m.ProcurementOrdersPageComponent) },

      { path: 'inventory/sku', canActivate: [permissionGuard('inventory.manage')], loadComponent: () => import('./page/inventory/sku/inventory-sku-page.component').then((m) => m.InventorySkuPageComponent) },
      { path: 'inventory/movements', canActivate: [permissionGuard('inventory.manage')], loadComponent: () => import('./page/inventory/movements/inventory-movements-page.component').then((m) => m.InventoryMovementsPageComponent) },
      { path: 'inventory/counts', canActivate: [permissionGuard('inventory.manage')], loadComponent: () => import('./page/inventory/counts/inventory-counts-page.component').then((m) => m.InventoryCountsPageComponent) },

      { path: 'accounting/gl', canActivate: [permissionGuard('accounting.manage')], loadComponent: () => import('./page/accounting/gl/accounting-gl-page.component').then((m) => m.AccountingGlPageComponent) },
      { path: 'accounting/ar-ap', canActivate: [permissionGuard('accounting.manage')], loadComponent: () => import('./page/accounting/ar-ap/accounting-ar-ap-page.component').then((m) => m.AccountingArApPageComponent) },
      { path: 'accounting/tax-assets', canActivate: [permissionGuard('accounting.manage')], loadComponent: () => import('./page/accounting/tax-assets/accounting-tax-assets-page.component').then((m) => m.AccountingTaxAssetsPageComponent) },
      { path: 'accounting/budgets', canActivate: [permissionGuard('accounting.manage')], loadComponent: () => import('./page/accounting/budgets/accounting-budgets-page.component').then((m) => m.AccountingBudgetsPageComponent) },

      // Zone C: Industry, Support, Growth, POS & Executive (Slices 4-6 — 20/20 Pages)
      { path: 'service/tickets', canActivate: [permissionGuard('service.manage')], loadComponent: () => import('./page/service/tickets/service-tickets-page.component').then((m) => m.ServiceTicketsPageComponent) },
      { path: 'service/rma-warranty', canActivate: [permissionGuard('service.manage')], loadComponent: () => import('./page/service/rma-warranty/service-rma-warranty-page.component').then((m) => m.ServiceRmaWarrantyPageComponent) },
      { path: 'service/dispatch', canActivate: [permissionGuard('service.manage')], loadComponent: () => import('./page/service/dispatch/service-dispatch-page.component').then((m) => m.ServiceDispatchPageComponent) },

      { path: 'production/bom', canActivate: [permissionGuard('production.manage')], loadComponent: () => import('./page/production/bom/production-bom-page.component').then((m) => m.ProductionBomPageComponent) },
      { path: 'production/mrp-schedule', canActivate: [permissionGuard('production.manage')], loadComponent: () => import('./page/production/mrp-schedule/production-mrp-schedule-page.component').then((m) => m.ProductionMrpSchedulePageComponent) },
      { path: 'production/work-orders', canActivate: [permissionGuard('production.manage')], loadComponent: () => import('./page/production/work-orders/production-work-orders-page.component').then((m) => m.ProductionWorkOrdersPageComponent) },

      { path: 'quality/qc-gates', canActivate: [permissionGuard('quality.manage')], loadComponent: () => import('./page/quality/qc-gates/quality-qc-gates-page.component').then((m) => m.QualityQcGatesPageComponent) },
      { path: 'quality/ehs', canActivate: [permissionGuard('quality.manage')], loadComponent: () => import('./page/quality/ehs/quality-ehs-page.component').then((m) => m.QualityEhsPageComponent) },

      { path: 'legal/contracts', canActivate: [permissionGuard('legal.manage')], loadComponent: () => import('./page/legal/contracts/legal-contracts-page.component').then((m) => m.LegalContractsPageComponent) },
      { path: 'legal/compliance', canActivate: [permissionGuard('legal.manage')], loadComponent: () => import('./page/legal/compliance/legal-compliance-page.component').then((m) => m.LegalCompliancePageComponent) },

      { path: 'facility/bookings', canActivate: [permissionGuard('facility.manage')], loadComponent: () => import('./page/facility/bookings/facility-bookings-page.component').then((m) => m.FacilityBookingsPageComponent) },
      { path: 'facility/maintenance', canActivate: [permissionGuard('facility.manage')], loadComponent: () => import('./page/facility/maintenance/facility-maintenance-page.component').then((m) => m.FacilityMaintenancePageComponent) },

      { path: 'marketing/campaigns', canActivate: [permissionGuard('marketing.manage')], loadComponent: () => import('./page/marketing/campaigns/marketing-campaigns-page.component').then((m) => m.MarketingCampaignsPageComponent) },
      { path: 'marketing/pricing', canActivate: [permissionGuard('marketing.manage')], loadComponent: () => import('./page/marketing/pricing/marketing-pricing-page.component').then((m) => m.MarketingPricingPageComponent) },

      { path: 'creative/board', canActivate: [permissionGuard('creative.manage')], loadComponent: () => import('./page/creative/board/creative-board-page.component').then((m) => m.CreativeBoardPageComponent) },
      { path: 'creative/dam', canActivate: [permissionGuard('creative.manage')], loadComponent: () => import('./page/creative/dam/creative-dam-page.component').then((m) => m.CreativeDamPageComponent) },

      { path: 'pmo/projects', canActivate: [permissionGuard('pmo.manage')], loadComponent: () => import('./page/pmo/projects/pmo-projects-page.component').then((m) => m.PmoProjectsPageComponent) },
      { path: 'pmo/resources', canActivate: [permissionGuard('pmo.manage')], loadComponent: () => import('./page/pmo/resources/pmo-resources-page.component').then((m) => m.PmoResourcesPageComponent) },

      { path: 'pos/terminal', canActivate: [permissionGuard('pos.manage')], loadComponent: () => import('./page/pos/terminal/pos-terminal-page.component').then((m) => m.PosTerminalPageComponent) },
      { path: 'executive/bi-dashboard', canActivate: [permissionGuard('executive.view')], loadComponent: () => import('./page/executive/bi-dashboard/executive-bi-dashboard-page.component').then((m) => m.ExecutiveBiDashboardPageComponent) },

      // Zone C: IT & Security (3/3 Pages)
      {
        path: 'it/security',
        canActivate: [permissionGuard('it.rbac.manage')],
        loadComponent: () =>
          import('./page/it/security/it-security-page.component').then(
            (m) => m.ItSecurityPageComponent,
          ),
      },
      {
        path: 'it/assets-helpdesk',
        canActivate: [tenantPortalGuard],
        loadComponent: () =>
          import('./page/it/assets-helpdesk/it-assets-helpdesk-page.component').then(
            (m) => m.ItAssetsHelpdeskPageComponent,
          ),
      },
      {
        path: 'it/workflows-reports',
        canActivate: [permissionGuard('it.rbac.manage')],
        loadComponent: () =>
          import('./page/it/workflows-reports/it-workflows-reports-page.component').then(
            (m) => m.ItWorkflowsReportsPageComponent,
          ),
      },
      // Zone C: Internal Audit (2/2 Pages)
      {
        path: 'audit/logs',
        canActivate: [permissionGuard('audit.logs.read')],
        loadComponent: () =>
          import('./page/audit/logs/audit-logs-page.component').then(
            (m) => m.AuditLogsPageComponent,
          ),
      },
      {
        path: 'audit/monitoring',
        canActivate: [permissionGuard('audit.logs.read')],
        loadComponent: () =>
          import('./page/audit/monitoring/audit-monitoring-page.component').then(
            (m) => m.AuditMonitoringPageComponent,
          ),
      },
      // Zone C: Platform SaaS
      {
        path: 'platform/tenants',
        canActivate: [permissionGuard('platform.tenants.manage')],
        loadComponent: () =>
          import('./page/platform/tenants/tenants-page.component').then(
            (m) => m.TenantsPageComponent,
          ),
      },
      {
        path: 'platform/billing-api',
        canActivate: [permissionGuard('platform.billing.manage')],
        loadComponent: () =>
          import('./page/platform/billing-api/platform-billing-api-page.component').then(
            (m) => m.PlatformBillingApiPageComponent,
          ),
      },
    ],
  },
  {
    path: '**',
    redirectTo: 'auth/login',
  },
];
