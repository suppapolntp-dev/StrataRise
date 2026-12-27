export type WorkspaceIcon =
  | 'home'
  | 'inbox'
  | 'clock'
  | 'calendar'
  | 'receipt'
  | 'layers'
  | 'users'
  | 'tenants';

export interface WorkspaceNavItem {
  id: string;
  route: string;
  labelTh: string;
  labelEn: string;
  icon: WorkspaceIcon;
  requiredPermission?: string;
}

export interface WorkspaceDefinition {
  id: string;
  labelTh: string;
  labelEn: string;
  baseRoute: string;
  zone: 'core' | 'it' | 'audit' | 'platform';
  requiredPermission?: string;
  items: WorkspaceNavItem[];
}

export const WORKSPACE_DEFINITIONS: WorkspaceDefinition[] = [
  {
    id: 'core',
    labelTh: 'หน้าหลักพนักงาน',
    labelEn: 'Core Portal',
    baseRoute: '/core',
    zone: 'core',
    // Core employee portal navigation items (settings & help live in Profile Menu; leaves redirects to attendance?tab=leaves)
    items: [
      // Daily & requests
      { id: 'core-dashboard', route: '/core/dashboard', labelTh: 'หน้าหลัก', labelEn: 'Dashboard', icon: 'home' },
      { id: 'core-attendance', route: '/core/attendance', labelTh: 'เวลาและวันลา', labelEn: 'Time & Leave', icon: 'clock' },
      { id: 'core-calendar', route: '/core/calendar', labelTh: 'ปฏิทินบริษัท', labelEn: 'Calendar', icon: 'calendar' },
      { id: 'core-approvals', route: '/core/approvals', labelTh: 'คำขอของฉัน', labelEn: 'My Requests', icon: 'inbox' },
      { id: 'core-requests', route: '/core/requests', labelTh: 'คำร้อง', labelEn: 'Requests', icon: 'inbox' },
      // Pay, benefits & documents
      { id: 'core-expenses', route: '/core/expenses', labelTh: 'เบิกจ่าย & สวัสดิการ', labelEn: 'Expenses & Benefits', icon: 'receipt' },
      { id: 'core-vault', route: '/core/vault', labelTh: 'เอกสาร & สลิปเงินเดือน', labelEn: 'Documents & Payslips', icon: 'receipt' },
      // Performance, team & knowledge
      { id: 'core-goals', route: '/core/goals', labelTh: 'ได้รับงาน & ฝากตรวจ', labelEn: 'Work Inbox', icon: 'inbox' },
      { id: 'core-kpi-vote', route: '/core/kpi-vote', labelTh: 'โหวตประเมิน KPI', labelEn: 'KPI Vote', icon: 'clock' },
      { id: 'core-interns', route: '/core/interns', labelTh: 'ประเมินฝึกงาน & ทดลองงาน', labelEn: 'Intern & Probation Eval', icon: 'users', requiredPermission: 'core.interns.evaluate' },
      { id: 'core-directory', route: '/core/directory', labelTh: 'ทำเนียบพนักงาน', labelEn: 'Directory', icon: 'users' },
      { id: 'core-knowledge', route: '/core/knowledge', labelTh: 'คู่มือ & ประกาศ', labelEn: 'Knowledge & Wiki', icon: 'layers' },
    ],
  },
  {
    id: 'hrm',
    labelTh: 'ฝ่ายบุคคล (HRM)',
    labelEn: 'Human Resources',
    baseRoute: '/hrm',
    zone: 'it',
    requiredPermission: 'hrm.employees.manage',
    items: [
      {
        id: 'hrm-employees',
        route: '/hrm/employees',
        labelTh: 'พนักงาน & กำลังคน',
        labelEn: 'Employees & Org',
        icon: 'users',
        requiredPermission: 'hrm.employees.manage',
      },
      {
        id: 'hrm-internships',
        route: '/hrm/internships',
        labelTh: 'นักศึกษาฝึกงาน & ใบรับรอง',
        labelEn: 'Internships & Certs',
        icon: 'users',
        requiredPermission: 'hrm.internships.manage',
      },
      {
        id: 'hrm-attendance',
        route: '/hrm/attendance',
        labelTh: 'เวลา & ตารางกะ',
        labelEn: 'Time & Roster',
        icon: 'clock',
        requiredPermission: 'hrm.attendance.manage',
      },
      {
        id: 'hrm-payroll',
        route: '/hrm/payroll',
        labelTh: 'เงินเดือน & PVD',
        labelEn: 'Payroll & PVD',
        icon: 'receipt',
        requiredPermission: 'hrm.payroll.run',
      },
      {
        id: 'hrm-recruitment',
        route: '/hrm/recruitment',
        labelTh: 'สรรหา & รับเข้า',
        labelEn: 'Recruitment ATS',
        icon: 'inbox',
        requiredPermission: 'hrm.employees.manage',
      },
      {
        id: 'hrm-talent',
        route: '/hrm/talent',
        labelTh: 'ประเมิน & อบรม',
        labelEn: 'Talent & LMS',
        icon: 'layers',
        requiredPermission: 'hrm.employees.manage',
      },
      {
        id: 'hrm-kpi',
        route: '/hrm/kpi',
        labelTh: 'เกณฑ์ & ประเมิน KPI',
        labelEn: 'KPI Criteria & Score',
        icon: 'clock',
        requiredPermission: 'hrm.employees.manage',
      },
      {
        id: 'hrm-calendar',
        route: '/hrm/calendar',
        labelTh: 'ปฏิทิน & วันหยุด',
        labelEn: 'Company Calendar',
        icon: 'calendar',
        requiredPermission: 'hrm.attendance.manage',
      },
      {
        id: 'hrm-announcements',
        route: '/hrm/announcements',
        labelTh: 'ประกาศบริษัท',
        labelEn: 'Announcements',
        icon: 'inbox',
        requiredPermission: 'hrm.employees.manage',
      },
      {
        id: 'hrm-welfare',
        route: '/hrm/welfare-compliance',
        labelTh: 'สวัสดิการ & กฎหมาย',
        labelEn: 'Welfare & Law',
        icon: 'home',
        requiredPermission: 'hrm.employees.manage',
      },
      {
        id: 'hrm-approvals',
        route: '/hrm/approvals',
        labelTh: 'อนุมัติคำขอพนักงาน',
        labelEn: 'Approval Inbox',
        icon: 'inbox',
        requiredPermission: 'core.approvals.manage',
      },
    ],
  },
  {
    id: 'sales',
    labelTh: 'ฝ่ายขาย & CRM',
    labelEn: 'Sales & CRM',
    baseRoute: '/crm',
    zone: 'it',
    requiredPermission: 'sales.manage',
    items: [
      { id: 'crm-dashboard', route: '/crm/dashboard', labelTh: 'ภาพรวม CRM', labelEn: 'CRM Overview', icon: 'home', requiredPermission: 'sales.manage' },
      { id: 'crm-leads', route: '/crm/leads', labelTh: 'ผู้มุ่งหวัง (Leads)', labelEn: 'Leads Inbox', icon: 'inbox', requiredPermission: 'sales.manage' },
      { id: 'crm-customers', route: '/crm/customers', labelTh: 'ลูกค้า B2B', labelEn: 'Customers', icon: 'users', requiredPermission: 'sales.manage' },
      { id: 'crm-contacts', route: '/crm/contacts', labelTh: 'ผู้ติดต่อ', labelEn: 'Contacts', icon: 'users', requiredPermission: 'sales.manage' },
      { id: 'crm-activities', route: '/crm/activities', labelTh: 'กิจกรรม & นัดหมาย', labelEn: 'Activities', icon: 'calendar', requiredPermission: 'sales.manage' },
      { id: 'sales-pipeline', route: '/crm/pipeline', labelTh: 'ดีล & ไปป์ไลน์', labelEn: 'Deal Pipeline', icon: 'layers', requiredPermission: 'sales.manage' },
      { id: 'sales-quotations', route: '/crm/quotations', labelTh: 'ใบเสนอราคา', labelEn: 'Quotations', icon: 'receipt', requiredPermission: 'sales.manage' },
      { id: 'sales-orders', route: '/crm/orders', labelTh: 'ใบสั่งขาย & บิล', labelEn: 'Orders & Billing', icon: 'inbox', requiredPermission: 'sales.manage' },
      { id: 'sales-targets', route: '/crm/targets', labelTh: 'เป้ายอดขาย', labelEn: 'Sales Targets', icon: 'clock', requiredPermission: 'sales.manage' },
      { id: 'crm-expenses', route: '/crm/expenses', labelTh: 'เบิกค่ารับรองลูกค้า', labelEn: 'Client Expenses', icon: 'receipt', requiredPermission: 'sales.manage' },
    ],
  },
  {
    id: 'procurement',
    labelTh: 'ฝ่ายจัดซื้อ',
    labelEn: 'Procurement',
    baseRoute: '/procurement',
    zone: 'it',
    requiredPermission: 'procurement.manage',
    items: [
      { id: 'proc-vendors', route: '/procurement/vendors', labelTh: 'ทะเบียนคู่ค้า', labelEn: 'Vendors', icon: 'users', requiredPermission: 'procurement.manage' },
      { id: 'proc-rfq', route: '/procurement/rfq', labelTh: 'PR & RFQ', labelEn: 'PR & RFQ', icon: 'inbox', requiredPermission: 'procurement.manage' },
      { id: 'proc-orders', route: '/procurement/orders', labelTh: 'PO & 3-Way Match', labelEn: 'Purchase Orders', icon: 'receipt', requiredPermission: 'procurement.manage' },
    ],
  },
  {
    id: 'inventory',
    labelTh: 'คลังสินค้า (WMS)',
    labelEn: 'Inventory & WMS',
    baseRoute: '/inventory',
    zone: 'it',
    requiredPermission: 'inventory.manage',
    items: [
      { id: 'inv-sku', route: '/inventory/sku', labelTh: 'SKU & คลัง', labelEn: 'SKU Master', icon: 'layers', requiredPermission: 'inventory.manage' },
      { id: 'inv-movements', route: '/inventory/movements', labelTh: 'รับ-เบิก-โอนสต็อก', labelEn: 'Stock Movements', icon: 'clock', requiredPermission: 'inventory.manage' },
      { id: 'inv-counts', route: '/inventory/counts', labelTh: 'ตรวจนับสต็อก', labelEn: 'Cycle Counts', icon: 'inbox', requiredPermission: 'inventory.manage' },
    ],
  },
  {
    id: 'accounting',
    labelTh: 'บัญชี & การเงิน',
    labelEn: 'Accounting & Finance',
    baseRoute: '/accounting',
    zone: 'it',
    requiredPermission: 'accounting.manage',
    items: [
      { id: 'acc-gl', route: '/accounting/gl', labelTh: 'สมุดรายวัน (GL)', labelEn: 'General Ledger', icon: 'layers', requiredPermission: 'accounting.manage' },
      { id: 'acc-ar-ap', route: '/accounting/ar-ap', labelTh: 'AR / AP & เงินสด', labelEn: 'AR / AP', icon: 'receipt', requiredPermission: 'accounting.manage' },
      { id: 'acc-tax', route: '/accounting/tax-assets', labelTh: 'ภาษีไทย & สินทรัพย์', labelEn: 'Tax & Assets', icon: 'inbox', requiredPermission: 'accounting.manage' },
      { id: 'acc-budgets', route: '/accounting/budgets', labelTh: 'งบประมาณ', labelEn: 'Budgets', icon: 'clock', requiredPermission: 'accounting.manage' },
    ],
  },
  {
    id: 'service', labelTh: 'บริการหลังการขาย', labelEn: 'Customer Service', baseRoute: '/service', zone: 'it', requiredPermission: 'service.manage',
    items: [
      { id: 'svc-tickets', route: '/service/tickets', labelTh: 'ตั๋วซัพพอร์ต & SLA', labelEn: 'Support Tickets', icon: 'inbox', requiredPermission: 'service.manage' },
      { id: 'svc-rma', route: '/service/rma-warranty', labelTh: 'เคลมประกัน & RMA', labelEn: 'RMA & Warranty', icon: 'receipt', requiredPermission: 'service.manage' },
      { id: 'svc-dispatch', route: '/service/dispatch', labelTh: 'คิวช่างนอกสถานที่', labelEn: 'Field Dispatch', icon: 'clock', requiredPermission: 'service.manage' },
    ],
  },
  {
    id: 'production', labelTh: 'ฝ่ายผลิต & MRP', labelEn: 'Production & MRP', baseRoute: '/production', zone: 'it', requiredPermission: 'production.manage',
    items: [
      { id: 'prod-bom', route: '/production/bom', labelTh: 'สูตร BOM & PLM', labelEn: 'BOM & Routing', icon: 'layers', requiredPermission: 'production.manage' },
      { id: 'prod-mrp', route: '/production/mrp-schedule', labelTh: 'แผน MRP', labelEn: 'MRP Schedule', icon: 'clock', requiredPermission: 'production.manage' },
      { id: 'prod-wo', route: '/production/work-orders', labelTh: 'ใบสั่งผลิต (WO)', labelEn: 'Work Orders', icon: 'inbox', requiredPermission: 'production.manage' },
    ],
  },
  {
    id: 'quality', labelTh: 'คุณภาพ & EHS', labelEn: 'Quality & EHS', baseRoute: '/quality', zone: 'it', requiredPermission: 'quality.manage',
    items: [
      { id: 'qc-gates', route: '/quality/qc-gates', labelTh: '4-Gate QC & CAPA', labelEn: 'QC Gates', icon: 'layers', requiredPermission: 'quality.manage' },
      { id: 'qc-ehs', route: '/quality/ehs', labelTh: 'ความปลอดภัย (EHS)', labelEn: 'EHS Safety', icon: 'inbox', requiredPermission: 'quality.manage' },
    ],
  },
  {
    id: 'legal', labelTh: 'กฎหมาย & PDPA', labelEn: 'Legal & PDPA', baseRoute: '/legal', zone: 'it', requiredPermission: 'legal.manage',
    items: [
      { id: 'leg-contracts', route: '/legal/contracts', labelTh: 'คลังสัญญา', labelEn: 'Contracts', icon: 'receipt', requiredPermission: 'legal.manage' },
      { id: 'leg-compliance', route: '/legal/compliance', labelTh: 'ใบอนุญาต & PDPA', labelEn: 'Permits & PDPA', icon: 'layers', requiredPermission: 'legal.manage' },
    ],
  },
  {
    id: 'facility', labelTh: 'อาคาร & ยานพาหนะ', labelEn: 'Facility & Fleet', baseRoute: '/facility', zone: 'it', requiredPermission: 'facility.manage',
    items: [
      { id: 'fac-bookings', route: '/facility/bookings', labelTh: 'จองห้อง & รถ', labelEn: 'Bookings', icon: 'clock', requiredPermission: 'facility.manage' },
      { id: 'fac-cmms', route: '/facility/maintenance', labelTh: 'ซ่อมบำรุง (CMMS)', labelEn: 'Maintenance', icon: 'layers', requiredPermission: 'facility.manage' },
    ],
  },
  {
    id: 'marketing', labelTh: 'การตลาด', labelEn: 'Marketing', baseRoute: '/marketing', zone: 'it', requiredPermission: 'marketing.manage',
    items: [
      { id: 'mkt-camp', route: '/marketing/campaigns', labelTh: 'แคมเปญ & ROI', labelEn: 'Campaigns', icon: 'layers', requiredPermission: 'marketing.manage' },
      { id: 'mkt-price', route: '/marketing/pricing', labelTh: 'โปรโมชัน & ราคา', labelEn: 'Pricing Rules', icon: 'receipt', requiredPermission: 'marketing.manage' },
    ],
  },
  {
    id: 'creative', labelTh: 'คอนเทนต์ & ครีเอทีฟ', labelEn: 'Creative Studio', baseRoute: '/creative', zone: 'it', requiredPermission: 'creative.manage',
    items: [
      { id: 'crt-board', route: '/creative/board', labelTh: 'คิวงานครีเอทีฟ', labelEn: 'Kanban Board', icon: 'layers', requiredPermission: 'creative.manage' },
      { id: 'crt-dam', route: '/creative/dam', labelTh: 'คลังสื่อ DAM', labelEn: 'DAM & Payouts', icon: 'inbox', requiredPermission: 'creative.manage' },
    ],
  },
  {
    id: 'pmo', labelTh: 'บริหารโครงการ (PMO)', labelEn: 'PMO', baseRoute: '/pmo', zone: 'it', requiredPermission: 'pmo.manage',
    items: [
      { id: 'pmo-proj', route: '/pmo/projects', labelTh: 'โครงการ & P&L', labelEn: 'Projects', icon: 'layers', requiredPermission: 'pmo.manage' },
      { id: 'pmo-res', route: '/pmo/resources', labelTh: 'Timesheets & ทีม', labelEn: 'Resources', icon: 'clock', requiredPermission: 'pmo.manage' },
    ],
  },
  {
    id: 'pos', labelTh: 'ขายหน้าร้าน (POS)', labelEn: 'POS Omnichannel', baseRoute: '/pos', zone: 'it', requiredPermission: 'pos.manage',
    items: [
      { id: 'pos-term', route: '/pos/terminal', labelTh: 'หน้าจอคิดเงิน POS', labelEn: 'POS Terminal', icon: 'receipt', requiredPermission: 'pos.manage' },
    ],
  },
  {
    id: 'executive', labelTh: 'ผู้บริหาร (Executive BI)', labelEn: 'Executive BI', baseRoute: '/executive', zone: 'platform', requiredPermission: 'executive.view',
    items: [
      { id: 'exec-bi', route: '/executive/bi-dashboard', labelTh: 'แดชบอร์ดผู้บริหาร', labelEn: 'Command Center', icon: 'home', requiredPermission: 'executive.view' },
    ],
  },
  {
    id: 'it',
    labelTh: 'IT & ความปลอดภัย',
    labelEn: 'IT & Security',
    baseRoute: '/it',
    zone: 'it',
    requiredPermission: 'it.rbac.manage',
    items: [
      {
        id: 'it-security',
        route: '/it/security',
        labelTh: 'RBAC & ตั้งค่าระบบ',
        labelEn: 'RBAC & Config',
        icon: 'layers',
        requiredPermission: 'it.rbac.manage',
      },
      {
        id: 'it-assets-helpdesk',
        route: '/it/assets-helpdesk',
        labelTh: 'ทรัพย์สิน & Helpdesk',
        labelEn: 'Assets & Helpdesk',
        icon: 'inbox',
      },
      {
        id: 'it-workflows-reports',
        route: '/it/workflows-reports',
        labelTh: 'Workflow & รายงาน',
        labelEn: 'Workflows & Reports',
        icon: 'clock',
        requiredPermission: 'it.rbac.manage',
      },
    ],
  },
  {
    id: 'audit',
    labelTh: 'ตรวจสอบภายใน',
    labelEn: 'Internal Audit',
    baseRoute: '/audit',
    zone: 'audit',
    requiredPermission: 'audit.logs.read',
    items: [
      {
        id: 'audit-logs',
        route: '/audit/logs',
        labelTh: 'ประวัติการใช้งาน (Audit)',
        labelEn: 'Audit Logs',
        icon: 'receipt',
        requiredPermission: 'audit.logs.read',
      },
      {
        id: 'audit-monitoring',
        route: '/audit/monitoring',
        labelTh: 'ความเสี่ยง & SoD',
        labelEn: 'Risk & SoD Monitor',
        icon: 'layers',
        requiredPermission: 'audit.logs.read',
      },
    ],
  },
  {
    id: 'platform',
    labelTh: 'จัดการแพลตฟอร์ม SaaS',
    labelEn: 'Platform SaaS',
    baseRoute: '/platform',
    zone: 'platform',
    requiredPermission: 'platform.tenants.manage',
    items: [
      {
        id: 'platform-tenants',
        route: '/platform/tenants',
        labelTh: 'ผู้เช่าและโมดูล',
        labelEn: 'Tenants & Modules',
        icon: 'tenants',
        requiredPermission: 'platform.tenants.manage',
      },
      {
        id: 'platform-billing-api',
        route: '/platform/billing-api',
        labelTh: 'บิลค่าบริการ & API',
        labelEn: 'Billing & API Keys',
        icon: 'receipt',
        requiredPermission: 'platform.billing.manage',
      },
    ],
  },
];
