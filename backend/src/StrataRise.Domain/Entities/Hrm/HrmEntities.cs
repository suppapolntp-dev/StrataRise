using StrataRise.Domain.Common;

namespace StrataRise.Domain.Entities.Hrm;

public static class HrmPayrollStatuses
{
    public const string Draft = "DRAFT";
    public const string Approved = "APPROVED";
    public const string Paid = "PAID";
}

public static class HrmCandidateStages
{
    public const string Applied = "APPLIED";
    public const string Screening = "SCREENING";
    public const string Interview = "INTERVIEW";
    public const string Offer = "OFFER";
    public const string Hired = "HIRED";
    public const string Rejected = "REJECTED";
}

public static class HrmFlowTypes
{
    public const string Onboarding = "ONBOARDING";
    public const string Offboarding = "OFFBOARDING";
}

public static class HrmComplianceRecordTypes
{
    public const string Welfare = "WELFARE";
    public const string Disciplinary = "DISCIPLINARY";
    public const string LaborLaw = "LABOR_LAW";
}

public sealed class HrmPosition : TenantScopedEntity
{
    private HrmPosition() { }

    public string DepartmentName { get; private set; } = string.Empty;
    public string PositionCode { get; private set; } = string.Empty;
    public string TitleTh { get; private set; } = string.Empty;
    public string TitleEn { get; private set; } = string.Empty;
    public string GradeLevel { get; private set; } = string.Empty;
    public int BudgetedHeadcount { get; private set; }
    public int FilledHeadcount { get; private set; }
    public decimal SalaryMin { get; private set; }
    public decimal SalaryMax { get; private set; }
    public bool IsActive { get; private set; } = true;

    public static HrmPosition Create(
        Guid tenantId,
        string departmentName,
        string positionCode,
        string titleTh,
        string titleEn,
        string gradeLevel,
        int budgetedHeadcount,
        int filledHeadcount,
        decimal salaryMin,
        decimal salaryMax,
        bool isActive = true)
    {
        return new HrmPosition
        {
            Id = Guid.NewGuid(),
            TenantId = tenantId,
            DepartmentName = departmentName.Trim(),
            PositionCode = positionCode.Trim().ToUpperInvariant(),
            TitleTh = titleTh.Trim(),
            TitleEn = titleEn.Trim(),
            GradeLevel = gradeLevel.Trim().ToUpperInvariant(),
            BudgetedHeadcount = Math.Max(0, budgetedHeadcount),
            FilledHeadcount = Math.Max(0, filledHeadcount),
            SalaryMin = Math.Max(0, salaryMin),
            SalaryMax = Math.Max(salaryMin, salaryMax),
            IsActive = isActive,
            CreatedAt = DateTimeOffset.UtcNow
        };
    }

    public void Update(
        string departmentName,
        string titleTh,
        string titleEn,
        string gradeLevel,
        int budgetedHeadcount,
        int filledHeadcount,
        decimal salaryMin,
        decimal salaryMax,
        bool isActive)
    {
        DepartmentName = departmentName.Trim();
        TitleTh = titleTh.Trim();
        TitleEn = titleEn.Trim();
        GradeLevel = gradeLevel.Trim().ToUpperInvariant();
        BudgetedHeadcount = Math.Max(0, budgetedHeadcount);
        FilledHeadcount = Math.Max(0, filledHeadcount);
        SalaryMin = Math.Max(0m, salaryMin);
        SalaryMax = Math.Max(salaryMin, salaryMax);
        IsActive = isActive;
        UpdatedAt = DateTimeOffset.UtcNow;
    }
}


public sealed class HrmContingentWorker : TenantScopedEntity
{
    private HrmContingentWorker() { }

    public string WorkerCode { get; private set; } = string.Empty;
    public string FullName { get; private set; } = string.Empty;
    public string AgencyName { get; private set; } = string.Empty;
    public string ContractType { get; private set; } = "CONTRACT";
    public string DepartmentName { get; private set; } = string.Empty;
    public decimal DailyRate { get; private set; }
    public DateOnly StartDate { get; private set; }
    public DateOnly? EndDate { get; private set; }
    public string Status { get; private set; } = "ACTIVE";

    public static HrmContingentWorker Create(
        Guid tenantId,
        string workerCode,
        string fullName,
        string agencyName,
        string contractType,
        string departmentName,
        decimal dailyRate,
        DateOnly startDate,
        DateOnly? endDate = null,
        string status = "ACTIVE")
    {
        return new HrmContingentWorker
        {
            Id = Guid.NewGuid(),
            TenantId = tenantId,
            WorkerCode = workerCode.Trim().ToUpperInvariant(),
            FullName = fullName.Trim(),
            AgencyName = agencyName.Trim(),
            ContractType = contractType.Trim().ToUpperInvariant(),
            DepartmentName = departmentName.Trim(),
            DailyRate = Math.Max(0, dailyRate),
            StartDate = startDate,
            EndDate = endDate,
            Status = status.Trim().ToUpperInvariant(),
            CreatedAt = DateTimeOffset.UtcNow
        };
    }

    public void Update(
        string fullName,
        string agencyName,
        string contractType,
        string departmentName,
        decimal dailyRate,
        DateOnly startDate,
        DateOnly? endDate,
        string status)
    {
        FullName = fullName.Trim();
        AgencyName = agencyName.Trim();
        ContractType = contractType.Trim().ToUpperInvariant();
        DepartmentName = departmentName.Trim();
        DailyRate = Math.Max(0m, dailyRate);
        StartDate = startDate;
        EndDate = endDate;
        Status = status.Trim().ToUpperInvariant();
        UpdatedAt = DateTimeOffset.UtcNow;
    }
}

