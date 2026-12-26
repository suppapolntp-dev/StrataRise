using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using StrataRise.Application.Common.Interfaces;
using StrataRise.Application.Features.Hrm;
using StrataRise.Domain.Common;
using StrataRise.Domain.Entities.Core;
using StrataRise.Domain.Entities.Hrm;

namespace StrataRise.Infrastructure.Persistence.Repositories;

public sealed class HrmPayslipRepository : IHrmPayslipRepository
{
    private readonly AppDbContext _db;
    private readonly ITenantContext _tenantContext;
    private readonly IEmailSender _emailSender;
    private readonly IConfiguration _configuration;
    private readonly ILogger<HrmPayslipRepository> _logger;

    public HrmPayslipRepository(
        AppDbContext db,
        ITenantContext tenantContext,
        IEmailSender emailSender,
        IConfiguration configuration,
        ILogger<HrmPayslipRepository> logger)
    {
        _db = db;
        _tenantContext = tenantContext;
        _emailSender = emailSender;
        _configuration = configuration;
        _logger = logger;
    }

    public async Task<IReadOnlyList<HrmEmployeePayslipViewModel>> GetPayslipsByPeriodAsync(string periodCode, CancellationToken ct = default)
    {
        var normalized = periodCode.Trim();
        var payslips = await _db.EmployeePayslips.AsNoTracking()
            .Where(p => p.PeriodCode == normalized)
            .ToListAsync(ct);

        var profiles = await _db.EmployeeProfiles.AsNoTracking()
            .Where(e => e.UserId != null)
            .ToListAsync(ct);
        var byUser = profiles.ToDictionary(e => e.UserId!.Value);

        return payslips
            .Select(p => Map(p, byUser.GetValueOrDefault(p.UserId)))
            .OrderBy(p => p.EmployeeCode)
            .ToList();
    }

