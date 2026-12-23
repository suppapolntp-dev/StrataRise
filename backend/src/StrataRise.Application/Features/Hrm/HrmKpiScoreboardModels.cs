namespace StrataRise.Application.Features.Hrm;

public sealed record HrmKpiScoreboardRowViewModel(
    Guid EmployeeId,
    string EmployeeCode,
    string FullNameTh,
    string DepartmentName,
    string PositionTitle,
    int AttendanceDays,
    int AttendanceOnTimeDays,
    int AttendanceLateDays,
    int AttendanceAbsentDays,
    decimal AttendanceScore,
    int WorkCompletedCount,
    int WorkOnTimeCount,
    int WorkLateCount,
    int WorkRevisionTotal,
    decimal WorkTaskScore,
    int VoteCount,
    decimal VotingScore,
    decimal TotalScore,
    string Grade);

public sealed record HrmKpiScoreboardResponseViewModel(
    Guid CycleId,
    string CycleCode,
    string CycleTitle,
    decimal VoteWeightPercent,
    decimal AttendanceWeightPercent,
    decimal WorkWeightPercent,
    IReadOnlyList<HrmKpiScoreboardRowViewModel> Rows);

public interface IHrmKpiScoreboardRepository
{
    Task<HrmKpiScoreboardResponseViewModel> GetScoreboardAsync(
        Guid cycleId,
        decimal voteWeightPercent,
        decimal attendanceWeightPercent,
        decimal workWeightPercent,
        CancellationToken ct = default);
}

public static class HrmKpiScoreCalculator
{
    public static string ComputeGrade(decimal totalScore)
    {
        if (totalScore >= 90m) return "A";
        if (totalScore >= 80m) return "B+";
        if (totalScore >= 70m) return "B";
        if (totalScore >= 60m) return "C";
        return "D";
    }
}
