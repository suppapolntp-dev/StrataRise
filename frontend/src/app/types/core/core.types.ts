export interface CoreDashboardDto {
  displayName: string;
  positionTitle: string;
  departmentName: string;
  annualLeaveRemaining: number;
  sickLeaveRemaining: number;
  pendingApprovalsCount: number;
  unreadVaultCount: number;
  welfareMedicalRemaining: number;
  welfareMedicalLimit: number;
  todayAttendance: AttendanceItemDto | null;
  pendingApprovalsPreview: ApprovalInboxItemDto[];
  quickGoals: GoalItemDto[];
  weeklyAttendanceBars: number[];
  pendingTrendBars: number[];
}

export interface AttendanceItemDto {
  id: string;
  workDate: string;
  clockInAt: string | null;
  clockOutAt: string | null;
  shiftCode: string;
  workMode: string;
  status: string;
  lateMinutes: number;
  overtimeMinutes: number;
  note: string | null;
}

export interface ShiftSwapDto {
  id: string;
  requesterUserId: string;
  requesterName: string;
  targetUserId: string | null;
  targetName: string | null;
  workDate: string;
  currentShiftCode: string;
  requestedShiftCode: string;
  reason: string;
  status: string;
  createdAt: string;
}

export interface LeaveBalanceDto {
  annualRemaining: number;
  sickRemaining: number;
  personalRemaining: number;
  pendingDays: number;
}

export interface LeaveRequestDto {
  id: string;
  userId: string;
  employeeName: string;
  departmentName: string;
  leaveType: string;
  startDate: string;
  endDate: string;
  daysCount: number;
  reason: string;
  status: string;
  reviewComment: string | null;
  createdAt: string;
  reviewedAt: string | null;
}

export interface LeavesOverviewDto {
  balance: LeaveBalanceDto;
  items: LeaveRequestDto[];
}

export interface ApprovalInboxItemDto {
  id: string;
  itemType: 'LEAVE' | 'EXPENSE' | 'REQUEST' | 'PERSONAL_CHANGE' | string;
  referenceCode: string;
  title: string;
  requesterName: string;
  departmentName: string;
  submittedAt: string;
  amount: number | null;
  daysCount: number | null;
  status: string;
  detailText: string;
}

export interface MyRequestSummaryDto {
  pendingCount: number;
  approvedCount: number;
  rejectedCount: number;
  cancelledCount: number;
  totalCount: number;
}

export interface MyRequestItemDto {
  id: string;
  itemType: 'LEAVE' | 'OVERTIME' | 'EXPENSE' | 'REQUEST' | 'PERSONAL_CHANGE' | string;
  referenceCode: string;
  title: string;
  submittedAt: string;
  amount: number | null;
  daysCount: number | null;
  status: string;
  detailText: string;
  reviewComment: string | null;
  canCancel: boolean;
}

export interface MyRequestsOverviewDto {
  summary: MyRequestSummaryDto;
  items: MyRequestItemDto[];
}

export interface DelegationDto {
  id: string;
  delegatorUserId: string;
  delegatorName: string;
  delegateUserId: string;
  delegateName: string;
  startDate: string;
  endDate: string;
  moduleScope: string;
  reason: string;
  isActive: boolean;
}

export interface ServiceRequestDto {
  id: string;
  requestNumber: string;
  requesterUserId: string;
  requesterName: string;
  category: string;
  title: string;
  description: string;
  priority: string;
  status: string;
  neededDate: string | null;
  reviewComment: string | null;
  createdAt: string;
}

export interface ServiceResourceItemDto {
  id: string;
  category: string;
  code: string;
  name: string;
  description: string;
  quantityTotal: number;
  isActive: boolean;
}

export interface ExpenseClaimDto {
  id: string;
  claimNumber: string;
  userId: string;
  employeeName: string;
  category: string;
  title: string;
  expenseDate: string;
  amount: number;
  currencyCode: string;
  receiptFileName: string | null;
  receiptSizeBytes: number | null;
  note: string | null;
  status: string;
  reviewComment: string | null;
  createdAt: string;
  partnerId?: string | null;
  partnerName?: string | null;
  dealId?: string | null;
  dealCode?: string | null;
  dealTitle?: string | null;
  venue?: string | null;
  attendees?: string | null;
}

export interface ExpensesOverviewDto {
  medicalLimit: number;
  medicalUsed: number;
  medicalRemaining: number;
  pendingTotal: number;
  approvedTotal: number;
  items: ExpenseClaimDto[];
}

export interface VaultDocumentDto {
  id: string;
  docCode: string;
  title: string;
  category: string;
  version: string;
  contentSummary: string;
  fileName: string;
  requiresAck: boolean;
  publishedAt: string;
  publishedByName: string;
  isAcknowledged: boolean;
  acknowledgedAt: string | null;
  acknowledgedIp: string | null;
}

