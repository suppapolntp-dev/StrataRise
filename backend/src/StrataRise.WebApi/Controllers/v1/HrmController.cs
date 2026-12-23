using Microsoft.AspNetCore.Mvc;
using StrataRise.Application.Features.Hrm;
using StrataRise.WebApi.Security;

namespace StrataRise.WebApi.Controllers.v1;

[ApiController]
[Route("api/v1/hrm")]
[RequireModule("hr-payroll")]
[AllowPlatformAdminTenantScope]
public sealed class HrmController : ControllerBase
{
    private readonly HrmService _hrmService;

    public HrmController(HrmService hrmService)
    {
        _hrmService = hrmService;
    }

    [HttpGet("employees")]
    [RequirePermission("hrm.employees.manage")]
    public Task<IReadOnlyList<HrmEmployeeViewModel>> GetEmployees([FromQuery] string? search, CancellationToken ct)
        => _hrmService.GetEmployeesAsync(search, ct);

    [HttpPost("employees")]
    [RequirePermission("hrm.employees.manage")]
    public Task<HrmEmployeeViewModel> CreateEmployee([FromBody] CreateHrmEmployeeRequest request, CancellationToken ct)
        => _hrmService.CreateEmployeeAsync(request, ct);

    [HttpPut("employees/{employeeId:guid}")]
    [RequirePermission("hrm.employees.manage")]
    public Task<HrmEmployeeViewModel> UpdateEmployee(Guid employeeId, [FromBody] UpdateHrmEmployeeRequest request, CancellationToken ct)
        => _hrmService.UpdateEmployeeAsync(employeeId, request, ct);

    [HttpDelete("employees/{employeeId:guid}")]
    [RequirePermission("hrm.employees.manage")]
    public async Task<IActionResult> DeleteEmployee(Guid employeeId, CancellationToken ct)
    {
        await _hrmService.DeleteEmployeeAsync(employeeId, ct);
        return NoContent();
    }

    [HttpGet("positions")]
    [RequirePermission("hrm.employees.manage")]
    public Task<IReadOnlyList<HrmPositionViewModel>> GetPositions(CancellationToken ct)
        => _hrmService.GetPositionsAsync(ct);

    [HttpPost("positions")]
    [RequirePermission("hrm.employees.manage")]
    public Task<HrmPositionViewModel> CreatePosition([FromBody] CreateHrmPositionRequest request, CancellationToken ct)
        => _hrmService.CreatePositionAsync(request, ct);

    [HttpPut("positions/{positionId:guid}")]
    [RequirePermission("hrm.employees.manage")]
    public Task<HrmPositionViewModel> UpdatePosition(Guid positionId, [FromBody] UpdateHrmPositionRequest request, CancellationToken ct)
        => _hrmService.UpdatePositionAsync(positionId, request, ct);

    [HttpDelete("positions/{positionId:guid}")]
    [RequirePermission("hrm.employees.manage")]
    public async Task<IActionResult> DeletePosition(Guid positionId, CancellationToken ct)
    {
        await _hrmService.DeletePositionAsync(positionId, ct);
        return NoContent();
    }

    [HttpGet("contingent")]
    [RequirePermission("hrm.employees.manage")]
    public Task<IReadOnlyList<HrmContingentWorkerViewModel>> GetContingent(CancellationToken ct)
        => _hrmService.GetContingentWorkersAsync(ct);

    [HttpPost("contingent")]
    [RequirePermission("hrm.employees.manage")]
    public Task<HrmContingentWorkerViewModel> CreateContingent([FromBody] CreateHrmContingentWorkerRequest request, CancellationToken ct)
        => _hrmService.CreateContingentWorkerAsync(request, ct);

    [HttpPut("contingent/{workerId:guid}")]
    [RequirePermission("hrm.employees.manage")]
    public Task<HrmContingentWorkerViewModel> UpdateContingent(Guid workerId, [FromBody] UpdateHrmContingentWorkerRequest request, CancellationToken ct)
        => _hrmService.UpdateContingentWorkerAsync(workerId, request, ct);

