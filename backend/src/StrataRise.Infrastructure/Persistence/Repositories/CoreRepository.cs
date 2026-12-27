using Microsoft.EntityFrameworkCore;
using StrataRise.Application.Common.Interfaces;
using StrataRise.Application.Features.Core;
using StrataRise.Domain.Common;
using StrataRise.Domain.Entities.Core;
using StrataRise.Domain.Entities.Platform;

namespace StrataRise.Infrastructure.Persistence.Repositories;

public sealed class CoreRepository : ICoreRepository
{
    private readonly AppDbContext _db;

    public CoreRepository(AppDbContext db)
    {
        _db = db;
    }

    public async Task<Guid?> ResolveDefaultActiveTenantIdAsync(Guid? preferredTenantId, CancellationToken ct)
    {
        if (preferredTenantId.HasValue)
        {
            var exists = await _db.Tenants.AsNoTracking()
                .AnyAsync(t => t.Id == preferredTenantId.Value, ct);
            if (exists)
            {
                return preferredTenantId.Value;
            }
        }

        var demoId = await _db.Tenants.AsNoTracking()
            .Where(t => t.Slug == "stratarise-demo")
            .Select(t => (Guid?)t.Id)
            .FirstOrDefaultAsync(ct);

        if (demoId.HasValue)
        {
            return demoId.Value;
        }

        return await _db.Tenants.AsNoTracking()
            .OrderBy(t => t.CreatedAt)
            .Select(t => (Guid?)t.Id)
            .FirstOrDefaultAsync(ct);
    }

    public async Task<CoreDashboardViewModel> GetDashboardAsync(Guid tenantId, Guid userId, CancellationToken ct)
    {
        var user = await _db.Users.AsNoTracking().FirstOrDefaultAsync(u => u.Id == userId, ct);
        var profile = await _db.EmployeeProfiles.AsNoTracking().FirstOrDefaultAsync(p => p.TenantId == tenantId && p.UserId == userId, ct);
        var today = DateOnly.FromDateTime(DateTime.UtcNow.AddHours(7));

        var todayRecord = await _db.AttendanceRecords.AsNoTracking()
            .FirstOrDefaultAsync(a => a.TenantId == tenantId && a.UserId == userId && a.WorkDate == today, ct);

        var recentAttendance = await _db.AttendanceRecords.AsNoTracking()
            .Where(a => a.TenantId == tenantId && a.UserId == userId)
            .OrderByDescending(a => a.WorkDate)
            .Take(7)
            .ToListAsync(ct);

        var weeklyBars = recentAttendance
            .OrderBy(a => a.WorkDate)
            .Select(a => a.Status == AttendanceStatuses.OnTime ? 100 : a.Status == AttendanceStatuses.Late ? 70 : a.Status == AttendanceStatuses.Leave ? 40 : 20)
            .ToList();
        while (weeklyBars.Count < 7)
        {
            weeklyBars.Insert(0, 0);
        }

        var myPendingOverview = await GetMyRequestsAsync(tenantId, userId, null, RequestStatuses.Pending, ct);
        var pendingApprovals = myPendingOverview.Items
            .Select(i => new ApprovalInboxItemViewModel(
                i.Id,
                i.ItemType,
                i.ReferenceCode,
                i.Title,
                profile?.FullNameTh ?? user?.DisplayName ?? "พนักงาน",
                profile?.DepartmentName ?? "General",
                i.SubmittedAt,
                i.Amount,
                i.DaysCount,
                i.Status,
                i.DetailText))
            .ToList();

        var totalAckDocs = await _db.VaultDocuments.AsNoTracking()
            .CountAsync(d => d.TenantId == tenantId && d.IsActive && d.RequiresAck, ct);
        var ackedCount = await _db.VaultDocumentAcks.AsNoTracking()
            .CountAsync(a => a.TenantId == tenantId && a.UserId == userId, ct);

        var goals = await GetGoalsAsync(tenantId, userId, null, null, ct);

        var pendingTrendBars = new[] { 2, 4, 3, 5, 4, 6, Math.Max(1, pendingApprovals.Count) };

        return new CoreDashboardViewModel(
            DisplayName: profile?.FullNameTh ?? user?.DisplayName ?? "พนักงาน",
            PositionTitle: profile?.PositionTitle ?? "Staff",
            DepartmentName: profile?.DepartmentName ?? "General",
            AnnualLeaveRemaining: profile?.LeaveAnnualBalance ?? 0m,
            SickLeaveRemaining: profile?.LeaveSickBalance ?? 0m,
            PendingApprovalsCount: pendingApprovals.Count,
            UnreadVaultCount: Math.Max(0, totalAckDocs - ackedCount),
            WelfareMedicalRemaining: Math.Max(0m, (profile?.WelfareMedicalLimit ?? 0m) - (profile?.WelfareMedicalUsed ?? 0m)),
            WelfareMedicalLimit: profile?.WelfareMedicalLimit ?? 0m,
            TodayAttendance: todayRecord is null ? null : MapAttendance(todayRecord),
            PendingApprovalsPreview: pendingApprovals.Take(5).ToList(),
            QuickGoals: goals.Take(4).ToList(),
            WeeklyAttendanceBars: weeklyBars,
            PendingTrendBars: pendingTrendBars);
    }

    public async Task<IReadOnlyList<AttendanceItemViewModel>> GetAttendanceAsync(
        Guid tenantId, Guid userId, DateOnly? from, DateOnly? to, CancellationToken ct)
    {
        var query = _db.AttendanceRecords.AsNoTracking()
            .Where(a => a.TenantId == tenantId && a.UserId == userId);

        if (from.HasValue)
        {
            query = query.Where(a => a.WorkDate >= from.Value);
        }

        if (to.HasValue)
        {
            query = query.Where(a => a.WorkDate <= to.Value);
        }

        var rows = await query.OrderByDescending(a => a.WorkDate).Take(60).ToListAsync(ct);
        return rows.Select(MapAttendance).ToList();
    }

    public async Task<AttendanceItemViewModel> ClockInAsync(
        Guid tenantId, Guid userId, ClockActionRequest request, CancellationToken ct)
    {
        var now = DateTimeOffset.UtcNow;
        var bkkNow = now.ToOffset(TimeSpan.FromHours(7));
        var today = DateOnly.FromDateTime(bkkNow.DateTime);

        var existing = await _db.AttendanceRecords
            .FirstOrDefaultAsync(a => a.TenantId == tenantId && a.UserId == userId && a.WorkDate == today, ct);

        if (existing is not null)
        {
            throw new DomainException("You have already clocked in today.");
        }

        var lateMinutes = Math.Max(0, (bkkNow.Hour * 60 + bkkNow.Minute) - (9 * 60));
        var status = lateMinutes > 0 ? AttendanceStatuses.Late : AttendanceStatuses.OnTime;
        var workMode = string.IsNullOrWhiteSpace(request.WorkMode) ? WorkModes.Office : request.WorkMode.Trim().ToUpperInvariant();

        var record = AttendanceRecord.Create(
            tenantId,
            userId,
            today,
            now,
            null,
            "STD-09",
            workMode,
            status,
            lateMinutes,
            0,
            request.Note);

        _db.AttendanceRecords.Add(record);
        await _db.SaveChangesAsync(ct);
        return MapAttendance(record);
    }

    public async Task<AttendanceItemViewModel> ClockOutAsync(
        Guid tenantId, Guid userId, ClockActionRequest request, CancellationToken ct)
    {
        var now = DateTimeOffset.UtcNow;
        var bkkNow = now.ToOffset(TimeSpan.FromHours(7));
        var today = DateOnly.FromDateTime(bkkNow.DateTime);

        var existing = await _db.AttendanceRecords
            .FirstOrDefaultAsync(a => a.TenantId == tenantId && a.UserId == userId && a.WorkDate == today, ct);

        if (existing is null)
        {
            throw new DomainException("Please clock in before clocking out.");
        }

        var otMinutes = Math.Max(0, (bkkNow.Hour * 60 + bkkNow.Minute) - (18 * 60));
        existing.ClockOut(now, otMinutes, request.Note);
        await _db.SaveChangesAsync(ct);
        return MapAttendance(existing);
    }

