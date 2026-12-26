using Microsoft.EntityFrameworkCore;
using StrataRise.Application.Common.Interfaces;
using StrataRise.Application.Features.Hrm;
using StrataRise.Domain.Common;
using StrataRise.Domain.Entities.Hrm;

namespace StrataRise.Infrastructure.Persistence.Repositories;

public sealed class HrmMentoringService : IHrmMentoringService
{
    private readonly AppDbContext _db;
    private readonly ITenantContext _tenantContext;

    public HrmMentoringService(AppDbContext db, ITenantContext tenantContext)
    {
        _db = db;
        _tenantContext = tenantContext;
    }

    private Guid RequireTenantId()
    {
        if (!_tenantContext.CurrentTenantId.HasValue || _tenantContext.CurrentTenantId.Value == Guid.Empty)
        {
            throw new DomainException("Tenant context is required.");
        }

        return _tenantContext.CurrentTenantId.Value;
    }

    public async Task<IReadOnlyList<HrmBuddySummaryViewModel>> ListEmployeeBuddiesAsync(
        Guid employeeProfileId,
        CancellationToken ct = default)
    {
        var tenantId = RequireTenantId();
        var assignments = await _db.HrmMentorAssignments
            .AsNoTracking()
            .Where(a => a.TenantId == tenantId
                && a.MenteeEmployeeId == employeeProfileId
                && a.Role == HrmMentorRoles.ProbationBuddy
                && a.Status == "ACTIVE")
            .OrderBy(a => a.CreatedAt)
            .ToListAsync(ct);

        if (assignments.Count == 0)
        {
            return [];
        }

        var mentorIds = assignments.Select(a => a.MentorEmployeeId).Distinct().ToList();
        var mentors = await _db.EmployeeProfiles
            .AsNoTracking()
            .Where(e => e.TenantId == tenantId && mentorIds.Contains(e.Id))
            .ToDictionaryAsync(e => e.Id, ct);

        return assignments
            .Select(a =>
            {
                mentors.TryGetValue(a.MentorEmployeeId, out var m);
                return new HrmBuddySummaryViewModel(
                    a.Id,
                    a.MentorEmployeeId,
                    m?.EmployeeCode ?? "-",
                    m?.FullNameTh ?? "Employee",
                    m?.DepartmentName ?? "-",
                    m?.PositionTitle ?? "-",
                    a.StartDate,
                    a.Status);
            })
            .ToList();
    }

    public async Task<IReadOnlyList<HrmBuddySummaryViewModel>> ReplaceEmployeeBuddiesAsync(
        Guid employeeProfileId,
        ReplaceEmployeeBuddiesRequest request,
        CancellationToken ct = default)
    {
        var tenantId = RequireTenantId();
        var exists = await _db.EmployeeProfiles
            .AsNoTracking()
            .AnyAsync(e => e.TenantId == tenantId && e.Id == employeeProfileId, ct);
        if (!exists)
        {
            throw new DomainException("ไม่พบข้อมูลพนักงาน");
        }

        var targetIds = (request.MentorEmployeeIds ?? [])
            .Where(id => id != Guid.Empty && id != employeeProfileId)
            .Distinct()
            .ToHashSet();

        var existing = await _db.HrmMentorAssignments
            .Where(a => a.TenantId == tenantId
                && a.MenteeEmployeeId == employeeProfileId
                && a.Role == HrmMentorRoles.ProbationBuddy
                && a.Status == "ACTIVE")
            .ToListAsync(ct);

        var today = DateOnly.FromDateTime(DateTime.UtcNow.AddHours(7));

        foreach (var row in existing)
        {
            if (!targetIds.Contains(row.MentorEmployeeId))
            {
                row.End(today);
            }
        }

        var activeIds = existing
            .Where(x => x.Status == "ACTIVE")
            .Select(x => x.MentorEmployeeId)
            .ToHashSet();

        foreach (var mentorId in targetIds)
        {
            if (!activeIds.Contains(mentorId))
            {
                _db.HrmMentorAssignments.Add(
                    HrmMentorAssignment.CreateForEmployee(
                        tenantId,
                        employeeProfileId,
                        mentorId,
                        today,
                        note: request.Note));
            }
        }

        await _db.SaveChangesAsync(ct);
        return await ListEmployeeBuddiesAsync(employeeProfileId, ct);
    }