public sealed class HrmShiftAssignment : TenantScopedEntity
{
    private HrmShiftAssignment() { }

    public Guid? EmployeeProfileId { get; private set; }
    public string EmployeeName { get; private set; } = string.Empty;
    public string DepartmentName { get; private set; } = string.Empty;
    public DateOnly WorkDate { get; private set; }
    public string ShiftCode { get; private set; } = string.Empty;
    public string ShiftName { get; private set; } = string.Empty;
    public string StartTime { get; private set; } = "09:00";
    public string EndTime { get; private set; } = "18:00";
    public string Status { get; private set; } = "SCHEDULED";

    public static HrmShiftAssignment Create(
        Guid tenantId,
        Guid? employeeProfileId,
        string employeeName,
        string departmentName,
        DateOnly workDate,
        string shiftCode,
        string shiftName,
        string startTime,
        string endTime,
        string status = "SCHEDULED")
    {
        return new HrmShiftAssignment
        {
            Id = Guid.NewGuid(),
            TenantId = tenantId,
            EmployeeProfileId = employeeProfileId,
            EmployeeName = employeeName.Trim(),
            DepartmentName = departmentName.Trim(),
            WorkDate = workDate,
            ShiftCode = shiftCode.Trim().ToUpperInvariant(),
            ShiftName = shiftName.Trim(),
            StartTime = startTime.Trim(),
            EndTime = endTime.Trim(),
            Status = status.Trim().ToUpperInvariant(),
            CreatedAt = DateTimeOffset.UtcNow
        };
    }

    public void Update(
        string employeeName,
        string departmentName,
        DateOnly workDate,
        string shiftCode,
        string shiftName,
        string startTime,
        string endTime,
        string status)
    {
        EmployeeName = employeeName.Trim();
        DepartmentName = departmentName.Trim();
        WorkDate = workDate;
        ShiftCode = shiftCode.Trim().ToUpperInvariant();
        ShiftName = shiftName.Trim();
        StartTime = startTime.Trim();
        EndTime = endTime.Trim();
        Status = status.Trim().ToUpperInvariant();
        UpdatedAt = DateTimeOffset.UtcNow;
    }
}

public sealed class HrmPayrollRun : TenantScopedEntity
{
    private HrmPayrollRun() { }

    public string PeriodCode { get; private set; } = string.Empty;
    public DateOnly PayDate { get; private set; }
    public int EmployeeCount { get; private set; }
    public decimal GrossTotal { get; private set; }
    public decimal SocialSecurityTotal { get; private set; }
    public decimal TaxPnd1Total { get; private set; }
    public decimal PvdTotal { get; private set; }
    public decimal LoanDeductionTotal { get; private set; }
    public decimal NetTotal { get; private set; }
    public string Status { get; private set; } = HrmPayrollStatuses.Draft;

    public static HrmPayrollRun Create(
        Guid tenantId,
        string periodCode,
        DateOnly payDate,
        int employeeCount,
        decimal grossTotal,
        decimal socialSecurityTotal,
        decimal taxPnd1Total,
        decimal pvdTotal,
        decimal loanDeductionTotal,
        decimal netTotal,
        string status = HrmPayrollStatuses.Draft)
    {
        return new HrmPayrollRun
        {
            Id = Guid.NewGuid(),
            TenantId = tenantId,
            PeriodCode = periodCode.Trim().ToUpperInvariant(),
            PayDate = payDate,
            EmployeeCount = employeeCount,
            GrossTotal = grossTotal,
            SocialSecurityTotal = socialSecurityTotal,
            TaxPnd1Total = taxPnd1Total,
            PvdTotal = pvdTotal,
            LoanDeductionTotal = loanDeductionTotal,
            NetTotal = netTotal,
            Status = status.Trim().ToUpperInvariant(),
            CreatedAt = DateTimeOffset.UtcNow
        };
    }

    public void FinalizeRun(string targetStatus = HrmPayrollStatuses.Paid)
    {
        if (Status == HrmPayrollStatuses.Paid)
        {
            return;
        }

        Status = targetStatus.Trim().ToUpperInvariant();
        UpdatedAt = DateTimeOffset.UtcNow;
    }

    public void UpdateDraft(
        DateOnly payDate,
        int employeeCount,
        decimal grossTotal,
        decimal socialSecurityTotal,
        decimal taxPnd1Total,
        decimal pvdTotal,
        decimal loanDeductionTotal,
        decimal netTotal,
        string status)
    {
        if (Status == HrmPayrollStatuses.Paid)
        {
            throw new DomainException("Paid payroll runs cannot be edited.");
        }

        PayDate = payDate;
        EmployeeCount = Math.Max(0, employeeCount);
        GrossTotal = Math.Max(0m, grossTotal);
        SocialSecurityTotal = Math.Max(0m, socialSecurityTotal);
        TaxPnd1Total = Math.Max(0m, taxPnd1Total);
        PvdTotal = Math.Max(0m, pvdTotal);
        LoanDeductionTotal = Math.Max(0m, loanDeductionTotal);
        NetTotal = Math.Max(0m, netTotal);
        Status = status.Trim().ToUpperInvariant();
        UpdatedAt = DateTimeOffset.UtcNow;
    }
}

public sealed class HrmEmployeeLoan : TenantScopedEntity
{
    private HrmEmployeeLoan() { }

