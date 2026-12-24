import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { APP_CONFIG } from '../core/config/app-config.token';
import {
  CreateHrmJobOfferResponseDto,
  HrmAttendanceExceptionDto,
  HrmCandidateDto,
  HrmBenefitItemDto,
  HrmCalendarEventDto,
  HrmComplianceRecordDto,
  HrmContingentWorkerDto,
  HrmEmployeeDto,
  HrmEmployeeLoanDto,
  HrmEmployeePayslipDto,
  HrmEmployeeTaxProfileDto,
  HrmEngagementSurveyDto,
  HrmGoalSummaryDto,
  HrmJobOfferDto,
  HrmJobOpeningDto,
  HrmKpiCriterionDto,
  HrmKpiCycleDto,
  HrmKpiScoreboardDto,
  HrmKpiSubmissionDto,
  HrmOnboardingTaskDto,
  HrmOvertimeSummaryDto,
  HrmPayrollRunDto,
  HrmPositionDto,
  HrmShiftAssignmentDto,
  HrmTrainingCourseDto,
} from '../types/hrm/hrm.types';

@Injectable({ providedIn: 'root' })
export class HrmApi {
  private readonly http = inject(HttpClient);
  private readonly config = inject(APP_CONFIG);

  private get base(): string {
    return `${this.config.apiBaseUrl}/hrm`;
  }

  getEmployees(search?: string): Observable<HrmEmployeeDto[]> {
    let params = new HttpParams();
    if (search) params = params.set('search', search);
    return this.http.get<HrmEmployeeDto[]>(`${this.base}/employees`, { params });
  }

  createEmployee(payload: {
    employeeCode: string;
    fullNameTh: string;
    fullNameEn: string;
    email: string;
    phone: string;
    departmentName: string;
    positionTitle: string;
    workLocation: string;
    joinedDate: string;
  }): Observable<HrmEmployeeDto> {
    return this.http.post<HrmEmployeeDto>(`${this.base}/employees`, payload);
  }

  updateEmployee(
    employeeId: string,
    payload: {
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
    },
  ): Observable<HrmEmployeeDto> {
    return this.http.put<HrmEmployeeDto>(`${this.base}/employees/${employeeId}`, payload);
  }

  deleteEmployee(employeeId: string): Observable<void> {
    return this.http.delete<void>(`${this.base}/employees/${employeeId}`);
  }

  getPositions(): Observable<HrmPositionDto[]> {
    return this.http.get<HrmPositionDto[]>(`${this.base}/positions`);
  }

  createPosition(payload: {
    departmentName: string;
    positionCode: string;
    titleTh: string;
    titleEn: string;
    gradeLevel: string;
    budgetedHeadcount: number;
    filledHeadcount: number;
    salaryMin: number;
    salaryMax: number;
  }): Observable<HrmPositionDto> {
    return this.http.post<HrmPositionDto>(`${this.base}/positions`, payload);
  }

  updatePosition(
    positionId: string,
    payload: {
      departmentName: string;
      titleTh: string;
      titleEn: string;
      gradeLevel: string;
      budgetedHeadcount: number;
      filledHeadcount: number;
      salaryMin: number;
      salaryMax: number;
      isActive: boolean;
    },
  ): Observable<HrmPositionDto> {
    return this.http.put<HrmPositionDto>(`${this.base}/positions/${positionId}`, payload);
  }

  deletePosition(positionId: string): Observable<void> {
    return this.http.delete<void>(`${this.base}/positions/${positionId}`);
  }

  getContingent(): Observable<HrmContingentWorkerDto[]> {
    return this.http.get<HrmContingentWorkerDto[]>(`${this.base}/contingent`);
  }

  createContingent(payload: {
    workerCode: string;
    fullName: string;
    agencyName: string;
    contractType: string;
    departmentName: string;
    dailyRate: number;
    startDate: string;
    endDate: string | null;
  }): Observable<HrmContingentWorkerDto> {
    return this.http.post<HrmContingentWorkerDto>(`${this.base}/contingent`, payload);
  }

