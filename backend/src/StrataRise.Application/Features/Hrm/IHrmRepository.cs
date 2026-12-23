namespace StrataRise.Application.Features.Hrm;

public interface IHrmRepository
{
    Task<Guid> RequireTenantIdAsync(CancellationToken ct);

    Task<IReadOnlyList<HrmEmployeeViewModel>> GetEmployeesAsync(string? search, CancellationToken ct);
    Task<HrmEmployeeViewModel> CreateEmployeeAsync(CreateHrmEmployeeRequest request, CancellationToken ct);
    Task<HrmEmployeeViewModel> UpdateEmployeeAsync(Guid employeeId, UpdateHrmEmployeeRequest request, CancellationToken ct);
    Task DeleteEmployeeAsync(Guid employeeId, CancellationToken ct);

    Task<IReadOnlyList<HrmPositionViewModel>> GetPositionsAsync(CancellationToken ct);
    Task<HrmPositionViewModel> CreatePositionAsync(CreateHrmPositionRequest request, CancellationToken ct);
    Task<HrmPositionViewModel> UpdatePositionAsync(Guid positionId, UpdateHrmPositionRequest request, CancellationToken ct);
    Task DeletePositionAsync(Guid positionId, CancellationToken ct);

    Task<IReadOnlyList<HrmContingentWorkerViewModel>> GetContingentWorkersAsync(CancellationToken ct);
    Task<HrmContingentWorkerViewModel> CreateContingentWorkerAsync(CreateHrmContingentWorkerRequest request, CancellationToken ct);
    Task<HrmContingentWorkerViewModel> UpdateContingentWorkerAsync(Guid workerId, UpdateHrmContingentWorkerRequest request, CancellationToken ct);
    Task DeleteContingentWorkerAsync(Guid workerId, CancellationToken ct);

    Task<IReadOnlyList<HrmShiftAssignmentViewModel>> GetShiftAssignmentsAsync(CancellationToken ct);
    Task<HrmShiftAssignmentViewModel> CreateShiftAssignmentAsync(CreateHrmShiftAssignmentRequest request, CancellationToken ct);
    Task<HrmShiftAssignmentViewModel> UpdateShiftAssignmentAsync(Guid shiftId, UpdateHrmShiftAssignmentRequest request, CancellationToken ct);
    Task DeleteShiftAssignmentAsync(Guid shiftId, CancellationToken ct);
    Task<IReadOnlyList<HrmAttendanceExceptionViewModel>> GetAttendanceExceptionsAsync(CancellationToken ct);
    Task<IReadOnlyList<HrmOvertimeSummaryViewModel>> GetOvertimeRequestsAsync(CancellationToken ct);

    Task<int> GetActiveEmployeeCountAsync(CancellationToken ct);
    Task<decimal> GetActiveLoanMonthlyDeductionTotalAsync(CancellationToken ct);
    Task<IReadOnlyList<HrmPayrollRunViewModel>> GetPayrollRunsAsync(CancellationToken ct);
    Task<HrmPayrollRunViewModel> CreatePayrollRunAsync(string periodCode, DateOnly payDate, PayrollCalculationResult calc, CancellationToken ct);
    Task<HrmPayrollRunViewModel> UpdatePayrollRunAsync(Guid runId, UpdateHrmPayrollRunRequest request, CancellationToken ct);
    Task DeletePayrollRunAsync(Guid runId, CancellationToken ct);
    Task<HrmPayrollRunViewModel> FinalizePayrollRunAsync(Guid runId, CancellationToken ct);

    Task<IReadOnlyList<HrmEmployeeLoanViewModel>> GetLoansAsync(CancellationToken ct);
    Task<HrmEmployeeLoanViewModel> CreateLoanAsync(CreateHrmEmployeeLoanRequest request, CancellationToken ct);
    Task<HrmEmployeeLoanViewModel> UpdateLoanAsync(Guid loanId, UpdateHrmEmployeeLoanRequest request, CancellationToken ct);
    Task DeleteLoanAsync(Guid loanId, CancellationToken ct);

