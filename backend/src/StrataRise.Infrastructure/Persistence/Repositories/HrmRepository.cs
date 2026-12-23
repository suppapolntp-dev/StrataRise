using Microsoft.EntityFrameworkCore;
using StrataRise.Application.Common.Interfaces;
using StrataRise.Application.Features.Hrm;
using StrataRise.Domain.Common;
using StrataRise.Domain.Entities.Core;
using StrataRise.Domain.Entities.Hrm;

namespace StrataRise.Infrastructure.Persistence.Repositories;

public sealed class HrmRepository : IHrmRepository
{
    private readonly AppDbContext _dbContext;
    private readonly ITenantContext _tenantContext;

    public HrmRepository(AppDbContext dbContext, ITenantContext tenantContext)
    {
        _dbContext = dbContext;
        _tenantContext = tenantContext;
    }

    public Task<Guid> RequireTenantIdAsync(CancellationToken ct)
    {
        if (!_tenantContext.CurrentTenantId.HasValue)
        {
            throw new DomainException("Active tenant context is required.");
        }

        return Task.FromResult(_tenantContext.CurrentTenantId.Value);
    }

    public async Task<IReadOnlyList<HrmEmployeeViewModel>> GetEmployeesAsync(string? search, CancellationToken ct)
    {
        var query = _dbContext.EmployeeProfiles.AsNoTracking();
        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim().ToLowerInvariant();
            query = query.Where(e =>
                e.EmployeeCode.ToLower().Contains(term) ||
                e.FullNameTh.ToLower().Contains(term) ||
                e.FullNameEn.ToLower().Contains(term) ||
                e.DepartmentName.ToLower().Contains(term));
        }