    [HttpDelete("contingent/{workerId:guid}")]
    [RequirePermission("hrm.employees.manage")]
    public async Task<IActionResult> DeleteContingent(Guid workerId, CancellationToken ct)
    {
        await _hrmService.DeleteContingentWorkerAsync(workerId, ct);
        return NoContent();
    }

    [HttpGet("roster")]
    [RequirePermission("hrm.attendance.manage")]
    public Task<IReadOnlyList<HrmShiftAssignmentViewModel>> GetRoster(CancellationToken ct)
        => _hrmService.GetShiftAssignmentsAsync(ct);

    [HttpPost("roster")]
    [RequirePermission("hrm.attendance.manage")]
    public Task<HrmShiftAssignmentViewModel> CreateRoster([FromBody] CreateHrmShiftAssignmentRequest request, CancellationToken ct)
        => _hrmService.CreateShiftAssignmentAsync(request, ct);

    [HttpPut("roster/{shiftId:guid}")]
    [RequirePermission("hrm.attendance.manage")]
    public Task<HrmShiftAssignmentViewModel> UpdateRoster(Guid shiftId, [FromBody] UpdateHrmShiftAssignmentRequest request, CancellationToken ct)
        => _hrmService.UpdateShiftAssignmentAsync(shiftId, request, ct);

    [HttpDelete("roster/{shiftId:guid}")]
    [RequirePermission("hrm.attendance.manage")]
    public async Task<IActionResult> DeleteRoster(Guid shiftId, CancellationToken ct)
    {
        await _hrmService.DeleteShiftAssignmentAsync(shiftId, ct);
        return NoContent();
    }

    [HttpGet("attendance-exceptions")]
    [RequirePermission("hrm.attendance.manage")]
    public Task<IReadOnlyList<HrmAttendanceExceptionViewModel>> GetAttendanceExceptions(CancellationToken ct)
        => _hrmService.GetAttendanceExceptionsAsync(ct);

    [HttpGet("overtime-requests")]
    [RequirePermission("hrm.attendance.manage")]
    public Task<IReadOnlyList<HrmOvertimeSummaryViewModel>> GetOvertimeRequests(CancellationToken ct)
        => _hrmService.GetOvertimeRequestsAsync(ct);

    [HttpGet("payroll-runs")]
    [RequirePermission("hrm.payroll.run")]
    public Task<IReadOnlyList<HrmPayrollRunViewModel>> GetPayrollRuns(CancellationToken ct)
        => _hrmService.GetPayrollRunsAsync(ct);

    [HttpPost("payroll-runs")]
    [RequirePermission("hrm.payroll.run")]
    public Task<HrmPayrollRunViewModel> CreatePayrollRun([FromBody] CreateHrmPayrollRunRequest request, CancellationToken ct)
        => _hrmService.CreatePayrollRunAsync(request, ct);

    [HttpPost("payroll-runs/{runId:guid}/finalize")]
    [RequirePermission("hrm.payroll.run")]
    public Task<HrmPayrollRunViewModel> FinalizePayrollRun(Guid runId, CancellationToken ct)
        => _hrmService.FinalizePayrollRunAsync(runId, ct);

    [HttpPut("payroll-runs/{runId:guid}")]
    [RequirePermission("hrm.payroll.run")]
    public Task<HrmPayrollRunViewModel> UpdatePayrollRun(Guid runId, [FromBody] UpdateHrmPayrollRunRequest request, CancellationToken ct)
        => _hrmService.UpdatePayrollRunAsync(runId, request, ct);

    [HttpDelete("payroll-runs/{runId:guid}")]
    [RequirePermission("hrm.payroll.run")]
    public async Task<IActionResult> DeletePayrollRun(Guid runId, CancellationToken ct)
    {
        await _hrmService.DeletePayrollRunAsync(runId, ct);
        return NoContent();
    }

    [HttpGet("loans")]
    [RequirePermission("hrm.payroll.run")]
    public Task<IReadOnlyList<HrmEmployeeLoanViewModel>> GetLoans(CancellationToken ct)
        => _hrmService.GetLoansAsync(ct);

    [HttpPost("loans")]
    [RequirePermission("hrm.payroll.run")]
    public Task<HrmEmployeeLoanViewModel> CreateLoan([FromBody] CreateHrmEmployeeLoanRequest request, CancellationToken ct)
        => _hrmService.CreateLoanAsync(request, ct);

