using Microsoft.EntityFrameworkCore;
using StrataRise.Application.Common.Interfaces;
using StrataRise.Application.Features.DocumentSequences;
using StrataRise.Domain.Common;
using StrataRise.Domain.Entities.Platform;

namespace StrataRise.Infrastructure.Persistence.Repositories;

public sealed class DocumentSequenceRepository : IDocumentSequenceRepository
{
    private readonly AppDbContext _dbContext;
    private readonly ITenantContext _tenantContext;

    public DocumentSequenceRepository(AppDbContext dbContext, ITenantContext tenantContext)
    {
        _dbContext = dbContext;
        _tenantContext = tenantContext;
    }

    public async Task<IReadOnlyList<DocumentSequenceViewModel>> GetSequencesAsync(
        Guid? companyId = null,
        CancellationToken cancellationToken = default)
    {
        var tenantId = RequireTenantId();

        var query = _dbContext.DocumentSequences
            .AsNoTracking()
            .Where(s => s.TenantId == tenantId);

        if (companyId.HasValue)
        {
            query = query.Where(s => s.CompanyId == companyId.Value);
        }

        return await query
            .OrderBy(s => s.DocType)
            .Select(s => new DocumentSequenceViewModel(
                s.Id,
                s.CompanyId,
                s.DocType,
                s.Prefix,
                s.DateFormat,
                s.LastNumber,
                s.Version))
            .ToListAsync(cancellationToken);
    }

    public async Task<DocumentSequenceViewModel> CreateSequenceAsync(
        CreateDocumentSequenceRequestViewModel request,
        CancellationToken cancellationToken = default)
    {
        var tenantId = RequireTenantId();

        var companyExists = await _dbContext.Companies
            .AsNoTracking()
            .AnyAsync(c => c.Id == request.CompanyId && c.TenantId == tenantId, cancellationToken);

        if (!companyExists)
        {
            throw new KeyNotFoundException("Company not found in the active tenant.");
        }

        var normalizedDocType = request.DocType.Trim().ToUpperInvariant();
        var exists = await _dbContext.DocumentSequences
            .AsNoTracking()
            .AnyAsync(s => s.TenantId == tenantId
                && s.CompanyId == request.CompanyId
                && s.DocType == normalizedDocType,
                cancellationToken);

        if (exists)
        {
            throw new DomainException($"Document sequence '{normalizedDocType}' already exists for this company.");
        }

        var seq = DocumentSequence.Create(tenantId, request.CompanyId, normalizedDocType, request.Prefix, request.DateFormat);
        _dbContext.DocumentSequences.Add(seq);
        await _dbContext.SaveChangesAsync(cancellationToken);

        return new DocumentSequenceViewModel(
            seq.Id,
            seq.CompanyId,
            seq.DocType,
            seq.Prefix,
            seq.DateFormat,
            seq.LastNumber,
            seq.Version);
    }

    public async Task<DocumentSequenceViewModel> UpdateSequenceAsync(
        Guid sequenceId,
        UpdateDocumentSequenceRequestViewModel request,
        CancellationToken cancellationToken = default)
    {
        var tenantId = RequireTenantId();

        var seq = await _dbContext.DocumentSequences
            .FirstOrDefaultAsync(s => s.Id == sequenceId && s.TenantId == tenantId, cancellationToken);

        if (seq is null)
        {
            throw new KeyNotFoundException("Document sequence not found.");
        }

        seq.UpdateFormat(request.Prefix, request.DateFormat);
        await _dbContext.SaveChangesAsync(cancellationToken);

        return new DocumentSequenceViewModel(
            seq.Id,
            seq.CompanyId,
            seq.DocType,
            seq.Prefix,
            seq.DateFormat,
            seq.LastNumber,
            seq.Version);
    }

    public async Task<IssuedDocumentNumberViewModel> IssueNextNumberAsync(
        Guid companyId,
        string docType,
        CancellationToken cancellationToken = default)
    {
        var tenantId = RequireTenantId();
        var normalizedDocType = docType.Trim().ToUpperInvariant();

        var seq = await _dbContext.DocumentSequences
            .FirstOrDefaultAsync(s => s.TenantId == tenantId
                && s.CompanyId == companyId
                && s.DocType == normalizedDocType,
                cancellationToken);

        if (seq is null)
        {
            throw new KeyNotFoundException($"Document sequence '{normalizedDocType}' not found for company.");
        }

        var number = seq.NextNumber();
        await _dbContext.SaveChangesAsync(cancellationToken);

        var now = DateTimeOffset.UtcNow;
        var formatted = seq.FormatNumber(number, now);

        return new IssuedDocumentNumberViewModel(seq.DocType, number, formatted, now);
    }

    private Guid RequireTenantId()
    {
        return _tenantContext.CurrentTenantId
            ?? throw new DomainException("Active tenant context is required.");
    }
}