    public async Task<IReadOnlyList<ShiftSwapViewModel>> GetShiftSwapsAsync(Guid tenantId, Guid userId, CancellationToken ct)
    {
        var names = await LoadUserNamesAsync(tenantId, ct);
        var items = await _db.ShiftSwapRequests.AsNoTracking()
            .Where(s => s.TenantId == tenantId && (s.RequesterUserId == userId || s.TargetUserId == userId || s.TargetUserId == null))
            .OrderByDescending(s => s.CreatedAt)
            .Take(50)
            .ToListAsync(ct);

        return items.Select(s => new ShiftSwapViewModel(
            s.Id,
            s.RequesterUserId,
            names.GetValueOrDefault(s.RequesterUserId, "พนักงาน"),
            s.TargetUserId,
            s.TargetUserId.HasValue ? names.GetValueOrDefault(s.TargetUserId.Value, "พนักงาน") : null,
            s.WorkDate,
            s.CurrentShiftCode,
            s.RequestedShiftCode,
            s.Reason,
            s.Status,
            s.CreatedAt)).ToList();
    }

    public async Task<ShiftSwapViewModel> CreateShiftSwapAsync(
        Guid tenantId, Guid userId, CreateShiftSwapRequest request, CancellationToken ct)
    {
        var item = ShiftSwapRequest.Create(
            tenantId, userId, request.TargetUserId, request.WorkDate,
            request.CurrentShiftCode, request.RequestedShiftCode, request.Reason);

        _db.ShiftSwapRequests.Add(item);
        await _db.SaveChangesAsync(ct);

        var names = await LoadUserNamesAsync(tenantId, ct);
        return new ShiftSwapViewModel(
            item.Id,
            item.RequesterUserId,
            names.GetValueOrDefault(item.RequesterUserId, "พนักงาน"),
            item.TargetUserId,
            item.TargetUserId.HasValue ? names.GetValueOrDefault(item.TargetUserId.Value, "พนักงาน") : null,
            item.WorkDate,
            item.CurrentShiftCode,
            item.RequestedShiftCode,
            item.Reason,
            item.Status,
            item.CreatedAt);
    }

    public async Task CancelShiftSwapAsync(Guid tenantId, Guid userId, Guid swapId, CancellationToken ct)
    {
        var item = await _db.ShiftSwapRequests
            .FirstOrDefaultAsync(s => s.TenantId == tenantId && s.Id == swapId && s.RequesterUserId == userId, ct)
            ?? throw new DomainException("Shift swap request not found.");
        item.Cancel();
        await _db.SaveChangesAsync(ct);
    }

    public async Task<LeavesOverviewViewModel> GetLeavesAsync(Guid tenantId, Guid userId, string? status, CancellationToken ct)
    {
        var profile = await _db.EmployeeProfiles.AsNoTracking()
            .FirstOrDefaultAsync(p => p.TenantId == tenantId && p.UserId == userId, ct);
        var names = await LoadUserNamesAsync(tenantId, ct);
        var depts = await LoadUserDeptsAsync(tenantId, ct);

        var query = _db.LeaveRequests.AsNoTracking()
            .Where(l => l.TenantId == tenantId && l.UserId == userId);

        if (!string.IsNullOrWhiteSpace(status) && status != "ALL")
        {
            var normalized = status.Trim().ToUpperInvariant();
            query = query.Where(l => l.Status == normalized);
        }

        var rows = await query.OrderByDescending(l => l.StartDate).Take(100).ToListAsync(ct);
        var pendingDays = await _db.LeaveRequests.AsNoTracking()
            .Where(l => l.TenantId == tenantId && l.UserId == userId && l.Status == RequestStatuses.Pending)
            .SumAsync(l => l.DaysCount, ct);

        return new LeavesOverviewViewModel(
            new LeaveBalanceViewModel(
                profile?.LeaveAnnualBalance ?? 0m,
                profile?.LeaveSickBalance ?? 0m,
                profile?.LeavePersonalBalance ?? 0m,
                pendingDays),
            rows.Select(l => new LeaveRequestViewModel(
                l.Id, l.UserId,
                names.GetValueOrDefault(l.UserId, "พนักงาน"),
                depts.GetValueOrDefault(l.UserId, "General"),
                l.LeaveType, l.StartDate, l.EndDate, l.DaysCount,
                l.Reason, l.Status, l.ReviewComment, l.CreatedAt, l.ReviewedAt)).ToList());
    }

    public async Task<LeaveRequestViewModel> CreateLeaveAsync(
        Guid tenantId, Guid userId, CreateLeaveRequest request, CancellationToken ct)
    {
        var leave = LeaveRequest.Create(
            tenantId, userId, request.LeaveType.Trim().ToUpperInvariant(),
            request.StartDate, request.EndDate, request.DaysCount, request.Reason);

        _db.LeaveRequests.Add(leave);
        await _db.SaveChangesAsync(ct);

        var names = await LoadUserNamesAsync(tenantId, ct);
        var depts = await LoadUserDeptsAsync(tenantId, ct);
        return new LeaveRequestViewModel(
            leave.Id, leave.UserId,
            names.GetValueOrDefault(leave.UserId, "พนักงาน"),
            depts.GetValueOrDefault(leave.UserId, "General"),
            leave.LeaveType, leave.StartDate, leave.EndDate, leave.DaysCount,
            leave.Reason, leave.Status, leave.ReviewComment, leave.CreatedAt, leave.ReviewedAt);
    }

    public async Task CancelLeaveAsync(Guid tenantId, Guid userId, Guid leaveId, CancellationToken ct)
    {
        var leave = await _db.LeaveRequests
            .FirstOrDefaultAsync(l => l.TenantId == tenantId && l.Id == leaveId && l.UserId == userId, ct)
            ?? throw new DomainException("Leave request not found.");
        leave.Cancel();
        await _db.SaveChangesAsync(ct);
    }