  updateContingent(
    workerId: string,
    payload: {
      fullName: string;
      agencyName: string;
      contractType: string;
      departmentName: string;
      dailyRate: number;
      startDate: string;
      endDate: string | null;
      status: string;
    },
  ): Observable<HrmContingentWorkerDto> {
    return this.http.put<HrmContingentWorkerDto>(`${this.base}/contingent/${workerId}`, payload);
  }

  deleteContingent(workerId: string): Observable<void> {
    return this.http.delete<void>(`${this.base}/contingent/${workerId}`);
  }

  getRoster(): Observable<HrmShiftAssignmentDto[]> {
    return this.http.get<HrmShiftAssignmentDto[]>(`${this.base}/roster`);
  }

  createRoster(payload: {
    employeeProfileId: string | null;
    employeeName: string;
    departmentName: string;
    workDate: string;
    shiftCode: string;
    shiftName: string;
    startTime: string;
    endTime: string;
  }): Observable<HrmShiftAssignmentDto> {
    return this.http.post<HrmShiftAssignmentDto>(`${this.base}/roster`, payload);
  }

  updateRoster(
    shiftId: string,
    payload: {
      employeeName: string;
      departmentName: string;
      workDate: string;
      shiftCode: string;
      shiftName: string;
      startTime: string;
      endTime: string;
      status: string;
    },
  ): Observable<HrmShiftAssignmentDto> {
    return this.http.put<HrmShiftAssignmentDto>(`${this.base}/roster/${shiftId}`, payload);
  }

  deleteRoster(shiftId: string): Observable<void> {
    return this.http.delete<void>(`${this.base}/roster/${shiftId}`);
  }

  getAttendanceExceptions(): Observable<HrmAttendanceExceptionDto[]> {
    return this.http.get<HrmAttendanceExceptionDto[]>(`${this.base}/attendance-exceptions`);
  }

  getOvertimeRequests(): Observable<HrmOvertimeSummaryDto[]> {
    return this.http.get<HrmOvertimeSummaryDto[]>(`${this.base}/overtime-requests`);
  }

  getPayrollRuns(): Observable<HrmPayrollRunDto[]> {
    return this.http.get<HrmPayrollRunDto[]>(`${this.base}/payroll-runs`);
  }

  createPayrollRun(payload: {
    periodCode: string;
    payDate: string;
    averageBaseSalary: number;
  }): Observable<HrmPayrollRunDto> {
    return this.http.post<HrmPayrollRunDto>(`${this.base}/payroll-runs`, payload);
  }

  finalizePayrollRun(runId: string): Observable<HrmPayrollRunDto> {
    return this.http.post<HrmPayrollRunDto>(`${this.base}/payroll-runs/${runId}/finalize`, {});
  }

  updatePayrollRun(
    runId: string,
    payload: {
      payDate: string;
      employeeCount: number;
      grossTotal: number;
      socialSecurityTotal: number;
      taxPnd1Total: number;
      pvdTotal: number;
      loanDeductionTotal: number;
      netTotal: number;
      status: string;
    },
  ): Observable<HrmPayrollRunDto> {
    return this.http.put<HrmPayrollRunDto>(`${this.base}/payroll-runs/${runId}`, payload);
  }

  deletePayrollRun(runId: string): Observable<void> {
    return this.http.delete<void>(`${this.base}/payroll-runs/${runId}`);
  }

  getLoans(): Observable<HrmEmployeeLoanDto[]> {
    return this.http.get<HrmEmployeeLoanDto[]>(`${this.base}/loans`);
  }

  createLoan(payload: {
    employeeProfileId: string | null;
    employeeName: string;
    loanCode: string;
    loanType: string;
    principalAmount: number;
    monthlyInstallment: number;
  }): Observable<HrmEmployeeLoanDto> {
    return this.http.post<HrmEmployeeLoanDto>(`${this.base}/loans`, payload);
  }