    Task<IReadOnlyList<HrmJobOpeningViewModel>> GetJobOpeningsAsync(CancellationToken ct);
    Task<HrmJobOpeningViewModel> CreateJobOpeningAsync(CreateHrmJobOpeningRequest request, CancellationToken ct);
    Task<HrmJobOpeningViewModel> UpdateJobOpeningAsync(Guid openingId, UpdateHrmJobOpeningRequest request, CancellationToken ct);
    Task DeleteJobOpeningAsync(Guid openingId, CancellationToken ct);
    Task<IReadOnlyList<HrmCandidateViewModel>> GetCandidatesAsync(CancellationToken ct);
    Task<HrmCandidateViewModel> CreateCandidateAsync(CreateHrmCandidateRequest request, CancellationToken ct);
    Task<HrmCandidateViewModel> UpdateCandidateStageAsync(Guid candidateId, UpdateHrmCandidateStageRequest request, CancellationToken ct);
    Task<HrmCandidateViewModel> UpdateCandidateAsync(Guid candidateId, UpdateHrmCandidateRequest request, CancellationToken ct);
    Task DeleteCandidateAsync(Guid candidateId, CancellationToken ct);

    Task<IReadOnlyList<HrmOnboardingTaskViewModel>> GetOnboardingTasksAsync(CancellationToken ct);
    Task<HrmOnboardingTaskViewModel> CreateOnboardingTaskAsync(CreateHrmOnboardingTaskRequest request, CancellationToken ct);
    Task<HrmOnboardingTaskViewModel> UpdateOnboardingTaskAsync(Guid taskId, UpdateHrmOnboardingTaskRequest request, CancellationToken ct);
    Task DeleteOnboardingTaskAsync(Guid taskId, CancellationToken ct);
    Task<HrmOnboardingTaskViewModel> ToggleOnboardingTaskAsync(Guid taskId, CancellationToken ct);

    Task<IReadOnlyList<HrmTrainingCourseViewModel>> GetTrainingCoursesAsync(CancellationToken ct);
    Task<HrmTrainingCourseViewModel> CreateTrainingCourseAsync(CreateHrmTrainingCourseRequest request, CancellationToken ct);
    Task<HrmTrainingCourseViewModel> UpdateTrainingCourseAsync(Guid courseId, UpdateHrmTrainingCourseRequest request, CancellationToken ct);
    Task DeleteTrainingCourseAsync(Guid courseId, CancellationToken ct);
    Task<IReadOnlyList<HrmEngagementSurveyViewModel>> GetEngagementSurveysAsync(CancellationToken ct);
    Task<HrmEngagementSurveyViewModel> CreateEngagementSurveyAsync(CreateHrmEngagementSurveyRequest request, CancellationToken ct);
    Task<HrmEngagementSurveyViewModel> UpdateEngagementSurveyAsync(Guid surveyId, UpdateHrmEngagementSurveyRequest request, CancellationToken ct);
    Task DeleteEngagementSurveyAsync(Guid surveyId, CancellationToken ct);
    Task<IReadOnlyList<HrmGoalSummaryViewModel>> GetGoalSummariesAsync(CancellationToken ct);

    Task<IReadOnlyList<HrmComplianceRecordViewModel>> GetComplianceRecordsAsync(string? recordType, CancellationToken ct);
    Task<HrmComplianceRecordViewModel> CreateComplianceRecordAsync(CreateHrmComplianceRecordRequest request, CancellationToken ct);
    Task<HrmComplianceRecordViewModel> UpdateComplianceRecordAsync(Guid recordId, UpdateHrmComplianceRecordRequest request, CancellationToken ct);
    Task DeleteComplianceRecordAsync(Guid recordId, CancellationToken ct);
    Task<HrmComplianceRecordViewModel> UpdateComplianceStatusAsync(Guid recordId, string status, CancellationToken ct);