    public async Task<MyRequestsOverviewViewModel> GetMyRequestsAsync(
        Guid tenantId, Guid userId, string? itemType, string? status, CancellationToken ct)
    {
        var normalizedType = string.IsNullOrWhiteSpace(itemType) ? "ALL" : itemType.Trim().ToUpperInvariant();
        var normalizedStatus = string.IsNullOrWhiteSpace(status) ? "ALL" : status.Trim().ToUpperInvariant();

        var allItems = new List<MyRequestItemViewModel>();

        var leaves = await _db.LeaveRequests.AsNoTracking()
            .Where(x => x.TenantId == tenantId && x.UserId == userId)
            .OrderByDescending(x => x.CreatedAt)
            .Take(80)
            .ToListAsync(ct);
        allItems.AddRange(leaves.Select(l => new MyRequestItemViewModel(
            l.Id,
            "LEAVE",
            $"LV-{l.StartDate:yyyyMMdd}",
            $"คำขอลา ({l.LeaveType}) · {l.StartDate:dd/MM} – {l.EndDate:dd/MM}",
            l.CreatedAt,
            null,
            l.DaysCount,
            l.Status,
            l.Reason,
            l.ReviewComment,
            l.Status == RequestStatuses.Pending)));

        var ots = await _db.OvertimeRequests.AsNoTracking()
            .Where(x => x.TenantId == tenantId && x.UserId == userId)
            .OrderByDescending(x => x.CreatedAt)
            .Take(60)
            .ToListAsync(ct);
        allItems.AddRange(ots.Select(o => new MyRequestItemViewModel(
            o.Id,
            "OVERTIME",
            o.RequestNumber,
            $"ขอทำ OT {o.WorkDate:dd/MM} ({o.StartTime}–{o.EndTime})",
            o.CreatedAt,
            null,
            o.Hours,
            o.Status,
            o.Reason,
            o.ReviewComment,
            o.Status == RequestStatuses.Pending)));

        var claims = await _db.ExpenseClaims.AsNoTracking()
            .Where(x => x.TenantId == tenantId && x.UserId == userId)
            .OrderByDescending(x => x.CreatedAt)
            .Take(80)
            .ToListAsync(ct);
        allItems.AddRange(claims.Select(e => new MyRequestItemViewModel(
            e.Id,
            "EXPENSE",
            e.ClaimNumber,
            e.Title,
            e.CreatedAt,
            e.Amount,
            null,
            e.Status,
            e.Note ?? $"เบิกจ่ายหมวด {e.Category}",
            e.ReviewComment,
            false)));

        var reqs = await _db.ServiceRequests.AsNoTracking()
            .Where(x => x.TenantId == tenantId && x.RequesterUserId == userId)
            .OrderByDescending(x => x.CreatedAt)
            .Take(80)
            .ToListAsync(ct);
        allItems.AddRange(reqs.Select(r => new MyRequestItemViewModel(
            r.Id,
            "REQUEST",
            r.RequestNumber,
            r.Title,
            r.CreatedAt,
            null,
            null,
            r.Status,
            r.Description,
            r.ReviewComment,
            false)));

        var changes = await _db.PersonalChangeRequests.AsNoTracking()
            .Where(x => x.TenantId == tenantId && x.UserId == userId)
            .OrderByDescending(x => x.CreatedAt)
            .Take(60)
            .ToListAsync(ct);
        allItems.AddRange(changes.Select(c => new MyRequestItemViewModel(
            c.Id,
            "PERSONAL_CHANGE",
            "DATA-CHG",
            $"ขอแก้ไขข้อมูล: {c.FieldName}",
            c.CreatedAt,
            null,
            null,
            c.Status,
            $"{c.OldValue} → {c.NewValue} ({c.Reason})",
            c.ReviewComment,
            false)));

        var typeFiltered = normalizedType == "ALL"
            ? allItems
            : allItems.Where(i => i.ItemType == normalizedType).ToList();

        var summary = new MyRequestSummaryViewModel(
            PendingCount: typeFiltered.Count(i => IsPendingStatus(i.Status)),
            ApprovedCount: typeFiltered.Count(i => IsApprovedStatus(i.Status)),
            RejectedCount: typeFiltered.Count(i => i.Status == RequestStatuses.Rejected),
            CancelledCount: typeFiltered.Count(i => i.Status == RequestStatuses.Cancelled),
            TotalCount: typeFiltered.Count);

        var filtered = normalizedStatus switch
        {
            "PENDING" => typeFiltered.Where(i => IsPendingStatus(i.Status)),
            "APPROVED" => typeFiltered.Where(i => IsApprovedStatus(i.Status)),
            "REJECTED" => typeFiltered.Where(i => i.Status == RequestStatuses.Rejected),
            "CANCELLED" => typeFiltered.Where(i => i.Status == RequestStatuses.Cancelled),
            _ => typeFiltered,
        };

        return new MyRequestsOverviewViewModel(
            summary,
            filtered.OrderByDescending(i => i.SubmittedAt).ToList());
    }

    private static bool IsPendingStatus(string status)
        => status is RequestStatuses.Pending or ServiceStatuses.WaitingApproval or ServiceStatuses.Open;

    private static bool IsApprovedStatus(string status)
        => status is RequestStatuses.Approved or ExpenseStatuses.Reimbursed
            or ServiceStatuses.InProgress or ServiceStatuses.Resolved or ServiceStatuses.Closed;

    public async Task<IReadOnlyList<ApprovalInboxItemViewModel>> GetApprovalsAsync(
        Guid tenantId, Guid userId, string? itemType, string? status, CancellationToken ct)
    {
        var names = await LoadUserNamesAsync(tenantId, ct);
        var depts = await LoadUserDeptsAsync(tenantId, ct);
        var normalizedType = string.IsNullOrWhiteSpace(itemType) ? "ALL" : itemType.Trim().ToUpperInvariant();
        var normalizedStatus = string.IsNullOrWhiteSpace(status) ? RequestStatuses.Pending : status.Trim().ToUpperInvariant();

        var items = new List<ApprovalInboxItemViewModel>();

        if (normalizedType is "ALL" or "LEAVE")
        {
            var q = _db.LeaveRequests.AsNoTracking().Where(x => x.TenantId == tenantId);
            if (normalizedStatus != "ALL") q = q.Where(x => x.Status == normalizedStatus);
            var leaves = await q.OrderByDescending(x => x.CreatedAt).Take(40).ToListAsync(ct);
            items.AddRange(leaves.Select(l => new ApprovalInboxItemViewModel(
                l.Id, "LEAVE", $"LV-{l.StartDate:yyyyMMdd}",
                $"คำขอลา ({l.LeaveType}) · {l.StartDate:dd/MM} – {l.EndDate:dd/MM}",
                names.GetValueOrDefault(l.UserId, "พนักงาน"),
                depts.GetValueOrDefault(l.UserId, "General"),
                l.CreatedAt, null, l.DaysCount, l.Status, l.Reason)));
        }

        if (normalizedType is "ALL" or "EXPENSE")
        {
            var q = _db.ExpenseClaims.AsNoTracking().Where(x => x.TenantId == tenantId);
            if (normalizedStatus != "ALL") q = q.Where(x => x.Status == normalizedStatus);
            var claims = await q.OrderByDescending(x => x.CreatedAt).Take(40).ToListAsync(ct);
            items.AddRange(claims.Select(e => new ApprovalInboxItemViewModel(
                e.Id, "EXPENSE", e.ClaimNumber, e.Title,
                names.GetValueOrDefault(e.UserId, "พนักงาน"),
                depts.GetValueOrDefault(e.UserId, "General"),
                e.CreatedAt, e.Amount, null, e.Status, e.Note ?? $"เบิกจ่ายหมวด {e.Category}")));
        }

        if (normalizedType is "ALL" or "REQUEST")
        {
            var q = _db.ServiceRequests.AsNoTracking().Where(x => x.TenantId == tenantId);
            if (normalizedStatus == RequestStatuses.Pending)
            {
                q = q.Where(x => x.Status == ServiceStatuses.WaitingApproval || x.Status == ServiceStatuses.Open);
            }
            else if (normalizedStatus == RequestStatuses.Approved)
            {
                q = q.Where(x => x.Status == ServiceStatuses.InProgress || x.Status == ServiceStatuses.Resolved || x.Status == ServiceStatuses.Closed);
            }
            else if (normalizedStatus == RequestStatuses.Rejected)
            {
                q = q.Where(x => x.Status == ServiceStatuses.Rejected);
            }

            var reqs = await q.OrderByDescending(x => x.CreatedAt).Take(40).ToListAsync(ct);
            items.AddRange(reqs.Select(r => new ApprovalInboxItemViewModel(
                r.Id, "REQUEST", r.RequestNumber, r.Title,
                names.GetValueOrDefault(r.RequesterUserId, "พนักงาน"),
                depts.GetValueOrDefault(r.RequesterUserId, "General"),
                r.CreatedAt, null, null, r.Status, r.Description)));
        }

        if (normalizedType is "ALL" or "PERSONAL_CHANGE")
        {
            var q = _db.PersonalChangeRequests.AsNoTracking().Where(x => x.TenantId == tenantId);
            if (normalizedStatus != "ALL") q = q.Where(x => x.Status == normalizedStatus);
            var changes = await q.OrderByDescending(x => x.CreatedAt).Take(30).ToListAsync(ct);
            items.AddRange(changes.Select(c => new ApprovalInboxItemViewModel(
                c.Id, "PERSONAL_CHANGE", "DATA-CHG",
                $"ขอแก้ไขข้อมูล: {c.FieldName}",
                names.GetValueOrDefault(c.UserId, "พนักงาน"),
                depts.GetValueOrDefault(c.UserId, "General"),
                c.CreatedAt, null, null, c.Status, $"{c.OldValue} → {c.NewValue} ({c.Reason})")));
        }

        if (normalizedType is "ALL" or "OVERTIME")
        {
            var q = _db.OvertimeRequests.AsNoTracking().Where(x => x.TenantId == tenantId);
            if (normalizedStatus != "ALL") q = q.Where(x => x.Status == normalizedStatus);
            var ots = await q.OrderByDescending(x => x.CreatedAt).Take(30).ToListAsync(ct);
            items.AddRange(ots.Select(o => new ApprovalInboxItemViewModel(
                o.Id, "OVERTIME", o.RequestNumber,
                $"ขอทำ OT {o.WorkDate:dd/MM} ({o.StartTime}–{o.EndTime})",
                names.GetValueOrDefault(o.UserId, "พนักงาน"),
                depts.GetValueOrDefault(o.UserId, "General"),
                o.CreatedAt, null, o.Hours, o.Status, o.Reason)));
        }

        return items.OrderByDescending(i => i.SubmittedAt).ToList();
    }

