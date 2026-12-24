using StrataRise.Domain.Common;

namespace StrataRise.Domain.Entities.Hrm;

public static class HrmInternshipTypes
{
    public const string Internship = "INTERNSHIP";
    public const string CoOp = "CO_OP";
}

public static class HrmInternshipStatuses
{
    public const string Active = "ACTIVE";
    public const string PendingEvaluation = "PENDING_EVALUATION";
    public const string HrReview = "HR_REVIEW";
    public const string Passed = "PASSED";
    public const string Failed = "FAILED";
    public const string Terminated = "TERMINATED";
}

public sealed class HrmInternshipConfig : TenantScopedEntity
{
    private HrmInternshipConfig() { }

    public string Criterion1Label { get; private set; } = "ทักษะและคุณภาพงาน (Technical Skill)";
    public int Criterion1Weight { get; private set; } = 40;
    public string Criterion2Label { get; private set; } = "ความรับผิดชอบและตรงต่อเวลา (Responsibility)";
    public int Criterion2Weight { get; private set; } = 30;
    public string Criterion3Label { get; private set; } = "การทำงานร่วมกับทีมและการสื่อสาร (Teamwork)";
    public int Criterion3Weight { get; private set; } = 30;
    public decimal PassScoreThreshold { get; private set; } = 60m;
    public string CertificatePrefix { get; private set; } = "CERT-INT";
    public string DefaultSignerName { get; private set; } = "ฝ่ายทรัพยากรบุคคล";
    public string DefaultSignerTitle { get; private set; } = "Head of People & HR";
    public string CompanyDisplayName { get; private set; } = "StrataRise Co., Ltd.";

    public static HrmInternshipConfig CreateDefault(Guid tenantId)
    {
        return new HrmInternshipConfig
        {
            Id = Guid.NewGuid(),
            TenantId = tenantId,
            CreatedAt = DateTimeOffset.UtcNow
        };
    }

    public void Update(
        string criterion1Label,
        int criterion1Weight,
        string criterion2Label,
        int criterion2Weight,
        string criterion3Label,
        int criterion3Weight,
        decimal passScoreThreshold,
        string certificatePrefix,
        string defaultSignerName,
        string defaultSignerTitle,
        string companyDisplayName)
    {
        if (criterion1Weight + criterion2Weight + criterion3Weight != 100)
        {
            throw new DomainException("ค่าน้ำหนักเกณฑ์การประเมินรวมกันต้องเท่ากับ 100%");
        }

        if (passScoreThreshold < 0 || passScoreThreshold > 100)
        {
            throw new DomainException("เกณฑ์คะแนนผ่านต้องอยู่ระหว่าง 0 ถึง 100");
        }

        Criterion1Label = criterion1Label.Trim();
        Criterion1Weight = criterion1Weight;
        Criterion2Label = criterion2Label.Trim();
        Criterion2Weight = criterion2Weight;
        Criterion3Label = criterion3Label.Trim();
        Criterion3Weight = criterion3Weight;
        PassScoreThreshold = passScoreThreshold;
        CertificatePrefix = string.IsNullOrWhiteSpace(certificatePrefix) ? "CERT-INT" : certificatePrefix.Trim().ToUpperInvariant();
        DefaultSignerName = defaultSignerName.Trim();
        DefaultSignerTitle = defaultSignerTitle.Trim();
        CompanyDisplayName = companyDisplayName.Trim();
        Touch();
    }
}

public sealed class HrmInternship : TenantScopedEntity
{
    private HrmInternship() { }

