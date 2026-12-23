using Microsoft.AspNetCore.Mvc;
using StrataRise.Application.Features.DocumentSequences;
using StrataRise.WebApi.Security;

namespace StrataRise.WebApi.Controllers.v1;

[ApiController]
[Route("api/v1/document-sequences")]
[RequireModule("it-admin")]
[AllowPlatformAdminTenantScope]
public sealed class DocumentSequenceController : ControllerBase
{
    private readonly DocumentSequenceService _sequenceService;

    public DocumentSequenceController(DocumentSequenceService sequenceService)
    {
        _sequenceService = sequenceService;
    }

    [HttpGet]
    [RequirePermission("it.config.manage")]
    public async Task<ActionResult<IReadOnlyList<DocumentSequenceViewModel>>> GetSequences(
        [FromQuery] Guid? companyId,
        CancellationToken cancellationToken)
    {
        var sequences = await _sequenceService.GetSequencesAsync(companyId, cancellationToken);
        return Ok(sequences);
    }

    [HttpPost]
    [RequirePermission("it.config.manage")]
    public async Task<ActionResult<DocumentSequenceViewModel>> CreateSequence(
        [FromBody] CreateDocumentSequenceRequestViewModel request,
        CancellationToken cancellationToken)
    {
        var created = await _sequenceService.CreateSequenceAsync(request, cancellationToken);
        return Ok(created);
    }

    [HttpPut("{sequenceId:guid}")]
    [RequirePermission("it.config.manage")]
    public async Task<ActionResult<DocumentSequenceViewModel>> UpdateSequence(
        Guid sequenceId,
        [FromBody] UpdateDocumentSequenceRequestViewModel request,
        CancellationToken cancellationToken)
    {
        var updated = await _sequenceService.UpdateSequenceAsync(sequenceId, request, cancellationToken);
        return Ok(updated);
    }

    [HttpPost("{docType}/next")]
    [RequirePermission("it.config.manage")]
    public async Task<ActionResult<IssuedDocumentNumberViewModel>> IssueNextNumber(
        string docType,
        [FromQuery] Guid companyId,
        CancellationToken cancellationToken)
    {
        var issued = await _sequenceService.IssueNextNumberAsync(companyId, docType, cancellationToken);
        return Ok(issued);
    }
}
