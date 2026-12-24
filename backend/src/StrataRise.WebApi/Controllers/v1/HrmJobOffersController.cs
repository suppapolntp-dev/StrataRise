using System.Security.Cryptography;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using StrataRise.Application.Common.Interfaces;
using StrataRise.Domain.Common;
using StrataRise.Domain.Entities.Hrm;
using StrataRise.Infrastructure.Persistence;
using StrataRise.WebApi.Security;

namespace StrataRise.WebApi.Controllers.v1;

public sealed record HrmJobOfferViewModel(
    Guid Id,
    Guid CandidateId,
    string CandidateName,
    Guid JobOpeningId,
    string JobTitle,
    decimal OfferedSalary,
    DateOnly StartDate,
    DateTimeOffset ExpiresAt,
    string TermsNote,
    string Status,
    string? SignedByName,
    DateTimeOffset? SignedAt,
    string? SignedIp);

public sealed record CreateHrmJobOfferRequest(
    Guid CandidateId,
    decimal OfferedSalary,
    DateOnly StartDate,
    int ExpiresInDays = 7,
    string TermsNote = "");

public sealed record CreateHrmJobOfferResponse(
    HrmJobOfferViewModel Offer,
    string PublicToken,
    string PublicOfferPath);

[ApiController]
[Route("api/v1/hrm/offers")]
[Authorize]
[AllowPlatformAdminTenantScope]
public sealed class HrmJobOffersController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly ITenantContext _tenantContext;

    public HrmJobOffersController(AppDbContext db, ITenantContext tenantContext)
    {
        _db = db;
        _tenantContext = tenantContext;
    }

    [HttpGet]
    [RequirePermission("hrm.employees.manage")]
    public async Task<IReadOnlyList<HrmJobOfferViewModel>> List(CancellationToken ct)
    {
        var offers = await _db.HrmJobOffers.AsNoTracking()
            .OrderByDescending(o => o.CreatedAt)
            .ToListAsync(ct);
        var candidates = await _db.HrmCandidates.AsNoTracking().ToDictionaryAsync(c => c.Id, ct);
        var openings = await _db.HrmJobOpenings.AsNoTracking().ToDictionaryAsync(o => o.Id, ct);

        return offers.Select(o => new HrmJobOfferViewModel(
            o.Id,
            o.CandidateId,
            candidates.GetValueOrDefault(o.CandidateId)?.FullName ?? "-",
            o.JobOpeningId,
            openings.GetValueOrDefault(o.JobOpeningId)?.Title ?? "-",
            o.OfferedSalary,
            o.StartDate,
            o.ExpiresAt,
            o.TermsNote,
            o.Status,
            o.SignedByName,
            o.SignedAt,
            o.SignedIp)).ToList();
    }

    [HttpPost]
    [RequirePermission("hrm.employees.manage")]
    public async Task<ActionResult<CreateHrmJobOfferResponse>> Create(
        [FromBody] CreateHrmJobOfferRequest request,
        CancellationToken ct)
    {
        var tenantId = _tenantContext.CurrentTenantId ?? throw new DomainException("Tenant context is required.");
        var candidate = await _db.HrmCandidates.FirstOrDefaultAsync(c => c.Id == request.CandidateId, ct);
        if (candidate is null)
        {
            return NotFound(new ProblemDetails { Title = "Candidate not found." });
        }

        var opening = await _db.HrmJobOpenings.AsNoTracking()
            .FirstOrDefaultAsync(o => o.Id == candidate.JobOpeningId, ct);

        var rawBytes = RandomNumberGenerator.GetBytes(24);
        var rawToken = Convert.ToBase64String(rawBytes)
            .Replace("+", "-")
            .Replace("/", "_")
            .TrimEnd('=');
        var tokenHash = PublicOffersController.HashToken(rawToken);
        var expiresAt = DateTimeOffset.UtcNow.AddDays(Math.Clamp(request.ExpiresInDays, 1, 90));

        var offer = HrmJobOffer.Create(
            tenantId,
            candidate.Id,
            candidate.JobOpeningId,
            tokenHash,
            request.OfferedSalary,
            request.StartDate,
            expiresAt,
            request.TermsNote);

        _db.HrmJobOffers.Add(offer);
        candidate.UpdateStage(HrmCandidateStages.Offer, score: null, notes: null);
        await _db.SaveChangesAsync(ct);

        var vm = new HrmJobOfferViewModel(
            offer.Id,
            offer.CandidateId,
            candidate.FullName,
            offer.JobOpeningId,
            opening?.Title ?? "-",
            offer.OfferedSalary,
            offer.StartDate,
            offer.ExpiresAt,
            offer.TermsNote,
            offer.Status,
            offer.SignedByName,
            offer.SignedAt,
            offer.SignedIp);

        return Ok(new CreateHrmJobOfferResponse(vm, rawToken, $"/public/offers/{rawToken}"));
    }
}