  updateLoan(
    loanId: string,
    payload: {
      employeeName: string;
      loanType: string;
      principalAmount: number;
      remainingBalance: number;
      monthlyInstallment: number;
      status: string;
    },
  ): Observable<HrmEmployeeLoanDto> {
    return this.http.put<HrmEmployeeLoanDto>(`${this.base}/loans/${loanId}`, payload);
  }

  deleteLoan(loanId: string): Observable<void> {
    return this.http.delete<void>(`${this.base}/loans/${loanId}`);
  }

  getJobOpenings(): Observable<HrmJobOpeningDto[]> {
    return this.http.get<HrmJobOpeningDto[]>(`${this.base}/recruitment/openings`);
  }

  createJobOpening(payload: {
    openingCode: string;
    title: string;
    departmentName: string;
    headcount: number;
  }): Observable<HrmJobOpeningDto> {
    return this.http.post<HrmJobOpeningDto>(`${this.base}/recruitment/openings`, payload);
  }

  updateJobOpening(
    openingId: string,
    payload: { title: string; departmentName: string; headcount: number; status: string },
  ): Observable<HrmJobOpeningDto> {
    return this.http.put<HrmJobOpeningDto>(
      `${this.base}/recruitment/openings/${openingId}`,
      payload,
    );
  }

  deleteJobOpening(openingId: string): Observable<void> {
    return this.http.delete<void>(`${this.base}/recruitment/openings/${openingId}`);
  }

  getCandidates(): Observable<HrmCandidateDto[]> {
    return this.http.get<HrmCandidateDto[]>(`${this.base}/recruitment/candidates`);
  }

  createCandidate(payload: {
    jobOpeningId: string;
    fullName: string;
    email: string;
    score: number;
    notes: string;
  }): Observable<HrmCandidateDto> {
    return this.http.post<HrmCandidateDto>(`${this.base}/recruitment/candidates`, payload);
  }

  updateCandidateStage(
    candidateId: string,
    payload: { stage: string; score: number | null; notes: string | null },
  ): Observable<HrmCandidateDto> {
    return this.http.put<HrmCandidateDto>(
      `${this.base}/recruitment/candidates/${candidateId}/stage`,
      payload,
    );
  }

  updateCandidate(
    candidateId: string,
    payload: { fullName: string; email: string; stage: string; score: number; notes: string },
  ): Observable<HrmCandidateDto> {
    return this.http.put<HrmCandidateDto>(
      `${this.base}/recruitment/candidates/${candidateId}`,
      payload,
    );
  }

  deleteCandidate(candidateId: string): Observable<void> {
    return this.http.delete<void>(`${this.base}/recruitment/candidates/${candidateId}`);
  }

  getOnboardingTasks(): Observable<HrmOnboardingTaskDto[]> {
    return this.http.get<HrmOnboardingTaskDto[]>(`${this.base}/onboarding-tasks`);
  }

  createOnboardingTask(payload: {
    employeeName: string;
    flowType: string;
    taskTitle: string;
    ownerRole: string;
    dueDate: string;
  }): Observable<HrmOnboardingTaskDto> {
    return this.http.post<HrmOnboardingTaskDto>(`${this.base}/onboarding-tasks`, payload);
  }

  updateOnboardingTask(
    taskId: string,
    payload: {
      employeeName: string;
      flowType: string;
      taskTitle: string;
      ownerRole: string;
      dueDate: string;
      isCompleted: boolean;
    },
  ): Observable<HrmOnboardingTaskDto> {
    return this.http.put<HrmOnboardingTaskDto>(`${this.base}/onboarding-tasks/${taskId}`, payload);
  }

  deleteOnboardingTask(taskId: string): Observable<void> {
    return this.http.delete<void>(`${this.base}/onboarding-tasks/${taskId}`);
  }

  toggleOnboardingTask(taskId: string): Observable<HrmOnboardingTaskDto> {
    return this.http.post<HrmOnboardingTaskDto>(`${this.base}/onboarding-tasks/${taskId}/toggle`, {});
  }

  getTrainingCourses(): Observable<HrmTrainingCourseDto[]> {
    return this.http.get<HrmTrainingCourseDto[]>(`${this.base}/talent/courses`);
  }

