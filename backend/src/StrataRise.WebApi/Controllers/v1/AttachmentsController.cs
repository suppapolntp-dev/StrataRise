using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using StrataRise.Application.Features.Attachments;

namespace StrataRise.WebApi.Controllers.v1;

[ApiController]
[Route("api/v1/attachments")]
[Authorize]
public sealed class AttachmentsController : ControllerBase
{
    private readonly AttachmentService _service;

    public AttachmentsController(AttachmentService service)
    {
        _service = service;
    }

    [HttpGet]
    public Task<IReadOnlyList<DocumentAttachmentViewModel>> List(
        [FromQuery] string? entityType,
        [FromQuery] Guid? entityId,
        [FromQuery] string? docKind,
        CancellationToken ct)
        => _service.ListAsync(entityType, entityId, docKind, ct);

    [HttpPost]
    [Consumes("multipart/form-data")]
    [RequestSizeLimit(12_000_000)]
    public async Task<ActionResult<DocumentAttachmentViewModel>> Upload(
        [FromForm] string entityType,
        [FromForm] Guid entityId,
        [FromForm] string docKind,
        [FromForm] string purposeNote,
        [FromForm] IFormFile file,
        CancellationToken ct)
    {
        if (file is null || file.Length == 0)
        {
            return BadRequest(new ProblemDetails
            {
                Title = "File is required",
                Detail = "Please select a non-empty file to upload."
            });
        }

        await using var stream = file.OpenReadStream();
        var command = new UploadAttachmentCommand(
            EntityType: entityType,
            EntityId: entityId,
            DocKind: docKind,
            PurposeNote: purposeNote,
            FileName: file.FileName,
            MimeType: file.ContentType,
            SizeBytes: file.Length,
            Content: stream,
            UploadedByName: User.Identity?.Name ?? User.FindFirst("email")?.Value ?? "User");

        try
        {
            var created = await _service.UploadAsync(command, ct);
            return CreatedAtAction(nameof(Download), new { id = created.Id }, created);
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new ProblemDetails
            {
                Title = "Invalid attachment",
                Detail = ex.Message
            });
        }
    }

    [HttpGet("{id:guid}/download")]
    public async Task<IActionResult> Download(Guid id, CancellationToken ct)
    {
        var result = await _service.DownloadAsync(id, ct);
        if (result is null)
        {
            return NotFound();
        }

        return File(result.Content, result.Metadata.MimeType, result.Metadata.FileName);
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id, CancellationToken ct)
    {
        var deleted = await _service.DeleteAsync(id, ct);
        return deleted ? NoContent() : NotFound();
    }
}
