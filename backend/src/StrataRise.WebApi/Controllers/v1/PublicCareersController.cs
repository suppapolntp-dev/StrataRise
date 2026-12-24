using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using StrataRise.Application.Common.Interfaces;
using StrataRise.Application.Features.Attachments;
using StrataRise.Domain.Entities.Hrm;
using StrataRise.Domain.Entities.Tenancy;
using StrataRise.Infrastructure.Persistence;

namespace StrataRise.WebApi.Controllers.v1;

public sealed record PublicJobOpeningViewModel(
    Guid Id,
    string OpeningCode,
    string Title,
    string DepartmentName,
    int Headcount);

public sealed record PublicCareersBoardViewModel(
    string TenantSlug,
    string TenantName,
    IReadOnlyList<PublicJobOpeningViewModel> Openings);

public sealed record PublicApplyResponse(
    Guid CandidateId,
    string FullName,
    string OpeningTitle,
    string Message);

[ApiController]
[Route("api/v1/public/careers")]
[AllowAnonymous]
public sealed class PublicCareersController : ControllerBase
{
    private static readonly HashSet<string> AllowedResumeExtensions = new(StringComparer.OrdinalIgnoreCase)
    {
        ".pdf", ".docx"
    };
    private const long MaxResumeBytes = 5 * 1024 * 1024; // 5 MB

    private readonly AppDbContext _db;
    private readonly ITenantContext _tenantContext;
    private readonly AttachmentService _attachments;

    public PublicCareersController(
        AppDbContext db,
        ITenantContext tenantContext,
        AttachmentService attachments)
    {
        _db = db;
        _tenantContext = tenantContext;
        _attachments = attachments;
    }

    [HttpGet("{tenantSlug}")]
    public async Task<ActionResult<PublicCareersBoardViewModel>> GetOpenings(
        string tenantSlug,
        CancellationToken ct)
    {
        var slug = tenantSlug.Trim().ToLowerInvariant();
        var tenant = await _db.Tenants.AsNoTracking()
            .FirstOrDefaultAsync(t => t.Slug == slug && t.Status == TenantStatus.Active, ct);
        if (tenant is null)
        {
            return NotFound(new ProblemDetails { Title = "Company careers page not found." });
        }

        _tenantContext.SetTenant(tenant.Id);

        var openings = await _db.HrmJobOpenings.AsNoTracking()
            .Where(o => o.Status == "OPEN")
            .OrderBy(o => o.DepartmentName)
            .ThenBy(o => o.Title)
            .Select(o => new PublicJobOpeningViewModel(o.Id, o.OpeningCode, o.Title, o.DepartmentName, o.Headcount))
            .ToListAsync(ct);

        return Ok(new PublicCareersBoardViewModel(tenant.Slug, tenant.Name, openings));
    }

    [HttpPost("{tenantSlug}/apply")]
    [Consumes("multipart/form-data")]
    [RequestSizeLimit(6_000_000)]
    public async Task<ActionResult<PublicApplyResponse>> Apply(
        string tenantSlug,
        [FromForm] Guid jobOpeningId,
        [FromForm] string fullName,
        [FromForm] string email,
        [FromForm] string? phone,
        [FromForm] string? notes,
        [FromForm] IFormFile? resume,
        CancellationToken ct)
    {
        var slug = tenantSlug.Trim().ToLowerInvariant();
        var tenant = await _db.Tenants.AsNoTracking()
            .FirstOrDefaultAsync(t => t.Slug == slug && t.Status == TenantStatus.Active, ct);
        if (tenant is null)
        {
            return NotFound(new ProblemDetails { Title = "Company careers page not found." });
        }

        if (string.IsNullOrWhiteSpace(fullName) || string.IsNullOrWhiteSpace(email))
        {
            return BadRequest(new ProblemDetails
            {
                Title = "Missing required fields",
                Detail = "Full name and email are required."
            });
        }

        if (resume is not null && resume.Length > 0)
        {
            if (resume.Length > MaxResumeBytes)
            {
                return BadRequest(new ProblemDetails
                {
                    Title = "Resume too large",
                    Detail = "Maximum allowed resume size is 5 MB."
                });
            }

            var ext = Path.GetExtension(Path.GetFileName(resume.FileName));
            if (string.IsNullOrWhiteSpace(ext) || !AllowedResumeExtensions.Contains(ext))
            {
                return BadRequest(new ProblemDetails
                {
                    Title = "Invalid resume format",
                    Detail = "Only PDF and DOCX files are accepted."
                });
            }
        }

        _tenantContext.SetTenant(tenant.Id);

        var opening = await _db.HrmJobOpenings.AsNoTracking()
            .FirstOrDefaultAsync(o => o.Id == jobOpeningId && o.Status == "OPEN", ct);
        if (opening is null)
        {
            return NotFound(new ProblemDetails { Title = "Job opening is closed or not found." });
        }

        var candidate = HrmCandidate.Create(
            tenant.Id,
            opening.Id,
            fullName,
            email,
            HrmCandidateStages.Applied,
            score: 0,
            notes: notes ?? string.Empty,
            phone: phone ?? string.Empty);

        _db.HrmCandidates.Add(candidate);
        await _db.SaveChangesAsync(ct);

        if (resume is not null && resume.Length > 0)
        {
            await using var stream = resume.OpenReadStream();
            var uploaded = await _attachments.UploadAsync(
                new UploadAttachmentCommand(
                    EntityType: "HRM_CANDIDATE",
                    EntityId: candidate.Id,
                    DocKind: "RESUME",
                    PurposeNote: $"Public careers application for {opening.OpeningCode}",
                    FileName: resume.FileName,
                    MimeType: resume.ContentType,
                    SizeBytes: resume.Length,
                    Content: stream,
                    UploadedByName: fullName.Trim()),
                ct);

            candidate.AttachResume(uploaded.Id, uploaded.FileName);
            await _db.SaveChangesAsync(ct);
        }

        return Ok(new PublicApplyResponse(
            candidate.Id,
            candidate.FullName,
            opening.Title,
            "Application received successfully."));
    }
}
