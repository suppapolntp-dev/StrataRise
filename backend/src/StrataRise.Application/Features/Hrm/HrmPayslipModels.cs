namespace StrataRise.Application.Features.Hrm;

public sealed record HrmEmployeePayslipViewModel(
    Guid Id,
    Guid UserId,
    string EmployeeCode,
    string FullNameTh,
    string DepartmentName,
    string PositionTitle,
    string PeriodCode,
    DateOnly PayDate,
    decimal BaseSalary,
    decimal OvertimePay,
    decimal AllowancePay,
    decimal GrossIncome,
    decimal TaxDeduction,
    decimal SocialSecurityDeduction,
    decimal ProvidentFundDeduction,
    int LateMinutes,
    decimal AbsentDays,
    decimal LwpDays,
    decimal AttendanceDeduction,
    decimal TotalDeductions,
    decimal NetPay,
    bool IsLocked);

public sealed record GeneratePayslipsRequest(
    DateOnly PayDate,
    string PayBasis = "MONTHLY",
    decimal DefaultDailyRate = 500m,
    decimal DefaultDaysWorked = 22m,
    decimal PvdPercent = 5m,
    bool IncludeSso = true);

public sealed record UpdateEmployeePayslipRequest(
    decimal BaseSalary,
    decimal OvertimePay,
    decimal AllowancePay,
    decimal TaxDeduction,
    decimal SocialSecurityDeduction,
    decimal ProvidentFundDeduction,
    decimal AttendanceDeduction = 0m,
    int? LateMinutes = null,
    decimal? AbsentDays = null,
    decimal? LwpDays = null);

public interface IHrmPayslipRepository
{
    Task<IReadOnlyList<HrmEmployeePayslipViewModel>> GetPayslipsByPeriodAsync(string periodCode, CancellationToken ct = default);
    Task<IReadOnlyList<HrmEmployeePayslipViewModel>> GenerateDraftPayslipsAsync(string periodCode, GeneratePayslipsRequest request, CancellationToken ct = default);
    Task<HrmEmployeePayslipViewModel> UpdatePayslipAsync(Guid payslipId, UpdateEmployeePayslipRequest request, CancellationToken ct = default);
    Task<int> LockPeriodPayslipsAsync(string periodCode, CancellationToken ct = default);
}