    [HttpPut("loans/{loanId:guid}")]
    [RequirePermission("hrm.payroll.run")]
    public Task<HrmEmployeeLoanViewModel> UpdateLoan(Guid loanId, [FromBody] UpdateHrmEmployeeLoanRequest request, CancellationToken ct)
        => _hrmService.UpdateLoanAsync(loanId, request, ct);

    [HttpDelete("loans/{loanId:guid}")]
    [RequirePermission("hrm.payroll.run")]
    public async Task<IActionResult> DeleteLoan(Guid loanId, CancellationToken ct)
    {
        await _hrmService.DeleteLoanAsync(loanId, ct);
        return NoContent();
    }

    [HttpGet("recruitment/openings")]
    [RequirePermission("hrm.employees.manage")]
    public Task<IReadOnlyList<HrmJobOpeningViewModel>> GetJobOpenings(CancellationToken ct)
        => _hrmService.GetJobOpeningsAsync(ct);

    [HttpPost("recruitment/openings")]
    [RequirePermission("hrm.employees.manage")]
    public Task<HrmJobOpeningViewModel> CreateJobOpening([FromBody] CreateHrmJobOpeningRequest request, CancellationToken ct)
        => _hrmService.CreateJobOpeningAsync(request, ct);

    [HttpPut("recruitment/openings/{openingId:guid}")]
    [RequirePermission("hrm.employees.manage")]
    public Task<HrmJobOpeningViewModel> UpdateJobOpening(Guid openingId, [FromBody] UpdateHrmJobOpeningRequest request, CancellationToken ct)
        => _hrmService.UpdateJobOpeningAsync(openingId, request, ct);

    [HttpDelete("recruitment/openings/{openingId:guid}")]
    [RequirePermission("hrm.employees.manage")]
    public async Task<IActionResult> DeleteJobOpening(Guid openingId, CancellationToken ct)
    {
        await _hrmService.DeleteJobOpeningAsync(openingId, ct);
        return NoContent();
    }

    [HttpGet("recruitment/candidates")]
    [RequirePermission("hrm.employees.manage")]
    public Task<IReadOnlyList<HrmCandidateViewModel>> GetCandidates(CancellationToken ct)
        => _hrmService.GetCandidatesAsync(ct);

    [HttpPost("recruitment/candidates")]
    [RequirePermission("hrm.employees.manage")]
    public Task<HrmCandidateViewModel> CreateCandidate([FromBody] CreateHrmCandidateRequest request, CancellationToken ct)
        => _hrmService.CreateCandidateAsync(request, ct);

    [HttpPut("recruitment/candidates/{candidateId:guid}/stage")]
    [RequirePermission("hrm.employees.manage")]
    public Task<HrmCandidateViewModel> UpdateCandidateStage(Guid candidateId, [FromBody] UpdateHrmCandidateStageRequest request, CancellationToken ct)
        => _hrmService.UpdateCandidateStageAsync(candidateId, request, ct);

    [HttpPut("recruitment/candidates/{candidateId:guid}")]
    [RequirePermission("hrm.employees.manage")]
    public Task<HrmCandidateViewModel> UpdateCandidate(Guid candidateId, [FromBody] UpdateHrmCandidateRequest request, CancellationToken ct)
        => _hrmService.UpdateCandidateAsync(candidateId, request, ct);

    [HttpDelete("recruitment/candidates/{candidateId:guid}")]
    [RequirePermission("hrm.employees.manage")]
    public async Task<IActionResult> DeleteCandidate(Guid candidateId, CancellationToken ct)
    {
        await _hrmService.DeleteCandidateAsync(candidateId, ct);
        return NoContent();
    }

    [HttpGet("onboarding-tasks")]
    [RequirePermission("hrm.employees.manage")]
    public Task<IReadOnlyList<HrmOnboardingTaskViewModel>> GetOnboardingTasks(CancellationToken ct)
        => _hrmService.GetOnboardingTasksAsync(ct);

