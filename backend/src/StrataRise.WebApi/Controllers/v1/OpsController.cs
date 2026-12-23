using Microsoft.AspNetCore.Mvc;
using StrataRise.Application.Features.Ops;
using StrataRise.WebApi.Security;

namespace StrataRise.WebApi.Controllers.v1;

[ApiController]
[Route("api/v1/ops")]
[AllowPlatformAdminTenantScope]
public sealed class OpsController : ControllerBase
{
    private readonly OpsService _ops;
    public OpsController(OpsService ops) => _ops = ops;

    [HttpGet("tickets")][RequirePermission("service.manage")]
    public Task<IReadOnlyList<OpsSupportTicketViewModel>> GetTickets([FromQuery] string? kind, CancellationToken ct) => _ops.GetTicketsAsync(kind, ct);
    [HttpPost("tickets")][RequirePermission("service.manage")]
    public Task<OpsSupportTicketViewModel> CreateTicket([FromBody] CreateOpsSupportTicketRequest req, CancellationToken ct) => _ops.CreateTicketAsync(req, ct);
    [HttpPut("tickets/{id:guid}/status")][RequirePermission("service.manage")]
    public Task<OpsSupportTicketViewModel> UpdateTicketStatus(Guid id, [FromBody] StatusUpdateRequest req, CancellationToken ct) => _ops.UpdateTicketStatusAsync(id, req.Status, ct);

    [HttpGet("boms")][RequirePermission("production.manage")]
    public Task<IReadOnlyList<OpsBomRoutingViewModel>> GetBoms(CancellationToken ct) => _ops.GetBomsAsync(ct);
    [HttpPost("boms")][RequirePermission("production.manage")]
    public Task<OpsBomRoutingViewModel> CreateBom([FromBody] CreateOpsBomRoutingRequest req, CancellationToken ct) => _ops.CreateBomAsync(req, ct);

    [HttpGet("work-orders")][RequirePermission("production.manage")]
    public Task<IReadOnlyList<OpsWorkOrderViewModel>> GetWorkOrders([FromQuery] string? orderType, CancellationToken ct) => _ops.GetWorkOrdersAsync(orderType, ct);
    [HttpPost("work-orders")][RequirePermission("production.manage")]
    public Task<OpsWorkOrderViewModel> CreateWorkOrder([FromBody] CreateOpsWorkOrderRequest req, CancellationToken ct) => _ops.CreateWorkOrderAsync(req, ct);
    [HttpPut("work-orders/{id:guid}/progress")][RequirePermission("production.manage")]
    public Task<OpsWorkOrderViewModel> UpdateWorkOrderProgress(Guid id, [FromBody] UpdateWorkOrderProgressRequest req, CancellationToken ct) => _ops.UpdateWorkOrderProgressAsync(id, req, ct);

    [HttpGet("quality-records")][RequirePermission("quality.manage")]
    public Task<IReadOnlyList<OpsQualityRecordViewModel>> GetQuality([FromQuery] string? type, CancellationToken ct) => _ops.GetQualityRecordsAsync(type, ct);
    [HttpPost("quality-records")][RequirePermission("quality.manage")]
    public Task<OpsQualityRecordViewModel> CreateQuality([FromBody] CreateOpsQualityRecordRequest req, CancellationToken ct) => _ops.CreateQualityRecordAsync(req, ct);
    [HttpPut("quality-records/{id:guid}/status")][RequirePermission("quality.manage")]
    public Task<OpsQualityRecordViewModel> UpdateQualityStatus(Guid id, [FromBody] StatusUpdateRequest req, CancellationToken ct) => _ops.UpdateQualityStatusAsync(id, req.Status, ct);

    [HttpGet("legal-records")][RequirePermission("legal.manage")]
    public Task<IReadOnlyList<OpsLegalRecordViewModel>> GetLegal([FromQuery] string? type, CancellationToken ct) => _ops.GetLegalRecordsAsync(type, ct);
    [HttpPost("legal-records")][RequirePermission("legal.manage")]
    public Task<OpsLegalRecordViewModel> CreateLegal([FromBody] CreateOpsLegalRecordRequest req, CancellationToken ct) => _ops.CreateLegalRecordAsync(req, ct);
    [HttpPut("legal-records/{id:guid}/status")][RequirePermission("legal.manage")]
    public Task<OpsLegalRecordViewModel> UpdateLegalStatus(Guid id, [FromBody] StatusUpdateRequest req, CancellationToken ct) => _ops.UpdateLegalStatusAsync(id, req.Status, ct);

