namespace StrataRise.Application.Features.Hrm;

public sealed class HrmService
{
    private const decimal SocialSecurityRate = 0.05m;
    private const decimal SocialSecurityCapPerEmployee = 750m;
    private const decimal ProvidentFundRate = 0.05m;
    private const decimal EstimatedPnd1Rate = 0.04m;

    private readonly IHrmRepository _repository;

    public HrmService(IHrmRepository repository)
    {
        _repository = repository;
    }

    public static PayrollCalculationResult CalculatePayrollTotals(
        int employeeCount,
        decimal averageBaseSalary,
        decimal activeLoanMonthlyDeductions)
    {
        var safeCount = Math.Max(0, employeeCount);
        var safeBase = Math.Max(0m, averageBaseSalary);
        var safeLoans = Math.Max(0m, activeLoanMonthlyDeductions);

        var grossTotal = Math.Round(safeCount * safeBase, 2);
        var ssoPerEmployee = Math.Min(Math.Round(safeBase * SocialSecurityRate, 2), SocialSecurityCapPerEmployee);
        var ssoTotal = Math.Round(ssoPerEmployee * safeCount, 2);
        var pvdTotal = Math.Round(grossTotal * ProvidentFundRate, 2);
        var taxPnd1Total = Math.Round(grossTotal * EstimatedPnd1Rate, 2);
        var netTotal = Math.Max(0m, Math.Round(grossTotal - ssoTotal - pvdTotal - taxPnd1Total - safeLoans, 2));

        return new PayrollCalculationResult(
            EmployeeCount: safeCount,
            GrossTotal: grossTotal,
            SocialSecurityTotal: ssoTotal,
            TaxPnd1Total: taxPnd1Total,
            PvdTotal: pvdTotal,
            LoanDeductionTotal: Math.Round(safeLoans, 2),
            NetTotal: netTotal);
    }

    public Task<IReadOnlyList<HrmEmployeeViewModel>> GetEmployeesAsync(string? search, CancellationToken ct)
        => _repository.GetEmployeesAsync(search, ct);

    public Task<HrmEmployeeViewModel> CreateEmployeeAsync(CreateHrmEmployeeRequest request, CancellationToken ct)
        => _repository.CreateEmployeeAsync(request, ct);

    public Task<HrmEmployeeViewModel> UpdateEmployeeAsync(Guid employeeId, UpdateHrmEmployeeRequest request, CancellationToken ct)
        => _repository.UpdateEmployeeAsync(employeeId, request, ct);

    public Task DeleteEmployeeAsync(Guid employeeId, CancellationToken ct)
        => _repository.DeleteEmployeeAsync(employeeId, ct);

    public Task<IReadOnlyList<HrmPositionViewModel>> GetPositionsAsync(CancellationToken ct)
        => _repository.GetPositionsAsync(ct);

    public Task<HrmPositionViewModel> CreatePositionAsync(CreateHrmPositionRequest request, CancellationToken ct)
        => _repository.CreatePositionAsync(request, ct);

    public Task<HrmPositionViewModel> UpdatePositionAsync(Guid positionId, UpdateHrmPositionRequest request, CancellationToken ct)
        => _repository.UpdatePositionAsync(positionId, request, ct);

    public Task DeletePositionAsync(Guid positionId, CancellationToken ct)
        => _repository.DeletePositionAsync(positionId, ct);

    public Task<IReadOnlyList<HrmContingentWorkerViewModel>> GetContingentWorkersAsync(CancellationToken ct)
        => _repository.GetContingentWorkersAsync(ct);

    public Task<HrmContingentWorkerViewModel> CreateContingentWorkerAsync(CreateHrmContingentWorkerRequest request, CancellationToken ct)
        => _repository.CreateContingentWorkerAsync(request, ct);

    public Task<HrmContingentWorkerViewModel> UpdateContingentWorkerAsync(Guid workerId, UpdateHrmContingentWorkerRequest request, CancellationToken ct)
        => _repository.UpdateContingentWorkerAsync(workerId, request, ct);

    public Task DeleteContingentWorkerAsync(Guid workerId, CancellationToken ct)
        => _repository.DeleteContingentWorkerAsync(workerId, ct);

    public Task<IReadOnlyList<HrmShiftAssignmentViewModel>> GetShiftAssignmentsAsync(CancellationToken ct)
        => _repository.GetShiftAssignmentsAsync(ct);

