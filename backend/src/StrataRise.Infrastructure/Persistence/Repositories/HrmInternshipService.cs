using System.Security.Cryptography;
using Microsoft.EntityFrameworkCore;
using StrataRise.Application.Common.Interfaces;
using StrataRise.Application.Features.Hrm;
using StrataRise.Domain.Common;
using StrataRise.Domain.Entities.Hrm;

namespace StrataRise.Infrastructure.Persistence.Repositories;

public sealed class HrmInternshipService : IHrmInternshipService
{
    private readonly AppDbContext _dbContext;
    private readonly ITenantContext _tenantContext;

    public HrmInternshipService(AppDbContext dbContext, ITenantContext tenantContext)
    {
        _dbContext = dbContext;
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

    public async Task<HrmInternshipConfigViewModel> GetConfigAsync(CancellationToken ct = default)
    {
        var tenantId = RequireTenantId();
        var config = await GetOrCreateConfigEntityAsync(tenantId, ct);
        return ToConfigVm(config);
    }

    public async Task<HrmInternshipConfigViewModel> UpdateConfigAsync(UpdateHrmInternshipConfigRequest request, CancellationToken ct = default)
    {
        var tenantId = RequireTenantId();
        var config = await GetOrCreateConfigEntityAsync(tenantId, ct);
        config.Update(
            request.Criterion1Label,
            request.Criterion1Weight,
            request.Criterion2Label,
            request.Criterion2Weight,
            request.Criterion3Label,
            request.Criterion3Weight,
            request.PassScoreThreshold,
            request.CertificatePrefix,
            request.DefaultSignerName,
            request.DefaultSignerTitle,
            request.CompanyDisplayName);
        await _dbContext.SaveChangesAsync(ct);
        return ToConfigVm(config);
    }

    public async Task<IReadOnlyList<HrmInternshipViewModel>> ListAsync(
        string? status,
        string? search,
        bool mineAsHr,
        Guid currentUserId,
        CancellationToken ct = default)
    {
        var tenantId = RequireTenantId();
        var query = _dbContext.HrmInternships.AsNoTracking().Where(x => x.TenantId == tenantId);

        if (!string.IsNullOrWhiteSpace(status) && !string.Equals(status, "ALL", StringComparison.OrdinalIgnoreCase))
        {
            var upper = status.Trim().ToUpperInvariant();
            query = query.Where(x => x.Status == upper);
        }

        if (mineAsHr)
        {
            var myProfileId = await _dbContext.EmployeeProfiles
                .AsNoTracking()
                .Where(e => e.TenantId == tenantId && e.UserId == currentUserId)
                .Select(e => (Guid?)e.Id)
                .FirstOrDefaultAsync(ct);
            query = myProfileId.HasValue
                ? query.Where(x => x.HrOwnerEmployeeId == myProfileId.Value)
                : query.Where(x => false);
        }

        if (!string.IsNullOrWhiteSpace(search))
        {
            var s = search.Trim().ToLowerInvariant();
            query = query.Where(x =>
                x.InternCode.ToLower().Contains(s)
                || x.FullNameTh.ToLower().Contains(s)
                || x.FullNameEn.ToLower().Contains(s)
                || x.University.ToLower().Contains(s)
                || x.DepartmentName.ToLower().Contains(s)
                || x.MentorName.ToLower().Contains(s));
        }

        var items = await query.OrderByDescending(x => x.CreatedAt).ToListAsync(ct);
        return await MapManyAsync(tenantId, items, ct);
    }

    public async Task<HrmInternshipViewModel?> GetByIdAsync(Guid id, CancellationToken ct = default)
    {
        var tenantId = RequireTenantId();
        var entity = await _dbContext.HrmInternships.AsNoTracking()
            .FirstOrDefaultAsync(x => x.TenantId == tenantId && x.Id == id, ct);
        if (entity is null) return null;
        return (await MapManyAsync(tenantId, [entity], ct))[0];
    }

    public async Task<HrmInternshipViewModel> CreateAsync(UpsertHrmInternshipRequest request, CancellationToken ct = default)
    {
        var tenantId = RequireTenantId();
        var companyId = _tenantContext.CurrentCompanyId
            ?? await _dbContext.Companies.AsNoTracking()
                .Where(c => c.TenantId == tenantId)
                .OrderByDescending(c => c.IsDefault)
                .Select(c => c.Id)
                .FirstOrDefaultAsync(ct);

        var entity = HrmInternship.Create(
            tenantId,
            companyId,
            request.InternCode,
            request.FullNameTh,
            request.FullNameEn ?? string.Empty,
            request.Email ?? string.Empty,
            request.Phone ?? string.Empty,
            request.University ?? string.Empty,
            request.Faculty ?? string.Empty,
            request.StudentCode ?? string.Empty,
            request.InternshipType,
            request.DepartmentName ?? string.Empty,
            request.PositionTitle ?? string.Empty,
            request.ProjectTitle ?? string.Empty,
            request.StartDate,
            request.EndDate,
            request.DailyAllowance,
            request.UserId,
            request.MentorEmployeeId,
            request.MentorName ?? string.Empty,
            request.TeamLeadEmployeeId,
            request.TeamLeadName ?? string.Empty,
            request.HrOwnerEmployeeId,
            request.HrOwnerName ?? string.Empty);

        _dbContext.HrmInternships.Add(entity);
        await SyncLinkedUserExpirationAsync(tenantId, request.UserId, request.EndDate, ct);
        await _dbContext.SaveChangesAsync(ct);
        return (await MapManyAsync(tenantId, [entity], ct))[0];
    }

    public async Task<HrmInternshipViewModel> UpdateAsync(Guid id, UpsertHrmInternshipRequest request, CancellationToken ct = default)
    {
        var tenantId = RequireTenantId();
        var entity = await _dbContext.HrmInternships
            .FirstOrDefaultAsync(x => x.TenantId == tenantId && x.Id == id, ct)
            ?? throw new DomainException("ไม่พบข้อมูลนักศึกษาฝึกงาน");

        entity.UpdateProfile(
            request.FullNameTh,
            request.FullNameEn ?? string.Empty,
            request.Email ?? string.Empty,
            request.Phone ?? string.Empty,
            request.University ?? string.Empty,
            request.Faculty ?? string.Empty,
            request.StudentCode ?? string.Empty,
            request.InternshipType,
            request.DepartmentName ?? string.Empty,
            request.PositionTitle ?? string.Empty,
            request.ProjectTitle ?? string.Empty,
            request.StartDate,
            request.EndDate,
            request.DailyAllowance,
            request.UserId,
            request.MentorEmployeeId,
            request.MentorName ?? string.Empty,
            request.TeamLeadEmployeeId,
            request.TeamLeadName ?? string.Empty,
            request.HrOwnerEmployeeId,
            request.HrOwnerName ?? string.Empty,
            request.Status ?? entity.Status);

        await SyncLinkedUserExpirationAsync(tenantId, request.UserId, request.EndDate, ct);
        await _dbContext.SaveChangesAsync(ct);
        return (await MapManyAsync(tenantId, [entity], ct))[0];
    }

    public async Task DeleteAsync(Guid id, CancellationToken ct = default)
    {
        var tenantId = RequireTenantId();
        var entity = await _dbContext.HrmInternships
            .FirstOrDefaultAsync(x => x.TenantId == tenantId && x.Id == id, ct)
            ?? throw new DomainException("ไม่พบข้อมูลนักศึกษาฝึกงาน");
        entity.SoftDelete();
        await _dbContext.SaveChangesAsync(ct);
    }

    public async Task<HrmInternshipViewModel> HrReviewAsync(
        Guid id,
        HrReviewInternRequest request,
        string reviewerName,
        CancellationToken ct = default)
    {
        var tenantId = RequireTenantId();
        var entity = await _dbContext.HrmInternships
            .FirstOrDefaultAsync(x => x.TenantId == tenantId && x.Id == id, ct)
            ?? throw new DomainException("ไม่พบข้อมูลนักศึกษาฝึกงาน");

        decimal? weightedOverride = null;
        if (request.OverrideScore1.HasValue || request.OverrideScore2.HasValue || request.OverrideScore3.HasValue)
        {
            var cfg = await GetOrCreateConfigEntityAsync(tenantId, ct);
            var s1 = request.OverrideScore1 ?? entity.EvalScore1 ?? 0;
            var s2 = request.OverrideScore2 ?? entity.EvalScore2 ?? 0;
            var s3 = request.OverrideScore3 ?? entity.EvalScore3 ?? 0;
            weightedOverride = ComputeWeightedScore(s1, s2, s3, cfg);
        }

        entity.HrReview(
            request.DecisionStatus,
            reviewerName,
            request.ReviewNote ?? string.Empty,
            request.OverrideReason ?? string.Empty,
            request.OverrideScore1,
            request.OverrideScore2,
            request.OverrideScore3,
            weightedOverride);

        await _dbContext.SaveChangesAsync(ct);
        return (await MapManyAsync(tenantId, [entity], ct))[0];
    }

    public async Task<HrmInternshipCertificateViewModel> IssueCertificateAsync(
        Guid id,
        IssueCertificateRequest request,
        Guid issuedByUserId,
        CancellationToken ct = default)
    {
        var tenantId = RequireTenantId();
        var entity = await _dbContext.HrmInternships
            .FirstOrDefaultAsync(x => x.TenantId == tenantId && x.Id == id, ct)
            ?? throw new DomainException("ไม่พบข้อมูลนักศึกษาฝึกงาน");

        var existing = await _dbContext.HrmInternshipCertificates
            .FirstOrDefaultAsync(c => c.TenantId == tenantId && c.InternshipId == id, ct);
        if (existing is not null)
        {
            return ToCertVm(existing);
        }

        var cfg = await GetOrCreateConfigEntityAsync(tenantId, ct);
        var year = DateTimeOffset.UtcNow.Year;
        var count = await _dbContext.HrmInternshipCertificates
            .IgnoreQueryFilters()
            .CountAsync(c => c.TenantId == tenantId && c.IssuedAt.Year == year, ct);

        var certNo = $"{cfg.CertificatePrefix}-{year}-{(count + 1):D4}";
        var verifyCode = Convert.ToHexString(RandomNumberGenerator.GetBytes(6)).ToUpperInvariant();

        var cert = HrmInternshipCertificate.CreateSnapshot(
            entity,
            certNo,
            verifyCode,
            string.IsNullOrWhiteSpace(request.CompanyDisplayName) ? cfg.CompanyDisplayName : request.CompanyDisplayName!,
            string.IsNullOrWhiteSpace(request.SignerName) ? cfg.DefaultSignerName : request.SignerName!,
            string.IsNullOrWhiteSpace(request.SignerTitle) ? cfg.DefaultSignerTitle : request.SignerTitle!,
            issuedByUserId);

        _dbContext.HrmInternshipCertificates.Add(cert);
        await _dbContext.SaveChangesAsync(ct);
        return ToCertVm(cert);
    }

    public async Task<HrmInternshipCertificateViewModel?> GetCertificateAsync(
        Guid id,
        bool incrementPrintCount,
        CancellationToken ct = default)
    {
        var tenantId = RequireTenantId();
        var cert = await _dbContext.HrmInternshipCertificates
            .FirstOrDefaultAsync(c => c.TenantId == tenantId && c.InternshipId == id, ct);
        if (cert is null) return null;

        if (incrementPrintCount)
        {
            cert.RecordPrint();
            await _dbContext.SaveChangesAsync(ct);
        }

        return ToCertVm(cert);
    }

    public async Task<IReadOnlyList<HrmInternshipViewModel>> ListForMentorAsync(
        Guid currentUserId,
        bool isAdminOverride,
        CancellationToken ct = default)
    {
        var tenantId = RequireTenantId();
        var query = _dbContext.HrmInternships.AsNoTracking().Where(x => x.TenantId == tenantId);

        if (!isAdminOverride)
        {
            var myProfileId = await _dbContext.EmployeeProfiles
                .AsNoTracking()
                .Where(e => e.TenantId == tenantId && e.UserId == currentUserId)
                .Select(e => (Guid?)e.Id)
                .FirstOrDefaultAsync(ct);

            if (!myProfileId.HasValue)
            {
                return [];
            }

            query = query.Where(x => x.MentorEmployeeId == myProfileId.Value || x.TeamLeadEmployeeId == myProfileId.Value);
        }

        var items = await query.OrderByDescending(x => x.StartDate).ToListAsync(ct);
        return await MapManyAsync(tenantId, items, ct);
    }

    public async Task<HrmInternshipViewModel> SubmitEvaluationAsync(
        Guid id,
        SubmitInternEvaluationRequest request,
        Guid currentUserId,
        string submittedByName,
        bool isAdminOverride,
        CancellationToken ct = default)
    {
        var tenantId = RequireTenantId();
        var entity = await _dbContext.HrmInternships
            .FirstOrDefaultAsync(x => x.TenantId == tenantId && x.Id == id, ct)
            ?? throw new DomainException("ไม่พบข้อมูลนักศึกษาฝึกงาน");

        if (!isAdminOverride)
        {
            var myProfileId = await _dbContext.EmployeeProfiles
                .AsNoTracking()
                .Where(e => e.TenantId == tenantId && e.UserId == currentUserId)
                .Select(e => (Guid?)e.Id)
                .FirstOrDefaultAsync(ct);

            var isAssigned = myProfileId.HasValue
                && (entity.MentorEmployeeId == myProfileId.Value || entity.TeamLeadEmployeeId == myProfileId.Value);

            if (!isAssigned)
            {
                throw new UnauthorizedAccessException("คุณไม่ได้รับมอบหมายให้เป็นพี่เลี้ยงหรือหัวหน้าทีมของนักศึกษาฝึกงานคนนี้");
            }
        }

        var cfg = await GetOrCreateConfigEntityAsync(tenantId, ct);
        var weighted = ComputeWeightedScore(request.Score1, request.Score2, request.Score3, cfg);

        entity.SubmitEvaluation(
            request.Score1,
            request.Score2,
            request.Score3,
            weighted,
            request.Comment ?? string.Empty,
            submittedByName);

        await _dbContext.SaveChangesAsync(ct);
        return (await MapManyAsync(tenantId, [entity], ct))[0];
    }

    private async Task<HrmInternshipConfig> GetOrCreateConfigEntityAsync(Guid tenantId, CancellationToken ct)
    {
        var config = await _dbContext.HrmInternshipConfigs
            .FirstOrDefaultAsync(c => c.TenantId == tenantId, ct);
        if (config is not null) return config;

        config = HrmInternshipConfig.CreateDefault(tenantId);
        _dbContext.HrmInternshipConfigs.Add(config);
        await _dbContext.SaveChangesAsync(ct);
        return config;
    }

    private async Task SyncLinkedUserExpirationAsync(Guid tenantId, Guid? userId, DateOnly endDate, CancellationToken ct)
    {
        if (!userId.HasValue || userId.Value == Guid.Empty) return;
        var user = await _dbContext.Users
            .FirstOrDefaultAsync(u => u.TenantId == tenantId && u.Id == userId.Value, ct);
        if (user is null) return;

        // End of day in UTC+7 (Bangkok) converted to UTC
        var endOfDayLocal = new DateTimeOffset(endDate.Year, endDate.Month, endDate.Day, 23, 59, 59, TimeSpan.FromHours(7));
        user.SetAccessExpiration(endOfDayLocal.ToUniversalTime());
    }

    private async Task<IReadOnlyList<HrmInternshipViewModel>> MapManyAsync(
        Guid tenantId,
        IReadOnlyList<HrmInternship> items,
        CancellationToken ct)
    {
        if (items.Count == 0) return [];

        var ids = items.Select(x => x.Id).ToList();
        var certs = await _dbContext.HrmInternshipCertificates
            .AsNoTracking()
            .Where(c => c.TenantId == tenantId && ids.Contains(c.InternshipId))
            .Select(c => new { c.InternshipId, c.CertificateNumber })
            .ToDictionaryAsync(c => c.InternshipId, c => c.CertificateNumber, ct);

        var userIds = items.Where(x => x.UserId.HasValue).Select(x => x.UserId!.Value).Distinct().ToList();
        var userExpiries = userIds.Count == 0
            ? new Dictionary<Guid, DateTimeOffset?>()
            : await _dbContext.Users
                .AsNoTracking()
                .Where(u => userIds.Contains(u.Id))
                .Select(u => new { u.Id, u.AccessExpiresAt })
                .ToDictionaryAsync(u => u.Id, u => u.AccessExpiresAt, ct);

        return items.Select(x => new HrmInternshipViewModel(
            x.Id,
            x.CompanyId,
            x.InternCode,
            x.FullNameTh,
            x.FullNameEn,
            x.Email,
            x.Phone,
            x.University,
            x.Faculty,
            x.StudentCode,
            x.InternshipType,
            x.DepartmentName,
            x.PositionTitle,
            x.ProjectTitle,
            x.StartDate,
            x.EndDate,
            x.TotalCalendarDays(),
            x.DailyAllowance,
            x.UserId,
            x.UserId.HasValue && userExpiries.TryGetValue(x.UserId.Value, out var exp) ? exp : null,
            x.MentorEmployeeId,
            x.MentorName,
            x.TeamLeadEmployeeId,
            x.TeamLeadName,
            x.HrOwnerEmployeeId,
            x.HrOwnerName,
            x.Status,
            x.EvalScore1,
            x.EvalScore2,
            x.EvalScore3,
            x.EvalWeightedTotal,
            x.EvalComment,
            x.EvalSubmittedBy,
            x.EvalSubmittedAt,
            x.HrReviewedBy,
            x.HrReviewedAt,
            x.HrReviewNote,
            x.OverrideReason,
            certs.ContainsKey(x.Id),
            certs.TryGetValue(x.Id, out var cno) ? cno : null)).ToList();
    }

    private static decimal ComputeWeightedScore(int s1, int s2, int s3, HrmInternshipConfig cfg)
    {
        return (s1 * cfg.Criterion1Weight + s2 * cfg.Criterion2Weight + s3 * cfg.Criterion3Weight) / 100m;
    }

    private static HrmInternshipConfigViewModel ToConfigVm(HrmInternshipConfig c) => new(
        c.Criterion1Label,
        c.Criterion1Weight,
        c.Criterion2Label,
        c.Criterion2Weight,
        c.Criterion3Label,
        c.Criterion3Weight,
        c.PassScoreThreshold,
        c.CertificatePrefix,
        c.DefaultSignerName,
        c.DefaultSignerTitle,
        c.CompanyDisplayName);

    private static HrmInternshipCertificateViewModel ToCertVm(HrmInternshipCertificate c) => new(
        c.Id,
        c.InternshipId,
        c.CertificateNumber,
        c.VerificationCode,
        c.CompanyDisplayName,
        c.InternFullNameTh,
        c.InternFullNameEn,
        c.University,
        c.Faculty,
        c.StudentCode,
        c.InternshipType,
        c.DepartmentName,
        c.PositionTitle,
        c.ProjectTitle,
        c.StartDate,
        c.EndDate,
        c.TotalDays,
        c.FinalScore,
        c.SignerName,
        c.SignerTitle,
        c.IssuedAt,
        c.PrintCount);
}
