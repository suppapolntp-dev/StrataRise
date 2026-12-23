using StrataRise.Domain.Common;

namespace StrataRise.Domain.Entities.Core;

public static class EmploymentStatuses
{
    public const string Active = "ACTIVE";
    public const string Probation = "PROBATION";
    public const string OnLeave = "ON_LEAVE";
    public const string Resigned = "RESIGNED";
}

public static class AttendanceStatuses
{
    public const string OnTime = "ON_TIME";
    public const string Late = "LATE";
    public const string Absent = "ABSENT";
    public const string Leave = "LEAVE";
    public const string Holiday = "HOLIDAY";
}

public static class WorkModes
{
    public const string Office = "OFFICE";
    public const string Remote = "REMOTE";
    public const string Hybrid = "HYBRID";
}

public static class LeaveTypes
{
    public const string Annual = "ANNUAL";
    public const string Sick = "SICK";
    public const string Personal = "PERSONAL";
    public const string Maternity = "MATERNITY";
    public const string Unpaid = "UNPAID";
}

public static class RequestStatuses
{
    public const string Pending = "PENDING";
    public const string Approved = "APPROVED";
    public const string Rejected = "REJECTED";
    public const string Cancelled = "CANCELLED";
}

public sealed class EmployeeProfile : TenantScopedEntity
{
    private EmployeeProfile() { }

    public Guid CompanyId { get; private set; }
    public Guid BranchId { get; private set; }
    public Guid? UserId { get; private set; }
    public Guid? ManagerProfileId { get; private set; }
    public string EmployeeCode { get; private set; } = string.Empty;
    public string FullNameTh { get; private set; } = string.Empty;
    public string FullNameEn { get; private set; } = string.Empty;
    public string Email { get; private set; } = string.Empty;
    public string Phone { get; private set; } = string.Empty;
    public string DepartmentName { get; private set; } = string.Empty;
    public string PositionTitle { get; private set; } = string.Empty;
    public string WorkLocation { get; private set; } = string.Empty;
    public DateOnly JoinedDate { get; private set; }
    public string EmploymentStatus { get; private set; } = EmploymentStatuses.Active;
    public decimal LeaveAnnualBalance { get; private set; }
    public decimal LeaveSickBalance { get; private set; }
    public decimal LeavePersonalBalance { get; private set; }
    public decimal WelfareMedicalLimit { get; private set; }
    public decimal WelfareMedicalUsed { get; private set; }

    public static EmployeeProfile Create(
        Guid tenantId,
        Guid companyId,
        Guid branchId,
        Guid? userId,
        Guid? managerProfileId,
        string employeeCode,
        string fullNameTh,
        string fullNameEn,
        string email,
        string phone,
        string departmentName,
        string positionTitle,
        string workLocation,
        DateOnly joinedDate,
        string employmentStatus = EmploymentStatuses.Active,
        decimal leaveAnnualBalance = 12m,
        decimal leaveSickBalance = 30m,
        decimal leavePersonalBalance = 6m,
        decimal welfareMedicalLimit = 25000m,
        decimal welfareMedicalUsed = 0m)
    {
        return new EmployeeProfile
        {
            Id = Guid.NewGuid(),
            TenantId = tenantId,
            CompanyId = companyId,
            BranchId = branchId,
            UserId = userId,
            ManagerProfileId = managerProfileId,
            EmployeeCode = employeeCode.Trim(),
            FullNameTh = fullNameTh.Trim(),
            FullNameEn = fullNameEn.Trim(),
            Email = email.Trim().ToLowerInvariant(),
            Phone = phone.Trim(),
            DepartmentName = departmentName.Trim(),
            PositionTitle = positionTitle.Trim(),
            WorkLocation = workLocation.Trim(),
            JoinedDate = joinedDate,
            EmploymentStatus = employmentStatus,
            LeaveAnnualBalance = leaveAnnualBalance,
            LeaveSickBalance = leaveSickBalance,
            LeavePersonalBalance = leavePersonalBalance,
            WelfareMedicalLimit = welfareMedicalLimit,
            WelfareMedicalUsed = welfareMedicalUsed,
            CreatedAt = DateTimeOffset.UtcNow
        };
    }