    public Guid? EmployeeProfileId { get; private set; }
    public string EmployeeName { get; private set; } = string.Empty;
    public string LoanCode { get; private set; } = string.Empty;
    public string LoanType { get; private set; } = "WELFARE";
    public decimal PrincipalAmount { get; private set; }
    public decimal RemainingBalance { get; private set; }
    public decimal MonthlyInstallment { get; private set; }
    public string Status { get; private set; } = "ACTIVE";

    public static HrmEmployeeLoan Create(
        Guid tenantId,
        Guid? employeeProfileId,
        string employeeName,
        string loanCode,
        string loanType,
        decimal principalAmount,
        decimal remainingBalance,
        decimal monthlyInstallment,
        string status = "ACTIVE")
    {
        return new HrmEmployeeLoan
        {
            Id = Guid.NewGuid(),
            TenantId = tenantId,
            EmployeeProfileId = employeeProfileId,
            EmployeeName = employeeName.Trim(),
            LoanCode = loanCode.Trim().ToUpperInvariant(),
            LoanType = loanType.Trim().ToUpperInvariant(),
            PrincipalAmount = Math.Max(0, principalAmount),
            RemainingBalance = Math.Max(0, remainingBalance),
            MonthlyInstallment = Math.Max(0, monthlyInstallment),
            Status = status.Trim().ToUpperInvariant(),
            CreatedAt = DateTimeOffset.UtcNow
        };
    }

    public void Update(
        string employeeName,
        string loanType,
        decimal principalAmount,
        decimal remainingBalance,
        decimal monthlyInstallment,
        string status)
    {
        EmployeeName = employeeName.Trim();
        LoanType = loanType.Trim().ToUpperInvariant();
        PrincipalAmount = Math.Max(0m, principalAmount);
        RemainingBalance = Math.Clamp(remainingBalance, 0m, PrincipalAmount);
        MonthlyInstallment = Math.Max(0m, monthlyInstallment);
        Status = status.Trim().ToUpperInvariant();
        UpdatedAt = DateTimeOffset.UtcNow;
    }
}

public sealed class HrmJobOpening : TenantScopedEntity
{
    private HrmJobOpening() { }

    public string OpeningCode { get; private set; } = string.Empty;
    public string Title { get; private set; } = string.Empty;
    public string DepartmentName { get; private set; } = string.Empty;
    public int Headcount { get; private set; } = 1;
    public string Status { get; private set; } = "OPEN";

    public static HrmJobOpening Create(
        Guid tenantId,
        string openingCode,
        string title,
        string departmentName,
        int headcount,
        string status = "OPEN")
    {
        return new HrmJobOpening
        {
            Id = Guid.NewGuid(),
            TenantId = tenantId,
            OpeningCode = openingCode.Trim().ToUpperInvariant(),
            Title = title.Trim(),
            DepartmentName = departmentName.Trim(),
            Headcount = Math.Max(1, headcount),
            Status = status.Trim().ToUpperInvariant(),
            CreatedAt = DateTimeOffset.UtcNow
        };
    }

    public void Update(string title, string departmentName, int headcount, string status)
    {
        Title = title.Trim();
        DepartmentName = departmentName.Trim();
        Headcount = Math.Max(1, headcount);
        Status = status.Trim().ToUpperInvariant();
        UpdatedAt = DateTimeOffset.UtcNow;
    }
}

public sealed class HrmCandidate : TenantScopedEntity
{
    private HrmCandidate() { }

    public Guid JobOpeningId { get; private set; }
    public string FullName { get; private set; } = string.Empty;
    public string Email { get; private set; } = string.Empty;
    public string Phone { get; private set; } = string.Empty;
    public Guid? ResumeAttachmentId { get; private set; }
    public string ResumeFileName { get; private set; } = string.Empty;
    public string Stage { get; private set; } = HrmCandidateStages.Applied;
    public int Score { get; private set; }
    public string Notes { get; private set; } = string.Empty;

    public static HrmCandidate Create(
        Guid tenantId,
        Guid jobOpeningId,
        string fullName,
        string email,
        string stage = HrmCandidateStages.Applied,
        int score = 0,
        string notes = "",
        string phone = "",
        Guid? resumeAttachmentId = null,
        string resumeFileName = "")
    {
        return new HrmCandidate
        {
            Id = Guid.NewGuid(),
            TenantId = tenantId,
            JobOpeningId = jobOpeningId,
            FullName = fullName.Trim(),
            Email = email.Trim().ToLowerInvariant(),
            Phone = phone.Trim(),
            ResumeAttachmentId = resumeAttachmentId,
            ResumeFileName = resumeFileName.Trim(),
            Stage = stage.Trim().ToUpperInvariant(),
            Score = Math.Clamp(score, 0, 100),
            Notes = notes.Trim(),
            CreatedAt = DateTimeOffset.UtcNow
        };
    }

    public void AttachResume(Guid attachmentId, string fileName)
    {
        ResumeAttachmentId = attachmentId;
        ResumeFileName = fileName.Trim();
        UpdatedAt = DateTimeOffset.UtcNow;
    }

    public void UpdateStage(string stage, int? score, string? notes)
    {
        Stage = stage.Trim().ToUpperInvariant();
        if (score.HasValue)
        {
            Score = Math.Clamp(score.Value, 0, 100);
        }
        if (notes is not null)
        {
            Notes = notes.Trim();
        }
        UpdatedAt = DateTimeOffset.UtcNow;
    }