    [HttpPost("onboarding-tasks")]
    [RequirePermission("hrm.employees.manage")]
    public Task<HrmOnboardingTaskViewModel> CreateOnboardingTask([FromBody] CreateHrmOnboardingTaskRequest request, CancellationToken ct)
        => _hrmService.CreateOnboardingTaskAsync(request, ct);

    [HttpPut("onboarding-tasks/{taskId:guid}")]
    [RequirePermission("hrm.employees.manage")]
    public Task<HrmOnboardingTaskViewModel> UpdateOnboardingTask(Guid taskId, [FromBody] UpdateHrmOnboardingTaskRequest request, CancellationToken ct)
        => _hrmService.UpdateOnboardingTaskAsync(taskId, request, ct);

    [HttpDelete("onboarding-tasks/{taskId:guid}")]
    [RequirePermission("hrm.employees.manage")]
    public async Task<IActionResult> DeleteOnboardingTask(Guid taskId, CancellationToken ct)
    {
        await _hrmService.DeleteOnboardingTaskAsync(taskId, ct);
        return NoContent();
    }

    [HttpPost("onboarding-tasks/{taskId:guid}/toggle")]
    [RequirePermission("hrm.employees.manage")]
    public Task<HrmOnboardingTaskViewModel> ToggleOnboardingTask(Guid taskId, CancellationToken ct)
        => _hrmService.ToggleOnboardingTaskAsync(taskId, ct);

    [HttpGet("talent/courses")]
    [RequirePermission("hrm.employees.manage")]
    public Task<IReadOnlyList<HrmTrainingCourseViewModel>> GetTrainingCourses(CancellationToken ct)
        => _hrmService.GetTrainingCoursesAsync(ct);

    [HttpPost("talent/courses")]
    [RequirePermission("hrm.employees.manage")]
    public Task<HrmTrainingCourseViewModel> CreateTrainingCourse([FromBody] CreateHrmTrainingCourseRequest request, CancellationToken ct)
        => _hrmService.CreateTrainingCourseAsync(request, ct);

    [HttpPut("talent/courses/{courseId:guid}")]
    [RequirePermission("hrm.employees.manage")]
    public Task<HrmTrainingCourseViewModel> UpdateTrainingCourse(Guid courseId, [FromBody] UpdateHrmTrainingCourseRequest request, CancellationToken ct)
        => _hrmService.UpdateTrainingCourseAsync(courseId, request, ct);

    [HttpDelete("talent/courses/{courseId:guid}")]
    [RequirePermission("hrm.employees.manage")]
    public async Task<IActionResult> DeleteTrainingCourse(Guid courseId, CancellationToken ct)
    {
        await _hrmService.DeleteTrainingCourseAsync(courseId, ct);
        return NoContent();
    }

    [HttpGet("talent/surveys")]
    [RequirePermission("hrm.employees.manage")]
    public Task<IReadOnlyList<HrmEngagementSurveyViewModel>> GetEngagementSurveys(CancellationToken ct)
        => _hrmService.GetEngagementSurveysAsync(ct);

    [HttpPost("talent/surveys")]
    [RequirePermission("hrm.employees.manage")]
    public Task<HrmEngagementSurveyViewModel> CreateEngagementSurvey([FromBody] CreateHrmEngagementSurveyRequest request, CancellationToken ct)
        => _hrmService.CreateEngagementSurveyAsync(request, ct);

    [HttpPut("talent/surveys/{surveyId:guid}")]
    [RequirePermission("hrm.employees.manage")]
    public Task<HrmEngagementSurveyViewModel> UpdateEngagementSurvey(Guid surveyId, [FromBody] UpdateHrmEngagementSurveyRequest request, CancellationToken ct)
        => _hrmService.UpdateEngagementSurveyAsync(surveyId, request, ct);

    [HttpDelete("talent/surveys/{surveyId:guid}")]
    [RequirePermission("hrm.employees.manage")]
    public async Task<IActionResult> DeleteEngagementSurvey(Guid surveyId, CancellationToken ct)
    {
        await _hrmService.DeleteEngagementSurveyAsync(surveyId, ct);
        return NoContent();
    }

    [HttpGet("talent/goals")]
    [RequirePermission("hrm.employees.manage")]
    public Task<IReadOnlyList<HrmGoalSummaryViewModel>> GetGoals(CancellationToken ct)
        => _hrmService.GetGoalSummariesAsync(ct);