  createTrainingCourse(payload: {
    courseCode: string;
    title: string;
    category: string;
    hours: number;
    enrolledCount: number;
  }): Observable<HrmTrainingCourseDto> {
    return this.http.post<HrmTrainingCourseDto>(`${this.base}/talent/courses`, payload);
  }

  updateTrainingCourse(
    courseId: string,
    payload: {
      title: string;
      category: string;
      hours: number;
      enrolledCount: number;
      completionRate: number;
      status: string;
    },
  ): Observable<HrmTrainingCourseDto> {
    return this.http.put<HrmTrainingCourseDto>(`${this.base}/talent/courses/${courseId}`, payload);
  }

  deleteTrainingCourse(courseId: string): Observable<void> {
    return this.http.delete<void>(`${this.base}/talent/courses/${courseId}`);
  }

  getEngagementSurveys(): Observable<HrmEngagementSurveyDto[]> {
    return this.http.get<HrmEngagementSurveyDto[]>(`${this.base}/talent/surveys`);
  }

  createEngagementSurvey(payload: {
    surveyCode: string;
    title: string;
    periodCode: string;
  }): Observable<HrmEngagementSurveyDto> {
    return this.http.post<HrmEngagementSurveyDto>(`${this.base}/talent/surveys`, payload);
  }

  updateEngagementSurvey(
    surveyId: string,
    payload: {
      title: string;
      periodCode: string;
      responseCount: number;
      averageScore: number;
      status: string;
    },
  ): Observable<HrmEngagementSurveyDto> {
    return this.http.put<HrmEngagementSurveyDto>(`${this.base}/talent/surveys/${surveyId}`, payload);
  }

  deleteEngagementSurvey(surveyId: string): Observable<void> {
    return this.http.delete<void>(`${this.base}/talent/surveys/${surveyId}`);
  }

  getGoals(): Observable<HrmGoalSummaryDto[]> {
    return this.http.get<HrmGoalSummaryDto[]>(`${this.base}/talent/goals`);
  }

  getCompliance(recordType?: string): Observable<HrmComplianceRecordDto[]> {
    let params = new HttpParams();
    if (recordType && recordType !== 'ALL') params = params.set('recordType', recordType);
    return this.http.get<HrmComplianceRecordDto[]>(`${this.base}/compliance`, { params });
  }

  createCompliance(payload: {
    recordType: string;
    referenceCode: string;
    title: string;
    subjectName: string;
    severity: string;
    effectiveDate: string;
    notes: string;
  }): Observable<HrmComplianceRecordDto> {
    return this.http.post<HrmComplianceRecordDto>(`${this.base}/compliance`, payload);
  }

  updateCompliance(
    recordId: string,
    payload: {
      recordType: string;
      title: string;
      subjectName: string;
      severity: string;
      status: string;
      effectiveDate: string;
      notes: string;
    },
  ): Observable<HrmComplianceRecordDto> {
    return this.http.put<HrmComplianceRecordDto>(`${this.base}/compliance/${recordId}`, payload);
  }

  deleteCompliance(recordId: string): Observable<void> {
    return this.http.delete<void>(`${this.base}/compliance/${recordId}`);
  }

  updateComplianceStatus(recordId: string, status: string): Observable<HrmComplianceRecordDto> {
    return this.http.put<HrmComplianceRecordDto>(`${this.base}/compliance/${recordId}/status`, {
      status,
    });
  }

  getBenefits(): Observable<HrmBenefitItemDto[]> {
    return this.http.get<HrmBenefitItemDto[]>(`${this.base}/benefits`);
  }

  createBenefit(payload: {
    benefitCode: string;
    title: string;
    category: string;
    amountText: string;
    eligibilityText: string;
    description: string;
    isActive: boolean;
  }): Observable<HrmBenefitItemDto> {
    return this.http.post<HrmBenefitItemDto>(`${this.base}/benefits`, payload);
  }

