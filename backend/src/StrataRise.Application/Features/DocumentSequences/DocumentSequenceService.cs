using StrataRise.Application.Common.Interfaces;
using StrataRise.Domain.Common;

namespace StrataRise.Application.Features.DocumentSequences;

public sealed class DocumentSequenceService
{
    private readonly IDocumentSequenceRepository _repository;

    public DocumentSequenceService(IDocumentSequenceRepository repository)
    {
        _repository = repository;
    }

    public Task<IReadOnlyList<DocumentSequenceViewModel>> GetSequencesAsync(
        Guid? companyId = null,
        CancellationToken cancellationToken = default)
    {
        return _repository.GetSequencesAsync(companyId, cancellationToken);
    }

    public Task<DocumentSequenceViewModel> CreateSequenceAsync(
        CreateDocumentSequenceRequestViewModel request,
        CancellationToken cancellationToken = default)
    {
        return _repository.CreateSequenceAsync(request, cancellationToken);
    }

    public Task<DocumentSequenceViewModel> UpdateSequenceAsync(
        Guid sequenceId,
        UpdateDocumentSequenceRequestViewModel request,
        CancellationToken cancellationToken = default)
    {
        return _repository.UpdateSequenceAsync(sequenceId, request, cancellationToken);
    }

    public Task<IssuedDocumentNumberViewModel> IssueNextNumberAsync(
        Guid companyId,
        string docType,
        CancellationToken cancellationToken = default)
    {
        if (companyId == Guid.Empty)
        {
            throw new DomainException("CompanyId is required.");
        }

        if (string.IsNullOrWhiteSpace(docType))
        {
            throw new DomainException("DocType is required.");
        }

        return _repository.IssueNextNumberAsync(companyId, docType, cancellationToken);
    }
}