    [HttpGet("compliance")]
    [RequirePermission("hrm.employees.manage")]
    public Task<IReadOnlyList<HrmComplianceRecordViewModel>> GetCompliance([FromQuery] string? recordType, CancellationToken ct)
        => _hrmService.GetComplianceRecordsAsync(recordType, ct);

    [HttpPost("compliance")]
    [RequirePermission("hrm.employees.manage")]
    public Task<HrmComplianceRecordViewModel> CreateCompliance([FromBody] CreateHrmComplianceRecordRequest request, CancellationToken ct)
        => _hrmService.CreateComplianceRecordAsync(request, ct);

    [HttpPut("compliance/{recordId:guid}")]
    [RequirePermission("hrm.employees.manage")]
    public Task<HrmComplianceRecordViewModel> UpdateCompliance(Guid recordId, [FromBody] UpdateHrmComplianceRecordRequest request, CancellationToken ct)
        => _hrmService.UpdateComplianceRecordAsync(recordId, request, ct);

    [HttpDelete("compliance/{recordId:guid}")]
    [RequirePermission("hrm.employees.manage")]
    public async Task<IActionResult> DeleteCompliance(Guid recordId, CancellationToken ct)
    {
        await _hrmService.DeleteComplianceRecordAsync(recordId, ct);
        return NoContent();
    }

    [HttpPut("compliance/{recordId:guid}/status")]
    [RequirePermission("hrm.employees.manage")]
    public Task<HrmComplianceRecordViewModel> UpdateComplianceStatus(Guid recordId, [FromBody] UpdateHrmComplianceStatusRequest request, CancellationToken ct)
        => _hrmService.UpdateComplianceStatusAsync(recordId, request.Status, ct);

    // Phase 1: KPI Evaluation Cycles & Criteria
    [HttpGet("kpi/cycles")]
    [RequirePermission("hrm.employees.manage")]
    public Task<IReadOnlyList<HrmKpiCycleViewModel>> GetKpiCycles(CancellationToken ct)
        => _hrmService.GetKpiCyclesAsync(ct);

    [HttpPost("kpi/cycles")]
    [RequirePermission("hrm.employees.manage")]
    public Task<HrmKpiCycleViewModel> CreateKpiCycle([FromBody] CreateHrmKpiCycleRequest request, CancellationToken ct)
        => _hrmService.CreateKpiCycleAsync(request, ct);

    [HttpPut("kpi/cycles/{cycleId:guid}")]
    [RequirePermission("hrm.employees.manage")]
    public Task<HrmKpiCycleViewModel> UpdateKpiCycle(Guid cycleId, [FromBody] UpdateHrmKpiCycleRequest request, CancellationToken ct)
        => _hrmService.UpdateKpiCycleAsync(cycleId, request, ct);

    [HttpDelete("kpi/cycles/{cycleId:guid}")]
    [RequirePermission("hrm.employees.manage")]
    public async Task<IActionResult> DeleteKpiCycle(Guid cycleId, CancellationToken ct)
    {
        await _hrmService.DeleteKpiCycleAsync(cycleId, ct);
        return NoContent();
    }

    [HttpGet("kpi/cycles/{cycleId:guid}/criteria")]
    [RequirePermission("hrm.employees.manage")]
    public Task<IReadOnlyList<HrmKpiCriterionViewModel>> GetKpiCriteria(Guid cycleId, CancellationToken ct)
        => _hrmService.GetKpiCriteriaAsync(cycleId, ct);

    [HttpPost("kpi/cycles/{cycleId:guid}/criteria")]
    [RequirePermission("hrm.employees.manage")]
    public Task<HrmKpiCriterionViewModel> CreateKpiCriterion(Guid cycleId, [FromBody] CreateHrmKpiCriterionRequest request, CancellationToken ct)
        => _hrmService.CreateKpiCriterionAsync(cycleId, request, ct);

