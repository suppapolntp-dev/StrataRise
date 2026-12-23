namespace StrataRise.Application.Features.Hrm;

public sealed record HrmEmployeeViewModel(
    Guid Id,
    string EmployeeCode,
    string FullNameTh,
    string FullNameEn,
    string Email,
    string Phone,
    string DepartmentName,
    string PositionTitle,
    string WorkLocation,
    DateOnly JoinedDate,
    string EmploymentStatus,
    decimal LeaveAnnualBalance,
    decimal LeaveSickBalance,
    decimal LeavePersonalBalance,
    decimal WelfareMedicalLimit,
    decimal WelfareMedicalUsed);

public sealed record CreateHrmEmployeeRequest(
    string EmployeeCode,
    string FullNameTh,
    string FullNameEn,
    string Email,
    string Phone,
    string DepartmentName,
    string PositionTitle,
    string WorkLocation,
    DateOnly JoinedDate,
    string EmploymentStatus = "ACTIVE");

public sealed record UpdateHrmEmployeeRequest(
    string FullNameTh,
    string FullNameEn,
    string Email,
    string Phone,
    string DepartmentName,
    string PositionTitle,
    string WorkLocation,
    DateOnly JoinedDate,
    string EmploymentStatus,
    decimal LeaveAnnualBalance,
    decimal LeaveSickBalance,
    decimal LeavePersonalBalance,
    decimal WelfareMedicalLimit);

public sealed record HrmPositionViewModel(
    Guid Id,
    string DepartmentName,
    string PositionCode,
    string TitleTh,
    string TitleEn,
    string GradeLevel,
    int BudgetedHeadcount,
    int FilledHeadcount,
    decimal SalaryMin,
    decimal SalaryMax,
    bool IsActive);

public sealed record CreateHrmPositionRequest(
    string DepartmentName,
    string PositionCode,
    string TitleTh,
    string TitleEn,
    string GradeLevel,
    int BudgetedHeadcount,
    int FilledHeadcount,
    decimal SalaryMin,
    decimal SalaryMax);

public sealed record UpdateHrmPositionRequest(
    string DepartmentName,
    string TitleTh,
    string TitleEn,
    string GradeLevel,
    int BudgetedHeadcount,
    int FilledHeadcount,
    decimal SalaryMin,
    decimal SalaryMax,
    bool IsActive);

public sealed record HrmContingentWorkerViewModel(
    Guid Id,
    string WorkerCode,
    string FullName,
    string AgencyName,
    string ContractType,
    string DepartmentName,
    decimal DailyRate,
    DateOnly StartDate,
    DateOnly? EndDate,
    string Status);

public sealed record CreateHrmContingentWorkerRequest(
    string WorkerCode,
    string FullName,
    string AgencyName,
    string ContractType,
    string DepartmentName,
    decimal DailyRate,
    DateOnly StartDate,
    DateOnly? EndDate);

public sealed record UpdateHrmContingentWorkerRequest(
    string FullName,
    string AgencyName,
    string ContractType,
    string DepartmentName,
    decimal DailyRate,
    DateOnly StartDate,
    DateOnly? EndDate,
    string Status);

public sealed record HrmShiftAssignmentViewModel(
    Guid Id,
    Guid? EmployeeProfileId,
    string EmployeeName,
    string DepartmentName,
    DateOnly WorkDate,
    string ShiftCode,
    string ShiftName,
    string StartTime,
    string EndTime,
    string Status);

public sealed record CreateHrmShiftAssignmentRequest(
    Guid? EmployeeProfileId,
    string EmployeeName,
    string DepartmentName,
    DateOnly WorkDate,
    string ShiftCode,
    string ShiftName,
    string StartTime,
    string EndTime);

public sealed record UpdateHrmShiftAssignmentRequest(
    string EmployeeName,
    string DepartmentName,
    DateOnly WorkDate,
    string ShiftCode,
    string ShiftName,
    string StartTime,
    string EndTime,
    string Status);

public sealed record HrmAttendanceExceptionViewModel(
    Guid Id,
    DateOnly WorkDate,
    string EmployeeName,
    string DepartmentName,
    string WorkMode,
    string Status,
    decimal? TotalHours,
    string? Note);

public sealed record HrmOvertimeSummaryViewModel(
    Guid Id,
    string ReferenceCode,
    string EmployeeName,
    DateOnly WorkDate,
    string StartTime,
    string EndTime,
    decimal Hours,
    string Reason,
    string Status);

public sealed record HrmPayrollRunViewModel(
    Guid Id,
    string PeriodCode,
    DateOnly PayDate,
    int EmployeeCount,
    decimal GrossTotal,
    decimal SocialSecurityTotal,
    decimal TaxPnd1Total,
    decimal PvdTotal,
    decimal LoanDeductionTotal,
    decimal NetTotal,
    string Status);

public sealed record CreateHrmPayrollRunRequest(
    string PeriodCode,
    DateOnly PayDate,
    decimal AverageBaseSalary);