  updateBenefit(
    benefitId: string,
    payload: {
      title: string;
      category: string;
      amountText: string;
      eligibilityText: string;
      description: string;
      isActive: boolean;
    },
  ): Observable<HrmBenefitItemDto> {
    return this.http.put<HrmBenefitItemDto>(`${this.base}/benefits/${benefitId}`, payload);
  }

  deleteBenefit(benefitId: string): Observable<void> {
    return this.http.delete<void>(`${this.base}/benefits/${benefitId}`);
  }

  getKpiCycles(): Observable<HrmKpiCycleDto[]> {
    return this.http.get<HrmKpiCycleDto[]>(`${this.base}/kpi/cycles`);
  }

  createKpiCycle(payload: {
    cycleCode: string;
    title: string;
    description: string;
    startDate: string;
    endDate: string;
    status: string;
    evaluationMode: string;
    targetDepartment: string;
  }): Observable<HrmKpiCycleDto> {
    return this.http.post<HrmKpiCycleDto>(`${this.base}/kpi/cycles`, payload);
  }

  updateKpiCycle(
    cycleId: string,
    payload: {
      title: string;
      description: string;
      startDate: string;
      endDate: string;
      status: string;
      evaluationMode: string;
      targetDepartment: string;
    },
  ): Observable<HrmKpiCycleDto> {
    return this.http.put<HrmKpiCycleDto>(`${this.base}/kpi/cycles/${cycleId}`, payload);
  }

  deleteKpiCycle(cycleId: string): Observable<void> {
    return this.http.delete<void>(`${this.base}/kpi/cycles/${cycleId}`);
  }

  getKpiCriteria(cycleId: string): Observable<HrmKpiCriterionDto[]> {
    return this.http.get<HrmKpiCriterionDto[]>(`${this.base}/kpi/cycles/${cycleId}/criteria`);
  }

  createKpiCriterion(
    cycleId: string,
    payload: {
      title: string;
      description: string;
      weightPercent: number;
      maxScore: number;
      sortOrder: number;
    },
  ): Observable<HrmKpiCriterionDto> {
    return this.http.post<HrmKpiCriterionDto>(`${this.base}/kpi/cycles/${cycleId}/criteria`, payload);
  }

  updateKpiCriterion(
    criterionId: string,
    payload: {
      title: string;
      description: string;
      weightPercent: number;
      maxScore: number;
      sortOrder: number;
    },
  ): Observable<HrmKpiCriterionDto> {
    return this.http.put<HrmKpiCriterionDto>(`${this.base}/kpi/criteria/${criterionId}`, payload);
  }

  deleteKpiCriterion(criterionId: string): Observable<void> {
    return this.http.delete<void>(`${this.base}/kpi/criteria/${criterionId}`);
  }

  getKpiSubmissions(cycleId: string): Observable<HrmKpiSubmissionDto[]> {
    return this.http.get<HrmKpiSubmissionDto[]>(`${this.base}/kpi/cycles/${cycleId}/submissions`);
  }

  getKpiScoreboard(
    cycleId: string,
    voteWeight: number,
    attendanceWeight: number,
    workWeight: number,
  ): Observable<HrmKpiScoreboardDto> {
    const params = new HttpParams()
      .set('voteWeight', voteWeight)
      .set('attendanceWeight', attendanceWeight)
      .set('workWeight', workWeight);
    return this.http.get<HrmKpiScoreboardDto>(`${this.base}/kpi/cycles/${cycleId}/scoreboard`, { params });
  }

  getCalendarEvents(from?: string, to?: string, scope?: string): Observable<HrmCalendarEventDto[]> {
    let params = new HttpParams();
    if (from) params = params.set('from', from);
    if (to) params = params.set('to', to);
    if (scope) params = params.set('scope', scope);
    return this.http.get<HrmCalendarEventDto[]>(`${this.base}/calendar-events`, { params });
  }

  createCompanyCalendarEvent(payload: {
    eventCode: string | null;
    title: string;
    eventType: string;
    departmentName: string;
    startDate: string;
    endDate: string;
    isAllDay: boolean;
    notes: string;
  }): Observable<HrmCalendarEventDto> {
    return this.http.post<HrmCalendarEventDto>(`${this.base}/calendar-events`, payload);
  }