    [HttpPut("kpi/criteria/{criterionId:guid}")]
    [RequirePermission("hrm.employees.manage")]
    public Task<HrmKpiCriterionViewModel> UpdateKpiCriterion(Guid criterionId, [FromBody] UpdateHrmKpiCriterionRequest request, CancellationToken ct)
        => _hrmService.UpdateKpiCriterionAsync(criterionId, request, ct);

    [HttpDelete("kpi/criteria/{criterionId:guid}")]
    [RequirePermission("hrm.employees.manage")]
    public async Task<IActionResult> DeleteKpiCriterion(Guid criterionId, CancellationToken ct)
    {
        await _hrmService.DeleteKpiCriterionAsync(criterionId, ct);
        return NoContent();
    }

    [HttpGet("kpi/cycles/{cycleId:guid}/submissions")]
    [RequirePermission("hrm.employees.manage")]
    public Task<IReadOnlyList<HrmKpiSubmissionViewModel>> GetKpiSubmissions(Guid cycleId, CancellationToken ct)
        => _hrmService.GetKpiSubmissionsAsync(cycleId, ct);

    // Phase 1: Company Calendar & Personal Schedule (HR View)
    [HttpGet("calendar-events")]
    [RequirePermission("hrm.attendance.manage")]
    public Task<IReadOnlyList<HrmCalendarEventViewModel>> GetCalendarEvents(
        [FromQuery] DateOnly? from,
        [FromQuery] DateOnly? to,
        [FromQuery] string? scope,
        CancellationToken ct)
        => _hrmService.GetCalendarEventsForHrmAsync(from, to, scope, ct);

    [HttpPost("calendar-events")]
    [RequirePermission("hrm.attendance.manage")]
    public Task<HrmCalendarEventViewModel> CreateCompanyCalendarEvent(
        [FromBody] CreateCompanyCalendarEventRequest request,
        CancellationToken ct)
    {
        Guid? userId = Guid.TryParse(User.FindFirst("sub")?.Value, out var parsed) ? parsed : null;
        var ownerName = User.Identity?.Name ?? User.FindFirst("name")?.Value ?? "HR Admin";
        return _hrmService.CreateCompanyCalendarEventAsync(request, userId, ownerName, ct);
    }

    [HttpPut("calendar-events/{eventId:guid}")]
    [RequirePermission("hrm.attendance.manage")]
    public Task<HrmCalendarEventViewModel> UpdateCompanyCalendarEvent(
        Guid eventId,
        [FromBody] UpdateCalendarEventRequest request,
        CancellationToken ct)
        => _hrmService.UpdateCompanyCalendarEventAsync(eventId, request, ct);

    [HttpDelete("calendar-events/{eventId:guid}")]
    [RequirePermission("hrm.attendance.manage")]
    public async Task<IActionResult> DeleteCompanyCalendarEvent(Guid eventId, CancellationToken ct)
    {
        await _hrmService.DeleteCompanyCalendarEventAsync(eventId, ct);
        return NoContent();
    }

    // Company Benefits Catalog (Cards)
    [HttpGet("benefits")]
    [RequirePermission("hrm.employees.manage")]
    public Task<IReadOnlyList<HrmBenefitItemViewModel>> GetBenefits(CancellationToken ct)
        => _hrmService.GetBenefitItemsAsync(activeOnly: false, ct);

    [HttpPost("benefits")]
    [RequirePermission("hrm.employees.manage")]
    public Task<HrmBenefitItemViewModel> CreateBenefit(
        [FromBody] CreateHrmBenefitItemRequest request,
        CancellationToken ct)
        => _hrmService.CreateBenefitItemAsync(request, ct);

    [HttpPut("benefits/{benefitId:guid}")]
    [RequirePermission("hrm.employees.manage")]
    public Task<HrmBenefitItemViewModel> UpdateBenefit(
        Guid benefitId,
        [FromBody] UpdateHrmBenefitItemRequest request,
        CancellationToken ct)
        => _hrmService.UpdateBenefitItemAsync(benefitId, request, ct);

    [HttpDelete("benefits/{benefitId:guid}")]
    [RequirePermission("hrm.employees.manage")]
    public async Task<IActionResult> DeleteBenefit(Guid benefitId, CancellationToken ct)
    {
        await _hrmService.DeleteBenefitItemAsync(benefitId, ct);
        return NoContent();
    }
}