    public void DeductLeave(string leaveType, decimal days)
    {
        if (days <= 0)
        {
            return;
        }

        if (leaveType == LeaveTypes.Annual)
        {
            LeaveAnnualBalance = Math.Max(0, LeaveAnnualBalance - days);
        }
        else if (leaveType == LeaveTypes.Sick)
        {
            LeaveSickBalance = Math.Max(0, LeaveSickBalance - days);
        }
        else if (leaveType == LeaveTypes.Personal)
        {
            LeavePersonalBalance = Math.Max(0, LeavePersonalBalance - days);
        }

        UpdatedAt = DateTimeOffset.UtcNow;
    }

    public void RecordMedicalClaim(decimal amount)
    {
        if (amount <= 0)
        {
            return;
        }

        WelfareMedicalUsed += amount;
        UpdatedAt = DateTimeOffset.UtcNow;
    }

    public void UpdateContactPhone(string phone)
    {
        Phone = phone.Trim();
        UpdatedAt = DateTimeOffset.UtcNow;
    }

    public void AssignUserAndManager(Guid? userId, Guid? managerProfileId)
    {
        if (userId.HasValue)
        {
            UserId = userId;
        }

        ManagerProfileId = managerProfileId;
        UpdatedAt = DateTimeOffset.UtcNow;
    }

    public void UpdateRolePlacement(string departmentName, string positionTitle)
    {
        DepartmentName = departmentName.Trim();
        PositionTitle = positionTitle.Trim();
        UpdatedAt = DateTimeOffset.UtcNow;
    }

    public void UpdateDetails(
        string fullNameTh,
        string fullNameEn,
        string email,
        string phone,
        string departmentName,
        string positionTitle,
        string workLocation,
        DateOnly joinedDate,
        string employmentStatus,
        decimal leaveAnnualBalance,
        decimal leaveSickBalance,
        decimal leavePersonalBalance,
        decimal welfareMedicalLimit)
    {
        FullNameTh = fullNameTh.Trim();
        FullNameEn = fullNameEn.Trim();
        Email = email.Trim().ToLowerInvariant();
        Phone = phone.Trim();
        DepartmentName = departmentName.Trim();
        PositionTitle = positionTitle.Trim();
        WorkLocation = workLocation.Trim();
        JoinedDate = joinedDate;
        EmploymentStatus = employmentStatus.Trim().ToUpperInvariant();
        LeaveAnnualBalance = Math.Max(0m, leaveAnnualBalance);
        LeaveSickBalance = Math.Max(0m, leaveSickBalance);
        LeavePersonalBalance = Math.Max(0m, leavePersonalBalance);
        WelfareMedicalLimit = Math.Max(0m, welfareMedicalLimit);
        UpdatedAt = DateTimeOffset.UtcNow;
    }
}

public sealed class AttendanceRecord : TenantScopedEntity
{
    private AttendanceRecord() { }

    public Guid UserId { get; private set; }
    public DateOnly WorkDate { get; private set; }
    public DateTimeOffset? ClockInAt { get; private set; }
    public DateTimeOffset? ClockOutAt { get; private set; }
    public string ShiftCode { get; private set; } = "STD-09";
    public string WorkMode { get; private set; } = WorkModes.Office;
    public string Status { get; private set; } = AttendanceStatuses.OnTime;
    public int LateMinutes { get; private set; }
    public int OvertimeMinutes { get; private set; }
    public string? Note { get; private set; }

    public static AttendanceRecord Create(
        Guid tenantId,
        Guid userId,
        DateOnly workDate,
        DateTimeOffset? clockInAt,
        DateTimeOffset? clockOutAt,
        string shiftCode,
        string workMode,
        string status,
        int lateMinutes = 0,
        int overtimeMinutes = 0,
        string? note = null)
    {
        return new AttendanceRecord
        {
            Id = Guid.NewGuid(),
            TenantId = tenantId,
            UserId = userId,
            WorkDate = workDate,
            ClockInAt = clockInAt,
            ClockOutAt = clockOutAt,
            ShiftCode = shiftCode.Trim(),
            WorkMode = workMode,
            Status = status,
            LateMinutes = Math.Max(0, lateMinutes),
            OvertimeMinutes = Math.Max(0, overtimeMinutes),
            Note = string.IsNullOrWhiteSpace(note) ? null : note.Trim(),
            CreatedAt = DateTimeOffset.UtcNow
        };
    }

