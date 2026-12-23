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
        string notes = "")
    {
        return new HrmCandidate
        {
            Id = Guid.NewGuid(),
            TenantId = tenantId,
            JobOpeningId = jobOpeningId,
            FullName = fullName.Trim(),
            Email = email.Trim().ToLowerInvariant(),
            Stage = stage.Trim().ToUpperInvariant(),
            Score = Math.Clamp(score, 0, 100),
            Notes = notes.Trim(),
            CreatedAt = DateTimeOffset.UtcNow
        };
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