    public async Task<IReadOnlyList<HrmEmployeePayslipViewModel>> GenerateDraftPayslipsAsync(
        string periodCode,
        GeneratePayslipsRequest request,
        CancellationToken ct = default)
    {
        var tenantId = _tenantContext.CurrentTenantId ?? throw new DomainException("Tenant context is required.");
        var normalized = periodCode.Trim();
        if (string.IsNullOrWhiteSpace(normalized))
        {
            throw new DomainException("Period code is required (e.g. 2026-12).");
        }

        var employees = await _db.EmployeeProfiles.AsNoTracking()
            .Where(e => e.UserId != null && e.EmploymentStatus != EmploymentStatuses.Resigned)
            .OrderBy(e => e.EmployeeCode)
            .ToListAsync(ct);

        var existingUserIds = await _db.EmployeePayslips.AsNoTracking()
            .Where(p => p.PeriodCode == normalized)
            .Select(p => p.UserId)
            .ToListAsync(ct);
        var existingSet = existingUserIds.ToHashSet();

        if (!TryParsePeriodRange(normalized, out var periodStart, out var periodEnd, out var taxYear))
        {
            throw new DomainException("Period code must be in YYYY-MM format (e.g. 2026-12).");
        }

        var approvedOt = await _db.OvertimeRequests.AsNoTracking()
            .Where(o => o.Status == RequestStatuses.Approved
                && o.WorkDate >= periodStart
                && o.WorkDate <= periodEnd)
            .ToListAsync(ct);

        var attendanceRows = await _db.AttendanceRecords.AsNoTracking()
            .Where(a => a.WorkDate >= periodStart && a.WorkDate <= periodEnd)
            .ToListAsync(ct);

        var approvedLwp = await _db.LeaveRequests.AsNoTracking()
            .Where(l => l.Status == RequestStatuses.Approved
                && l.LeaveType == LeaveTypes.Unpaid
                && l.StartDate <= periodEnd
                && l.EndDate >= periodStart)
            .ToListAsync(ct);

        var taxProfiles = await _db.HrmEmployeeTaxProfiles.AsNoTracking()
            .Where(t => t.TaxYear == taxYear)
            .ToListAsync(ct);
        var taxByEmpId = taxProfiles.ToDictionary(t => t.EmployeeProfileId);

        var isDaily = string.Equals(request.PayBasis, "DAILY", StringComparison.OrdinalIgnoreCase);

        // Compute base pay per employee (no averageBaseSalary!)
        var positions = await _db.HrmPositions.AsNoTracking().ToListAsync(ct);

        foreach (var emp in employees)
        {
            var userId = emp.UserId!.Value;
            if (existingSet.Contains(userId))
            {
                continue;
            }

            decimal baseSalary;
            decimal dailyRate;
            if (isDaily)
            {
                dailyRate = Math.Max(0m, request.DefaultDailyRate);
                baseSalary = Math.Max(0m, Math.Round(dailyRate * request.DefaultDaysWorked, 2));
            }
            else
            {
                var matchedPos = positions.FirstOrDefault(pos =>
                    string.Equals(pos.DepartmentName, emp.DepartmentName, StringComparison.OrdinalIgnoreCase));
                baseSalary = matchedPos is not null
                    ? Math.Round((matchedPos.SalaryMin + matchedPos.SalaryMax) / 2m, 0)
                    : 30000m;
                dailyRate = Math.Round(baseSalary / 30m, 4);
            }

            var otHours = approvedOt
                .Where(o => o.UserId == userId)
                .Sum(o => o.Hours);
            var hourlyRate = isDaily
                ? (dailyRate / 8m)
                : (baseSalary / 240m);
            var otPay = Math.Round(otHours * hourlyRate * 1.5m, 2);

            // 2.1: Late, Absent, and LWP deductions for this period
            var empAttendance = attendanceRows.Where(a => a.UserId == userId).ToList();
            var lateMinutes = empAttendance.Sum(a => a.LateMinutes);
            var absentDays = (decimal)empAttendance.Count(a => a.Status == AttendanceStatuses.Absent);
            var lwpDays = approvedLwp
                .Where(l => l.UserId == userId)
                .Sum(l =>
                {
                    var effStart = l.StartDate < periodStart ? periodStart : l.StartDate;
                    var effEnd = l.EndDate > periodEnd ? periodEnd : l.EndDate;
                    var overlap = effEnd.DayNumber - effStart.DayNumber + 1;
                    return overlap > 0 ? Math.Min(l.DaysCount, overlap) : 0m;
                });

            var lateDeduction = (lateMinutes / 60m) * hourlyRate;
            var absentDeduction = absentDays * dailyRate;
            var lwpDeduction = lwpDays * dailyRate;
            var attendanceDeduction = Math.Round(lateDeduction + absentDeduction + lwpDeduction, 2);

            var gross = baseSalary + otPay;
            var taxableGross = Math.Max(0m, gross - attendanceDeduction);
            var sso = request.IncludeSso && !isDaily
                ? Math.Min(750m, Math.Round(taxableGross * 0.05m, 2))
                : 0m;
            var pvd = !isDaily && request.PvdPercent > 0m
                ? Math.Round(baseSalary * (request.PvdPercent / 100m), 2)
                : 0m;

            // 2.2: Individual annual tax allowances from HrmEmployeeTaxProfile
            decimal extraAnnualAllowance = 0m;
            if (taxByEmpId.TryGetValue(emp.Id, out var taxProfile))
            {
                extraAnnualAllowance = ThaiTaxCalculator.CalculateAnnualExtraAllowances(
                    taxProfile.HasSpouseAllowance,
                    taxProfile.ChildCount,
                    taxProfile.LifeInsurance,
                    taxProfile.RmfSsfAmount,
                    taxProfile.HomeLoanInterest);
            }

            var tax = !isDaily
                ? ThaiTaxCalculator.CalculateMonthlyWithholdingTax(taxableGross, sso, pvd, extraAnnualAllowance)
                : 0m;

            _db.EmployeePayslips.Add(EmployeePayslip.Create(
                tenantId,
                userId,
                normalized,
                request.PayDate,
                baseSalary,
                otPay,
                allowancePay: 0m,
                taxDeduction: tax,
                socialSecurityDeduction: sso,
                providentFundDeduction: pvd,
                isLocked: false,
                lateMinutes: lateMinutes,
                absentDays: absentDays,
                lwpDays: lwpDays,
                attendanceDeduction: attendanceDeduction));
        }

        await _db.SaveChangesAsync(ct);
        await SyncPayrollRunTotalsAsync(normalized, request.PayDate, ct);
        return await GetPayslipsByPeriodAsync(normalized, ct);
    }

    public async Task<HrmEmployeePayslipViewModel> UpdatePayslipAsync(
        Guid payslipId,
        UpdateEmployeePayslipRequest request,
        CancellationToken ct = default)
    {
        var entity = await _db.EmployeePayslips.FirstOrDefaultAsync(p => p.Id == payslipId, ct)
            ?? throw new KeyNotFoundException("Payslip not found.");

        entity.UpdateAmounts(
            request.BaseSalary,
            request.OvertimePay,
            request.AllowancePay,
            request.TaxDeduction,
            request.SocialSecurityDeduction,
            request.ProvidentFundDeduction,
            request.AttendanceDeduction,
            request.LateMinutes,
            request.AbsentDays,
            request.LwpDays);

        await _db.SaveChangesAsync(ct);
        await SyncPayrollRunTotalsAsync(entity.PeriodCode, entity.PayDate, ct);

        var profile = await _db.EmployeeProfiles.AsNoTracking()
            .FirstOrDefaultAsync(e => e.UserId == entity.UserId, ct);
        return Map(entity, profile);
    }