    public Guid CompanyId { get; private set; }
    public string InternCode { get; private set; } = string.Empty;
    public string FullNameTh { get; private set; } = string.Empty;
    public string FullNameEn { get; private set; } = string.Empty;
    public string Email { get; private set; } = string.Empty;
    public string Phone { get; private set; } = string.Empty;
    public string University { get; private set; } = string.Empty;
    public string Faculty { get; private set; } = string.Empty;
    public string StudentCode { get; private set; } = string.Empty;
    public string InternshipType { get; private set; } = HrmInternshipTypes.Internship;
    public string DepartmentName { get; private set; } = string.Empty;
    public string PositionTitle { get; private set; } = string.Empty;
    public string ProjectTitle { get; private set; } = string.Empty;
    public DateOnly StartDate { get; private set; }
    public DateOnly EndDate { get; private set; }
    public decimal DailyAllowance { get; private set; }
    public Guid? UserId { get; private set; }
    public Guid? MentorEmployeeId { get; private set; }
    public string MentorName { get; private set; } = string.Empty;
    public Guid? TeamLeadEmployeeId { get; private set; }
    public string TeamLeadName { get; private set; } = string.Empty;
    public Guid? HrOwnerEmployeeId { get; private set; }
    public string HrOwnerName { get; private set; } = string.Empty;
    public string Status { get; private set; } = HrmInternshipStatuses.Active;

    // Evaluation fields (submitted from /core by Mentor/TeamLead, reviewed/overridden by HR in /hrm)
    public int? EvalScore1 { get; private set; }
    public int? EvalScore2 { get; private set; }
    public int? EvalScore3 { get; private set; }
    public decimal? EvalWeightedTotal { get; private set; }
    public string EvalComment { get; private set; } = string.Empty;
    public string EvalSubmittedBy { get; private set; } = string.Empty;
    public DateTimeOffset? EvalSubmittedAt { get; private set; }
    public string HrReviewedBy { get; private set; } = string.Empty;
    public DateTimeOffset? HrReviewedAt { get; private set; }
    public string HrReviewNote { get; private set; } = string.Empty;
    public string OverrideReason { get; private set; } = string.Empty;

    public static HrmInternship Create(
        Guid tenantId,
        Guid companyId,
        string internCode,
        string fullNameTh,
        string fullNameEn,
        string email,
        string phone,
        string university,
        string faculty,
        string studentCode,
        string internshipType,
        string departmentName,
        string positionTitle,
        string projectTitle,
        DateOnly startDate,
        DateOnly endDate,
        decimal dailyAllowance,
        Guid? userId,
        Guid? mentorEmployeeId,
        string mentorName,
        Guid? teamLeadEmployeeId,
        string teamLeadName,
        Guid? hrOwnerEmployeeId,
        string hrOwnerName)
    {
        if (endDate < startDate)
        {
            throw new DomainException("วันสิ้นสุดการฝึกงานต้องไม่น้อยกว่าวันเริ่มฝึกงาน");
        }

        return new HrmInternship
        {
            Id = Guid.NewGuid(),
            TenantId = tenantId,
            CompanyId = companyId,
            InternCode = internCode.Trim().ToUpperInvariant(),
            FullNameTh = fullNameTh.Trim(),
            FullNameEn = fullNameEn.Trim(),
            Email = email.Trim().ToLowerInvariant(),
            Phone = phone.Trim(),
            University = university.Trim(),
            Faculty = faculty.Trim(),
            StudentCode = studentCode.Trim(),
            InternshipType = NormalizeType(internshipType),
            DepartmentName = departmentName.Trim(),
            PositionTitle = positionTitle.Trim(),
            ProjectTitle = projectTitle.Trim(),
            StartDate = startDate,
            EndDate = endDate,
            DailyAllowance = Math.Max(0, dailyAllowance),
            UserId = userId,
            MentorEmployeeId = mentorEmployeeId,
            MentorName = mentorName.Trim(),
            TeamLeadEmployeeId = teamLeadEmployeeId,
            TeamLeadName = teamLeadName.Trim(),
            HrOwnerEmployeeId = hrOwnerEmployeeId,
            HrOwnerName = hrOwnerName.Trim(),
            Status = HrmInternshipStatuses.Active,
            CreatedAt = DateTimeOffset.UtcNow
        };
    }