    [HttpGet("facility-records")][RequirePermission("facility.manage")]
    public Task<IReadOnlyList<OpsFacilityRecordViewModel>> GetFacility([FromQuery] string? type, CancellationToken ct) => _ops.GetFacilityRecordsAsync(type, ct);
    [HttpPost("facility-records")][RequirePermission("facility.manage")]
    public Task<OpsFacilityRecordViewModel> CreateFacility([FromBody] CreateOpsFacilityRecordRequest req, CancellationToken ct) => _ops.CreateFacilityRecordAsync(req, ct);
    [HttpPut("facility-records/{id:guid}/status")][RequirePermission("facility.manage")]
    public Task<OpsFacilityRecordViewModel> UpdateFacilityStatus(Guid id, [FromBody] StatusUpdateRequest req, CancellationToken ct) => _ops.UpdateFacilityStatusAsync(id, req.Status, ct);

    [HttpGet("marketing-items")][RequirePermission("marketing.manage")]
    public Task<IReadOnlyList<OpsMarketingItemViewModel>> GetMarketing([FromQuery] string? type, CancellationToken ct) => _ops.GetMarketingItemsAsync(type, ct);
    [HttpPost("marketing-items")][RequirePermission("marketing.manage")]
    public Task<OpsMarketingItemViewModel> CreateMarketing([FromBody] CreateOpsMarketingItemRequest req, CancellationToken ct) => _ops.CreateMarketingItemAsync(req, ct);

    [HttpGet("creative-items")][RequirePermission("creative.manage")]
    public Task<IReadOnlyList<OpsCreativeItemViewModel>> GetCreative([FromQuery] string? type, CancellationToken ct) => _ops.GetCreativeItemsAsync(type, ct);
    [HttpPost("creative-items")][RequirePermission("creative.manage")]
    public Task<OpsCreativeItemViewModel> CreateCreative([FromBody] CreateOpsCreativeItemRequest req, CancellationToken ct) => _ops.CreateCreativeItemAsync(req, ct);
    [HttpPut("creative-items/{id:guid}/stage")][RequirePermission("creative.manage")]
    public Task<OpsCreativeItemViewModel> UpdateCreativeStage(Guid id, [FromBody] StageUpdateRequest req, CancellationToken ct) => _ops.UpdateCreativeStageAsync(id, req.Stage, ct);

    [HttpGet("project-items")][RequirePermission("pmo.manage")]
    public Task<IReadOnlyList<OpsProjectItemViewModel>> GetProjects([FromQuery] string? type, CancellationToken ct) => _ops.GetProjectItemsAsync(type, ct);
    [HttpPost("project-items")][RequirePermission("pmo.manage")]
    public Task<OpsProjectItemViewModel> CreateProject([FromBody] CreateOpsProjectItemRequest req, CancellationToken ct) => _ops.CreateProjectItemAsync(req, ct);

    [HttpGet("pos-transactions")][RequirePermission("pos.manage")]
    public Task<IReadOnlyList<OpsPosTransactionViewModel>> GetPos(CancellationToken ct) => _ops.GetPosTransactionsAsync(ct);
    [HttpPost("pos-transactions")][RequirePermission("pos.manage")]
    public Task<OpsPosTransactionViewModel> CreatePos([FromBody] CreateOpsPosTransactionRequest req, CancellationToken ct) => _ops.CreatePosTransactionAsync(req, ct);

    [HttpGet("executive-summary")][RequirePermission("executive.view")]
    public Task<ExecutiveBiSummaryViewModel> GetExecutiveSummary(CancellationToken ct) => _ops.GetExecutiveBiSummaryAsync(ct);

    [HttpPut("tickets/{id:guid}")][RequirePermission("service.manage")]
    public Task<OpsSupportTicketViewModel> UpdateTicket(Guid id, [FromBody] UpdateOpsSupportTicketRequest req, CancellationToken ct) => _ops.UpdateTicketAsync(id, req, ct);
    [HttpDelete("tickets/{id:guid}")][RequirePermission("service.manage")]
    public async Task<IActionResult> DeleteTicket(Guid id, CancellationToken ct) { await _ops.DeleteTicketAsync(id, ct); return NoContent(); }

    [HttpPut("boms/{id:guid}")][RequirePermission("production.manage")]
    public Task<OpsBomRoutingViewModel> UpdateBom(Guid id, [FromBody] UpdateOpsBomRoutingRequest req, CancellationToken ct) => _ops.UpdateBomAsync(id, req, ct);
    [HttpDelete("boms/{id:guid}")][RequirePermission("production.manage")]
    public async Task<IActionResult> DeleteBom(Guid id, CancellationToken ct) { await _ops.DeleteBomAsync(id, ct); return NoContent(); }

