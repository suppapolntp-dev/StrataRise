namespace StrataRise.Application.Features.Ops;

public sealed class OpsService
{
    private readonly IOpsRepository _repo;
    public OpsService(IOpsRepository repo) => _repo = repo;

    public static decimal CalculateCashRunwayMonths(decimal cashBalance, decimal monthlyBurn)
        => monthlyBurn <= 0m ? 0m : Math.Round(Math.Max(0m, cashBalance) / monthlyBurn, 1);

    public static decimal CalculatePayrollToRevenuePercent(decimal payroll, decimal revenue)
        => revenue <= 0m ? 0m : Math.Round((Math.Max(0m, payroll) / revenue) * 100m, 1);

    public static decimal CalculateMarketingRoiPercent(decimal revenue, decimal budget)
        => budget <= 0m ? 0m : Math.Round(((revenue - budget) / budget) * 100m, 1);

    public Task<IReadOnlyList<OpsSupportTicketViewModel>> GetTicketsAsync(string? kind, CancellationToken ct) => _repo.GetTicketsAsync(kind, ct);
    public Task<OpsSupportTicketViewModel> CreateTicketAsync(CreateOpsSupportTicketRequest req, CancellationToken ct) => _repo.CreateTicketAsync(req, ct);
    public Task<OpsSupportTicketViewModel> UpdateTicketStatusAsync(Guid id, string status, CancellationToken ct) => _repo.UpdateTicketStatusAsync(id, status, ct);

    public Task<IReadOnlyList<OpsBomRoutingViewModel>> GetBomsAsync(CancellationToken ct) => _repo.GetBomsAsync(ct);
    public Task<OpsBomRoutingViewModel> CreateBomAsync(CreateOpsBomRoutingRequest req, CancellationToken ct) => _repo.CreateBomAsync(req, ct);

    public Task<IReadOnlyList<OpsWorkOrderViewModel>> GetWorkOrdersAsync(string? t, CancellationToken ct) => _repo.GetWorkOrdersAsync(t, ct);
    public Task<OpsWorkOrderViewModel> CreateWorkOrderAsync(CreateOpsWorkOrderRequest req, CancellationToken ct) => _repo.CreateWorkOrderAsync(req, ct);
    public Task<OpsWorkOrderViewModel> UpdateWorkOrderProgressAsync(Guid id, UpdateWorkOrderProgressRequest req, CancellationToken ct) => _repo.UpdateWorkOrderProgressAsync(id, req, ct);

    public Task<IReadOnlyList<OpsQualityRecordViewModel>> GetQualityRecordsAsync(string? t, CancellationToken ct) => _repo.GetQualityRecordsAsync(t, ct);
    public Task<OpsQualityRecordViewModel> CreateQualityRecordAsync(CreateOpsQualityRecordRequest req, CancellationToken ct) => _repo.CreateQualityRecordAsync(req, ct);
    public Task<OpsQualityRecordViewModel> UpdateQualityStatusAsync(Guid id, string status, CancellationToken ct) => _repo.UpdateQualityStatusAsync(id, status, ct);

    public Task<IReadOnlyList<OpsLegalRecordViewModel>> GetLegalRecordsAsync(string? t, CancellationToken ct) => _repo.GetLegalRecordsAsync(t, ct);
    public Task<OpsLegalRecordViewModel> CreateLegalRecordAsync(CreateOpsLegalRecordRequest req, CancellationToken ct) => _repo.CreateLegalRecordAsync(req, ct);
    public Task<OpsLegalRecordViewModel> UpdateLegalStatusAsync(Guid id, string status, CancellationToken ct) => _repo.UpdateLegalStatusAsync(id, status, ct);

    public Task<IReadOnlyList<OpsFacilityRecordViewModel>> GetFacilityRecordsAsync(string? t, CancellationToken ct) => _repo.GetFacilityRecordsAsync(t, ct);
    public Task<OpsFacilityRecordViewModel> CreateFacilityRecordAsync(CreateOpsFacilityRecordRequest req, CancellationToken ct) => _repo.CreateFacilityRecordAsync(req, ct);
    public Task<OpsFacilityRecordViewModel> UpdateFacilityStatusAsync(Guid id, string status, CancellationToken ct) => _repo.UpdateFacilityStatusAsync(id, status, ct);

    public Task<IReadOnlyList<OpsMarketingItemViewModel>> GetMarketingItemsAsync(string? t, CancellationToken ct) => _repo.GetMarketingItemsAsync(t, ct);
    public Task<OpsMarketingItemViewModel> CreateMarketingItemAsync(CreateOpsMarketingItemRequest req, CancellationToken ct) => _repo.CreateMarketingItemAsync(req, ct);