public sealed record UpdateHrmPayrollRunRequest(
    DateOnly PayDate,
    int EmployeeCount,
    decimal GrossTotal,
    decimal SocialSecurityTotal,
    decimal TaxPnd1Total,
    decimal PvdTotal,
    decimal LoanDeductionTotal,
    decimal NetTotal,
    string Status);

public sealed record HrmEmployeeLoanViewModel(
    Guid Id,
    Guid? EmployeeProfileId,
    string EmployeeName,
    string LoanCode,
    string LoanType,
    decimal PrincipalAmount,
    decimal RemainingBalance,
    decimal MonthlyInstallment,
    string Status);

public sealed record CreateHrmEmployeeLoanRequest(
    Guid? EmployeeProfileId,
    string EmployeeName,
    string LoanCode,
    string LoanType,
    decimal PrincipalAmount,
    decimal MonthlyInstallment);

public sealed record UpdateHrmEmployeeLoanRequest(
    string EmployeeName,
    string LoanType,
    decimal PrincipalAmount,
    decimal RemainingBalance,
    decimal MonthlyInstallment,
    string Status);

public sealed record HrmJobOpeningViewModel(
    Guid Id,
    string OpeningCode,
    string Title,
    string DepartmentName,
    int Headcount,
    string Status,
    int CandidateCount);

public sealed record CreateHrmJobOpeningRequest(
    string OpeningCode,
    string Title,
    string DepartmentName,
    int Headcount);

public sealed record UpdateHrmJobOpeningRequest(
    string Title,
    string DepartmentName,
    int Headcount,
    string Status);

public sealed record HrmCandidateViewModel(
    Guid Id,
    Guid JobOpeningId,
    string OpeningTitle,
    string FullName,
    string Email,
    string Stage,
    int Score,
    string Notes);

public sealed record CreateHrmCandidateRequest(
    Guid JobOpeningId,
    string FullName,
    string Email,
    int Score,
    string Notes);

public sealed record UpdateHrmCandidateStageRequest(
    string Stage,
    int? Score,
    string? Notes);

public sealed record UpdateHrmCandidateRequest(
    string FullName,
    string Email,
    string Stage,
    int Score,
    string Notes);

public sealed record HrmOnboardingTaskViewModel(
    Guid Id,
    string EmployeeName,
    string FlowType,
    string TaskTitle,
    string OwnerRole,
    DateOnly DueDate,
    bool IsCompleted);

public sealed record CreateHrmOnboardingTaskRequest(
    string EmployeeName,
    string FlowType,
    string TaskTitle,
    string OwnerRole,
    DateOnly DueDate);

public sealed record UpdateHrmOnboardingTaskRequest(
    string EmployeeName,
    string FlowType,
    string TaskTitle,
    string OwnerRole,
    DateOnly DueDate,
    bool IsCompleted);

public sealed record HrmTrainingCourseViewModel(
    Guid Id,
    string CourseCode,
    string Title,
    string Category,
    decimal Hours,
    int EnrolledCount,
    decimal CompletionRate,
    string Status);

public sealed record CreateHrmTrainingCourseRequest(
    string CourseCode,
    string Title,
    string Category,
    decimal Hours,
    int EnrolledCount);

public sealed record UpdateHrmTrainingCourseRequest(
    string Title,
    string Category,
    decimal Hours,
    int EnrolledCount,
    decimal CompletionRate,
    string Status);

public sealed record HrmEngagementSurveyViewModel(
    Guid Id,
    string SurveyCode,
    string Title,
    string PeriodCode,
    int ResponseCount,
    decimal AverageScore,
    string Status);

public sealed record CreateHrmEngagementSurveyRequest(
    string SurveyCode,
    string Title,
    string PeriodCode);

public sealed record UpdateHrmEngagementSurveyRequest(
    string Title,
    string PeriodCode,
    int ResponseCount,
    decimal AverageScore,
    string Status);

public sealed record HrmGoalSummaryViewModel(
    Guid Id,
    string CycleCode,
    string Level,
    string Title,
    string OwnerName,
    string MetricUnit,
    decimal TargetValue,
    decimal CurrentValue,
    decimal ProgressPercent,
    string Status);

public sealed record HrmComplianceRecordViewModel(
    Guid Id,
    string RecordType,
    string ReferenceCode,
    string Title,
    string SubjectName,
    string Severity,
    string Status,
    DateOnly EffectiveDate,
    string Notes);

public sealed record CreateHrmComplianceRecordRequest(
    string RecordType,
    string ReferenceCode,
    string Title,
    string SubjectName,
    string Severity,
    DateOnly EffectiveDate,
    string Notes);

public sealed record UpdateHrmComplianceStatusRequest(string Status);

public sealed record UpdateHrmComplianceRecordRequest(
    string RecordType,
    string Title,
    string SubjectName,
    string Severity,
    string Status,
    DateOnly EffectiveDate,
    string Notes);

public sealed record PayrollCalculationResult(
    int EmployeeCount,
    decimal GrossTotal,
    decimal SocialSecurityTotal,
    decimal TaxPnd1Total,
    decimal PvdTotal,
    decimal LoanDeductionTotal,
    decimal NetTotal);