    public async Task<IReadOnlyList<HrmProbationEvaluationViewModel>> ListProbationEvaluationsAsync(
        Guid? employeeProfileId,
        CancellationToken ct = default)
    {
        var tenantId = RequireTenantId();
        var query = _db.HrmProbationEvaluations
            .AsNoTracking()
            .Where(x => x.TenantId == tenantId);

        if (employeeProfileId.HasValue)
        {
            query = query.Where(x => x.EmployeeProfileId == employeeProfileId.Value);
        }

        var items = await query
            .OrderBy(x => x.EmployeeProfileId)
            .ThenBy(x => x.MilestoneDay)
            .ToListAsync(ct);

        if (items.Count == 0)
        {
            return [];
        }

        var empIds = items.Select(i => i.EmployeeProfileId).Distinct().ToList();
        var employees = await _db.EmployeeProfiles
            .AsNoTracking()
            .Where(e => e.TenantId == tenantId && empIds.Contains(e.Id))
            .ToDictionaryAsync(e => e.Id, ct);

        return items.Select(i => MapEval(i, employees.GetValueOrDefault(i.EmployeeProfileId))).ToList();
    }

    public async Task<HrmProbationEvaluationViewModel> HrReviewProbationAsync(
        Guid evaluationId,
        HrReviewProbationRequest request,
        string actorName,
        CancellationToken ct = default)
    {
        var tenantId = RequireTenantId();
        var eval = await _db.HrmProbationEvaluations
            .FirstOrDefaultAsync(x => x.TenantId == tenantId && x.Id == evaluationId, ct)
            ?? throw new DomainException("ไม่พบรายการประเมินทดลองงาน");

        eval.ApplyHrReview(request.Decision, request.Note, actorName);

        var emp = await _db.EmployeeProfiles
            .FirstOrDefaultAsync(e => e.TenantId == tenantId && e.Id == eval.EmployeeProfileId, ct);

        if (emp is not null && eval.HrDecision == HrmProbationDecisions.Pass && eval.MilestoneDay == 90 && emp.EmploymentStatus == "PROBATION")
        {
            emp.UpdateDetails(
                emp.FullNameTh,
                emp.FullNameEn,
                emp.Email,
                emp.Phone,
                emp.DepartmentName,
                emp.PositionTitle,
                emp.WorkLocation,
                emp.JoinedDate,
                "ACTIVE",
                emp.LeaveAnnualBalance,
                emp.LeaveSickBalance,
                emp.LeavePersonalBalance,
                emp.WelfareMedicalLimit);
        }

        await _db.SaveChangesAsync(ct);
        return MapEval(eval, emp);
    }

    public async Task<IReadOnlyList<CoreProbationMenteeViewModel>> ListMyProbationMenteesAsync(
        Guid currentUserId,
        bool isAdminOverride,
        CancellationToken ct = default)
    {
        var tenantId = RequireTenantId();
        List<Guid> menteeIds;

        if (isAdminOverride)
        {
            var probationIds = await _db.EmployeeProfiles
                .AsNoTracking()
                .Where(e => e.TenantId == tenantId && e.EmploymentStatus == "PROBATION")
                .Select(e => e.Id)
                .ToListAsync(ct);

            var assignedIds = await _db.HrmMentorAssignments
                .AsNoTracking()
                .Where(a => a.TenantId == tenantId
                    && a.Role == HrmMentorRoles.ProbationBuddy
                    && a.Status == "ACTIVE"
                    && a.MenteeEmployeeId != null)
                .Select(a => a.MenteeEmployeeId!.Value)
                .Distinct()
                .ToListAsync(ct);

            menteeIds = probationIds.Union(assignedIds).Distinct().ToList();
        }
        else
        {
            var myProfileId = await _db.EmployeeProfiles
                .AsNoTracking()
                .Where(e => e.TenantId == tenantId && e.UserId == currentUserId)
                .Select(e => (Guid?)e.Id)
                .FirstOrDefaultAsync(ct);

            if (!myProfileId.HasValue)
            {
                return [];
            }

            menteeIds = await _db.HrmMentorAssignments
                .AsNoTracking()
                .Where(a => a.TenantId == tenantId
                    && a.MentorEmployeeId == myProfileId.Value
                    && a.Role == HrmMentorRoles.ProbationBuddy
                    && a.Status == "ACTIVE"
                    && a.MenteeEmployeeId != null)
                .Select(a => a.MenteeEmployeeId!.Value)
                .Distinct()
                .ToListAsync(ct);
        }

        if (menteeIds.Count == 0)
        {
            return [];
        }

        var employees = await _db.EmployeeProfiles
            .AsNoTracking()
            .Where(e => e.TenantId == tenantId && menteeIds.Contains(e.Id))
            .OrderBy(e => e.JoinedDate)
            .ToListAsync(ct);

        var evals = await _db.HrmProbationEvaluations
            .AsNoTracking()
            .Where(x => x.TenantId == tenantId && menteeIds.Contains(x.EmployeeProfileId))
            .OrderBy(x => x.MilestoneDay)
            .ToListAsync(ct);

        var evalsByEmp = evals.GroupBy(x => x.EmployeeProfileId).ToDictionary(g => g.Key, g => g.ToList());

        return employees
            .Select(e => new CoreProbationMenteeViewModel(
                e.Id,
                e.EmployeeCode,
                e.FullNameTh,
                e.DepartmentName,
                e.PositionTitle,
                e.EmploymentStatus,
                e.JoinedDate,
                evalsByEmp.TryGetValue(e.Id, out var list)
                    ? list.Select(x => MapEval(x, e)).ToList()
                    : []))
            .ToList();
    }