    public void Update(string fullName, string email, string stage, int score, string notes)
    {
        FullName = fullName.Trim();
        Email = email.Trim().ToLowerInvariant();
        Stage = stage.Trim().ToUpperInvariant();
        Score = Math.Clamp(score, 0, 100);
        Notes = notes.Trim();
        UpdatedAt = DateTimeOffset.UtcNow;
    }
}

public sealed class HrmOnboardingTask : TenantScopedEntity
{
    private HrmOnboardingTask() { }

    public string EmployeeName { get; private set; } = string.Empty;
    public string FlowType { get; private set; } = HrmFlowTypes.Onboarding;
    public string TaskTitle { get; private set; } = string.Empty;
    public string OwnerRole { get; private set; } = "HR";
    public DateOnly DueDate { get; private set; }
    public bool IsCompleted { get; private set; }

    public static HrmOnboardingTask Create(
        Guid tenantId,
        string employeeName,
        string flowType,
        string taskTitle,
        string ownerRole,
        DateOnly dueDate,
        bool isCompleted = false)
    {
        return new HrmOnboardingTask
        {
            Id = Guid.NewGuid(),
            TenantId = tenantId,
            EmployeeName = employeeName.Trim(),
            FlowType = flowType.Trim().ToUpperInvariant(),
            TaskTitle = taskTitle.Trim(),
            OwnerRole = ownerRole.Trim().ToUpperInvariant(),
            DueDate = dueDate,
            IsCompleted = isCompleted,
            CreatedAt = DateTimeOffset.UtcNow
        };
    }

    public void ToggleCompleted()
    {
        IsCompleted = !IsCompleted;
        UpdatedAt = DateTimeOffset.UtcNow;
    }

    public void Update(string employeeName, string flowType, string taskTitle, string ownerRole, DateOnly dueDate, bool isCompleted)
    {
        EmployeeName = employeeName.Trim();
        FlowType = flowType.Trim().ToUpperInvariant();
        TaskTitle = taskTitle.Trim();
        OwnerRole = ownerRole.Trim().ToUpperInvariant();
        DueDate = dueDate;
        IsCompleted = isCompleted;
        UpdatedAt = DateTimeOffset.UtcNow;
    }
}

public sealed class HrmTrainingCourse : TenantScopedEntity
{
    private HrmTrainingCourse() { }

    public string CourseCode { get; private set; } = string.Empty;
    public string Title { get; private set; } = string.Empty;
    public string Category { get; private set; } = "GENERAL";
    public decimal Hours { get; private set; }
    public int EnrolledCount { get; private set; }
    public decimal CompletionRate { get; private set; }
    public string Status { get; private set; } = "ACTIVE";

    public static HrmTrainingCourse Create(
        Guid tenantId,
        string courseCode,
        string title,
        string category,
        decimal hours,
        int enrolledCount = 0,
        decimal completionRate = 0m,
        string status = "ACTIVE")
    {
        return new HrmTrainingCourse
        {
            Id = Guid.NewGuid(),
            TenantId = tenantId,
            CourseCode = courseCode.Trim().ToUpperInvariant(),
            Title = title.Trim(),
            Category = category.Trim().ToUpperInvariant(),
            Hours = Math.Max(0, hours),
            EnrolledCount = Math.Max(0, enrolledCount),
            CompletionRate = Math.Clamp(completionRate, 0m, 100m),
            Status = status.Trim().ToUpperInvariant(),
            CreatedAt = DateTimeOffset.UtcNow
        };
    }

    public void Update(string title, string category, decimal hours, int enrolledCount, decimal completionRate, string status)
    {
        Title = title.Trim();
        Category = category.Trim().ToUpperInvariant();
        Hours = Math.Max(0m, hours);
        EnrolledCount = Math.Max(0, enrolledCount);
        CompletionRate = Math.Clamp(completionRate, 0m, 100m);
        Status = status.Trim().ToUpperInvariant();
        UpdatedAt = DateTimeOffset.UtcNow;
    }
}

public sealed class HrmEngagementSurvey : TenantScopedEntity
{
    private HrmEngagementSurvey() { }

    public string SurveyCode { get; private set; } = string.Empty;
    public string Title { get; private set; } = string.Empty;
    public string PeriodCode { get; private set; } = string.Empty;
    public int ResponseCount { get; private set; }
    public decimal AverageScore { get; private set; }
    public string Status { get; private set; } = "ACTIVE";

    public static HrmEngagementSurvey Create(
        Guid tenantId,
        string surveyCode,
        string title,
        string periodCode,
        int responseCount = 0,
        decimal averageScore = 0m,
        string status = "ACTIVE")
    {
        return new HrmEngagementSurvey
        {
            Id = Guid.NewGuid(),
            TenantId = tenantId,
            SurveyCode = surveyCode.Trim().ToUpperInvariant(),
            Title = title.Trim(),
            PeriodCode = periodCode.Trim().ToUpperInvariant(),
            ResponseCount = Math.Max(0, responseCount),
            AverageScore = Math.Clamp(averageScore, 0m, 5m),
            Status = status.Trim().ToUpperInvariant(),
            CreatedAt = DateTimeOffset.UtcNow
        };
    }

    public void Update(string title, string periodCode, int responseCount, decimal averageScore, string status)
    {
        Title = title.Trim();
        PeriodCode = periodCode.Trim().ToUpperInvariant();
        ResponseCount = Math.Max(0, responseCount);
        AverageScore = Math.Clamp(averageScore, 0m, 5m);
        Status = status.Trim().ToUpperInvariant();
        UpdatedAt = DateTimeOffset.UtcNow;
    }
}

