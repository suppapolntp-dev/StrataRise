using StrataRise.Domain.Common;

namespace StrataRise.Domain.Entities.Hrm;

public static class HrmMentorRoles
{
    public const string ProbationBuddy = "PROBATION_BUDDY";
    public const string InternMentor = "INTERN_MENTOR";
    public const string HrOwner = "HR_OWNER";
}

public static class HrmProbationDecisions
{
    public const string Pending = "PENDING";
    public const string Pass = "PASS";
    public const string Extend = "EXTEND";
    public const string Fail = "FAIL";
}

public sealed class HrmMentorAssignment : TenantScopedEntity
{
    public Guid? MenteeEmployeeId { get; private set; }
    public Guid? InternshipId { get; private set; }
    public Guid MentorEmployeeId { get; private set; }
    public string Role { get; private set; } = HrmMentorRoles.ProbationBuddy;
    public DateOnly StartDate { get; private set; }
    public DateOnly? EndDate { get; private set; }
    public string Status { get; private set; } = "ACTIVE";
    public string Note { get; private set; } = string.Empty;

    private HrmMentorAssignment() { }

    public static HrmMentorAssignment CreateForEmployee(
        Guid tenantId,
        Guid menteeEmployeeId,
        Guid mentorEmployeeId,
        DateOnly startDate,
        DateOnly? endDate = null,
        string? note = null)
    {
        if (menteeEmployeeId == mentorEmployeeId)
        {
            throw new DomainException("พนักงานไม่สามารถเป็นพี่เลี้ยงให้ตัวเองได้");
        }

        return new HrmMentorAssignment
        {
            Id = Guid.NewGuid(),
            TenantId = tenantId,
            MenteeEmployeeId = menteeEmployeeId,
            InternshipId = null,
            MentorEmployeeId = mentorEmployeeId,
            Role = HrmMentorRoles.ProbationBuddy,
            StartDate = startDate,
            EndDate = endDate,
            Status = "ACTIVE",
            Note = (note ?? string.Empty).Trim(),
            CreatedAt = DateTimeOffset.UtcNow,
        };
    }

    public static HrmMentorAssignment CreateForInternship(
        Guid tenantId,
        Guid internshipId,
        Guid mentorEmployeeId,
        string role,
        DateOnly startDate,
        DateOnly? endDate = null)
    {
        return new HrmMentorAssignment
        {
            Id = Guid.NewGuid(),
            TenantId = tenantId,
            MenteeEmployeeId = null,
            InternshipId = internshipId,
            MentorEmployeeId = mentorEmployeeId,
            Role = role == HrmMentorRoles.HrOwner ? HrmMentorRoles.HrOwner : HrmMentorRoles.InternMentor,
            StartDate = startDate,
            EndDate = endDate,
            Status = "ACTIVE",
            Note = string.Empty,
            CreatedAt = DateTimeOffset.UtcNow,
        };
    }

    public void End(DateOnly? endDate = null)
    {
        Status = "ENDED";
        EndDate = endDate ?? DateOnly.FromDateTime(DateTime.UtcNow.AddHours(7));
        UpdatedAt = DateTimeOffset.UtcNow;
    }
}

public sealed class HrmProbationEvaluation : TenantScopedEntity
{
    public Guid EmployeeProfileId { get; private set; }
    public int MilestoneDay { get; private set; } = 30;
    public int? Score1 { get; private set; }
    public int? Score2 { get; private set; }
    public int? Score3 { get; private set; }
    public decimal? WeightedTotal { get; private set; }
    public string Comment { get; private set; } = string.Empty;
    public Guid? SubmittedByUserId { get; private set; }
    public string SubmittedByName { get; private set; } = string.Empty;
    public DateTimeOffset? SubmittedAt { get; private set; }
    public string HrDecision { get; private set; } = HrmProbationDecisions.Pending;
    public string HrNote { get; private set; } = string.Empty;
    public string HrReviewedBy { get; private set; } = string.Empty;
    public DateTimeOffset? HrReviewedAt { get; private set; }

    private HrmProbationEvaluation() { }

    public static HrmProbationEvaluation Create(
        Guid tenantId,
        Guid employeeProfileId,
        int milestoneDay)
    {
        ValidateMilestone(milestoneDay);
        return new HrmProbationEvaluation
        {
            Id = Guid.NewGuid(),
            TenantId = tenantId,
            EmployeeProfileId = employeeProfileId,
            MilestoneDay = milestoneDay,
            HrDecision = HrmProbationDecisions.Pending,
            CreatedAt = DateTimeOffset.UtcNow,
        };
    }

    public void SubmitScore(
        int score1,
        int score2,
        int score3,
        string? comment,
        Guid submittedByUserId,
        string submittedByName)
    {
        if (score1 is < 0 or > 100 || score2 is < 0 or > 100 || score3 is < 0 or > 100)
        {
            throw new DomainException("คะแนนต้องอยู่ระหว่าง 0 ถึง 100");
        }

        Score1 = score1;
        Score2 = score2;
        Score3 = score3;
        WeightedTotal = Math.Round((score1 * 0.40m) + (score2 * 0.30m) + (score3 * 0.30m), 2);
        Comment = (comment ?? string.Empty).Trim();
        SubmittedByUserId = submittedByUserId;
        SubmittedByName = (submittedByName ?? string.Empty).Trim();
        SubmittedAt = DateTimeOffset.UtcNow;
        UpdatedAt = DateTimeOffset.UtcNow;
    }

    public void ApplyHrReview(string decision, string? note, string reviewedBy)
    {
        var normalized = (decision ?? string.Empty).Trim().ToUpperInvariant();
        if (normalized is not (HrmProbationDecisions.Pass or HrmProbationDecisions.Extend or HrmProbationDecisions.Fail or HrmProbationDecisions.Pending))
        {
            throw new DomainException("ผลการพิจารณาไม่ถูกต้อง (รองรับ PASS, EXTEND, FAIL, PENDING)");
        }

        HrDecision = normalized;
        HrNote = (note ?? string.Empty).Trim();
        HrReviewedBy = (reviewedBy ?? string.Empty).Trim();
        HrReviewedAt = DateTimeOffset.UtcNow;
        UpdatedAt = DateTimeOffset.UtcNow;
    }

    private static void ValidateMilestone(int day)
    {
        if (day is not (30 or 60 or 90))
        {
            throw new DomainException("รอบประเมินต้องเป็น 30, 60 หรือ 90 วัน");
        }
    }
}