    public void ClockOut(DateTimeOffset clockOutAt, int overtimeMinutes = 0, string? note = null)
    {
        ClockOutAt = clockOutAt;
        OvertimeMinutes = Math.Max(0, overtimeMinutes);
        if (!string.IsNullOrWhiteSpace(note))
        {
            Note = note.Trim();
        }

        UpdatedAt = DateTimeOffset.UtcNow;
    }
}

public sealed class ShiftSwapRequest : TenantScopedEntity
{
    private ShiftSwapRequest() { }

    public Guid RequesterUserId { get; private set; }
    public Guid? TargetUserId { get; private set; }
    public DateOnly WorkDate { get; private set; }
    public string CurrentShiftCode { get; private set; } = string.Empty;
    public string RequestedShiftCode { get; private set; } = string.Empty;
    public string Reason { get; private set; } = string.Empty;
    public string Status { get; private set; } = RequestStatuses.Pending;

    public static ShiftSwapRequest Create(
        Guid tenantId,
        Guid requesterUserId,
        Guid? targetUserId,
        DateOnly workDate,
        string currentShiftCode,
        string requestedShiftCode,
        string reason)
    {
        return new ShiftSwapRequest
        {
            Id = Guid.NewGuid(),
            TenantId = tenantId,
            RequesterUserId = requesterUserId,
            TargetUserId = targetUserId,
            WorkDate = workDate,
            CurrentShiftCode = currentShiftCode.Trim(),
            RequestedShiftCode = requestedShiftCode.Trim(),
            Reason = reason.Trim(),
            Status = RequestStatuses.Pending,
            CreatedAt = DateTimeOffset.UtcNow
        };
    }

    public void Cancel()
    {
        if (Status != RequestStatuses.Pending)
        {
            throw new DomainException("Only pending shift swap requests can be cancelled.");
        }

        Status = RequestStatuses.Cancelled;
        UpdatedAt = DateTimeOffset.UtcNow;
    }
}

public sealed class LeaveRequest : TenantScopedEntity
{
    private LeaveRequest() { }

    public Guid UserId { get; private set; }
    public string LeaveType { get; private set; } = LeaveTypes.Annual;
    public DateOnly StartDate { get; private set; }
    public DateOnly EndDate { get; private set; }
    public decimal DaysCount { get; private set; }
    public string Reason { get; private set; } = string.Empty;
    public string Status { get; private set; } = RequestStatuses.Pending;
    public Guid? ApproverUserId { get; private set; }
    public DateTimeOffset? ReviewedAt { get; private set; }
    public string? ReviewComment { get; private set; }

    public static LeaveRequest Create(
        Guid tenantId,
        Guid userId,
        string leaveType,
        DateOnly startDate,
        DateOnly endDate,
        decimal daysCount,
        string reason,
        string status = RequestStatuses.Pending)
    {
        if (endDate < startDate)
        {
            throw new DomainException("End date cannot be earlier than start date.");
        }

        if (daysCount <= 0)
        {
            throw new DomainException("Days count must be greater than zero.");
        }

        return new LeaveRequest
        {
            Id = Guid.NewGuid(),
            TenantId = tenantId,
            UserId = userId,
            LeaveType = leaveType,
            StartDate = startDate,
            EndDate = endDate,
            DaysCount = daysCount,
            Reason = reason.Trim(),
            Status = status,
            CreatedAt = DateTimeOffset.UtcNow
        };
    }

    public void Review(bool approve, Guid approverUserId, string? comment)
    {
        if (Status != RequestStatuses.Pending)
        {
            throw new DomainException("This leave request has already been reviewed.");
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
            throw new DomainException("Only pending leave requests can be cancelled.");
        }

        Status = RequestStatuses.Cancelled;
        UpdatedAt = DateTimeOffset.UtcNow;
    }
}