    [HttpPut("work-orders/{id:guid}")][RequirePermission("production.manage")]
    public Task<OpsWorkOrderViewModel> UpdateWorkOrder(Guid id, [FromBody] UpdateOpsWorkOrderRequest req, CancellationToken ct) => _ops.UpdateWorkOrderAsync(id, req, ct);
    [HttpDelete("work-orders/{id:guid}")][RequirePermission("production.manage")]
    public async Task<IActionResult> DeleteWorkOrder(Guid id, CancellationToken ct) { await _ops.DeleteWorkOrderAsync(id, ct); return NoContent(); }

    [HttpPut("quality-records/{id:guid}")][RequirePermission("quality.manage")]
    public Task<OpsQualityRecordViewModel> UpdateQuality(Guid id, [FromBody] UpdateOpsQualityRecordRequest req, CancellationToken ct) => _ops.UpdateQualityRecordAsync(id, req, ct);
    [HttpDelete("quality-records/{id:guid}")][RequirePermission("quality.manage")]
    public async Task<IActionResult> DeleteQuality(Guid id, CancellationToken ct) { await _ops.DeleteQualityRecordAsync(id, ct); return NoContent(); }

    [HttpPut("legal-records/{id:guid}")][RequirePermission("legal.manage")]
    public Task<OpsLegalRecordViewModel> UpdateLegal(Guid id, [FromBody] UpdateOpsLegalRecordRequest req, CancellationToken ct) => _ops.UpdateLegalRecordAsync(id, req, ct);
    [HttpDelete("legal-records/{id:guid}")][RequirePermission("legal.manage")]
    public async Task<IActionResult> DeleteLegal(Guid id, CancellationToken ct) { await _ops.DeleteLegalRecordAsync(id, ct); return NoContent(); }

    [HttpPut("facility-records/{id:guid}")][RequirePermission("facility.manage")]
    public Task<OpsFacilityRecordViewModel> UpdateFacility(Guid id, [FromBody] UpdateOpsFacilityRecordRequest req, CancellationToken ct) => _ops.UpdateFacilityRecordAsync(id, req, ct);
    [HttpDelete("facility-records/{id:guid}")][RequirePermission("facility.manage")]
    public async Task<IActionResult> DeleteFacility(Guid id, CancellationToken ct) { await _ops.DeleteFacilityRecordAsync(id, ct); return NoContent(); }

    [HttpPut("marketing-items/{id:guid}")][RequirePermission("marketing.manage")]
    public Task<OpsMarketingItemViewModel> UpdateMarketing(Guid id, [FromBody] UpdateOpsMarketingItemRequest req, CancellationToken ct) => _ops.UpdateMarketingItemAsync(id, req, ct);
    [HttpDelete("marketing-items/{id:guid}")][RequirePermission("marketing.manage")]
    public async Task<IActionResult> DeleteMarketing(Guid id, CancellationToken ct) { await _ops.DeleteMarketingItemAsync(id, ct); return NoContent(); }

    [HttpPut("creative-items/{id:guid}")][RequirePermission("creative.manage")]
    public Task<OpsCreativeItemViewModel> UpdateCreative(Guid id, [FromBody] UpdateOpsCreativeItemRequest req, CancellationToken ct) => _ops.UpdateCreativeItemAsync(id, req, ct);
    [HttpDelete("creative-items/{id:guid}")][RequirePermission("creative.manage")]
    public async Task<IActionResult> DeleteCreative(Guid id, CancellationToken ct) { await _ops.DeleteCreativeItemAsync(id, ct); return NoContent(); }

    [HttpPut("project-items/{id:guid}")][RequirePermission("pmo.manage")]
    public Task<OpsProjectItemViewModel> UpdateProject(Guid id, [FromBody] UpdateOpsProjectItemRequest req, CancellationToken ct) => _ops.UpdateProjectItemAsync(id, req, ct);
    [HttpDelete("project-items/{id:guid}")][RequirePermission("pmo.manage")]
    public async Task<IActionResult> DeleteProject(Guid id, CancellationToken ct) { await _ops.DeleteProjectItemAsync(id, ct); return NoContent(); }

    [HttpDelete("pos-transactions/{id:guid}")][RequirePermission("pos.manage")]
    public async Task<IActionResult> DeletePos(Guid id, CancellationToken ct) { await _ops.DeletePosTransactionAsync(id, ct); return NoContent(); }
}
