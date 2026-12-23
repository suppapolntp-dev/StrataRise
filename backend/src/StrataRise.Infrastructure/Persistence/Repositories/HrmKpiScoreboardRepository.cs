using Microsoft.EntityFrameworkCore;
using StrataRise.Application.Features.Hrm;
using StrataRise.Domain.Common;
using StrataRise.Domain.Entities.Core;

namespace StrataRise.Infrastructure.Persistence.Repositories;

public sealed class HrmKpiScoreboardRepository : IHrmKpiScoreboardRepository
{
    private readonly AppDbContext _db;

    public HrmKpiScoreboardRepository(AppDbContext db)
    {
        _db = db;
    }

    public async Task<HrmKpiScoreboardResponseViewModel> GetScoreboardAsync(
        Guid cycleId,
        decimal voteWeightPercent,
        decimal attendanceWeightPercent,
        decimal workWeightPercent,
        CancellationToken ct = default)
    {
        var totalWeight = voteWeightPercent + attendanceWeightPercent + workWeightPercent;
        if (totalWeight <= 0m)
        {
            voteWeightPercent = 50m;
            attendanceWeightPercent = 25m;
            workWeightPercent = 25m;
            totalWeight = 100m;
        }

        var cycle = await _db.HrmKpiCycles.AsNoTracking()
            .FirstOrDefaultAsync(c => c.Id == cycleId, ct)
            ?? throw new DomainException("KPI cycle not found.");

        var criteria = await _db.HrmKpiCriteria.AsNoTracking()
            .Where(c => c.CycleId == cycleId)
            .ToListAsync(ct);

        var submissions = await _db.HrmKpiSubmissions.AsNoTracking()
            .Where(s => s.CycleId == cycleId)
            .ToListAsync(ct);

        var employees = await _db.EmployeeProfiles.AsNoTracking()
            .Where(e => e.EmploymentStatus != EmploymentStatuses.Resigned)
            .OrderBy(e => e.EmployeeCode)
            .ToListAsync(ct);

        var attendanceRecords = await _db.AttendanceRecords.AsNoTracking()
            .Where(a => a.WorkDate >= cycle.StartDate && a.WorkDate <= cycle.EndDate)
            .ToListAsync(ct);

        var workTasks = await _db.CoreWorkTasks.AsNoTracking()
            .Where(t => t.Status == WorkTaskStatuses.Done)
            .ToListAsync(ct);

        var criteriaById = criteria.ToDictionary(c => c.Id);
        var rows = new List<HrmKpiScoreboardRowViewModel>(employees.Count);

        foreach (var emp in employees)
        {
            // 1. Attendance score (0–100)
            var empAttendance = emp.UserId.HasValue
                ? attendanceRecords.Where(a => a.UserId == emp.UserId.Value).ToList()
                : new List<AttendanceRecord>();

            var attDays = empAttendance.Count(a => a.Status is not (AttendanceStatuses.Holiday or AttendanceStatuses.Leave));
            var onTimeDays = empAttendance.Count(a => a.Status == AttendanceStatuses.OnTime);
            var lateDays = empAttendance.Count(a => a.Status == AttendanceStatuses.Late);
            var absentDays = empAttendance.Count(a => a.Status == AttendanceStatuses.Absent);
            decimal attScore = attDays == 0
                ? 100m
                : Math.Clamp(Math.Round(((onTimeDays * 100m) + (lateDays * 70m)) / attDays, 1), 0m, 100m);

            // 2. Work tasks score (0–100)
            var empTasks = emp.UserId.HasValue
                ? workTasks.Where(t => t.AssigneeUserId == emp.UserId.Value).ToList()
                : new List<CoreWorkTask>();

            var completedCount = empTasks.Count;
            var onTimeTasks = empTasks.Count(t => !t.DueAt.HasValue || (t.SubmittedAt ?? t.CompletedAt) <= t.DueAt.Value);
            var lateTasks = completedCount - onTimeTasks;
            var revisionTotal = empTasks.Sum(t => t.RevisionCount);
            decimal workScore = completedCount == 0
                ? 0m
                : Math.Clamp(Math.Round(((onTimeTasks * 100m) + (lateTasks * 65m)) / completedCount - (revisionTotal * 3m), 1), 0m, 100m);

            // 3. Weighted voting criteria score (0–100)
            var empVotes = submissions.Where(s =>
                s.EvaluateeEmployeeId == emp.Id
                || string.Equals(s.EvaluateeName, emp.FullNameTh, StringComparison.OrdinalIgnoreCase)
                || string.Equals(s.EvaluateeName, emp.FullNameEn, StringComparison.OrdinalIgnoreCase)).ToList();

            decimal weightedSum = 0m;
            decimal criteriaWeightUsed = 0m;
            foreach (var group in empVotes.GroupBy(v => v.CriterionId))
            {
                if (!criteriaById.TryGetValue(group.Key, out var crit) || crit.MaxScore <= 0m)
                {
                    continue;
                }

                var avgRatio = group.Average(v => Math.Clamp(v.Score / crit.MaxScore, 0m, 1m));
                weightedSum += avgRatio * crit.WeightPercent;
                criteriaWeightUsed += crit.WeightPercent;
            }

            decimal voteScore = criteriaWeightUsed <= 0m
                ? 0m
                : Math.Clamp(Math.Round((weightedSum / criteriaWeightUsed) * 100m, 1), 0m, 100m);

            // Composite score normalized by weights
            var composite = Math.Round(
                (voteScore * (voteWeightPercent / totalWeight))
                + (attScore * (attendanceWeightPercent / totalWeight))
                + (workScore * (workWeightPercent / totalWeight)),
                1);

            rows.Add(new HrmKpiScoreboardRowViewModel(
                emp.Id,
                emp.EmployeeCode,
                emp.FullNameTh,
                emp.DepartmentName,
                emp.PositionTitle,
                attDays,
                onTimeDays,
                lateDays,
                absentDays,
                attScore,
                completedCount,
                onTimeTasks,
                lateTasks,
                revisionTotal,
                workScore,
                empVotes.Count,
                voteScore,
                composite,
                HrmKpiScoreCalculator.ComputeGrade(composite)));
        }

        return new HrmKpiScoreboardResponseViewModel(
            cycle.Id,
            cycle.CycleCode,
            cycle.Title,
            Math.Round(voteWeightPercent / totalWeight * 100m, 1),
            Math.Round(attendanceWeightPercent / totalWeight * 100m, 1),
            Math.Round(workWeightPercent / totalWeight * 100m, 1),
            rows.OrderByDescending(r => r.TotalScore).ThenBy(r => r.EmployeeCode).ToList());
    }
}