public sealed class HrmComplianceRecord : TenantScopedEntity
{
    private HrmComplianceRecord() { }

    public string RecordType { get; private set; } = HrmComplianceRecordTypes.Welfare;
    public string ReferenceCode { get; private set; } = string.Empty;
    public string Title { get; private set; } = string.Empty;
    public string SubjectName { get; private set; } = string.Empty;
    public string Severity { get; private set; } = "LOW";
    public string Status { get; private set; } = "OPEN";
    public DateOnly EffectiveDate { get; private set; }
    public string Notes { get; private set; } = string.Empty;

    public static HrmComplianceRecord Create(
        Guid tenantId,
        string recordType,
        string referenceCode,
        string title,
        string subjectName,
        string severity,
        string status,
        DateOnly effectiveDate,
        string notes = "")
    {
        return new HrmComplianceRecord
        {
            Id = Guid.NewGuid(),
            TenantId = tenantId,
            RecordType = recordType.Trim().ToUpperInvariant(),
            ReferenceCode = referenceCode.Trim().ToUpperInvariant(),
            Title = title.Trim(),
            SubjectName = subjectName.Trim(),
            Severity = severity.Trim().ToUpperInvariant(),
            Status = status.Trim().ToUpperInvariant(),
            EffectiveDate = effectiveDate,
            Notes = notes.Trim(),
            CreatedAt = DateTimeOffset.UtcNow
        };
    }

    public void UpdateStatus(string status)
    {
        Status = status.Trim().ToUpperInvariant();
        UpdatedAt = DateTimeOffset.UtcNow;
    }

    public void Update(string recordType, string title, string subjectName, string severity, string status, DateOnly effectiveDate, string notes)
    {
        RecordType = recordType.Trim().ToUpperInvariant();
        Title = title.Trim();
        SubjectName = subjectName.Trim();
        Severity = severity.Trim().ToUpperInvariant();
        Status = status.Trim().ToUpperInvariant();
        EffectiveDate = effectiveDate;
        Notes = notes.Trim();
        UpdatedAt = DateTimeOffset.UtcNow;
    }
}

public static class HrmKpiCycleStatuses
{
    public const string Draft = "DRAFT";
    public const string Open = "OPEN";
    public const string Closed = "CLOSED";
}

public static class HrmKpiEvaluationModes
{
    public const string Self = "SELF";
    public const string Manager = "MANAGER";
    public const string Peer = "PEER";
    public const string Mode360 = "360";
}

public static class HrmCalendarScopes
{
    public const string Company = "COMPANY";
    public const string Personal = "PERSONAL";
}

public static class HrmCalendarVisibilities
{
    public const string Public = "PUBLIC";
    public const string Team = "TEAM";
    public const string HrOnly = "HR_ONLY";
    public const string Private = "PRIVATE";
}

public static class HrmCalendarEventTypes
{
    public const string Holiday = "HOLIDAY";
    public const string CompanyHoliday = "COMPANY_HOLIDAY";
    public const string Outing = "OUTING";
    public const string Townhall = "TOWNHALL";
    public const string Training = "TRAINING";
    public const string Personal = "PERSONAL";
}

public sealed class HrmKpiCycle : TenantScopedEntity
{
    private HrmKpiCycle() { }

    public string CycleCode { get; private set; } = string.Empty;
    public string Title { get; private set; } = string.Empty;
    public string Description { get; private set; } = string.Empty;
    public DateOnly StartDate { get; private set; }
    public DateOnly EndDate { get; private set; }
    public string Status { get; private set; } = HrmKpiCycleStatuses.Draft;
    public string EvaluationMode { get; private set; } = HrmKpiEvaluationModes.Mode360;
    public string TargetDepartment { get; private set; } = "ALL";

    public static HrmKpiCycle Create(
        Guid tenantId,
        string cycleCode,
        string title,
        string description,
        DateOnly startDate,
        DateOnly endDate,
        string status = HrmKpiCycleStatuses.Draft,
        string evaluationMode = HrmKpiEvaluationModes.Mode360,
        string targetDepartment = "ALL")
    {
        if (endDate < startDate)
        {
            throw new DomainException("KPI cycle end date cannot be earlier than start date.");
        }

        return new HrmKpiCycle
        {
            Id = Guid.NewGuid(),
            TenantId = tenantId,
            CycleCode = cycleCode.Trim().ToUpperInvariant(),
            Title = title.Trim(),
            Description = description.Trim(),
            StartDate = startDate,
            EndDate = endDate,
            Status = NormalizeStatus(status),
            EvaluationMode = NormalizeMode(evaluationMode),
            TargetDepartment = string.IsNullOrWhiteSpace(targetDepartment) ? "ALL" : targetDepartment.Trim(),
            CreatedAt = DateTimeOffset.UtcNow
        };
    }

    public void Update(
        string title,
        string description,
        DateOnly startDate,
        DateOnly endDate,
        string status,
        string evaluationMode,
        string targetDepartment)
    {
        if (endDate < startDate)
        {
            throw new DomainException("KPI cycle end date cannot be earlier than start date.");
        }

        Title = title.Trim();
        Description = description.Trim();
        StartDate = startDate;
        EndDate = endDate;
        Status = NormalizeStatus(status);
        EvaluationMode = NormalizeMode(evaluationMode);
        TargetDepartment = string.IsNullOrWhiteSpace(targetDepartment) ? "ALL" : targetDepartment.Trim();
        UpdatedAt = DateTimeOffset.UtcNow;
    }