export interface DirectoryEmployeeDto {
  id: string;
  userId: string | null;
  managerProfileId: string | null;
  employeeCode: string;
  fullNameTh: string;
  fullNameEn: string;
  email: string;
  phone: string;
  departmentName: string;
  positionTitle: string;
  workLocation: string;
  joinedDate: string;
  employmentStatus: string;
}

export interface MyTeamDto {
  self: DirectoryEmployeeDto | null;
  directManager: DirectoryEmployeeDto | null;
  departmentHead: DirectoryEmployeeDto | null;
  teammates: DirectoryEmployeeDto[];
  directReports: DirectoryEmployeeDto[];
}

export interface ColleagueOptionDto {
  userId: string;
  displayName: string;
  departmentName: string;
  positionTitle: string;
}

export interface GoalItemDto {
  id: string;
  ownerUserId: string;
  ownerName: string;
  cycleCode: string;
  level: string;
  title: string;
  metricUnit: string;
  targetValue: number;
  currentValue: number;
  progressPercent: number;
  status: string;
  lastCheckInNote: string | null;
  lastCheckInAt: string | null;
}

export interface KnowledgeArticleDto {
  id: string;
  slug: string;
  category: string;
  title: string;
  summary: string;
  bodyMarkdown: string;
  updatedByName: string;
  version: number;
  updatedAt: string;
}

export interface PersonalChangeRequestDto {
  id: string;
  fieldName: string;
  oldValue: string;
  newValue: string;
  reason: string;
  status: string;
  reviewComment: string | null;
  createdAt: string;
}

export interface UserSettingsDto {
  displayName: string;
  email: string;
  theme: 'light' | 'dark' | string;
  language: 'th' | 'en' | string;
  emailNotifications: boolean;
  pushNotifications: boolean;
  approvalAlerts: boolean;
  weeklyDigest: boolean;
  phone: string | null;
  emergencyContactName: string | null;
  emergencyContactPhone: string | null;
  addressText: string | null;
  changeRequests: PersonalChangeRequestDto[];
}

export interface HelpGuideItemDto {
  id: string;
  moduleKey: string;
  itemType: 'GUIDE' | 'FAQ' | 'CHANGELOG' | string;
  titleTh: string;
  titleEn: string;
  bodyTh: string;
  bodyEn: string;
  versionTag: string | null;
  displayOrder: number;
}

export interface OvertimeRequestDto {
  id: string;
  requestNumber: string;
  userId: string;
  employeeName: string;
  workDate: string;
  startTime: string;
  endTime: string;
  hours: number;
  reason: string;
  status: string;
  reviewComment: string | null;
  createdAt: string;
}

export interface EmployeePayslipDto {
  id: string;
  periodCode: string;
  payDate: string;
  baseSalary: number;
  overtimePay: number;
  allowancePay: number;
  grossIncome: number;
  taxDeduction: number;
  socialSecurityDeduction: number;
  providentFundDeduction: number;
  totalDeductions: number;
  netPay: number;
  isLocked: boolean;
}

export interface CoreCalendarEventDto {
  id: string;
  eventCode: string | null;
  title: string;
  eventType: string;
  scope: string;
  visibility: string;
  ownerUserId: string | null;
  ownerName: string;
  departmentName: string;
  startDate: string;
  endDate: string;
  isAllDay: boolean;
  notes: string;
}

export type WorkTaskType = 'ASSIGNED' | 'REVIEW_REQUEST';
export type WorkTaskPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
export type WorkTaskStatus = 'OPEN' | 'IN_PROGRESS' | 'SUBMITTED' | 'REVISION_REQUESTED' | 'DONE' | 'CANCELLED';

export interface WorkTaskDto {
  id: string;
  taskCode: string;
  taskType: WorkTaskType | string;
  priority: WorkTaskPriority | string;
  status: WorkTaskStatus | string;
  title: string;
  description: string;
  senderUserId: string;
  senderName: string;
  senderDepartment: string;
  assigneeUserId: string;
  assigneeName: string;
  assigneeDepartment: string;
  dueAt: string | null;
  startedAt: string | null;
  submittedAt: string | null;
  completedAt: string | null;
  submissionNote: string | null;
  reviewComment: string | null;
  revisionCount: number;
  isOverdue: boolean;
  createdAt: string;
  updatedAt: string | null;
}

export interface WorkTaskAssigneeOptionDto {
  userId: string;
  profileId: string;
  employeeCode: string;
  fullNameTh: string;
  fullNameEn: string;
  departmentName: string;
  positionTitle: string;
  isDirectReport: boolean;
}

export interface WorkTaskKpiSummaryDto {
  openInboxCount: number;
  pendingReviewCount: number;
  completedCount: number;
  onTimeCompletedCount: number;
  lateCompletedCount: number;
  totalRevisions: number;
  onTimeRatePercent: number;
  averageRevisions: number;
}
