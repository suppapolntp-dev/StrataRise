using StrataRise.Domain.Common;

namespace StrataRise.Domain.Entities.Core;

public sealed class OvertimeRequest : TenantScopedEntity
{
    private OvertimeRequest() { }

    public string RequestNumber { get; private set; } = string.Empty;
    public Guid UserId { get; private set; }
    public DateOnly WorkDate { get; private set; }
    public string StartTime { get; private set; } = "18:00";
    public string EndTime { get; private set; } = "20:00";
    public decimal Hours { get; private set; }
    public string Reason { get; private set; } = string.Empty;
    public string Status { get; private set; } = RequestStatuses.Pending;
    public Guid? ApproverUserId { get; private set; }
    public DateTimeOffset? ReviewedAt { get; private set; }
    public string? ReviewComment { get; private set; }

    public static OvertimeRequest Create(
        Guid tenantId,
        string requestNumber,
        Guid userId,
        DateOnly workDate,
        string startTime,
        string endTime,
        decimal hours,
        string reason,
        string status = RequestStatuses.Pending)
    {
        if (hours <= 0 || hours > 16)
        {
            throw new DomainException("Overtime hours must be between 0.5 and 16.");
        }

        return new OvertimeRequest
        {
            Id = Guid.NewGuid(),
            TenantId = tenantId,
            RequestNumber = requestNumber.Trim(),
            UserId = userId,
            WorkDate = workDate,
            StartTime = startTime.Trim(),
            EndTime = endTime.Trim(),
            Hours = decimal.Round(hours, 2),
            Reason = reason.Trim(),
            Status = status,
            CreatedAt = DateTimeOffset.UtcNow
        };
    }

    public void Review(bool approve, Guid approverUserId, string? comment)
    {
        if (Status != RequestStatuses.Pending)
        {
            throw new DomainException("This overtime request has already been reviewed.");
        }

        Status = approve ? RequestStatuses.Approved : RequestStatuses.Rejected;
        ApproverUserId = approverUserId;
        ReviewedAt = DateTimeOffset.UtcNow;
        ReviewComment = string.IsNullOrWhiteSpace(comment) ? null : comment.Trim();
        UpdatedAt = DateTimeOffset.UtcNow;
    }

    public void Cancel()
    {
        if (Status != RequestStatuses.Pending)
        {
            throw new DomainException("Only pending overtime requests can be cancelled.");
        }

        Status = RequestStatuses.Cancelled;
        UpdatedAt = DateTimeOffset.UtcNow;
    }
}

public sealed class EmployeePayslip : TenantScopedEntity
{
    private EmployeePayslip() { }

    public Guid UserId { get; private set; }
    public string PeriodCode { get; private set; } = string.Empty;
    public DateOnly PayDate { get; private set; }
    public decimal BaseSalary { get; private set; }
    public decimal OvertimePay { get; private set; }
    public decimal AllowancePay { get; private set; }
    public decimal GrossIncome { get; private set; }
    public decimal TaxDeduction { get; private set; }
    public decimal SocialSecurityDeduction { get; private set; }
    public decimal ProvidentFundDeduction { get; private set; }
    public int LateMinutes { get; private set; }
    public decimal AbsentDays { get; private set; }
    public decimal LwpDays { get; private set; }
    public decimal AttendanceDeduction { get; private set; }
    public decimal TotalDeductions { get; private set; }
    public decimal NetPay { get; private set; }
    public bool IsLocked { get; private set; } = true;

    public static EmployeePayslip Create(
        Guid tenantId,
        Guid userId,
        string periodCode,
        DateOnly payDate,
        decimal baseSalary,
        decimal overtimePay,
        decimal allowancePay,
        decimal taxDeduction,
        decimal socialSecurityDeduction,
        decimal providentFundDeduction,
        bool isLocked = true,
        int lateMinutes = 0,
        decimal absentDays = 0m,
        decimal lwpDays = 0m,
        decimal attendanceDeduction = 0m)
    {
        var gross = baseSalary + overtimePay + allowancePay;
        var cleanAttDed = Math.Max(0m, Math.Round(attendanceDeduction, 2));
        var deductions = taxDeduction + socialSecurityDeduction + providentFundDeduction + cleanAttDed;
        return new EmployeePayslip
        {
            Id = Guid.NewGuid(),
            TenantId = tenantId,
            UserId = userId,
            PeriodCode = periodCode.Trim(),
            PayDate = payDate,
            BaseSalary = baseSalary,
            OvertimePay = overtimePay,
            AllowancePay = allowancePay,
            GrossIncome = gross,
            TaxDeduction = taxDeduction,
            SocialSecurityDeduction = socialSecurityDeduction,
            ProvidentFundDeduction = providentFundDeduction,
            LateMinutes = Math.Max(0, lateMinutes),
            AbsentDays = Math.Max(0m, absentDays),
            LwpDays = Math.Max(0m, lwpDays),
            AttendanceDeduction = cleanAttDed,
            TotalDeductions = deductions,
            NetPay = Math.Max(0m, gross - deductions),
            IsLocked = isLocked,
            CreatedAt = DateTimeOffset.UtcNow
        };
    }

    public void UpdateAmounts(
        decimal baseSalary,
        decimal overtimePay,
        decimal allowancePay,
        decimal taxDeduction,
        decimal socialSecurityDeduction,
        decimal providentFundDeduction,
        decimal attendanceDeduction = 0m,
        int? lateMinutes = null,
        decimal? absentDays = null,
        decimal? lwpDays = null)
    {
        if (IsLocked)
        {
            throw new DomainException("Cannot edit a locked payslip.");
        }

        BaseSalary = Math.Max(0m, Math.Round(baseSalary, 2));
        OvertimePay = Math.Max(0m, Math.Round(overtimePay, 2));
        AllowancePay = Math.Max(0m, Math.Round(allowancePay, 2));
        GrossIncome = BaseSalary + OvertimePay + AllowancePay;
        TaxDeduction = Math.Max(0m, Math.Round(taxDeduction, 2));
        SocialSecurityDeduction = Math.Max(0m, Math.Round(socialSecurityDeduction, 2));
        ProvidentFundDeduction = Math.Max(0m, Math.Round(providentFundDeduction, 2));
        AttendanceDeduction = Math.Max(0m, Math.Round(attendanceDeduction, 2));
        if (lateMinutes.HasValue) LateMinutes = Math.Max(0, lateMinutes.Value);
        if (absentDays.HasValue) AbsentDays = Math.Max(0m, absentDays.Value);
        if (lwpDays.HasValue) LwpDays = Math.Max(0m, lwpDays.Value);
        TotalDeductions = TaxDeduction + SocialSecurityDeduction + ProvidentFundDeduction + AttendanceDeduction;
        NetPay = Math.Max(0m, GrossIncome - TotalDeductions);
        UpdatedAt = DateTimeOffset.UtcNow;
    }

    public void SetLocked(bool locked)
    {
        IsLocked = locked;
        UpdatedAt = DateTimeOffset.UtcNow;
    }
}