    public bool IsWindowOpen(DateOnly today)
    {
        return string.Equals(Status, HrmKpiCycleStatuses.Open, StringComparison.OrdinalIgnoreCase)
               && today >= StartDate
               && today <= EndDate;
    }

    private static string NormalizeStatus(string raw)
    {
        var value = raw.Trim().ToUpperInvariant();
        if (value != HrmKpiCycleStatuses.Draft && value != HrmKpiCycleStatuses.Open && value != HrmKpiCycleStatuses.Closed)
        {
            throw new DomainException($"Invalid KPI cycle status: {raw}");
        }

        return value;
    }

    private static string NormalizeMode(string raw)
    {
        var value = raw.Trim().ToUpperInvariant();
        if (value != HrmKpiEvaluationModes.Self
            && value != HrmKpiEvaluationModes.Manager
            && value != HrmKpiEvaluationModes.Peer
            && value != HrmKpiEvaluationModes.Mode360)
        {
            return HrmKpiEvaluationModes.Mode360;
        }

        return value;
    }
}

public sealed class HrmKpiCriterion : TenantScopedEntity
{
    private HrmKpiCriterion() { }

    public Guid CycleId { get; private set; }
    public string Title { get; private set; } = string.Empty;
    public string Description { get; private set; } = string.Empty;
    public decimal WeightPercent { get; private set; }
    public decimal MaxScore { get; private set; } = 5m;
    public int SortOrder { get; private set; }

    public static HrmKpiCriterion Create(
        Guid tenantId,
        Guid cycleId,
        string title,
        string description,
        decimal weightPercent,
        decimal maxScore,
        int sortOrder)
    {
        if (weightPercent < 0m || weightPercent > 100m)
        {
            throw new DomainException("Criterion weight must be between 0 and 100 percent.");
        }

        if (maxScore <= 0m)
        {
            throw new DomainException("Criterion max score must be greater than 0.");
        }

        return new HrmKpiCriterion
        {
            Id = Guid.NewGuid(),
            TenantId = tenantId,
            CycleId = cycleId,
            Title = title.Trim(),
            Description = description.Trim(),
            WeightPercent = Math.Round(weightPercent, 2),
            MaxScore = Math.Round(maxScore, 2),
            SortOrder = Math.Max(0, sortOrder),
            CreatedAt = DateTimeOffset.UtcNow
        };
    }

    public void Update(string title, string description, decimal weightPercent, decimal maxScore, int sortOrder)
    {
        if (weightPercent < 0m || weightPercent > 100m)
        {
            throw new DomainException("Criterion weight must be between 0 and 100 percent.");
        }

        if (maxScore <= 0m)
        {
            throw new DomainException("Criterion max score must be greater than 0.");
        }

        Title = title.Trim();
        Description = description.Trim();
        WeightPercent = Math.Round(weightPercent, 2);
        MaxScore = Math.Round(maxScore, 2);
        SortOrder = Math.Max(0, sortOrder);
        UpdatedAt = DateTimeOffset.UtcNow;
    }
}

public sealed class HrmKpiSubmission : TenantScopedEntity
{
    private HrmKpiSubmission() { }

    public Guid CycleId { get; private set; }
    public Guid CriterionId { get; private set; }
    public Guid? EvaluatorUserId { get; private set; }
    public string EvaluatorName { get; private set; } = string.Empty;
    public Guid? EvaluateeEmployeeId { get; private set; }
    public string EvaluateeName { get; private set; } = string.Empty;
    public string RelationType { get; private set; } = HrmKpiEvaluationModes.Self;
    public decimal Score { get; private set; }
    public string Comment { get; private set; } = string.Empty;
    public DateTimeOffset SubmittedAt { get; private set; }

    public static HrmKpiSubmission Create(
        Guid tenantId,
        Guid cycleId,
        Guid criterionId,
        Guid? evaluatorUserId,
        string evaluatorName,
        Guid? evaluateeEmployeeId,
        string evaluateeName,
        string relationType,
        decimal score,
        decimal maxScore,
        string comment)
    {
        var safeScore = Math.Clamp(Math.Round(score, 2), 0m, maxScore);
        return new HrmKpiSubmission
        {
            Id = Guid.NewGuid(),
            TenantId = tenantId,
            CycleId = cycleId,
            CriterionId = criterionId,
            EvaluatorUserId = evaluatorUserId,
            EvaluatorName = evaluatorName.Trim(),
            EvaluateeEmployeeId = evaluateeEmployeeId,
            EvaluateeName = evaluateeName.Trim(),
            RelationType = relationType.Trim().ToUpperInvariant(),
            Score = safeScore,
            Comment = comment.Trim(),
            SubmittedAt = DateTimeOffset.UtcNow,
            CreatedAt = DateTimeOffset.UtcNow
        };
    }

    public void UpdateScore(decimal score, decimal maxScore, string comment)
    {
        Score = Math.Clamp(Math.Round(score, 2), 0m, maxScore);
        Comment = comment.Trim();
        SubmittedAt = DateTimeOffset.UtcNow;
        UpdatedAt = DateTimeOffset.UtcNow;
    }
}

public sealed class HrmCalendarEvent : TenantScopedEntity
{
    private HrmCalendarEvent() { }

    public string? EventCode { get; private set; }
    public string Title { get; private set; } = string.Empty;
    public string EventType { get; private set; } = HrmCalendarEventTypes.CompanyHoliday;
    public string Scope { get; private set; } = HrmCalendarScopes.Company;
    public string Visibility { get; private set; } = HrmCalendarVisibilities.Public;
    public Guid? OwnerUserId { get; private set; }
    public string OwnerName { get; private set; } = string.Empty;
    public string DepartmentName { get; private set; } = "ALL";
    public DateOnly StartDate { get; private set; }
    public DateOnly EndDate { get; private set; }
    public bool IsAllDay { get; private set; } = true;
    public string Notes { get; private set; } = string.Empty;