  updateCompanyCalendarEvent(
    eventId: string,
    payload: {
      title: string;
      eventType: string;
      visibility: string;
      departmentName: string;
      startDate: string;
      endDate: string;
      isAllDay: boolean;
      notes: string;
    },
  ): Observable<HrmCalendarEventDto> {
    return this.http.put<HrmCalendarEventDto>(`${this.base}/calendar-events/${eventId}`, payload);
  }

  deleteCompanyCalendarEvent(eventId: string): Observable<void> {
    return this.http.delete<void>(`${this.base}/calendar-events/${eventId}`);
  }

  reviewOvertimeRequest(
    overtimeRequestId: string,
    approve: boolean,
    comment: string | null = null,
  ): Observable<HrmOvertimeSummaryDto> {
    return this.http.put<HrmOvertimeSummaryDto>(
      `${this.base}/overtime-requests/${overtimeRequestId}/review`,
      { approve, comment },
    );
  }

  getPeriodPayslips(periodCode: string): Observable<HrmEmployeePayslipDto[]> {
    return this.http.get<HrmEmployeePayslipDto[]>(`${this.base}/payroll-runs/${encodeURIComponent(periodCode)}/payslips`);
  }

  generatePeriodPayslips(
    periodCode: string,
    payload: {
      payDate: string;
      payBasis: string;
      defaultDailyRate: number;
      defaultDaysWorked: number;
      pvdPercent: number;
      includeSso: boolean;
    },
  ): Observable<HrmEmployeePayslipDto[]> {
    return this.http.post<HrmEmployeePayslipDto[]>(
      `${this.base}/payroll-runs/${encodeURIComponent(periodCode)}/payslips/generate`,
      payload,
    );
  }

  updateEmployeePayslip(
    payslipId: string,
    payload: {
      baseSalary: number;
      overtimePay: number;
      allowancePay: number;
      taxDeduction: number;
      socialSecurityDeduction: number;
      providentFundDeduction: number;
      attendanceDeduction?: number;
      lateMinutes?: number | null;
      absentDays?: number | null;
      lwpDays?: number | null;
    },
  ): Observable<HrmEmployeePayslipDto> {
    return this.http.put<HrmEmployeePayslipDto>(`${this.base}/payroll-runs/payslips/${payslipId}`, payload);
  }

  lockPeriodPayslips(periodCode: string): Observable<{ lockedCount: number }> {
    return this.http.post<{ lockedCount: number }>(
      `${this.base}/payroll-runs/${encodeURIComponent(periodCode)}/payslips/lock`,
      {},
    );
  }

  getEmployeeTaxProfile(employeeProfileId: string, taxYear?: number): Observable<HrmEmployeeTaxProfileDto> {
    let params = new HttpParams();
    if (taxYear) params = params.set('taxYear', String(taxYear));
    return this.http.get<HrmEmployeeTaxProfileDto>(`${this.base}/employees/${employeeProfileId}/tax-profile`, { params });
  }

  upsertEmployeeTaxProfile(
    employeeProfileId: string,
    payload: {
      taxYear: number;
      hasSpouseAllowance: boolean;
      childCount: number;
      lifeInsurance: number;
      rmfSsfAmount: number;
      homeLoanInterest: number;
    },
  ): Observable<HrmEmployeeTaxProfileDto> {
    return this.http.put<HrmEmployeeTaxProfileDto>(`${this.base}/employees/${employeeProfileId}/tax-profile`, payload);
  }

  getJobOffers(): Observable<HrmJobOfferDto[]> {
    return this.http.get<HrmJobOfferDto[]>(`${this.base}/offers`);
  }

  createJobOffer(payload: {
    candidateId: string;
    offeredSalary: number;
    startDate: string;
    expiresInDays?: number;
    termsNote?: string;
  }): Observable<CreateHrmJobOfferResponseDto> {
    return this.http.post<CreateHrmJobOfferResponseDto>(`${this.base}/offers`, payload);
  }
}