    public void UpdateProfile(
        string fullNameTh,
        string fullNameEn,
        string email,
        string phone,
        string university,
        string faculty,
        string studentCode,
        string internshipType,
        string departmentName,
        string positionTitle,
        string projectTitle,
        DateOnly startDate,
        DateOnly endDate,
        decimal dailyAllowance,
        Guid? userId,
        Guid? mentorEmployeeId,
        string mentorName,
        Guid? teamLeadEmployeeId,
        string teamLeadName,
        Guid? hrOwnerEmployeeId,
        string hrOwnerName,
        string status)
    {
        if (endDate < startDate)
        {
            throw new DomainException("วันสิ้นสุดการฝึกงานต้องไม่น้อยกว่าวันเริ่มฝึกงาน");
        }

        FullNameTh = fullNameTh.Trim();
        FullNameEn = fullNameEn.Trim();
        Email = email.Trim().ToLowerInvariant();
        Phone = phone.Trim();
        University = university.Trim();
        Faculty = faculty.Trim();
        StudentCode = studentCode.Trim();
        InternshipType = NormalizeType(internshipType);
        DepartmentName = departmentName.Trim();
        PositionTitle = positionTitle.Trim();
        ProjectTitle = projectTitle.Trim();
        StartDate = startDate;
        EndDate = endDate;
        DailyAllowance = Math.Max(0, dailyAllowance);
        UserId = userId;
        MentorEmployeeId = mentorEmployeeId;
        MentorName = mentorName.Trim();
        TeamLeadEmployeeId = teamLeadEmployeeId;
        TeamLeadName = teamLeadName.Trim();
        HrOwnerEmployeeId = hrOwnerEmployeeId;
        HrOwnerName = hrOwnerName.Trim();
        if (!string.IsNullOrWhiteSpace(status))
        {
            Status = status.Trim().ToUpperInvariant();
        }
        Touch();
    }

    public void SubmitEvaluation(
        int score1,
        int score2,
        int score3,
        decimal weightedTotal,
        string comment,
        string submittedBy)
    {
        if (score1 < 0 || score1 > 100 || score2 < 0 || score2 > 100 || score3 < 0 || score3 > 100)
        {
            throw new DomainException("คะแนนประเมินต้องอยู่ระหว่าง 0 ถึง 100");
        }

        EvalScore1 = score1;
        EvalScore2 = score2;
        EvalScore3 = score3;
        EvalWeightedTotal = Math.Round(weightedTotal, 2);
        EvalComment = comment.Trim();
        EvalSubmittedBy = submittedBy.Trim();
        EvalSubmittedAt = DateTimeOffset.UtcNow;
        Status = HrmInternshipStatuses.HrReview;
        Touch();
    }

    public void HrReview(
        string decisionStatus,
        string reviewedBy,
        string reviewNote,
        string overrideReason,
        int? overrideScore1 = null,
        int? overrideScore2 = null,
        int? overrideScore3 = null,
        decimal? overrideWeightedTotal = null)
    {
        var normalized = decisionStatus.Trim().ToUpperInvariant();
        if (normalized is not (HrmInternshipStatuses.Passed
            or HrmInternshipStatuses.Failed
            or HrmInternshipStatuses.PendingEvaluation
            or HrmInternshipStatuses.Terminated))
        {
            throw new DomainException($"สถานะการตรวจสอบ '{decisionStatus}' ไม่ถูกต้อง");
        }

        var hasOverride = overrideScore1.HasValue || overrideScore2.HasValue || overrideScore3.HasValue;
        if (hasOverride)
        {
            if (string.IsNullOrWhiteSpace(overrideReason))
            {
                throw new DomainException("กรุณาระบุเหตุผลในการแก้ไข/Override คะแนนประเมิน");
            }
            if (overrideScore1.HasValue) EvalScore1 = overrideScore1.Value;
            if (overrideScore2.HasValue) EvalScore2 = overrideScore2.Value;
            if (overrideScore3.HasValue) EvalScore3 = overrideScore3.Value;
            if (overrideWeightedTotal.HasValue) EvalWeightedTotal = Math.Round(overrideWeightedTotal.Value, 2);
            OverrideReason = overrideReason.Trim();
        }
        else if (!string.IsNullOrWhiteSpace(overrideReason))
        {
            OverrideReason = overrideReason.Trim();
        }

        Status = normalized;
        HrReviewedBy = reviewedBy.Trim();
        HrReviewedAt = DateTimeOffset.UtcNow;
        HrReviewNote = reviewNote.Trim();
        Touch();
    }