    public async Task<HrmProbationEvaluationViewModel> SubmitProbationEvaluationAsync(
        SubmitProbationEvaluationRequest request,
        Guid currentUserId,
        string actorName,
        bool isAdminOverride,
        CancellationToken ct = default)
    {
        var tenantId = RequireTenantId();
        var emp = await _db.EmployeeProfiles
            .AsNoTracking()
            .FirstOrDefaultAsync(e => e.TenantId == tenantId && e.Id == request.EmployeeProfileId, ct)
            ?? throw new DomainException("ไม่พบข้อมูลพนักงาน");

        if (!isAdminOverride)
        {
            var myProfileId = await _db.EmployeeProfiles
                .AsNoTracking()
                .Where(e => e.TenantId == tenantId && e.UserId == currentUserId)
                .Select(e => (Guid?)e.Id)
                .FirstOrDefaultAsync(ct);

            var isAssigned = myProfileId.HasValue && await _db.HrmMentorAssignments
                .AsNoTracking()
                .AnyAsync(a => a.TenantId == tenantId
                    && a.MenteeEmployeeId == request.EmployeeProfileId
                    && a.MentorEmployeeId == myProfileId.Value
                    && a.Role == HrmMentorRoles.ProbationBuddy
                    && a.Status == "ACTIVE", ct);

            if (!isAssigned)
            {
                throw new UnauthorizedAccessException("คุณไม่ได้รับมอบหมายให้เป็นพี่เลี้ยงของพนักงานคนนี้");
            }
        }

        var entity = await _db.HrmProbationEvaluations
            .FirstOrDefaultAsync(x => x.TenantId == tenantId
                && x.EmployeeProfileId == request.EmployeeProfileId
                && x.MilestoneDay == request.MilestoneDay, ct);

        if (entity is null)
        {
            entity = HrmProbationEvaluation.Create(tenantId, request.EmployeeProfileId, request.MilestoneDay);
            _db.HrmProbationEvaluations.Add(entity);
        }

        entity.SubmitScore(request.Score1, request.Score2, request.Score3, request.Comment, currentUserId, actorName);
        await _db.SaveChangesAsync(ct);

        return MapEval(entity, emp);
    }

    private static HrmProbationEvaluationViewModel MapEval(HrmProbationEvaluation x, Domain.Entities.Core.EmployeeProfile? emp)
        => new(
            x.Id,
            x.EmployeeProfileId,
            emp?.EmployeeCode ?? "-",
            emp?.FullNameTh ?? "Employee",
            emp?.DepartmentName ?? "-",
            emp?.PositionTitle ?? "-",
            emp?.EmploymentStatus ?? "-",
            emp?.JoinedDate ?? DateOnly.MinValue,
            x.MilestoneDay,
            x.Score1,
            x.Score2,
            x.Score3,
            x.WeightedTotal,
            x.Comment,
            x.SubmittedByName,
            x.SubmittedAt,
            x.HrDecision,
            x.HrNote,
            x.HrReviewedBy,
            x.HrReviewedAt);
}
