using System.Security.Cryptography;
using System.Text;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using StrataRise.Application.Common.Interfaces;
using StrataRise.Domain.Common;
using StrataRise.Domain.Entities.Hrm;
using StrataRise.Domain.Entities.Platform;
using StrataRise.Infrastructure.Persistence;

namespace StrataRise.WebApi.Controllers.v1;

public sealed record PublicJobOfferViewModel(
    Guid Id,
    string CompanyName,
    string CandidateName,
    string JobTitle,
    string DepartmentName,
    decimal OfferedSalary,
    DateOnly StartDate,
    DateTimeOffset ExpiresAt,
    string TermsNote,
    string Status,
    string? SignedByName,
    DateTimeOffset? SignedAt);

public sealed record RespondJobOfferRequest(
    bool Accept,
    string SignedByName,
    string? SignatureDataUrl,
    string? Note);

[ApiController]
[Route("api/v1/public/offers")]
[AllowAnonymous]
public sealed class PublicOffersController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly ITenantContext _tenantContext;

    public PublicOffersController(AppDbContext db, ITenantContext tenantContext)
    {
        _db = db;
        _tenantContext = tenantContext;
    }

    [HttpGet("{token}")]
    public async Task<ActionResult<PublicJobOfferViewModel>> GetByToken(string token, CancellationToken ct)
    {
        var hash = HashToken(token);
        var (offer, tenantName) = await FindOfferAcrossTenantsAsync(hash, ct);
        if (offer is null)
        {
            return NotFound(new ProblemDetails { Title = "Offer link is invalid or not found." });
        }

        _tenantContext.SetTenant(offer.TenantId);
        var candidate = await _db.HrmCandidates.AsNoTracking().FirstOrDefaultAsync(c => c.Id == offer.CandidateId, ct);
        var opening = await _db.HrmJobOpenings.AsNoTracking().FirstOrDefaultAsync(o => o.Id == offer.JobOpeningId, ct);

        var status = offer.Status == HrmJobOfferStatuses.Sent && DateTimeOffset.UtcNow > offer.ExpiresAt
            ? HrmJobOfferStatuses.Expired
            : offer.Status;

        return Ok(new PublicJobOfferViewModel(
            offer.Id,
            tenantName,
            candidate?.FullName ?? "Candidate",
            opening?.Title ?? "Position",
            opening?.DepartmentName ?? "-",
            offer.OfferedSalary,
            offer.StartDate,
            offer.ExpiresAt,
            offer.TermsNote,
            status,
            offer.SignedByName,
            offer.SignedAt));
    }

    [HttpPost("{token}/respond")]
    public async Task<ActionResult<PublicJobOfferViewModel>> Respond(
        string token,
        [FromBody] RespondJobOfferRequest request,
        CancellationToken ct)
    {
        var hash = HashToken(token);
        var (offer, tenantName) = await FindOfferAcrossTenantsAsync(hash, ct);
        if (offer is null)
        {
            return NotFound(new ProblemDetails { Title = "Offer link is invalid or not found." });
        }

        _tenantContext.SetTenant(offer.TenantId);
        var trackedOffer = await _db.HrmJobOffers.FirstOrDefaultAsync(o => o.Id == offer.Id, ct);
        if (trackedOffer is null) return NotFound();

        var ip = ResolveClientIp();
        try
        {
            trackedOffer.Respond(request.Accept, request.SignedByName, request.SignatureDataUrl, ip, request.Note);
        }
        catch (DomainException ex)
        {
            return BadRequest(new ProblemDetails { Title = "Cannot respond to offer", Detail = ex.Message });
        }

        var candidate = await _db.HrmCandidates.FirstOrDefaultAsync(c => c.Id == trackedOffer.CandidateId, ct);
        if (candidate is not null)
        {
            candidate.UpdateStage(
                request.Accept ? HrmCandidateStages.Hired : HrmCandidateStages.Rejected,
                score: null,
                notes: $"{candidate.Notes}\n[Offer {(request.Accept ? "ACCEPTED" : "DECLINED")} at {trackedOffer.SignedAt:u} from {ip}]".Trim());
        }

        _db.AuditLogs.Add(AuditLog.Create(
            tenantId: trackedOffer.TenantId,
            actorUserId: null,
            correlationId: HttpContext.TraceIdentifier,
            moduleKey: "hrm",
            entityName: nameof(HrmJobOffer),
            entityId: trackedOffer.Id,
            action: request.Accept ? "OFFER_ACCEPTED" : "OFFER_DECLINED",
            oldValuesJson: null,
            newValuesJson: $"{{\"signedBy\":\"{request.SignedByName}\",\"status\":\"{trackedOffer.Status}\"}}",
            ipAddress: ip));

        await _db.SaveChangesAsync(ct);

        var opening = await _db.HrmJobOpenings.AsNoTracking().FirstOrDefaultAsync(o => o.Id == trackedOffer.JobOpeningId, ct);
        return Ok(new PublicJobOfferViewModel(
            trackedOffer.Id,
            tenantName,
            candidate?.FullName ?? "Candidate",
            opening?.Title ?? "Position",
            opening?.DepartmentName ?? "-",
            trackedOffer.OfferedSalary,
            trackedOffer.StartDate,
            trackedOffer.ExpiresAt,
            trackedOffer.TermsNote,
            trackedOffer.Status,
            trackedOffer.SignedByName,
            trackedOffer.SignedAt));
    }

    private async Task<(HrmJobOffer? Offer, string TenantName)> FindOfferAcrossTenantsAsync(string tokenHash, CancellationToken ct)
    {
        var tenants = await _db.Tenants.AsNoTracking().ToListAsync(ct);
        foreach (var t in tenants)
        {
            _tenantContext.SetTenant(t.Id);
            var offer = await _db.HrmJobOffers.AsNoTracking()
                .FirstOrDefaultAsync(o => o.TokenHash == tokenHash, ct);
            if (offer is not null)
            {
                return (offer, t.Name);
            }
        }

        return (null, string.Empty);
    }

    private string ResolveClientIp()
    {
        if (Request.Headers.TryGetValue("X-Forwarded-For", out var forwarded))
        {
            var first = forwarded.ToString().Split(',').FirstOrDefault()?.Trim();
            if (!string.IsNullOrWhiteSpace(first)) return first;
        }

        return HttpContext.Connection.RemoteIpAddress?.ToString() ?? "unknown";
    }

    public static string HashToken(string rawToken)
    {
        var bytes = SHA256.HashData(Encoding.UTF8.GetBytes(rawToken.Trim()));
        return Convert.ToHexString(bytes).ToLowerInvariant();
    }
}