    public static HrmCalendarEvent Create(
        Guid tenantId,
        string? eventCode,
        string title,
        string eventType,
        string scope,
        string visibility,
        Guid? ownerUserId,
        string ownerName,
        string departmentName,
        DateOnly startDate,
        DateOnly endDate,
        bool isAllDay = true,
        string notes = "")
    {
        if (endDate < startDate)
        {
            throw new DomainException("Calendar event end date cannot be earlier than start date.");
        }

        var normalizedScope = scope.Trim().ToUpperInvariant() == HrmCalendarScopes.Personal
            ? HrmCalendarScopes.Personal
            : HrmCalendarScopes.Company;

        var normalizedVisibility = NormalizeVisibility(normalizedScope, visibility);

        return new HrmCalendarEvent
        {
            Id = Guid.NewGuid(),
            TenantId = tenantId,
            EventCode = string.IsNullOrWhiteSpace(eventCode) ? null : eventCode.Trim().ToUpperInvariant(),
            Title = title.Trim(),
            EventType = eventType.Trim().ToUpperInvariant(),
            Scope = normalizedScope,
            Visibility = normalizedVisibility,
            OwnerUserId = ownerUserId,
            OwnerName = ownerName.Trim(),
            DepartmentName = string.IsNullOrWhiteSpace(departmentName) ? "ALL" : departmentName.Trim(),
            StartDate = startDate,
            EndDate = endDate,
            IsAllDay = isAllDay,
            Notes = notes.Trim(),
            CreatedAt = DateTimeOffset.UtcNow
        };
    }

    public void Update(
        string title,
        string eventType,
        string visibility,
        string departmentName,
        DateOnly startDate,
        DateOnly endDate,
        bool isAllDay,
        string notes)
    {
        if (endDate < startDate)
        {
            throw new DomainException("Calendar event end date cannot be earlier than start date.");
        }

        Title = title.Trim();
        EventType = eventType.Trim().ToUpperInvariant();
        Visibility = NormalizeVisibility(Scope, visibility);
        DepartmentName = string.IsNullOrWhiteSpace(departmentName) ? "ALL" : departmentName.Trim();
        StartDate = startDate;
        EndDate = endDate;
        IsAllDay = isAllDay;
        Notes = notes.Trim();
        UpdatedAt = DateTimeOffset.UtcNow;
    }

    private static string NormalizeVisibility(string scope, string raw)
    {
        if (scope == HrmCalendarScopes.Company)
        {
            return HrmCalendarVisibilities.Public;
        }

        var value = raw.Trim().ToUpperInvariant();
        if (value != HrmCalendarVisibilities.Team
            && value != HrmCalendarVisibilities.HrOnly
            && value != HrmCalendarVisibilities.Private)
        {
            return HrmCalendarVisibilities.HrOnly;
        }

        return value;
    }
}

public static class HrmBenefitCategories
{
    public const string Health = "HEALTH";
    public const string Financial = "FINANCIAL";
    public const string Allowance = "ALLOWANCE";
    public const string Leave = "LEAVE";
    public const string Wellness = "WELLNESS";
    public const string Other = "OTHER";
}

public sealed class HrmBenefitItem : TenantScopedEntity
{
    private HrmBenefitItem() { }

    public string BenefitCode { get; private set; } = string.Empty;
    public string Title { get; private set; } = string.Empty;
    public string Category { get; private set; } = HrmBenefitCategories.Health;
    public string AmountText { get; private set; } = string.Empty;
    public string EligibilityText { get; private set; } = string.Empty;
    public string Description { get; private set; } = string.Empty;
    public bool IsActive { get; private set; } = true;

    public static HrmBenefitItem Create(
        Guid tenantId,
        string benefitCode,
        string title,
        string category,
        string amountText,
        string eligibilityText,
        string description,
        bool isActive = true)
    {
        if (string.IsNullOrWhiteSpace(title))
        {
            throw new DomainException("Benefit title is required.");
        }

        return new HrmBenefitItem
        {
            Id = Guid.NewGuid(),
            TenantId = tenantId,
            BenefitCode = string.IsNullOrWhiteSpace(benefitCode)
                ? $"BEN-{Guid.NewGuid().ToString("N")[..6].ToUpperInvariant()}"
                : benefitCode.Trim().ToUpperInvariant(),
            Title = title.Trim(),
            Category = string.IsNullOrWhiteSpace(category) ? HrmBenefitCategories.Other : category.Trim().ToUpperInvariant(),
            AmountText = amountText.Trim(),
            EligibilityText = eligibilityText.Trim(),
            Description = description.Trim(),
            IsActive = isActive,
            CreatedAt = DateTimeOffset.UtcNow
        };
    }

    public void Update(
        string title,
        string category,
        string amountText,
        string eligibilityText,
        string description,
        bool isActive)
    {
        if (string.IsNullOrWhiteSpace(title))
        {
            throw new DomainException("Benefit title is required.");
        }

        Title = title.Trim();
        Category = string.IsNullOrWhiteSpace(category) ? HrmBenefitCategories.Other : category.Trim().ToUpperInvariant();
        AmountText = amountText.Trim();
        EligibilityText = eligibilityText.Trim();
        Description = description.Trim();
        IsActive = isActive;
        UpdatedAt = DateTimeOffset.UtcNow;
    }
}