    public async Task ProcessApprovalAsync(
        Guid tenantId, Guid approverUserId, Guid itemId, ApprovalActionRequest request, CancellationToken ct)
    {
        var type = request.ItemType.Trim().ToUpperInvariant();

        if (type == "LEAVE")
        {
            var leave = await _db.LeaveRequests.FirstOrDefaultAsync(x => x.TenantId == tenantId && x.Id == itemId, ct)
                ?? throw new DomainException("Leave request not found.");
            leave.Review(request.Approve, approverUserId, request.Comment);

            if (request.Approve)
            {
                var profile = await _db.EmployeeProfiles
                    .FirstOrDefaultAsync(p => p.TenantId == tenantId && p.UserId == leave.UserId, ct);
                profile?.DeductLeave(leave.LeaveType, leave.DaysCount);
            }
        }
        else if (type == "EXPENSE")
        {
            var claim = await _db.ExpenseClaims.FirstOrDefaultAsync(x => x.TenantId == tenantId && x.Id == itemId, ct)
                ?? throw new DomainException("Expense claim not found.");
            claim.Review(request.Approve, approverUserId, request.Comment);

            if (request.Approve && claim.Category == ExpenseCategories.Medical)
            {
                var profile = await _db.EmployeeProfiles
                    .FirstOrDefaultAsync(p => p.TenantId == tenantId && p.UserId == claim.UserId, ct);
                profile?.RecordMedicalClaim(claim.Amount);
            }
        }
        else if (type == "REQUEST")
        {
            var sr = await _db.ServiceRequests.FirstOrDefaultAsync(x => x.TenantId == tenantId && x.Id == itemId, ct)
                ?? throw new DomainException("Service request not found.");
            sr.Review(request.Approve, approverUserId, request.Comment);
        }
        else if (type == "PERSONAL_CHANGE")
        {
            var chg = await _db.PersonalChangeRequests.FirstOrDefaultAsync(x => x.TenantId == tenantId && x.Id == itemId, ct)
                ?? throw new DomainException("Personal change request not found.");
            chg.Review(request.Approve, approverUserId, request.Comment);

            if (request.Approve && chg.FieldName.Equals("PHONE", StringComparison.OrdinalIgnoreCase))
            {
                var profile = await _db.EmployeeProfiles
                    .FirstOrDefaultAsync(p => p.TenantId == tenantId && p.UserId == chg.UserId, ct);
                profile?.UpdateContactPhone(chg.NewValue);
            }
        }
        else if (type == "OVERTIME")
        {
            var ot = await _db.OvertimeRequests.FirstOrDefaultAsync(x => x.TenantId == tenantId && x.Id == itemId, ct)
                ?? throw new DomainException("Overtime request not found.");
            ot.Review(request.Approve, approverUserId, request.Comment);
        }
        else
        {
            throw new DomainException("Unsupported approval item type.");
        }

        _db.AuditLogs.Add(AuditLog.Create(
            tenantId,
            approverUserId,
            "core-approval",
            "core",
            type,
            itemId,
            request.Approve ? "APPROVE" : "REJECT",
            newValuesJson: System.Text.Json.JsonSerializer.Serialize(new { request.Approve, request.Comment })));

        await _db.SaveChangesAsync(ct);
    }

    public async Task<IReadOnlyList<DelegationViewModel>> GetDelegationsAsync(Guid tenantId, Guid userId, CancellationToken ct)
    {
        var names = await LoadUserNamesAsync(tenantId, ct);
        var items = await _db.ApprovalDelegations.AsNoTracking()
            .Where(d => d.TenantId == tenantId && (d.DelegatorUserId == userId || d.DelegateUserId == userId))
            .OrderByDescending(d => d.IsActive)
            .ThenByDescending(d => d.StartDate)
            .ToListAsync(ct);

        return items.Select(d => new DelegationViewModel(
            d.Id,
            d.DelegatorUserId,
            names.GetValueOrDefault(d.DelegatorUserId, "พนักงาน"),
            d.DelegateUserId,
            names.GetValueOrDefault(d.DelegateUserId, "พนักงาน"),
            d.StartDate, d.EndDate, d.ModuleScope, d.Reason, d.IsActive)).ToList();
    }

    public async Task<DelegationViewModel> CreateDelegationAsync(
        Guid tenantId, Guid userId, CreateDelegationRequest request, CancellationToken ct)
    {
        var item = ApprovalDelegation.Create(
            tenantId, userId, request.DelegateUserId, request.StartDate, request.EndDate,
            request.ModuleScope, request.Reason);
        _db.ApprovalDelegations.Add(item);
        await _db.SaveChangesAsync(ct);

        var names = await LoadUserNamesAsync(tenantId, ct);
        return new DelegationViewModel(
            item.Id,
            item.DelegatorUserId,
            names.GetValueOrDefault(item.DelegatorUserId, "พนักงาน"),
            item.DelegateUserId,
            names.GetValueOrDefault(item.DelegateUserId, "พนักงาน"),
            item.StartDate, item.EndDate, item.ModuleScope, item.Reason, item.IsActive);
    }

    public async Task DeactivateDelegationAsync(Guid tenantId, Guid userId, Guid delegationId, CancellationToken ct)
    {
        var item = await _db.ApprovalDelegations
            .FirstOrDefaultAsync(d => d.TenantId == tenantId && d.Id == delegationId && d.DelegatorUserId == userId, ct)
            ?? throw new DomainException("Delegation not found.");
        item.Deactivate();
        await _db.SaveChangesAsync(ct);
    }

