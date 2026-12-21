using StrataRise.Application.Features.DocumentSequences;

namespace StrataRise.Application.Common.Interfaces;

public interface IDocumentSequenceRepository
{
    Task<IReadOnlyList<DocumentSequenceViewModel>> GetSequencesAsync(
        Guid? companyId = null,
        CancellationToken cancellationToken = default);

    Task<DocumentSequenceViewModel> CreateSequenceAsync(
        CreateDocumentSequenceRequestViewModel request,
        CancellationToken cancellationToken = default);

    Task<DocumentSequenceViewModel> UpdateSequenceAsync(
        Guid sequenceId,
        UpdateDocumentSequenceRequestViewModel request,
        CancellationToken cancellationToken = default);

    Task<IssuedDocumentNumberViewModel> IssueNextNumberAsync(
        Guid companyId,
        string docType,
        CancellationToken cancellationToken = default);
}