    public async Task<int> LockPeriodPayslipsAsync(string periodCode, CancellationToken ct = default)
    {
        var normalized = periodCode.Trim();
        var items = await _db.EmployeePayslips
            .Where(p => p.PeriodCode == normalized && !p.IsLocked)
            .ToListAsync(ct);

        if (items.Count == 0)
        {
            return 0;
        }

        foreach (var item in items)
        {
            item.SetLocked(true);
            _db.UserNotifications.Add(UserNotification.Create(
                item.TenantId,
                item.UserId,
                $"สลิปเงินเดือนงวด {normalized} ออกแล้ว",
                $"ฝ่ายทรัพยากรบุคคลได้ยืนยันและล็อกงวดเงินเดือน {normalized} เรียบร้อยแล้ว คุณสามารถตรวจสอบสลิปเงินเดือนได้ที่เมนูเอกสารของฉัน",
                "PAYSLIP",
                "/core/vault?tab=payslips"));
        }

        await _db.SaveChangesAsync(ct);

        var appBaseUrl = (_configuration["Smtp:AppBaseUrl"] ?? "http://localhost:4200").TrimEnd('/');
        var vaultUrl = $"{appBaseUrl}/core/vault?tab=payslips";
        var userIds = items.Select(i => i.UserId).Distinct().ToList();
        var emailsByUser = await _db.Users.AsNoTracking()
            .Where(u => userIds.Contains(u.Id))
            .Select(u => new { u.Id, u.Email })
            .ToDictionaryAsync(u => u.Id, u => u.Email, ct);

        foreach (var uid in userIds)
        {
            if (!emailsByUser.TryGetValue(uid, out var email) || string.IsNullOrWhiteSpace(email))
            {
                continue;
            }

            try
            {
                await _emailSender.SendAsync(new EmailMessage(
                    email,
                    $"[StrataRise] สลิปเงินเดือนงวด {normalized} ออกแล้ว",
                    $"ฝ่ายทรัพยากรบุคคลได้ยืนยันและเผยแพร่สลิปเงินเดือนงวด {normalized} แล้ว\nกรุณาเข้าสู่ระบบเพื่อตรวจสอบสลิปเงินเดือน (ไม่มีการแนบตัวเลขเงินเดือนในอีเมลนี้เพื่อความปลอดภัย):\n{vaultUrl}"),
                    ct);
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "Failed to send payslip email notification to user {UserId} for period {Period}", uid, normalized);
            }
        }

        return items.Count;
    }

    private async Task SyncPayrollRunTotalsAsync(string periodCode, DateOnly payDate, CancellationToken ct)
    {
        var run = await _db.HrmPayrollRuns.FirstOrDefaultAsync(r => r.PeriodCode == periodCode, ct);
        if (run is null || run.Status == HrmPayrollStatuses.Paid)
        {
            return;
        }

        var slips = await _db.EmployeePayslips.AsNoTracking()
            .Where(p => p.PeriodCode == periodCode)
            .ToListAsync(ct);
        if (slips.Count == 0)
        {
            return;
        }

        run.UpdateDraft(
            payDate,
            slips.Count,
            slips.Sum(s => s.GrossIncome),
            slips.Sum(s => s.SocialSecurityDeduction),
            slips.Sum(s => s.TaxDeduction),
            slips.Sum(s => s.ProvidentFundDeduction),
            run.LoanDeductionTotal,
            slips.Sum(s => s.NetPay),
            run.Status);
        await _db.SaveChangesAsync(ct);
    }

    private static bool TryParsePeriodRange(string periodCode, out DateOnly start, out DateOnly end, out int year)
    {
        start = default;
        end = default;
        year = DateTime.UtcNow.Year;
        var parts = periodCode.Split('-', StringSplitOptions.TrimEntries);
        if (parts.Length != 2
            || !int.TryParse(parts[0], out var y)
            || !int.TryParse(parts[1], out var m)
            || y < 2000 || y > 2100
            || m < 1 || m > 12)
        {
            return false;
        }

        year = y;
        start = new DateOnly(y, m, 1);
        end = new DateOnly(y, m, DateTime.DaysInMonth(y, m));
        return true;
    }

    private static HrmEmployeePayslipViewModel Map(EmployeePayslip p, EmployeeProfile? emp)
        => new(
            p.Id,
            p.UserId,
            emp?.EmployeeCode ?? "-",
            emp?.FullNameTh ?? "Employee",
            emp?.DepartmentName ?? "-",
            emp?.PositionTitle ?? "-",
            p.PeriodCode,
            p.PayDate,
            p.BaseSalary,
            p.OvertimePay,
            p.AllowancePay,
            p.GrossIncome,
            p.TaxDeduction,
            p.SocialSecurityDeduction,
            p.ProvidentFundDeduction,
            p.LateMinutes,
            p.AbsentDays,
            p.LwpDays,
            p.AttendanceDeduction,
            p.TotalDeductions,
            p.NetPay,
            p.IsLocked);
}