    public Task<IReadOnlyList<OpsCreativeItemViewModel>> GetCreativeItemsAsync(string? t, CancellationToken ct) => _repo.GetCreativeItemsAsync(t, ct);
    public Task<OpsCreativeItemViewModel> CreateCreativeItemAsync(CreateOpsCreativeItemRequest req, CancellationToken ct) => _repo.CreateCreativeItemAsync(req, ct);
    public Task<OpsCreativeItemViewModel> UpdateCreativeStageAsync(Guid id, string stage, CancellationToken ct) => _repo.UpdateCreativeStageAsync(id, stage, ct);

    public Task<IReadOnlyList<OpsProjectItemViewModel>> GetProjectItemsAsync(string? t, CancellationToken ct) => _repo.GetProjectItemsAsync(t, ct);
    public Task<OpsProjectItemViewModel> CreateProjectItemAsync(CreateOpsProjectItemRequest req, CancellationToken ct) => _repo.CreateProjectItemAsync(req, ct);

    public Task<IReadOnlyList<OpsPosTransactionViewModel>> GetPosTransactionsAsync(CancellationToken ct) => _repo.GetPosTransactionsAsync(ct);
    public Task<OpsPosTransactionViewModel> CreatePosTransactionAsync(CreateOpsPosTransactionRequest req, CancellationToken ct) => _repo.CreatePosTransactionAsync(req, ct);

    public Task<ExecutiveBiSummaryViewModel> GetExecutiveBiSummaryAsync(CancellationToken ct) => _repo.GetExecutiveBiSummaryAsync(ct);

    public Task<OpsSupportTicketViewModel> UpdateTicketAsync(Guid id, UpdateOpsSupportTicketRequest req, CancellationToken ct) => _repo.UpdateTicketAsync(id, req, ct);
    public Task DeleteTicketAsync(Guid id, CancellationToken ct) => _repo.DeleteTicketAsync(id, ct);
    public Task<OpsBomRoutingViewModel> UpdateBomAsync(Guid id, UpdateOpsBomRoutingRequest req, CancellationToken ct) => _repo.UpdateBomAsync(id, req, ct);
    public Task DeleteBomAsync(Guid id, CancellationToken ct) => _repo.DeleteBomAsync(id, ct);
    public Task<OpsWorkOrderViewModel> UpdateWorkOrderAsync(Guid id, UpdateOpsWorkOrderRequest req, CancellationToken ct) => _repo.UpdateWorkOrderAsync(id, req, ct);
    public Task DeleteWorkOrderAsync(Guid id, CancellationToken ct) => _repo.DeleteWorkOrderAsync(id, ct);
    public Task<OpsQualityRecordViewModel> UpdateQualityRecordAsync(Guid id, UpdateOpsQualityRecordRequest req, CancellationToken ct) => _repo.UpdateQualityRecordAsync(id, req, ct);
    public Task DeleteQualityRecordAsync(Guid id, CancellationToken ct) => _repo.DeleteQualityRecordAsync(id, ct);
    public Task<OpsLegalRecordViewModel> UpdateLegalRecordAsync(Guid id, UpdateOpsLegalRecordRequest req, CancellationToken ct) => _repo.UpdateLegalRecordAsync(id, req, ct);
    public Task DeleteLegalRecordAsync(Guid id, CancellationToken ct) => _repo.DeleteLegalRecordAsync(id, ct);
    public Task<OpsFacilityRecordViewModel> UpdateFacilityRecordAsync(Guid id, UpdateOpsFacilityRecordRequest req, CancellationToken ct) => _repo.UpdateFacilityRecordAsync(id, req, ct);
    public Task DeleteFacilityRecordAsync(Guid id, CancellationToken ct) => _repo.DeleteFacilityRecordAsync(id, ct);
    public Task<OpsMarketingItemViewModel> UpdateMarketingItemAsync(Guid id, UpdateOpsMarketingItemRequest req, CancellationToken ct) => _repo.UpdateMarketingItemAsync(id, req, ct);
    public Task DeleteMarketingItemAsync(Guid id, CancellationToken ct) => _repo.DeleteMarketingItemAsync(id, ct);
    public Task<OpsCreativeItemViewModel> UpdateCreativeItemAsync(Guid id, UpdateOpsCreativeItemRequest req, CancellationToken ct) => _repo.UpdateCreativeItemAsync(id, req, ct);
    public Task DeleteCreativeItemAsync(Guid id, CancellationToken ct) => _repo.DeleteCreativeItemAsync(id, ct);
    public Task<OpsProjectItemViewModel> UpdateProjectItemAsync(Guid id, UpdateOpsProjectItemRequest req, CancellationToken ct) => _repo.UpdateProjectItemAsync(id, req, ct);
    public Task DeleteProjectItemAsync(Guid id, CancellationToken ct) => _repo.DeleteProjectItemAsync(id, ct);
    public Task DeletePosTransactionAsync(Guid id, CancellationToken ct) => _repo.DeletePosTransactionAsync(id, ct);
}