    public Task<HrmShiftAssignmentViewModel> CreateShiftAssignmentAsync(CreateHrmShiftAssignmentRequest request, CancellationToken ct)
        => _repository.CreateShiftAssignmentAsync(request, ct);

    public Task<HrmShiftAssignmentViewModel> UpdateShiftAssignmentAsync(Guid shiftId, UpdateHrmShiftAssignmentRequest request, CancellationToken ct)
        => _repository.UpdateShiftAssignmentAsync(shiftId, request, ct);

    public Task DeleteShiftAssignmentAsync(Guid shiftId, CancellationToken ct)
        => _repository.DeleteShiftAssignmentAsync(shiftId, ct);

    public Task<IReadOnlyList<HrmAttendanceExceptionViewModel>> GetAttendanceExceptionsAsync(CancellationToken ct)
        => _repository.GetAttendanceExceptionsAsync(ct);

    public Task<IReadOnlyList<HrmOvertimeSummaryViewModel>> GetOvertimeRequestsAsync(CancellationToken ct)
        => _repository.GetOvertimeRequestsAsync(ct);

    public Task<IReadOnlyList<HrmPayrollRunViewModel>> GetPayrollRunsAsync(CancellationToken ct)
        => _repository.GetPayrollRunsAsync(ct);

    public async Task<HrmPayrollRunViewModel> CreatePayrollRunAsync(CreateHrmPayrollRunRequest request, CancellationToken ct)
    {
        var employeeCount = await _repository.GetActiveEmployeeCountAsync(ct);
        var loanDeductions = await _repository.GetActiveLoanMonthlyDeductionTotalAsync(ct);
        var calc = CalculatePayrollTotals(employeeCount, request.AverageBaseSalary, loanDeductions);
        return await _repository.CreatePayrollRunAsync(request.PeriodCode, request.PayDate, calc, ct);
    }

    public Task<HrmPayrollRunViewModel> FinalizePayrollRunAsync(Guid runId, CancellationToken ct)
        => _repository.FinalizePayrollRunAsync(runId, ct);

    public Task<HrmPayrollRunViewModel> UpdatePayrollRunAsync(Guid runId, UpdateHrmPayrollRunRequest request, CancellationToken ct)
        => _repository.UpdatePayrollRunAsync(runId, request, ct);

    public Task DeletePayrollRunAsync(Guid runId, CancellationToken ct)
        => _repository.DeletePayrollRunAsync(runId, ct);

    public Task<IReadOnlyList<HrmEmployeeLoanViewModel>> GetLoansAsync(CancellationToken ct)
        => _repository.GetLoansAsync(ct);

    public Task<HrmEmployeeLoanViewModel> CreateLoanAsync(CreateHrmEmployeeLoanRequest request, CancellationToken ct)
        => _repository.CreateLoanAsync(request, ct);

    public Task<HrmEmployeeLoanViewModel> UpdateLoanAsync(Guid loanId, UpdateHrmEmployeeLoanRequest request, CancellationToken ct)
        => _repository.UpdateLoanAsync(loanId, request, ct);

    public Task DeleteLoanAsync(Guid loanId, CancellationToken ct)
        => _repository.DeleteLoanAsync(loanId, ct);

    public Task<IReadOnlyList<HrmJobOpeningViewModel>> GetJobOpeningsAsync(CancellationToken ct)
        => _repository.GetJobOpeningsAsync(ct);

    public Task<HrmJobOpeningViewModel> CreateJobOpeningAsync(CreateHrmJobOpeningRequest request, CancellationToken ct)
        => _repository.CreateJobOpeningAsync(request, ct);

    public Task<HrmJobOpeningViewModel> UpdateJobOpeningAsync(Guid openingId, UpdateHrmJobOpeningRequest request, CancellationToken ct)
        => _repository.UpdateJobOpeningAsync(openingId, request, ct);

    public Task DeleteJobOpeningAsync(Guid openingId, CancellationToken ct)
        => _repository.DeleteJobOpeningAsync(openingId, ct);

    public Task<IReadOnlyList<HrmCandidateViewModel>> GetCandidatesAsync(CancellationToken ct)
        => _repository.GetCandidatesAsync(ct);

    public Task<HrmCandidateViewModel> CreateCandidateAsync(CreateHrmCandidateRequest request, CancellationToken ct)
        => _repository.CreateCandidateAsync(request, ct);

    public Task<HrmCandidateViewModel> UpdateCandidateStageAsync(Guid candidateId, UpdateHrmCandidateStageRequest request, CancellationToken ct)
        => _repository.UpdateCandidateStageAsync(candidateId, request, ct);