    public async Task<IReadOnlyList<ServiceRequestViewModel>> GetServiceRequestsAsync(
        Guid tenantId, Guid userId, string? category, string? status, CancellationToken ct)
    {
        var names = await LoadUserNamesAsync(tenantId, ct);
        var query = _db.ServiceRequests.AsNoTracking()
            .Where(r => r.TenantId == tenantId && r.RequesterUserId == userId);

        if (!string.IsNullOrWhiteSpace(category) && category != "ALL")
        {
            var cat = category.Trim().ToUpperInvariant();
            query = query.Where(r => r.Category == cat);
        }

        if (!string.IsNullOrWhiteSpace(status) && status != "ALL")
        {
            var st = status.Trim().ToUpperInvariant();
            query = query.Where(r => r.Status == st);
        }

        var rows = await query.OrderByDescending(r => r.CreatedAt).Take(100).ToListAsync(ct);
        return rows.Select(r => new ServiceRequestViewModel(
            r.Id, r.RequestNumber, r.RequesterUserId,
            names.GetValueOrDefault(r.RequesterUserId, "พนักงาน"),
            r.Category, r.Title, r.Description, r.Priority, r.Status,
            r.NeededDate, r.ReviewComment, r.CreatedAt)).ToList();
    }

    public async Task<ServiceRequestViewModel> CreateServiceRequestAsync(
        Guid tenantId, Guid userId, CreateServiceRequest request, CancellationToken ct)
    {
        var count = await _db.ServiceRequests.CountAsync(r => r.TenantId == tenantId, ct);
        var number = $"SR-{DateTime.UtcNow:yyyy}-{(count + 1):D4}";
        var item = ServiceRequest.Create(
            tenantId, number, userId, request.Category, request.Title, request.Description,
            request.Priority, request.NeededDate);

        _db.ServiceRequests.Add(item);
        await _db.SaveChangesAsync(ct);

        var names = await LoadUserNamesAsync(tenantId, ct);
        return new ServiceRequestViewModel(
            item.Id, item.RequestNumber, item.RequesterUserId,
            names.GetValueOrDefault(item.RequesterUserId, "พนักงาน"),
            item.Category, item.Title, item.Description, item.Priority, item.Status,
            item.NeededDate, item.ReviewComment, item.CreatedAt);
    }

    public async Task<IReadOnlyList<ServiceResourceItemViewModel>> GetServiceResourcesAsync(
        Guid tenantId, string? category, bool includeInactive, CancellationToken ct)
    {
        var query = _db.ServiceResourceItems.AsNoTracking()
            .Where(r => r.TenantId == tenantId);

        if (!includeInactive)
        {
            query = query.Where(r => r.IsActive);
        }

        if (!string.IsNullOrWhiteSpace(category) && category != "ALL")
        {
            var cat = category.Trim().ToUpperInvariant();
            query = query.Where(r => r.Category == cat);
        }

        var rows = await query
            .OrderBy(r => r.Category)
            .ThenBy(r => r.Code)
            .ToListAsync(ct);

        return rows.Select(r => new ServiceResourceItemViewModel(
            r.Id, r.Category, r.Code, r.Name, r.Description, r.QuantityTotal, r.IsActive)).ToList();
    }

    public async Task<ServiceResourceItemViewModel> CreateServiceResourceAsync(
        Guid tenantId, CreateServiceResourceRequest request, CancellationToken ct)
    {
        var code = request.Code.Trim().ToUpperInvariant();
        var exists = await _db.ServiceResourceItems.AsNoTracking()
            .AnyAsync(r => r.TenantId == tenantId && r.Code == code, ct);
        if (exists)
        {
            throw new DomainException($"Resource code '{code}' already exists.");
        }

        var item = ServiceResourceItem.Create(
            tenantId, request.Category, code, request.Name, request.Description, request.QuantityTotal);
        _db.ServiceResourceItems.Add(item);
        await _db.SaveChangesAsync(ct);

        return new ServiceResourceItemViewModel(
            item.Id, item.Category, item.Code, item.Name, item.Description, item.QuantityTotal, item.IsActive);
    }

    public async Task<ServiceResourceItemViewModel> ToggleServiceResourceAsync(
        Guid tenantId, Guid resourceId, CancellationToken ct)
    {
        var item = await _db.ServiceResourceItems
            .FirstOrDefaultAsync(r => r.TenantId == tenantId && r.Id == resourceId, ct)
            ?? throw new DomainException("Resource item not found.");

        item.ToggleActive();
        await _db.SaveChangesAsync(ct);

        return new ServiceResourceItemViewModel(
            item.Id, item.Category, item.Code, item.Name, item.Description, item.QuantityTotal, item.IsActive);
    }

    private static readonly string[] CrmExpenseCategories =
    [
        ExpenseCategories.ClientMeal,
        ExpenseCategories.ClientDrink,
        ExpenseCategories.Gift,
        ExpenseCategories.Event
    ];

    public async Task<ExpensesOverviewViewModel> GetExpensesAsync(
        Guid tenantId, Guid userId, string? status, bool crmOnly, Guid? partnerId, Guid? dealId, CancellationToken ct)
    {
        var profile = await _db.EmployeeProfiles.AsNoTracking()
            .FirstOrDefaultAsync(p => p.TenantId == tenantId && p.UserId == userId, ct);
        var names = await LoadUserNamesAsync(tenantId, ct);

        var query = _db.ExpenseClaims.AsNoTracking()
            .Where(e => e.TenantId == tenantId);

        if (crmOnly)
        {
            query = query.Where(e =>
                e.PartnerId != null
                || e.DealId != null
                || CrmExpenseCategories.Contains(e.Category));
        }
        else
        {
            query = query.Where(e => e.UserId == userId);
        }

        if (partnerId.HasValue)
        {
            query = query.Where(e => e.PartnerId == partnerId.Value);
        }

        if (dealId.HasValue)
        {
            query = query.Where(e => e.DealId == dealId.Value);
        }

        var allMine = await query
            .OrderByDescending(e => e.ExpenseDate)
            .ThenByDescending(e => e.CreatedAt)
            .Take(100)
            .ToListAsync(ct);

        var filtered = string.IsNullOrWhiteSpace(status) || status == "ALL"
            ? allMine
            : allMine.Where(e => e.Status == status.Trim().ToUpperInvariant()).ToList();

        var partnerIds = filtered.Where(e => e.PartnerId.HasValue).Select(e => e.PartnerId!.Value).Distinct().ToList();
        var dealIds = filtered.Where(e => e.DealId.HasValue).Select(e => e.DealId!.Value).Distinct().ToList();

        var partnerNames = partnerIds.Count > 0
            ? await _db.ErpBusinessPartners.AsNoTracking()
                .Where(p => p.TenantId == tenantId && partnerIds.Contains(p.Id))
                .ToDictionaryAsync(p => p.Id, p => p.Name, ct)
            : new Dictionary<Guid, string>();

        var dealMap = dealIds.Count > 0
            ? await _db.ErpDealLeads.AsNoTracking()
                .Where(d => d.TenantId == tenantId && dealIds.Contains(d.Id))
                .ToDictionaryAsync(d => d.Id, d => (d.DealCode, d.Title), ct)
            : new Dictionary<Guid, (string DealCode, string Title)>();

        var limit = profile?.WelfareMedicalLimit ?? 25000m;
        var used = profile?.WelfareMedicalUsed ?? 0m;

        return new ExpensesOverviewViewModel(
            MedicalLimit: limit,
            MedicalUsed: used,
            MedicalRemaining: Math.Max(0m, limit - used),
            PendingTotal: allMine.Where(e => e.Status == ExpenseStatuses.Pending).Sum(e => e.Amount),
            ApprovedTotal: allMine.Where(e => e.Status is ExpenseStatuses.Approved or ExpenseStatuses.Reimbursed).Sum(e => e.Amount),
            Items: filtered.Select(e =>
            {
                var hasDeal = e.DealId.HasValue && dealMap.TryGetValue(e.DealId.Value, out var dealInfo);
                return new ExpenseClaimViewModel(
                    e.Id, e.ClaimNumber, e.UserId,
                    names.GetValueOrDefault(e.UserId, "พนักงาน"),
                    e.Category, e.Title, e.ExpenseDate, e.Amount, e.CurrencyCode,
                    e.ReceiptFileName, e.ReceiptSizeBytes, e.Note, e.Status,
                    e.ReviewComment, e.CreatedAt,
                    e.PartnerId,
                    e.PartnerId.HasValue ? partnerNames.GetValueOrDefault(e.PartnerId.Value) : null,
                    e.DealId,
                    hasDeal ? dealMap[e.DealId!.Value].DealCode : null,
                    hasDeal ? dealMap[e.DealId!.Value].Title : null,
                    e.Venue,
                    e.Attendees);
            }).ToList());
    }