    // Phase 1: KPI Evaluation Cycles & Criteria
    Task<IReadOnlyList<HrmKpiCycleViewModel>> GetKpiCyclesAsync(DateOnly today, CancellationToken ct);
    Task<HrmKpiCycleViewModel> CreateKpiCycleAsync(CreateHrmKpiCycleRequest request, DateOnly today, CancellationToken ct);
    Task<HrmKpiCycleViewModel> UpdateKpiCycleAsync(Guid cycleId, UpdateHrmKpiCycleRequest request, DateOnly today, CancellationToken ct);
    Task DeleteKpiCycleAsync(Guid cycleId, CancellationToken ct);
    Task<IReadOnlyList<HrmKpiCriterionViewModel>> GetKpiCriteriaAsync(Guid cycleId, CancellationToken ct);
    Task<HrmKpiCriterionViewModel> CreateKpiCriterionAsync(Guid cycleId, CreateHrmKpiCriterionRequest request, CancellationToken ct);
    Task<HrmKpiCriterionViewModel> UpdateKpiCriterionAsync(Guid criterionId, UpdateHrmKpiCriterionRequest request, CancellationToken ct);
    Task DeleteKpiCriterionAsync(Guid criterionId, CancellationToken ct);
    Task<IReadOnlyList<HrmKpiSubmissionViewModel>> GetKpiSubmissionsAsync(Guid cycleId, CancellationToken ct);
    Task<CoreOpenWindowsViewModel> GetCoreOpenWindowsAsync(DateOnly today, CancellationToken ct);
    Task<CoreActiveKpiViewModel> GetCoreActiveKpiAsync(Guid? userId, DateOnly today, CancellationToken ct);
    Task<IReadOnlyList<HrmKpiSubmissionViewModel>> SubmitKpiScoresAsync(
        Guid? evaluatorUserId,
        string evaluatorName,
        SubmitKpiScoresRequest request,
        DateOnly today,
        CancellationToken ct);

    // Phase 1: Company Calendar & Personal Schedule
    Task<IReadOnlyList<HrmCalendarEventViewModel>> GetCalendarEventsForHrmAsync(DateOnly? from, DateOnly? to, string? scope, CancellationToken ct);
    Task<HrmCalendarEventViewModel> CreateCompanyCalendarEventAsync(CreateCompanyCalendarEventRequest request, Guid? ownerUserId, string ownerName, CancellationToken ct);
    Task<HrmCalendarEventViewModel> UpdateCompanyCalendarEventAsync(Guid eventId, UpdateCalendarEventRequest request, CancellationToken ct);
    Task DeleteCompanyCalendarEventAsync(Guid eventId, CancellationToken ct);
    Task<IReadOnlyList<HrmCalendarEventViewModel>> GetCalendarEventsForCoreAsync(Guid? userId, DateOnly? from, DateOnly? to, CancellationToken ct);
    Task<HrmCalendarEventViewModel> CreatePersonalCalendarEventAsync(CreatePersonalCalendarEventRequest request, Guid? userId, string ownerName, CancellationToken ct);
    Task<HrmCalendarEventViewModel> UpdatePersonalCalendarEventAsync(Guid eventId, Guid? userId, CreatePersonalCalendarEventRequest request, CancellationToken ct);
    Task DeletePersonalCalendarEventAsync(Guid eventId, Guid? userId, CancellationToken ct);

    // Company Benefits Catalog
    Task<IReadOnlyList<HrmBenefitItemViewModel>> GetBenefitItemsAsync(bool activeOnly, CancellationToken ct);
    Task<HrmBenefitItemViewModel> CreateBenefitItemAsync(CreateHrmBenefitItemRequest request, CancellationToken ct);
    Task<HrmBenefitItemViewModel> UpdateBenefitItemAsync(Guid benefitId, UpdateHrmBenefitItemRequest request, CancellationToken ct);
    Task DeleteBenefitItemAsync(Guid benefitId, CancellationToken ct);
}