    public Task<HrmCandidateViewModel> UpdateCandidateAsync(Guid candidateId, UpdateHrmCandidateRequest request, CancellationToken ct)
        => _repository.UpdateCandidateAsync(candidateId, request, ct);

    public Task DeleteCandidateAsync(Guid candidateId, CancellationToken ct)
        => _repository.DeleteCandidateAsync(candidateId, ct);

    public Task<IReadOnlyList<HrmOnboardingTaskViewModel>> GetOnboardingTasksAsync(CancellationToken ct)
        => _repository.GetOnboardingTasksAsync(ct);

    public Task<HrmOnboardingTaskViewModel> CreateOnboardingTaskAsync(CreateHrmOnboardingTaskRequest request, CancellationToken ct)
        => _repository.CreateOnboardingTaskAsync(request, ct);

    public Task<HrmOnboardingTaskViewModel> UpdateOnboardingTaskAsync(Guid taskId, UpdateHrmOnboardingTaskRequest request, CancellationToken ct)
        => _repository.UpdateOnboardingTaskAsync(taskId, request, ct);

    public Task DeleteOnboardingTaskAsync(Guid taskId, CancellationToken ct)
        => _repository.DeleteOnboardingTaskAsync(taskId, ct);

    public Task<HrmOnboardingTaskViewModel> ToggleOnboardingTaskAsync(Guid taskId, CancellationToken ct)
        => _repository.ToggleOnboardingTaskAsync(taskId, ct);

    public Task<IReadOnlyList<HrmTrainingCourseViewModel>> GetTrainingCoursesAsync(CancellationToken ct)
        => _repository.GetTrainingCoursesAsync(ct);

    public Task<HrmTrainingCourseViewModel> CreateTrainingCourseAsync(CreateHrmTrainingCourseRequest request, CancellationToken ct)
        => _repository.CreateTrainingCourseAsync(request, ct);

    public Task<HrmTrainingCourseViewModel> UpdateTrainingCourseAsync(Guid courseId, UpdateHrmTrainingCourseRequest request, CancellationToken ct)
        => _repository.UpdateTrainingCourseAsync(courseId, request, ct);

    public Task DeleteTrainingCourseAsync(Guid courseId, CancellationToken ct)
        => _repository.DeleteTrainingCourseAsync(courseId, ct);

    public Task<IReadOnlyList<HrmEngagementSurveyViewModel>> GetEngagementSurveysAsync(CancellationToken ct)
        => _repository.GetEngagementSurveysAsync(ct);

    public Task<HrmEngagementSurveyViewModel> CreateEngagementSurveyAsync(CreateHrmEngagementSurveyRequest request, CancellationToken ct)
        => _repository.CreateEngagementSurveyAsync(request, ct);

    public Task<HrmEngagementSurveyViewModel> UpdateEngagementSurveyAsync(Guid surveyId, UpdateHrmEngagementSurveyRequest request, CancellationToken ct)
        => _repository.UpdateEngagementSurveyAsync(surveyId, request, ct);

    public Task DeleteEngagementSurveyAsync(Guid surveyId, CancellationToken ct)
        => _repository.DeleteEngagementSurveyAsync(surveyId, ct);

    public Task<IReadOnlyList<HrmGoalSummaryViewModel>> GetGoalSummariesAsync(CancellationToken ct)
        => _repository.GetGoalSummariesAsync(ct);

    public Task<IReadOnlyList<HrmComplianceRecordViewModel>> GetComplianceRecordsAsync(string? recordType, CancellationToken ct)
        => _repository.GetComplianceRecordsAsync(recordType, ct);

    public Task<HrmComplianceRecordViewModel> CreateComplianceRecordAsync(CreateHrmComplianceRecordRequest request, CancellationToken ct)
        => _repository.CreateComplianceRecordAsync(request, ct);

    public Task<HrmComplianceRecordViewModel> UpdateComplianceRecordAsync(Guid recordId, UpdateHrmComplianceRecordRequest request, CancellationToken ct)
        => _repository.UpdateComplianceRecordAsync(recordId, request, ct);

    public Task DeleteComplianceRecordAsync(Guid recordId, CancellationToken ct)
        => _repository.DeleteComplianceRecordAsync(recordId, ct);

    public Task<HrmComplianceRecordViewModel> UpdateComplianceStatusAsync(Guid recordId, string status, CancellationToken ct)
        => _repository.UpdateComplianceStatusAsync(recordId, status, ct);
}