        return await query
            .OrderBy(e => e.EmployeeCode)
            .Select(e => new HrmEmployeeViewModel(
                e.Id,
                e.EmployeeCode,
                e.FullNameTh,
                e.FullNameEn,
                e.Email,
                e.Phone,
                e.DepartmentName,
                e.PositionTitle,
                e.WorkLocation,
                e.JoinedDate,
                e.EmploymentStatus,
                e.LeaveAnnualBalance,
                e.LeaveSickBalance,
                e.LeavePersonalBalance,
                e.WelfareMedicalLimit,
                e.WelfareMedicalUsed))
            .ToListAsync(ct);
    }

    public async Task<HrmEmployeeViewModel> CreateEmployeeAsync(CreateHrmEmployeeRequest request, CancellationToken ct)
    {
        var tenantId = await RequireTenantIdAsync(ct);
        var company = await _dbContext.Companies.AsNoTracking().FirstOrDefaultAsync(ct)
            ?? throw new DomainException("At least one company is required before creating employees.");
        var branch = await _dbContext.Branches.AsNoTracking().FirstOrDefaultAsync(ct)
            ?? throw new DomainException("At least one branch is required before creating employees.");

        var entity = EmployeeProfile.Create(
            tenantId: tenantId,
            companyId: company.Id,
            branchId: branch.Id,
            userId: null,
            managerProfileId: null,
            employeeCode: request.EmployeeCode,
            fullNameTh: request.FullNameTh,
            fullNameEn: request.FullNameEn,
            email: request.Email,
            phone: request.Phone,
            departmentName: request.DepartmentName,
            positionTitle: request.PositionTitle,
            workLocation: request.WorkLocation,
            joinedDate: request.JoinedDate,
            employmentStatus: request.EmploymentStatus);

        _dbContext.EmployeeProfiles.Add(entity);
        await _dbContext.SaveChangesAsync(ct);

        return new HrmEmployeeViewModel(
            entity.Id, entity.EmployeeCode, entity.FullNameTh, entity.FullNameEn,
            entity.Email, entity.Phone, entity.DepartmentName, entity.PositionTitle,
            entity.WorkLocation, entity.JoinedDate, entity.EmploymentStatus,
            entity.LeaveAnnualBalance, entity.LeaveSickBalance, entity.LeavePersonalBalance,
            entity.WelfareMedicalLimit, entity.WelfareMedicalUsed);
    }

    public async Task<HrmEmployeeViewModel> UpdateEmployeeAsync(Guid employeeId, UpdateHrmEmployeeRequest request, CancellationToken ct)
    {
        var entity = await _dbContext.EmployeeProfiles.FirstOrDefaultAsync(e => e.Id == employeeId, ct)
            ?? throw new DomainException("Employee not found.");
        entity.UpdateDetails(
            request.FullNameTh, request.FullNameEn, request.Email, request.Phone,
            request.DepartmentName, request.PositionTitle, request.WorkLocation,
            request.JoinedDate, request.EmploymentStatus,
            request.LeaveAnnualBalance, request.LeaveSickBalance,
            request.LeavePersonalBalance, request.WelfareMedicalLimit);
        await _dbContext.SaveChangesAsync(ct);
        return new HrmEmployeeViewModel(
            entity.Id, entity.EmployeeCode, entity.FullNameTh, entity.FullNameEn,
            entity.Email, entity.Phone, entity.DepartmentName, entity.PositionTitle,
            entity.WorkLocation, entity.JoinedDate, entity.EmploymentStatus,
            entity.LeaveAnnualBalance, entity.LeaveSickBalance, entity.LeavePersonalBalance,
            entity.WelfareMedicalLimit, entity.WelfareMedicalUsed);
    }

    public async Task DeleteEmployeeAsync(Guid employeeId, CancellationToken ct)
    {
        var entity = await _dbContext.EmployeeProfiles.FirstOrDefaultAsync(e => e.Id == employeeId, ct)
            ?? throw new DomainException("Employee not found.");
        entity.SoftDelete();
        await _dbContext.SaveChangesAsync(ct);
    }

    public async Task<IReadOnlyList<HrmPositionViewModel>> GetPositionsAsync(CancellationToken ct)
    {
        return await _dbContext.HrmPositions.AsNoTracking()
            .OrderBy(x => x.DepartmentName).ThenBy(x => x.PositionCode)
            .Select(x => new HrmPositionViewModel(
                x.Id, x.DepartmentName, x.PositionCode, x.TitleTh, x.TitleEn,
                x.GradeLevel, x.BudgetedHeadcount, x.FilledHeadcount,
                x.SalaryMin, x.SalaryMax, x.IsActive))
            .ToListAsync(ct);
    }

    public async Task<HrmPositionViewModel> CreatePositionAsync(CreateHrmPositionRequest request, CancellationToken ct)
    {
        var tenantId = await RequireTenantIdAsync(ct);
        var entity = HrmPosition.Create(
            tenantId, request.DepartmentName, request.PositionCode,
            request.TitleTh, request.TitleEn, request.GradeLevel,
            request.BudgetedHeadcount, request.FilledHeadcount,
            request.SalaryMin, request.SalaryMax);

        _dbContext.HrmPositions.Add(entity);
        await _dbContext.SaveChangesAsync(ct);
        return new HrmPositionViewModel(
            entity.Id, entity.DepartmentName, entity.PositionCode, entity.TitleTh, entity.TitleEn,
            entity.GradeLevel, entity.BudgetedHeadcount, entity.FilledHeadcount,
            entity.SalaryMin, entity.SalaryMax, entity.IsActive);
    }

    public async Task<HrmPositionViewModel> UpdatePositionAsync(Guid positionId, UpdateHrmPositionRequest request, CancellationToken ct)
    {
        var entity = await _dbContext.HrmPositions.FirstOrDefaultAsync(x => x.Id == positionId, ct)
            ?? throw new DomainException("Position not found.");
        entity.Update(
            request.DepartmentName, request.TitleTh, request.TitleEn, request.GradeLevel,
            request.BudgetedHeadcount, request.FilledHeadcount, request.SalaryMin, request.SalaryMax, request.IsActive);
        await _dbContext.SaveChangesAsync(ct);
        return new HrmPositionViewModel(
            entity.Id, entity.DepartmentName, entity.PositionCode, entity.TitleTh, entity.TitleEn,
            entity.GradeLevel, entity.BudgetedHeadcount, entity.FilledHeadcount,
            entity.SalaryMin, entity.SalaryMax, entity.IsActive);
    }

    public async Task DeletePositionAsync(Guid positionId, CancellationToken ct)
    {
        var entity = await _dbContext.HrmPositions.FirstOrDefaultAsync(x => x.Id == positionId, ct)
            ?? throw new DomainException("Position not found.");
        entity.SoftDelete();
        await _dbContext.SaveChangesAsync(ct);
    }

    public async Task<IReadOnlyList<HrmContingentWorkerViewModel>> GetContingentWorkersAsync(CancellationToken ct)
    {
        return await _dbContext.HrmContingentWorkers.AsNoTracking()
            .OrderByDescending(x => x.StartDate)
            .Select(x => new HrmContingentWorkerViewModel(
                x.Id, x.WorkerCode, x.FullName, x.AgencyName, x.ContractType,
                x.DepartmentName, x.DailyRate, x.StartDate, x.EndDate, x.Status))
            .ToListAsync(ct);
    }

    public async Task<HrmContingentWorkerViewModel> CreateContingentWorkerAsync(CreateHrmContingentWorkerRequest request, CancellationToken ct)
    {
        var tenantId = await RequireTenantIdAsync(ct);
        var entity = HrmContingentWorker.Create(
            tenantId, request.WorkerCode, request.FullName, request.AgencyName,
            request.ContractType, request.DepartmentName, request.DailyRate,
            request.StartDate, request.EndDate);

        _dbContext.HrmContingentWorkers.Add(entity);
        await _dbContext.SaveChangesAsync(ct);
        return new HrmContingentWorkerViewModel(
            entity.Id, entity.WorkerCode, entity.FullName, entity.AgencyName, entity.ContractType,
            entity.DepartmentName, entity.DailyRate, entity.StartDate, entity.EndDate, entity.Status);
    }

    public async Task<HrmContingentWorkerViewModel> UpdateContingentWorkerAsync(Guid workerId, UpdateHrmContingentWorkerRequest request, CancellationToken ct)
    {
        var entity = await _dbContext.HrmContingentWorkers.FirstOrDefaultAsync(x => x.Id == workerId, ct)
            ?? throw new DomainException("Contingent worker not found.");
        entity.Update(
            request.FullName, request.AgencyName, request.ContractType,
            request.DepartmentName, request.DailyRate, request.StartDate, request.EndDate, request.Status);
        await _dbContext.SaveChangesAsync(ct);
        return new HrmContingentWorkerViewModel(
            entity.Id, entity.WorkerCode, entity.FullName, entity.AgencyName, entity.ContractType,
            entity.DepartmentName, entity.DailyRate, entity.StartDate, entity.EndDate, entity.Status);
    }

    public async Task DeleteContingentWorkerAsync(Guid workerId, CancellationToken ct)
    {
        var entity = await _dbContext.HrmContingentWorkers.FirstOrDefaultAsync(x => x.Id == workerId, ct)
            ?? throw new DomainException("Contingent worker not found.");
        entity.SoftDelete();
        await _dbContext.SaveChangesAsync(ct);
    }

    public async Task<IReadOnlyList<HrmShiftAssignmentViewModel>> GetShiftAssignmentsAsync(CancellationToken ct)
    {
        return await _dbContext.HrmShiftAssignments.AsNoTracking()
            .OrderByDescending(x => x.WorkDate).ThenBy(x => x.EmployeeName)
            .Select(x => new HrmShiftAssignmentViewModel(
                x.Id, x.EmployeeProfileId, x.EmployeeName, x.DepartmentName,
                x.WorkDate, x.ShiftCode, x.ShiftName, x.StartTime, x.EndTime, x.Status))
            .ToListAsync(ct);
    }

    public async Task<HrmShiftAssignmentViewModel> CreateShiftAssignmentAsync(CreateHrmShiftAssignmentRequest request, CancellationToken ct)
    {
        var tenantId = await RequireTenantIdAsync(ct);
        var entity = HrmShiftAssignment.Create(
            tenantId, request.EmployeeProfileId, request.EmployeeName, request.DepartmentName,
            request.WorkDate, request.ShiftCode, request.ShiftName, request.StartTime, request.EndTime);

        _dbContext.HrmShiftAssignments.Add(entity);
        await _dbContext.SaveChangesAsync(ct);
        return new HrmShiftAssignmentViewModel(
            entity.Id, entity.EmployeeProfileId, entity.EmployeeName, entity.DepartmentName,
            entity.WorkDate, entity.ShiftCode, entity.ShiftName, entity.StartTime, entity.EndTime, entity.Status);
    }

    public async Task<HrmShiftAssignmentViewModel> UpdateShiftAssignmentAsync(Guid shiftId, UpdateHrmShiftAssignmentRequest request, CancellationToken ct)
    {
        var entity = await _dbContext.HrmShiftAssignments.FirstOrDefaultAsync(x => x.Id == shiftId, ct)
            ?? throw new DomainException("Shift assignment not found.");
        entity.Update(
            request.EmployeeName, request.DepartmentName, request.WorkDate,
            request.ShiftCode, request.ShiftName, request.StartTime, request.EndTime, request.Status);
        await _dbContext.SaveChangesAsync(ct);
        return new HrmShiftAssignmentViewModel(
            entity.Id, entity.EmployeeProfileId, entity.EmployeeName, entity.DepartmentName,
            entity.WorkDate, entity.ShiftCode, entity.ShiftName, entity.StartTime, entity.EndTime, entity.Status);
    }

    public async Task DeleteShiftAssignmentAsync(Guid shiftId, CancellationToken ct)
    {
        var entity = await _dbContext.HrmShiftAssignments.FirstOrDefaultAsync(x => x.Id == shiftId, ct)
            ?? throw new DomainException("Shift assignment not found.");
        entity.SoftDelete();
        await _dbContext.SaveChangesAsync(ct);
    }

    public async Task<IReadOnlyList<HrmAttendanceExceptionViewModel>> GetAttendanceExceptionsAsync(CancellationToken ct)
    {
        var users = await _dbContext.EmployeeProfiles.AsNoTracking()
            .Where(p => p.UserId.HasValue)
            .ToDictionaryAsync(p => p.UserId!.Value, p => new { p.FullNameEn, p.DepartmentName }, ct);

        var rows = await _dbContext.AttendanceRecords.AsNoTracking()
            .OrderByDescending(a => a.WorkDate)
            .Take(100)
            .ToListAsync(ct);

        return rows.Select(a =>
        {
            var hasEmp = users.TryGetValue(a.UserId, out var emp);
            decimal? totalHours = (a.ClockInAt.HasValue && a.ClockOutAt.HasValue)
                ? Math.Round((decimal)(a.ClockOutAt.Value - a.ClockInAt.Value).TotalHours, 2)
                : null;
            return new HrmAttendanceExceptionViewModel(
                a.Id,
                a.WorkDate,
                hasEmp ? emp!.FullNameEn : "Employee",
                hasEmp ? emp!.DepartmentName : "—",
                a.WorkMode,
                a.Status,
                totalHours,
                a.Note);
        }).ToList();
    }

    public async Task<IReadOnlyList<HrmOvertimeSummaryViewModel>> GetOvertimeRequestsAsync(CancellationToken ct)
    {
        var users = await _dbContext.EmployeeProfiles.AsNoTracking()
            .Where(p => p.UserId.HasValue)
            .ToDictionaryAsync(p => p.UserId!.Value, p => p.FullNameEn, ct);

        var rows = await _dbContext.OvertimeRequests.AsNoTracking()
            .OrderByDescending(o => o.WorkDate)
            .Take(100)
            .ToListAsync(ct);

        return rows.Select(o => new HrmOvertimeSummaryViewModel(
            o.Id,
            o.RequestNumber,
            users.TryGetValue(o.UserId, out var name) ? name : "Employee",
            o.WorkDate,
            o.StartTime,
            o.EndTime,
            o.Hours,
            o.Reason,
            o.Status)).ToList();
    }

    public Task<int> GetActiveEmployeeCountAsync(CancellationToken ct)
        => _dbContext.EmployeeProfiles.AsNoTracking()
            .CountAsync(e => e.EmploymentStatus != EmploymentStatuses.Resigned, ct);

    public async Task<decimal> GetActiveLoanMonthlyDeductionTotalAsync(CancellationToken ct)
    {
        return await _dbContext.HrmEmployeeLoans.AsNoTracking()
            .Where(l => l.Status == "ACTIVE" && l.RemainingBalance > 0)
            .SumAsync(l => (decimal?)l.MonthlyInstallment, ct) ?? 0m;
    }

    public async Task<IReadOnlyList<HrmPayrollRunViewModel>> GetPayrollRunsAsync(CancellationToken ct)
    {
        return await _dbContext.HrmPayrollRuns.AsNoTracking()
            .OrderByDescending(x => x.PeriodCode)
            .Select(x => new HrmPayrollRunViewModel(
                x.Id, x.PeriodCode, x.PayDate, x.EmployeeCount,
                x.GrossTotal, x.SocialSecurityTotal, x.TaxPnd1Total,
                x.PvdTotal, x.LoanDeductionTotal, x.NetTotal, x.Status))
            .ToListAsync(ct);
    }

    public async Task<HrmPayrollRunViewModel> CreatePayrollRunAsync(
        string periodCode, DateOnly payDate, PayrollCalculationResult calc, CancellationToken ct)
    {
        var tenantId = await RequireTenantIdAsync(ct);
        var entity = HrmPayrollRun.Create(
            tenantId, periodCode, payDate, calc.EmployeeCount,
            calc.GrossTotal, calc.SocialSecurityTotal, calc.TaxPnd1Total,
            calc.PvdTotal, calc.LoanDeductionTotal, calc.NetTotal);

        _dbContext.HrmPayrollRuns.Add(entity);
        await _dbContext.SaveChangesAsync(ct);
        return new HrmPayrollRunViewModel(
            entity.Id, entity.PeriodCode, entity.PayDate, entity.EmployeeCount,
            entity.GrossTotal, entity.SocialSecurityTotal, entity.TaxPnd1Total,
            entity.PvdTotal, entity.LoanDeductionTotal, entity.NetTotal, entity.Status);
    }

    public async Task<HrmPayrollRunViewModel> FinalizePayrollRunAsync(Guid runId, CancellationToken ct)
    {
        var entity = await _dbContext.HrmPayrollRuns.FirstOrDefaultAsync(x => x.Id == runId, ct)
            ?? throw new DomainException("Payroll run not found.");
        entity.FinalizeRun();
        await _dbContext.SaveChangesAsync(ct);
        return new HrmPayrollRunViewModel(
            entity.Id, entity.PeriodCode, entity.PayDate, entity.EmployeeCount,
            entity.GrossTotal, entity.SocialSecurityTotal, entity.TaxPnd1Total,
            entity.PvdTotal, entity.LoanDeductionTotal, entity.NetTotal, entity.Status);
    }

    public async Task<HrmPayrollRunViewModel> UpdatePayrollRunAsync(Guid runId, UpdateHrmPayrollRunRequest request, CancellationToken ct)
    {
        var entity = await _dbContext.HrmPayrollRuns.FirstOrDefaultAsync(x => x.Id == runId, ct)
            ?? throw new DomainException("Payroll run not found.");
        entity.UpdateDraft(
            request.PayDate, request.EmployeeCount, request.GrossTotal,
            request.SocialSecurityTotal, request.TaxPnd1Total, request.PvdTotal,
            request.LoanDeductionTotal, request.NetTotal, request.Status);
        await _dbContext.SaveChangesAsync(ct);
        return new HrmPayrollRunViewModel(
            entity.Id, entity.PeriodCode, entity.PayDate, entity.EmployeeCount,
            entity.GrossTotal, entity.SocialSecurityTotal, entity.TaxPnd1Total,
            entity.PvdTotal, entity.LoanDeductionTotal, entity.NetTotal, entity.Status);
    }

    public async Task DeletePayrollRunAsync(Guid runId, CancellationToken ct)
    {
        var entity = await _dbContext.HrmPayrollRuns.FirstOrDefaultAsync(x => x.Id == runId, ct)
            ?? throw new DomainException("Payroll run not found.");
        if (entity.Status == HrmPayrollStatuses.Paid)
        {
            throw new DomainException("Paid payroll runs cannot be deleted.");
        }
        entity.SoftDelete();
        await _dbContext.SaveChangesAsync(ct);
    }

    public async Task<IReadOnlyList<HrmEmployeeLoanViewModel>> GetLoansAsync(CancellationToken ct)
    {
        return await _dbContext.HrmEmployeeLoans.AsNoTracking()
            .OrderByDescending(x => x.CreatedAt)
            .Select(x => new HrmEmployeeLoanViewModel(
                x.Id, x.EmployeeProfileId, x.EmployeeName, x.LoanCode, x.LoanType,
                x.PrincipalAmount, x.RemainingBalance, x.MonthlyInstallment, x.Status))
            .ToListAsync(ct);
    }

    public async Task<HrmEmployeeLoanViewModel> CreateLoanAsync(CreateHrmEmployeeLoanRequest request, CancellationToken ct)
    {
        var tenantId = await RequireTenantIdAsync(ct);
        var entity = HrmEmployeeLoan.Create(
            tenantId, request.EmployeeProfileId, request.EmployeeName, request.LoanCode,
            request.LoanType, request.PrincipalAmount, request.PrincipalAmount, request.MonthlyInstallment);

        _dbContext.HrmEmployeeLoans.Add(entity);
        await _dbContext.SaveChangesAsync(ct);
        return new HrmEmployeeLoanViewModel(
            entity.Id, entity.EmployeeProfileId, entity.EmployeeName, entity.LoanCode, entity.LoanType,
            entity.PrincipalAmount, entity.RemainingBalance, entity.MonthlyInstallment, entity.Status);
    }

    public async Task<HrmEmployeeLoanViewModel> UpdateLoanAsync(Guid loanId, UpdateHrmEmployeeLoanRequest request, CancellationToken ct)
    {
        var entity = await _dbContext.HrmEmployeeLoans.FirstOrDefaultAsync(x => x.Id == loanId, ct)
            ?? throw new DomainException("Employee loan not found.");
        entity.Update(
            request.EmployeeName, request.LoanType, request.PrincipalAmount,
            request.RemainingBalance, request.MonthlyInstallment, request.Status);
        await _dbContext.SaveChangesAsync(ct);
        return new HrmEmployeeLoanViewModel(
            entity.Id, entity.EmployeeProfileId, entity.EmployeeName, entity.LoanCode, entity.LoanType,
            entity.PrincipalAmount, entity.RemainingBalance, entity.MonthlyInstallment, entity.Status);
    }

    public async Task DeleteLoanAsync(Guid loanId, CancellationToken ct)
    {
        var entity = await _dbContext.HrmEmployeeLoans.FirstOrDefaultAsync(x => x.Id == loanId, ct)
            ?? throw new DomainException("Employee loan not found.");
        entity.SoftDelete();
        await _dbContext.SaveChangesAsync(ct);
    }

    public async Task<IReadOnlyList<HrmJobOpeningViewModel>> GetJobOpeningsAsync(CancellationToken ct)
    {
        var counts = await _dbContext.HrmCandidates.AsNoTracking()
            .GroupBy(c => c.JobOpeningId)
            .ToDictionaryAsync(g => g.Key, g => g.Count(), ct);

        var rows = await _dbContext.HrmJobOpenings.AsNoTracking()
            .OrderByDescending(x => x.CreatedAt)
            .ToListAsync(ct);

        return rows.Select(o => new HrmJobOpeningViewModel(
            o.Id, o.OpeningCode, o.Title, o.DepartmentName, o.Headcount, o.Status,
            counts.TryGetValue(o.Id, out var c) ? c : 0)).ToList();
    }

    public async Task<HrmJobOpeningViewModel> CreateJobOpeningAsync(CreateHrmJobOpeningRequest request, CancellationToken ct)
    {
        var tenantId = await RequireTenantIdAsync(ct);
        var entity = HrmJobOpening.Create(tenantId, request.OpeningCode, request.Title, request.DepartmentName, request.Headcount);
        _dbContext.HrmJobOpenings.Add(entity);
        await _dbContext.SaveChangesAsync(ct);
        return new HrmJobOpeningViewModel(entity.Id, entity.OpeningCode, entity.Title, entity.DepartmentName, entity.Headcount, entity.Status, 0);
    }

    public async Task<HrmJobOpeningViewModel> UpdateJobOpeningAsync(Guid openingId, UpdateHrmJobOpeningRequest request, CancellationToken ct)
    {
        var entity = await _dbContext.HrmJobOpenings.FirstOrDefaultAsync(x => x.Id == openingId, ct)
            ?? throw new DomainException("Job opening not found.");
        entity.Update(request.Title, request.DepartmentName, request.Headcount, request.Status);
        await _dbContext.SaveChangesAsync(ct);
        var count = await _dbContext.HrmCandidates.AsNoTracking().CountAsync(c => c.JobOpeningId == entity.Id, ct);
        return new HrmJobOpeningViewModel(entity.Id, entity.OpeningCode, entity.Title, entity.DepartmentName, entity.Headcount, entity.Status, count);
    }

    public async Task DeleteJobOpeningAsync(Guid openingId, CancellationToken ct)
    {
        var entity = await _dbContext.HrmJobOpenings.FirstOrDefaultAsync(x => x.Id == openingId, ct)
            ?? throw new DomainException("Job opening not found.");
        entity.SoftDelete();
        await _dbContext.SaveChangesAsync(ct);
    }

    public async Task<IReadOnlyList<HrmCandidateViewModel>> GetCandidatesAsync(CancellationToken ct)
    {
        var openings = await _dbContext.HrmJobOpenings.AsNoTracking()
            .ToDictionaryAsync(o => o.Id, o => o.Title, ct);

        var rows = await _dbContext.HrmCandidates.AsNoTracking()
            .OrderByDescending(x => x.Score)
            .ToListAsync(ct);

        return rows.Select(c => new HrmCandidateViewModel(
            c.Id, c.JobOpeningId,
            openings.TryGetValue(c.JobOpeningId, out var title) ? title : "—",
            c.FullName, c.Email, c.Stage, c.Score, c.Notes)).ToList();
    }

    public async Task<HrmCandidateViewModel> CreateCandidateAsync(CreateHrmCandidateRequest request, CancellationToken ct)
    {
        var tenantId = await RequireTenantIdAsync(ct);
        var opening = await _dbContext.HrmJobOpenings.AsNoTracking().FirstOrDefaultAsync(x => x.Id == request.JobOpeningId, ct)
            ?? throw new DomainException("Job opening not found.");

        var entity = HrmCandidate.Create(tenantId, opening.Id, request.FullName, request.Email, HrmCandidateStages.Applied, request.Score, request.Notes);
        _dbContext.HrmCandidates.Add(entity);
        await _dbContext.SaveChangesAsync(ct);
        return new HrmCandidateViewModel(entity.Id, entity.JobOpeningId, opening.Title, entity.FullName, entity.Email, entity.Stage, entity.Score, entity.Notes);
    }

    public async Task<HrmCandidateViewModel> UpdateCandidateStageAsync(Guid candidateId, UpdateHrmCandidateStageRequest request, CancellationToken ct)
    {
        var entity = await _dbContext.HrmCandidates.FirstOrDefaultAsync(x => x.Id == candidateId, ct)
            ?? throw new DomainException("Candidate not found.");
        entity.UpdateStage(request.Stage, request.Score, request.Notes);
        await _dbContext.SaveChangesAsync(ct);

        var openingTitle = await _dbContext.HrmJobOpenings.AsNoTracking()
            .Where(o => o.Id == entity.JobOpeningId)
            .Select(o => o.Title)
            .FirstOrDefaultAsync(ct) ?? "—";

        return new HrmCandidateViewModel(entity.Id, entity.JobOpeningId, openingTitle, entity.FullName, entity.Email, entity.Stage, entity.Score, entity.Notes);
    }

    public async Task<HrmCandidateViewModel> UpdateCandidateAsync(Guid candidateId, UpdateHrmCandidateRequest request, CancellationToken ct)
    {
        var entity = await _dbContext.HrmCandidates.FirstOrDefaultAsync(x => x.Id == candidateId, ct)
            ?? throw new DomainException("Candidate not found.");
        entity.Update(request.FullName, request.Email, request.Stage, request.Score, request.Notes);
        await _dbContext.SaveChangesAsync(ct);

        var openingTitle = await _dbContext.HrmJobOpenings.AsNoTracking()
            .Where(o => o.Id == entity.JobOpeningId)
            .Select(o => o.Title)
            .FirstOrDefaultAsync(ct) ?? "—";

        return new HrmCandidateViewModel(entity.Id, entity.JobOpeningId, openingTitle, entity.FullName, entity.Email, entity.Stage, entity.Score, entity.Notes);
    }

    public async Task DeleteCandidateAsync(Guid candidateId, CancellationToken ct)
    {
        var entity = await _dbContext.HrmCandidates.FirstOrDefaultAsync(x => x.Id == candidateId, ct)
            ?? throw new DomainException("Candidate not found.");
        entity.SoftDelete();
        await _dbContext.SaveChangesAsync(ct);
    }

    public async Task<IReadOnlyList<HrmOnboardingTaskViewModel>> GetOnboardingTasksAsync(CancellationToken ct)
    {
        return await _dbContext.HrmOnboardingTasks.AsNoTracking()
            .OrderBy(x => x.IsCompleted).ThenBy(x => x.DueDate)
            .Select(x => new HrmOnboardingTaskViewModel(
                x.Id, x.EmployeeName, x.FlowType, x.TaskTitle, x.OwnerRole, x.DueDate, x.IsCompleted))
            .ToListAsync(ct);
    }

    public async Task<HrmOnboardingTaskViewModel> CreateOnboardingTaskAsync(CreateHrmOnboardingTaskRequest request, CancellationToken ct)
    {
        var tenantId = await RequireTenantIdAsync(ct);
        var entity = HrmOnboardingTask.Create(tenantId, request.EmployeeName, request.FlowType, request.TaskTitle, request.OwnerRole, request.DueDate);
        _dbContext.HrmOnboardingTasks.Add(entity);
        await _dbContext.SaveChangesAsync(ct);
        return new HrmOnboardingTaskViewModel(entity.Id, entity.EmployeeName, entity.FlowType, entity.TaskTitle, entity.OwnerRole, entity.DueDate, entity.IsCompleted);
    }

    public async Task<HrmOnboardingTaskViewModel> UpdateOnboardingTaskAsync(Guid taskId, UpdateHrmOnboardingTaskRequest request, CancellationToken ct)
    {
        var entity = await _dbContext.HrmOnboardingTasks.FirstOrDefaultAsync(x => x.Id == taskId, ct)
            ?? throw new DomainException("Onboarding task not found.");
        entity.Update(request.EmployeeName, request.FlowType, request.TaskTitle, request.OwnerRole, request.DueDate, request.IsCompleted);
        await _dbContext.SaveChangesAsync(ct);
        return new HrmOnboardingTaskViewModel(entity.Id, entity.EmployeeName, entity.FlowType, entity.TaskTitle, entity.OwnerRole, entity.DueDate, entity.IsCompleted);
    }

    public async Task DeleteOnboardingTaskAsync(Guid taskId, CancellationToken ct)
    {
        var entity = await _dbContext.HrmOnboardingTasks.FirstOrDefaultAsync(x => x.Id == taskId, ct)
            ?? throw new DomainException("Onboarding task not found.");
        entity.SoftDelete();
        await _dbContext.SaveChangesAsync(ct);
    }

    public async Task<HrmOnboardingTaskViewModel> ToggleOnboardingTaskAsync(Guid taskId, CancellationToken ct)
    {
        var entity = await _dbContext.HrmOnboardingTasks.FirstOrDefaultAsync(x => x.Id == taskId, ct)
            ?? throw new DomainException("Onboarding task not found.");
        entity.ToggleCompleted();
        await _dbContext.SaveChangesAsync(ct);
        return new HrmOnboardingTaskViewModel(entity.Id, entity.EmployeeName, entity.FlowType, entity.TaskTitle, entity.OwnerRole, entity.DueDate, entity.IsCompleted);
    }

    public async Task<IReadOnlyList<HrmTrainingCourseViewModel>> GetTrainingCoursesAsync(CancellationToken ct)
    {
        return await _dbContext.HrmTrainingCourses.AsNoTracking()
            .OrderBy(x => x.CourseCode)
            .Select(x => new HrmTrainingCourseViewModel(
                x.Id, x.CourseCode, x.Title, x.Category, x.Hours, x.EnrolledCount, x.CompletionRate, x.Status))
            .ToListAsync(ct);
    }

    public async Task<HrmTrainingCourseViewModel> CreateTrainingCourseAsync(CreateHrmTrainingCourseRequest request, CancellationToken ct)
    {
        var tenantId = await RequireTenantIdAsync(ct);
        var entity = HrmTrainingCourse.Create(tenantId, request.CourseCode, request.Title, request.Category, request.Hours, request.EnrolledCount);
        _dbContext.HrmTrainingCourses.Add(entity);
        await _dbContext.SaveChangesAsync(ct);
        return new HrmTrainingCourseViewModel(entity.Id, entity.CourseCode, entity.Title, entity.Category, entity.Hours, entity.EnrolledCount, entity.CompletionRate, entity.Status);
    }

    public async Task<HrmTrainingCourseViewModel> UpdateTrainingCourseAsync(Guid courseId, UpdateHrmTrainingCourseRequest request, CancellationToken ct)
    {
        var entity = await _dbContext.HrmTrainingCourses.FirstOrDefaultAsync(x => x.Id == courseId, ct)
            ?? throw new DomainException("Training course not found.");
        entity.Update(request.Title, request.Category, request.Hours, request.EnrolledCount, request.CompletionRate, request.Status);
        await _dbContext.SaveChangesAsync(ct);
        return new HrmTrainingCourseViewModel(entity.Id, entity.CourseCode, entity.Title, entity.Category, entity.Hours, entity.EnrolledCount, entity.CompletionRate, entity.Status);
    }

    public async Task DeleteTrainingCourseAsync(Guid courseId, CancellationToken ct)
    {
        var entity = await _dbContext.HrmTrainingCourses.FirstOrDefaultAsync(x => x.Id == courseId, ct)
            ?? throw new DomainException("Training course not found.");
        entity.SoftDelete();
        await _dbContext.SaveChangesAsync(ct);
    }

    public async Task<IReadOnlyList<HrmEngagementSurveyViewModel>> GetEngagementSurveysAsync(CancellationToken ct)
    {
        return await _dbContext.HrmEngagementSurveys.AsNoTracking()
            .OrderByDescending(x => x.PeriodCode)
            .Select(x => new HrmEngagementSurveyViewModel(
                x.Id, x.SurveyCode, x.Title, x.PeriodCode, x.ResponseCount, x.AverageScore, x.Status))
            .ToListAsync(ct);
    }

    public async Task<HrmEngagementSurveyViewModel> CreateEngagementSurveyAsync(CreateHrmEngagementSurveyRequest request, CancellationToken ct)
    {
        var tenantId = await RequireTenantIdAsync(ct);
        var entity = HrmEngagementSurvey.Create(tenantId, request.SurveyCode, request.Title, request.PeriodCode);
        _dbContext.HrmEngagementSurveys.Add(entity);
        await _dbContext.SaveChangesAsync(ct);
        return new HrmEngagementSurveyViewModel(entity.Id, entity.SurveyCode, entity.Title, entity.PeriodCode, entity.ResponseCount, entity.AverageScore, entity.Status);
    }

    public async Task<HrmEngagementSurveyViewModel> UpdateEngagementSurveyAsync(Guid surveyId, UpdateHrmEngagementSurveyRequest request, CancellationToken ct)
    {
        var entity = await _dbContext.HrmEngagementSurveys.FirstOrDefaultAsync(x => x.Id == surveyId, ct)
            ?? throw new DomainException("Engagement survey not found.");
        entity.Update(request.Title, request.PeriodCode, request.ResponseCount, request.AverageScore, request.Status);
        await _dbContext.SaveChangesAsync(ct);
        return new HrmEngagementSurveyViewModel(entity.Id, entity.SurveyCode, entity.Title, entity.PeriodCode, entity.ResponseCount, entity.AverageScore, entity.Status);
    }

    public async Task DeleteEngagementSurveyAsync(Guid surveyId, CancellationToken ct)
    {
        var entity = await _dbContext.HrmEngagementSurveys.FirstOrDefaultAsync(x => x.Id == surveyId, ct)
            ?? throw new DomainException("Engagement survey not found.");
        entity.SoftDelete();
        await _dbContext.SaveChangesAsync(ct);
    }

    public async Task<IReadOnlyList<HrmGoalSummaryViewModel>> GetGoalSummariesAsync(CancellationToken ct)
    {
        var owners = await _dbContext.EmployeeProfiles.AsNoTracking()
            .Where(p => p.UserId.HasValue)
            .ToDictionaryAsync(p => p.UserId!.Value, p => p.FullNameEn, ct);

        var rows = await _dbContext.GoalItems.AsNoTracking()
            .OrderByDescending(g => g.CycleCode)
            .Take(100)
            .ToListAsync(ct);

        return rows.Select(g =>
        {
            var pct = g.TargetValue > 0 ? Math.Min(100m, Math.Round((g.CurrentValue / g.TargetValue) * 100m, 1)) : 0m;
            return new HrmGoalSummaryViewModel(
                g.Id, g.CycleCode, g.Level, g.Title,
                owners.TryGetValue(g.OwnerUserId, out var ownerName) ? ownerName : "Employee",
                g.MetricUnit, g.TargetValue, g.CurrentValue, pct, g.Status);
        }).ToList();
    }

    public async Task<IReadOnlyList<HrmComplianceRecordViewModel>> GetComplianceRecordsAsync(string? recordType, CancellationToken ct)
    {
        var query = _dbContext.HrmComplianceRecords.AsNoTracking();
        if (!string.IsNullOrWhiteSpace(recordType) && recordType != "ALL")
        {
            var norm = recordType.Trim().ToUpperInvariant();
            query = query.Where(r => r.RecordType == norm);
        }

        return await query
            .OrderByDescending(x => x.EffectiveDate)
            .Select(x => new HrmComplianceRecordViewModel(
                x.Id, x.RecordType, x.ReferenceCode, x.Title, x.SubjectName,
                x.Severity, x.Status, x.EffectiveDate, x.Notes))
            .ToListAsync(ct);
    }

    public async Task<HrmComplianceRecordViewModel> CreateComplianceRecordAsync(CreateHrmComplianceRecordRequest request, CancellationToken ct)
    {
        var tenantId = await RequireTenantIdAsync(ct);
        var entity = HrmComplianceRecord.Create(
            tenantId, request.RecordType, request.ReferenceCode, request.Title,
            request.SubjectName, request.Severity, "OPEN", request.EffectiveDate, request.Notes);
        _dbContext.HrmComplianceRecords.Add(entity);
        await _dbContext.SaveChangesAsync(ct);
        return new HrmComplianceRecordViewModel(
            entity.Id, entity.RecordType, entity.ReferenceCode, entity.Title,
            entity.SubjectName, entity.Severity, entity.Status, entity.EffectiveDate, entity.Notes);
    }

    public async Task<HrmComplianceRecordViewModel> UpdateComplianceStatusAsync(Guid recordId, string status, CancellationToken ct)
    {
        var entity = await _dbContext.HrmComplianceRecords.FirstOrDefaultAsync(x => x.Id == recordId, ct)
            ?? throw new DomainException("Compliance record not found.");
        entity.UpdateStatus(status);
        await _dbContext.SaveChangesAsync(ct);
        return new HrmComplianceRecordViewModel(
            entity.Id, entity.RecordType, entity.ReferenceCode, entity.Title,
            entity.SubjectName, entity.Severity, entity.Status, entity.EffectiveDate, entity.Notes);
    }

    public async Task<HrmComplianceRecordViewModel> UpdateComplianceRecordAsync(Guid recordId, UpdateHrmComplianceRecordRequest request, CancellationToken ct)
    {
        var entity = await _dbContext.HrmComplianceRecords.FirstOrDefaultAsync(x => x.Id == recordId, ct)
            ?? throw new DomainException("Compliance record not found.");
        entity.Update(
            request.RecordType, request.Title, request.SubjectName,
            request.Severity, request.Status, request.EffectiveDate, request.Notes);
        await _dbContext.SaveChangesAsync(ct);
        return new HrmComplianceRecordViewModel(
            entity.Id, entity.RecordType, entity.ReferenceCode, entity.Title,
            entity.SubjectName, entity.Severity, entity.Status, entity.EffectiveDate, entity.Notes);
    }

    public async Task DeleteComplianceRecordAsync(Guid recordId, CancellationToken ct)
    {
        var entity = await _dbContext.HrmComplianceRecords.FirstOrDefaultAsync(x => x.Id == recordId, ct)
            ?? throw new DomainException("Compliance record not found.");
        entity.SoftDelete();
        await _dbContext.SaveChangesAsync(ct);
    }
}