    public int TotalCalendarDays() => Math.Max(1, EndDate.DayNumber - StartDate.DayNumber + 1);

    public bool MarkPendingEvaluation(DateOnly asOfDate)
    {
        if (Status != HrmInternshipStatuses.Active || EndDate > asOfDate)
        {
            return false;
        }

        Status = HrmInternshipStatuses.PendingEvaluation;
        Touch();
        return true;
    }

    private static string NormalizeType(string type)
    {
        var upper = (type ?? string.Empty).Trim().ToUpperInvariant();
        return upper == HrmInternshipTypes.CoOp ? HrmInternshipTypes.CoOp : HrmInternshipTypes.Internship;
    }
}

public sealed class HrmInternshipCertificate : TenantScopedEntity
{
    private HrmInternshipCertificate() { }

    public Guid InternshipId { get; private set; }
    public string CertificateNumber { get; private set; } = string.Empty;
    public string VerificationCode { get; private set; } = string.Empty;
    public string CompanyDisplayName { get; private set; } = string.Empty;
    public string InternFullNameTh { get; private set; } = string.Empty;
    public string InternFullNameEn { get; private set; } = string.Empty;
    public string University { get; private set; } = string.Empty;
    public string Faculty { get; private set; } = string.Empty;
    public string StudentCode { get; private set; } = string.Empty;
    public string InternshipType { get; private set; } = HrmInternshipTypes.Internship;
    public string DepartmentName { get; private set; } = string.Empty;
    public string PositionTitle { get; private set; } = string.Empty;
    public string ProjectTitle { get; private set; } = string.Empty;
    public DateOnly StartDate { get; private set; }
    public DateOnly EndDate { get; private set; }
    public int TotalDays { get; private set; }
    public decimal? FinalScore { get; private set; }
    public string SignerName { get; private set; } = string.Empty;
    public string SignerTitle { get; private set; } = string.Empty;
    public DateTimeOffset IssuedAt { get; private set; }
    public Guid IssuedByUserId { get; private set; }
    public int PrintCount { get; private set; }

    public static HrmInternshipCertificate CreateSnapshot(
        HrmInternship intern,
        string certificateNumber,
        string verificationCode,
        string companyDisplayName,
        string signerName,
        string signerTitle,
        Guid issuedByUserId)
    {
        if (intern.Status != HrmInternshipStatuses.Passed)
        {
            throw new DomainException("ออกใบรับรองผ่านฝึกงานได้เฉพาะนักศึกษาที่มีผลประเมิน PASSED เท่านั้น");
        }

        return new HrmInternshipCertificate
        {
            Id = Guid.NewGuid(),
            TenantId = intern.TenantId,
            InternshipId = intern.Id,
            CertificateNumber = certificateNumber.Trim(),
            VerificationCode = verificationCode.Trim(),
            CompanyDisplayName = companyDisplayName.Trim(),
            InternFullNameTh = intern.FullNameTh,
            InternFullNameEn = intern.FullNameEn,
            University = intern.University,
            Faculty = intern.Faculty,
            StudentCode = intern.StudentCode,
            InternshipType = intern.InternshipType,
            DepartmentName = intern.DepartmentName,
            PositionTitle = intern.PositionTitle,
            ProjectTitle = intern.ProjectTitle,
            StartDate = intern.StartDate,
            EndDate = intern.EndDate,
            TotalDays = intern.TotalCalendarDays(),
            FinalScore = intern.EvalWeightedTotal,
            SignerName = signerName.Trim(),
            SignerTitle = signerTitle.Trim(),
            IssuedAt = DateTimeOffset.UtcNow,
            IssuedByUserId = issuedByUserId,
            PrintCount = 0,
            CreatedAt = DateTimeOffset.UtcNow
        };
    }

    public void RecordPrint()
    {
        PrintCount += 1;
        Touch();
    }
}