public static class HrmJobOfferStatuses
{
    public const string Sent = "SENT";
    public const string Accepted = "ACCEPTED";
    public const string Declined = "DECLINED";
    public const string Expired = "EXPIRED";
}

public sealed class HrmEmployeeTaxProfile : TenantScopedEntity
{
    private HrmEmployeeTaxProfile() { }

    public Guid EmployeeProfileId { get; private set; }
    public int TaxYear { get; private set; }
    public bool HasSpouseAllowance { get; private set; }
    public int ChildCount { get; private set; }
    public decimal LifeInsurance { get; private set; }
    public decimal RmfSsfAmount { get; private set; }
    public decimal HomeLoanInterest { get; private set; }

    public static HrmEmployeeTaxProfile Create(
        Guid tenantId,
        Guid employeeProfileId,
        int taxYear,
        bool hasSpouseAllowance = false,
        int childCount = 0,
        decimal lifeInsurance = 0m,
        decimal rmfSsfAmount = 0m,
        decimal homeLoanInterest = 0m)
    {
        return new HrmEmployeeTaxProfile
        {
            Id = Guid.NewGuid(),
            TenantId = tenantId,
            EmployeeProfileId = employeeProfileId,
            TaxYear = taxYear,
            HasSpouseAllowance = hasSpouseAllowance,
            ChildCount = Math.Max(0, childCount),
            LifeInsurance = Math.Max(0m, Math.Round(lifeInsurance, 2)),
            RmfSsfAmount = Math.Max(0m, Math.Round(rmfSsfAmount, 2)),
            HomeLoanInterest = Math.Max(0m, Math.Round(homeLoanInterest, 2)),
            CreatedAt = DateTimeOffset.UtcNow
        };
    }

    public void Update(
        bool hasSpouseAllowance,
        int childCount,
        decimal lifeInsurance,
        decimal rmfSsfAmount,
        decimal homeLoanInterest)
    {
        HasSpouseAllowance = hasSpouseAllowance;
        ChildCount = Math.Max(0, childCount);
        LifeInsurance = Math.Max(0m, Math.Round(lifeInsurance, 2));
        RmfSsfAmount = Math.Max(0m, Math.Round(rmfSsfAmount, 2));
        HomeLoanInterest = Math.Max(0m, Math.Round(homeLoanInterest, 2));
        UpdatedAt = DateTimeOffset.UtcNow;
    }
}

public sealed class HrmJobOffer : TenantScopedEntity
{
    private HrmJobOffer() { }

    public Guid CandidateId { get; private set; }
    public Guid JobOpeningId { get; private set; }
    public string TokenHash { get; private set; } = string.Empty;
    public decimal OfferedSalary { get; private set; }
    public DateOnly StartDate { get; private set; }
    public DateTimeOffset ExpiresAt { get; private set; }
    public string TermsNote { get; private set; } = string.Empty;
    public string Status { get; private set; } = HrmJobOfferStatuses.Sent;
    public string? SignedByName { get; private set; }
    public string? SignatureDataUrl { get; private set; }
    public DateTimeOffset? SignedAt { get; private set; }
    public string? SignedIp { get; private set; }
    public string? DecisionNote { get; private set; }

    public static HrmJobOffer Create(
        Guid tenantId,
        Guid candidateId,
        Guid jobOpeningId,
        string tokenHash,
        decimal offeredSalary,
        DateOnly startDate,
        DateTimeOffset expiresAt,
        string termsNote = "")
    {
        if (string.IsNullOrWhiteSpace(tokenHash))
        {
            throw new DomainException("Offer token hash is required.");
        }

        return new HrmJobOffer
        {
            Id = Guid.NewGuid(),
            TenantId = tenantId,
            CandidateId = candidateId,
            JobOpeningId = jobOpeningId,
            TokenHash = tokenHash.Trim(),
            OfferedSalary = Math.Max(0m, Math.Round(offeredSalary, 2)),
            StartDate = startDate,
            ExpiresAt = expiresAt,
            TermsNote = termsNote.Trim(),
            Status = HrmJobOfferStatuses.Sent,
            CreatedAt = DateTimeOffset.UtcNow
        };
    }

    public void Respond(bool accept, string signedByName, string? signatureDataUrl, string? ipAddress, string? note)
    {
        if (Status != HrmJobOfferStatuses.Sent)
        {
            throw new DomainException("Offer has already been responded to.");
        }

        if (DateTimeOffset.UtcNow > ExpiresAt)
        {
            Status = HrmJobOfferStatuses.Expired;
            UpdatedAt = DateTimeOffset.UtcNow;
            throw new DomainException("Offer has expired.");
        }

        if (accept && string.IsNullOrWhiteSpace(signedByName))
        {
            throw new DomainException("Signer name is required to accept the offer.");
        }

        Status = accept ? HrmJobOfferStatuses.Accepted : HrmJobOfferStatuses.Declined;
        SignedByName = string.IsNullOrWhiteSpace(signedByName) ? null : signedByName.Trim();
        SignatureDataUrl = string.IsNullOrWhiteSpace(signatureDataUrl) ? null : signatureDataUrl.Trim();
        SignedAt = DateTimeOffset.UtcNow;
        SignedIp = string.IsNullOrWhiteSpace(ipAddress) ? "unknown" : ipAddress.Trim();
        DecisionNote = string.IsNullOrWhiteSpace(note) ? null : note.Trim();
        UpdatedAt = DateTimeOffset.UtcNow;
    }
}