    public async Task<ExpenseClaimViewModel> CreateExpenseClaimAsync(
        Guid tenantId, Guid userId, CreateExpenseClaimRequest request, CancellationToken ct)
    {
        var count = await _db.ExpenseClaims.CountAsync(e => e.TenantId == tenantId, ct);
        var number = $"EX-{DateTime.UtcNow:yyyy}-{(count + 1):D4}";
        var claim = ExpenseClaim.Create(
            tenantId, number, userId, request.Category, request.Title, request.ExpenseDate,
            request.Amount, request.ReceiptFileName, request.ReceiptSizeBytes, request.Note,
            ExpenseStatuses.Pending, request.PartnerId, request.DealId, request.Venue, request.Attendees);

        _db.ExpenseClaims.Add(claim);
        await _db.SaveChangesAsync(ct);

        var names = await LoadUserNamesAsync(tenantId, ct);
        string? partnerName = null;
        if (claim.PartnerId.HasValue)
        {
            partnerName = await _db.ErpBusinessPartners.AsNoTracking()
                .Where(p => p.TenantId == tenantId && p.Id == claim.PartnerId.Value)
                .Select(p => p.Name)
                .FirstOrDefaultAsync(ct);
        }

        string? dealCode = null;
        string? dealTitle = null;
        if (claim.DealId.HasValue)
        {
            var deal = await _db.ErpDealLeads.AsNoTracking()
                .Where(d => d.TenantId == tenantId && d.Id == claim.DealId.Value)
                .Select(d => new { d.DealCode, d.Title })
                .FirstOrDefaultAsync(ct);
            dealCode = deal?.DealCode;
            dealTitle = deal?.Title;
        }

        return new ExpenseClaimViewModel(
            claim.Id, claim.ClaimNumber, claim.UserId,
            names.GetValueOrDefault(claim.UserId, "พนักงาน"),
            claim.Category, claim.Title, claim.ExpenseDate, claim.Amount, claim.CurrencyCode,
            claim.ReceiptFileName, claim.ReceiptSizeBytes, claim.Note, claim.Status,
            claim.ReviewComment, claim.CreatedAt,
            claim.PartnerId, partnerName,
            claim.DealId, dealCode, dealTitle,
            claim.Venue, claim.Attendees);
    }

    public async Task<IReadOnlyList<VaultDocumentViewModel>> GetVaultDocumentsAsync(
        Guid tenantId, Guid userId, string? category, string? search, CancellationToken ct)
    {
        var query = _db.VaultDocuments.AsNoTracking()
            .Where(d => d.TenantId == tenantId && d.IsActive);

        if (!string.IsNullOrWhiteSpace(category) && category != "ALL")
        {
            var cat = category.Trim().ToUpperInvariant();
            query = query.Where(d => d.Category == cat);
        }

        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim().ToLowerInvariant();
            query = query.Where(d => d.Title.ToLower().Contains(term) || d.DocCode.ToLower().Contains(term));
        }

        var docs = await query.OrderByDescending(d => d.PublishedAt).ToListAsync(ct);
        var acks = await _db.VaultDocumentAcks.AsNoTracking()
            .Where(a => a.TenantId == tenantId && a.UserId == userId)
            .ToDictionaryAsync(a => a.DocumentId, ct);

