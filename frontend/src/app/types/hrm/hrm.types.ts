export interface HrmEmployeeDto {
  id: string;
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
  leaveAnnualBalance: number;
  leaveSickBalance: number;
  leavePersonalBalance: number;
  welfareMedicalLimit: number;
  welfareMedicalUsed: number;
}

export interface HrmPositionDto {
  id: string;
  departmentName: string;
  positionCode: string;
  titleTh: string;
  titleEn: string;
  gradeLevel: string;
  budgetedHeadcount: number;
  filledHeadcount: number;
  salaryMin: number;
  salaryMax: number;
  isActive: boolean;
}

export interface HrmContingentWorkerDto {
  id: string;
  workerCode: string;
  fullName: string;
  agencyName: string;
  contractType: string;
  departmentName: string;
  dailyRate: number;
  startDate: string;
  endDate: string | null;
  status: string;
}

export interface HrmShiftAssignmentDto {
  id: string;
  employeeProfileId: string | null;
  employeeName: string;
  departmentName: string;
  workDate: string;
  shiftCode: string;
  shiftName: string;
  startTime: string;
  endTime: string;
  status: string;
}

export interface HrmAttendanceExceptionDto {
  id: string;
  workDate: string;
  employeeName: string;
  departmentName: string;
  workMode: string;
  status: string;
  totalHours: number | null;
  note: string | null;
}

export interface HrmOvertimeSummaryDto {
  id: string;
  referenceCode: string;
  employeeName: string;
  workDate: string;
  startTime: string;
  endTime: string;
  hours: number;
  reason: string;
  status: string;
}

export interface HrmPayrollRunDto {
  id: string;
  periodCode: string;
  payDate: string;
  employeeCount: number;
  grossTotal: number;
  socialSecurityTotal: number;
  taxPnd1Total: number;
  pvdTotal: number;
  loanDeductionTotal: number;
  netTotal: number;
  status: string;
}

export interface HrmEmployeeLoanDto {
  id: string;
  employeeProfileId: string | null;
  employeeName: string;
  loanCode: string;
  loanType: string;
  principalAmount: number;
  remainingBalance: number;
  monthlyInstallment: number;
  status: string;
}

export interface HrmJobOpeningDto {
  id: string;
  openingCode: string;
  title: string;
  departmentName: string;
  headcount: number;
  status: string;
  candidateCount: number;
}

export interface HrmCandidateDto {
  id: string;
  jobOpeningId: string;
  openingTitle: string;
  fullName: string;
  email: string;
  stage: string;
  score: number;
  notes: string;
}

export interface HrmOnboardingTaskDto {
  id: string;
  employeeName: string;
  flowType: string;
  taskTitle: string;
  ownerRole: string;
  dueDate: string;
  isCompleted: boolean;
}

export interface HrmTrainingCourseDto {
  id: string;
  courseCode: string;
  title: string;
  category: string;
  hours: number;
  enrolledCount: number;
  completionRate: number;
  status: string;
}

export interface HrmEngagementSurveyDto {
  id: string;
  surveyCode: string;
  title: string;
  periodCode: string;
  responseCount: number;
  averageScore: number;
  status: string;
}

export interface HrmGoalSummaryDto {
  id: string;
  cycleCode: string;
  level: string;
  title: string;
  ownerName: string;
  metricUnit: string;
  targetValue: number;
  currentValue: number;
  progressPercent: number;
  status: string;
}

export interface HrmComplianceRecordDto {
  id: string;
  recordType: string;
  referenceCode: string;
  title: string;
  subjectName: string;
  severity: string;
  status: string;
  effectiveDate: string;
  notes: string;
}

export interface HrmBenefitItemDto {
  id: string;
  benefitCode: string;
  title: string;
  category: string;
  amountText: string;
  eligibilityText: string;
  description: string;
  isActive: boolean;
}

export interface HrmKpiCycleDto {
  id: string;
  cycleCode: string;
  title: string;
  description: string;
  startDate: string;
  endDate: string;
  status: string;
  evaluationMode: string;
  targetDepartment: string;
  isWindowOpen: boolean;
  criteriaCount: number;
  totalWeightPercent: number;
}

export interface HrmKpiCriterionDto {
  id: string;
  cycleId: string;
  title: string;
  description: string;
  weightPercent: number;
  maxScore: number;
  sortOrder: number;
}

export interface HrmKpiSubmissionDto {
  id: string;
  cycleId: string;
  criterionId: string;
  criterionTitle: string;
  evaluatorUserId: string | null;
  evaluatorName: string;
  evaluateeEmployeeId: string | null;
  evaluateeName: string;
  relationType: string;
  score: number;
  maxScore: number;
  comment: string;
  submittedAt: string;
}

export interface HrmKpiScoreboardRowDto {
  employeeId: string;
  employeeCode: string;
  fullNameTh: string;
  departmentName: string;
  positionTitle: string;
  attendanceDays: number;
  attendanceOnTimeDays: number;
  attendanceLateDays: number;
  attendanceAbsentDays: number;
  attendanceScore: number;
  workCompletedCount: number;
  workOnTimeCount: number;
  workLateCount: number;
  workRevisionTotal: number;
  workTaskScore: number;
  voteCount: number;
  votingScore: number;
  totalScore: number;
  grade: string;
}

export interface HrmKpiScoreboardDto {
  cycleId: string;
  cycleCode: string;
  cycleTitle: string;
  voteWeightPercent: number;
  attendanceWeightPercent: number;
  workWeightPercent: number;
  rows: HrmKpiScoreboardRowDto[];
}

export interface HrmCalendarEventDto {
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

export interface HrmEmployeePayslipDto {
  id: string;
  userId: string;
  employeeCode: string;
  fullNameTh: string;
  departmentName: string;
  positionTitle: string;
  periodCode: string;
  payDate: string;
  baseSalary: number;
  overtimePay: number;
  allowancePay: number;
  grossIncome: number;
  taxDeduction: number;
  socialSecurityDeduction: number;
  providentFundDeduction: number;
  lateMinutes: number;
  absentDays: number;
  lwpDays: number;
  attendanceDeduction: number;
  totalDeductions: number;
  netPay: number;
  isLocked: boolean;
}

export interface HrmEmployeeTaxProfileDto {
  id: string | null;
  employeeProfileId: string;
  employeeCode: string;
  fullNameTh: string;
  taxYear: number;
  hasSpouseAllowance: boolean;
  childCount: number;
  lifeInsurance: number;
  rmfSsfAmount: number;
  homeLoanInterest: number;
  totalAnnualExtraAllowance: number;
}

export interface HrmJobOfferDto {
  id: string;
  candidateId: string;
  candidateName: string;
  jobOpeningId: string;
  jobTitle: string;
  offeredSalary: number;
  startDate: string;
  expiresAt: string;
  termsNote: string;
  status: string;
  signedByName: string | null;
  signedAt: string | null;
  signedIp: string | null;
}

export interface CreateHrmJobOfferResponseDto {
  offer: HrmJobOfferDto;
  publicToken: string;
  publicOfferPath: string;
}