        return docs.Select(d =>
        {
            acks.TryGetValue(d.Id, out var ack);
            return new VaultDocumentViewModel(
                d.Id, d.DocCode, d.Title, d.Category, d.Version, d.ContentSummary,
                d.FileName, d.RequiresAck, d.PublishedAt, d.PublishedByName,
                ack is not null, ack?.AcknowledgedAt, ack?.IpAddress);
        }).ToList();
    }

    public async Task<VaultDocumentViewModel> AcknowledgeVaultDocumentAsync(
        Guid tenantId, Guid userId, Guid documentId, string? ipAddress, CancellationToken ct)
    {
        var doc = await _db.VaultDocuments.AsNoTracking()
            .FirstOrDefaultAsync(d => d.TenantId == tenantId && d.Id == documentId && d.IsActive, ct)
            ?? throw new DomainException("Document not found.");

        var ack = await _db.VaultDocumentAcks
            .FirstOrDefaultAsync(a => a.TenantId == tenantId && a.DocumentId == documentId && a.UserId == userId, ct);

        if (ack is null)
        {
            ack = VaultDocumentAck.Create(tenantId, documentId, userId, ipAddress);
            _db.VaultDocumentAcks.Add(ack);
            await _db.SaveChangesAsync(ct);
        }

        return new VaultDocumentViewModel(
            doc.Id, doc.DocCode, doc.Title, doc.Category, doc.Version, doc.ContentSummary,
            doc.FileName, doc.RequiresAck, doc.PublishedAt, doc.PublishedByName,
            true, ack.AcknowledgedAt, ack.IpAddress);
    }

    public async Task<IReadOnlyList<DirectoryEmployeeViewModel>> GetDirectoryAsync(
        Guid tenantId, string? search, string? department, CancellationToken ct)
    {
        var query = _db.EmployeeProfiles.AsNoTracking()
            .Where(p => p.TenantId == tenantId);

        if (!string.IsNullOrWhiteSpace(department) && department != "ALL")
        {
            query = query.Where(p => p.DepartmentName == department.Trim());
        }

        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim().ToLowerInvariant();
            query = query.Where(p =>
                p.FullNameTh.ToLower().Contains(term)
                || p.FullNameEn.ToLower().Contains(term)
                || p.EmployeeCode.ToLower().Contains(term)
                || p.PositionTitle.ToLower().Contains(term));
        }

        var rows = await query.OrderBy(p => p.EmployeeCode).ToListAsync(ct);
        return rows.Select(CoreService.MapDirectoryEmployee).ToList();
    }

    public async Task<MyTeamViewModel> GetMyTeamAsync(
        Guid tenantId, Guid userId, CancellationToken ct)
    {
        var profiles = await _db.EmployeeProfiles.AsNoTracking()
            .Where(p => p.TenantId == tenantId && p.EmploymentStatus != EmploymentStatuses.Resigned)
            .OrderBy(p => p.EmployeeCode)
            .ToListAsync(ct);

        return CoreService.BuildMyTeam(profiles, userId);
    }

    public async Task<IReadOnlyList<CoreLookupOptionViewModel>> GetColleagueOptionsAsync(Guid tenantId, CancellationToken ct)
    {
        var rows = await _db.EmployeeProfiles.AsNoTracking()
            .Where(p => p.TenantId == tenantId && p.UserId.HasValue)
            .OrderBy(p => p.FullNameTh)
            .ToListAsync(ct);

        return rows.Select(p => new CoreLookupOptionViewModel(
            p.UserId!.Value, p.FullNameTh, p.DepartmentName, p.PositionTitle)).ToList();
    }

    public async Task<IReadOnlyList<GoalItemViewModel>> GetGoalsAsync(
        Guid tenantId, Guid userId, string? cycleCode, string? level, CancellationToken ct)
    {
        var names = await LoadUserNamesAsync(tenantId, ct);
        var query = _db.GoalItems.AsNoTracking().Where(g => g.TenantId == tenantId);

        if (!string.IsNullOrWhiteSpace(cycleCode) && cycleCode != "ALL")
        {
            query = query.Where(g => g.CycleCode == cycleCode.Trim());
        }

        if (!string.IsNullOrWhiteSpace(level) && level != "ALL")
        {
            var lvl = level.Trim().ToUpperInvariant();
            query = query.Where(g => g.Level == lvl);
        }

        var rows = await query.OrderBy(g => g.Level).ThenByDescending(g => g.ProgressPercent).ToListAsync(ct);
        return rows.Select(g => new GoalItemViewModel(
            g.Id, g.OwnerUserId, names.GetValueOrDefault(g.OwnerUserId, "พนักงาน"),
            g.CycleCode, g.Level, g.Title, g.MetricUnit, g.TargetValue, g.CurrentValue,
            g.ProgressPercent, g.Status, g.LastCheckInNote, g.LastCheckInAt)).ToList();
    }

    public async Task<GoalItemViewModel> CreateGoalAsync(
        Guid tenantId, Guid userId, CreateGoalRequest request, CancellationToken ct)
    {
        var item = GoalItem.Create(
            tenantId, userId, request.CycleCode, request.Level, request.Title,
            request.MetricUnit, request.TargetValue, request.CurrentValue,
            "สร้างเป้าหมายใหม่", DateTimeOffset.UtcNow);
        _db.GoalItems.Add(item);
        await _db.SaveChangesAsync(ct);

        var names = await LoadUserNamesAsync(tenantId, ct);
        return new GoalItemViewModel(
            item.Id, item.OwnerUserId, names.GetValueOrDefault(item.OwnerUserId, "พนักงาน"),
            item.CycleCode, item.Level, item.Title, item.MetricUnit, item.TargetValue, item.CurrentValue,
            item.ProgressPercent, item.Status, item.LastCheckInNote, item.LastCheckInAt);
    }

    public async Task<GoalItemViewModel> CheckInGoalAsync(
        Guid tenantId, Guid userId, Guid goalId, GoalCheckInRequest request, CancellationToken ct)
    {
        var item = await _db.GoalItems.FirstOrDefaultAsync(g => g.TenantId == tenantId && g.Id == goalId, ct)
            ?? throw new DomainException("Goal item not found.");
        item.CheckIn(request.CurrentValue, request.StatusOverride, request.Note);
        await _db.SaveChangesAsync(ct);

        var names = await LoadUserNamesAsync(tenantId, ct);
        return new GoalItemViewModel(
            item.Id, item.OwnerUserId, names.GetValueOrDefault(item.OwnerUserId, "พนักงาน"),
            item.CycleCode, item.Level, item.Title, item.MetricUnit, item.TargetValue, item.CurrentValue,
            item.ProgressPercent, item.Status, item.LastCheckInNote, item.LastCheckInAt);
    }

    public async Task<IReadOnlyList<KnowledgeArticleViewModel>> GetKnowledgeArticlesAsync(
        Guid tenantId, string? category, string? search, CancellationToken ct)
    {
        var query = _db.KnowledgeArticles.AsNoTracking()
            .Where(a => a.TenantId == tenantId && a.IsPublished);

        if (!string.IsNullOrWhiteSpace(category) && category != "ALL")
        {
            query = query.Where(a => a.Category == category.Trim());
        }

        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim().ToLowerInvariant();
            query = query.Where(a =>
                a.Title.ToLower().Contains(term)
                || a.Summary.ToLower().Contains(term)
                || a.BodyMarkdown.ToLower().Contains(term));
        }

        var rows = await query.OrderBy(a => a.Category).ThenBy(a => a.Title).ToListAsync(ct);
        return rows.Select(a => new KnowledgeArticleViewModel(
            a.Id, a.Slug, a.Category, a.Title, a.Summary, a.BodyMarkdown,
            a.UpdatedByName, a.Version, a.UpdatedAt ?? a.CreatedAt)).ToList();
    }

    public async Task<KnowledgeArticleViewModel> CreateKnowledgeArticleAsync(
        Guid tenantId, Guid userId, SaveKnowledgeArticleRequest request, CancellationToken ct)
    {
        var names = await LoadUserNamesAsync(tenantId, ct);
        var slug = $"sop-{Guid.NewGuid():N}"[..16];
        var article = KnowledgeArticle.Create(
            tenantId, slug, request.Category, request.Title, request.Summary, request.BodyMarkdown,
            names.GetValueOrDefault(userId, "พนักงาน"));

        _db.KnowledgeArticles.Add(article);
        await _db.SaveChangesAsync(ct);

        return new KnowledgeArticleViewModel(
            article.Id, article.Slug, article.Category, article.Title, article.Summary,
            article.BodyMarkdown, article.UpdatedByName, article.Version, article.UpdatedAt ?? article.CreatedAt);
    }

    public async Task<KnowledgeArticleViewModel> UpdateKnowledgeArticleAsync(
        Guid tenantId, Guid userId, Guid articleId, SaveKnowledgeArticleRequest request, CancellationToken ct)
    {
        var article = await _db.KnowledgeArticles
            .FirstOrDefaultAsync(a => a.TenantId == tenantId && a.Id == articleId, ct)
            ?? throw new DomainException("Knowledge article not found.");

        var names = await LoadUserNamesAsync(tenantId, ct);
        article.UpdateContent(request.Category, request.Title, request.Summary, request.BodyMarkdown,
            names.GetValueOrDefault(userId, "พนักงาน"));
        await _db.SaveChangesAsync(ct);

        return new KnowledgeArticleViewModel(
            article.Id, article.Slug, article.Category, article.Title, article.Summary,
            article.BodyMarkdown, article.UpdatedByName, article.Version, article.UpdatedAt ?? article.CreatedAt);
    }

    public async Task DeleteKnowledgeArticleAsync(Guid tenantId, Guid articleId, CancellationToken ct)
    {
        var article = await _db.KnowledgeArticles
            .FirstOrDefaultAsync(a => a.TenantId == tenantId && a.Id == articleId, ct)
            ?? throw new DomainException("Knowledge article not found.");

        article.SoftDelete();
        await _db.SaveChangesAsync(ct);
    }

    public async Task<UserSettingsViewModel> GetUserSettingsAsync(Guid tenantId, Guid userId, CancellationToken ct)
    {
        var user = await _db.Users.AsNoTracking().FirstOrDefaultAsync(u => u.Id == userId, ct);
        var pref = await _db.UserPreferences.AsNoTracking()
            .FirstOrDefaultAsync(p => p.TenantId == tenantId && p.UserId == userId, ct);
        var profile = await _db.EmployeeProfiles.AsNoTracking()
            .FirstOrDefaultAsync(p => p.TenantId == tenantId && p.UserId == userId, ct);
        var changes = await _db.PersonalChangeRequests.AsNoTracking()
            .Where(c => c.TenantId == tenantId && c.UserId == userId)
            .OrderByDescending(c => c.CreatedAt)
            .Take(20)
            .ToListAsync(ct);

        return new UserSettingsViewModel(
            DisplayName: profile?.FullNameTh ?? user?.DisplayName ?? "พนักงาน",
            Email: user?.Email ?? profile?.Email ?? string.Empty,
            Theme: pref?.Theme ?? "light",
            Language: pref?.Language ?? "th",
            EmailNotifications: pref?.EmailNotifications ?? true,
            PushNotifications: pref?.PushNotifications ?? true,
            ApprovalAlerts: pref?.ApprovalAlerts ?? true,
            WeeklyDigest: pref?.WeeklyDigest ?? false,
            Phone: pref?.Phone ?? profile?.Phone,
            EmergencyContactName: pref?.EmergencyContactName,
            EmergencyContactPhone: pref?.EmergencyContactPhone,
            AddressText: pref?.AddressText,
            ChangeRequests: changes.Select(c => new PersonalChangeRequestViewModel(
                c.Id, c.FieldName, c.OldValue, c.NewValue, c.Reason, c.Status, c.ReviewComment, c.CreatedAt)).ToList());
    }

    public async Task<UserSettingsViewModel> UpdateUserPreferencesAsync(
        Guid tenantId, Guid userId, UpdateUserPreferencesRequest request, CancellationToken ct)
    {
        var pref = await _db.UserPreferences
            .FirstOrDefaultAsync(p => p.TenantId == tenantId && p.UserId == userId, ct);

        if (pref is null)
        {
            pref = UserPreference.CreateDefault(tenantId, userId);
            _db.UserPreferences.Add(pref);
        }

        pref.UpdatePreferences(
            request.Theme, request.Language, request.EmailNotifications,
            request.PushNotifications, request.ApprovalAlerts, request.WeeklyDigest,
            request.Phone, request.EmergencyContactName, request.EmergencyContactPhone, request.AddressText);
        await _db.SaveChangesAsync(ct);

        return await GetUserSettingsAsync(tenantId, userId, ct);
    }

    public async Task<PersonalChangeRequestViewModel> CreatePersonalChangeRequestAsync(
        Guid tenantId, Guid userId, CreatePersonalChangeRequest request, CancellationToken ct)
    {
        var item = PersonalChangeRequest.Create(
            tenantId, userId, request.FieldName, request.OldValue, request.NewValue, request.Reason);
        _db.PersonalChangeRequests.Add(item);
        await _db.SaveChangesAsync(ct);

        return new PersonalChangeRequestViewModel(
            item.Id, item.FieldName, item.OldValue, item.NewValue,
            item.Reason, item.Status, item.ReviewComment, item.CreatedAt);
    }

    public async Task<IReadOnlyList<HelpGuideItemViewModel>> GetHelpGuidesAsync(
        Guid tenantId, IReadOnlyList<string> enabledModules, string? itemType, string? search, CancellationToken ct)
    {
        var query = _db.HelpGuideItems.AsNoTracking()
            .Where(h => h.TenantId == tenantId && h.IsPublished);

        if (enabledModules.Count > 0)
        {
            query = query.Where(h => enabledModules.Contains(h.ModuleKey) || h.ModuleKey == "core");
        }

        if (!string.IsNullOrWhiteSpace(itemType) && itemType != "ALL")
        {
            var type = itemType.Trim().ToUpperInvariant();
            query = query.Where(h => h.ItemType == type);
        }

        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim().ToLowerInvariant();
            query = query.Where(h =>
                h.TitleTh.ToLower().Contains(term)
                || h.TitleEn.ToLower().Contains(term)
                || h.BodyTh.ToLower().Contains(term)
                || h.BodyEn.ToLower().Contains(term));
        }

        var rows = await query.OrderBy(h => h.DisplayOrder).ThenBy(h => h.ModuleKey).ToListAsync(ct);
        return rows.Select(h => new HelpGuideItemViewModel(
            h.Id, h.ModuleKey, h.ItemType, h.TitleTh, h.TitleEn,
            h.BodyTh, h.BodyEn, h.VersionTag, h.DisplayOrder)).ToList();
    }

    public async Task<IReadOnlyList<OvertimeRequestViewModel>> GetOvertimeRequestsAsync(
        Guid tenantId, Guid userId, CancellationToken ct)
    {
        var names = await LoadUserNamesAsync(tenantId, ct);
        var rows = await _db.OvertimeRequests.AsNoTracking()
            .Where(o => o.TenantId == tenantId && o.UserId == userId)
            .OrderByDescending(o => o.WorkDate)
            .Take(60)
            .ToListAsync(ct);

        return rows.Select(o => new OvertimeRequestViewModel(
            o.Id, o.RequestNumber, o.UserId, names.GetValueOrDefault(o.UserId, "พนักงาน"),
            o.WorkDate, o.StartTime, o.EndTime, o.Hours, o.Reason, o.Status, o.ReviewComment, o.CreatedAt)).ToList();
    }

    public async Task<OvertimeRequestViewModel> CreateOvertimeRequestAsync(
        Guid tenantId, Guid userId, CreateOvertimeRequest request, CancellationToken ct)
    {
        var count = await _db.OvertimeRequests.CountAsync(o => o.TenantId == tenantId, ct);
        var number = $"OT-{DateTime.UtcNow:yyyy}-{(count + 1):D4}";
        var item = OvertimeRequest.Create(
            tenantId, number, userId, request.WorkDate, request.StartTime, request.EndTime,
            request.Hours, request.Reason);
        _db.OvertimeRequests.Add(item);
        await _db.SaveChangesAsync(ct);

        var names = await LoadUserNamesAsync(tenantId, ct);
        return new OvertimeRequestViewModel(
            item.Id, item.RequestNumber, item.UserId, names.GetValueOrDefault(item.UserId, "พนักงาน"),
            item.WorkDate, item.StartTime, item.EndTime, item.Hours, item.Reason, item.Status, item.ReviewComment, item.CreatedAt);
    }

    public async Task CancelOvertimeRequestAsync(Guid tenantId, Guid userId, Guid overtimeId, CancellationToken ct)
    {
        var item = await _db.OvertimeRequests
            .FirstOrDefaultAsync(o => o.TenantId == tenantId && o.Id == overtimeId && o.UserId == userId, ct)
            ?? throw new DomainException("Overtime request not found.");
        item.Cancel();
        await _db.SaveChangesAsync(ct);
    }

    public async Task<IReadOnlyList<EmployeePayslipViewModel>> GetPayslipsAsync(
        Guid tenantId, Guid userId, CancellationToken ct)
    {
        var rows = await _db.EmployeePayslips.AsNoTracking()
            .Where(p => p.TenantId == tenantId && p.UserId == userId && p.IsLocked)
            .OrderByDescending(p => p.PayDate)
            .ToListAsync(ct);

        return rows.Select(p => new EmployeePayslipViewModel(
            p.Id, p.PeriodCode, p.PayDate, p.BaseSalary, p.OvertimePay, p.AllowancePay,
            p.GrossIncome, p.TaxDeduction, p.SocialSecurityDeduction, p.ProvidentFundDeduction,
            p.TotalDeductions, p.NetPay, p.IsLocked)).ToList();
    }

    private async Task<Dictionary<Guid, string>> LoadUserNamesAsync(Guid tenantId, CancellationToken ct)
    {
        var map = new Dictionary<Guid, string>();
        var users = await _db.Users.AsNoTracking()
            .Where(u => u.TenantId == tenantId)
            .Select(u => new { u.Id, u.DisplayName })
            .ToListAsync(ct);
        foreach (var u in users) map[u.Id] = u.DisplayName;

        var profiles = await _db.EmployeeProfiles.AsNoTracking()
            .Where(p => p.TenantId == tenantId && p.UserId.HasValue)
            .Select(p => new { UserId = p.UserId!.Value, p.FullNameTh })
            .ToListAsync(ct);
        foreach (var p in profiles) map[p.UserId] = p.FullNameTh;
        return map;
    }

    private async Task<Dictionary<Guid, string>> LoadUserDeptsAsync(Guid tenantId, CancellationToken ct)
    {
        return await _db.EmployeeProfiles.AsNoTracking()
            .Where(p => p.TenantId == tenantId && p.UserId.HasValue)
            .ToDictionaryAsync(p => p.UserId!.Value, p => p.DepartmentName, ct);
    }

    private static AttendanceItemViewModel MapAttendance(AttendanceRecord r)
    {
        return new AttendanceItemViewModel(
            r.Id, r.WorkDate, r.ClockInAt, r.ClockOutAt, r.ShiftCode,
            r.WorkMode, r.Status, r.LateMinutes, r.OvertimeMinutes, r.Note);
    }
}
