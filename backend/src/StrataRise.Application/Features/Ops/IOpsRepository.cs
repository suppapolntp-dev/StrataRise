namespace StrataRise.Application.Features.Ops;

public interface IOpsRepository
{
    Task<IReadOnlyList<OpsSupportTicketViewModel>> GetTicketsAsync(string? kind, CancellationToken ct);
    Task<OpsSupportTicketViewModel> CreateTicketAsync(CreateOpsSupportTicketRequest req, CancellationToken ct);
    Task<OpsSupportTicketViewModel> UpdateTicketStatusAsync(Guid id, string status, CancellationToken ct);

    Task<IReadOnlyList<OpsBomRoutingViewModel>> GetBomsAsync(CancellationToken ct);
    Task<OpsBomRoutingViewModel> CreateBomAsync(CreateOpsBomRoutingRequest req, CancellationToken ct);

    Task<IReadOnlyList<OpsWorkOrderViewModel>> GetWorkOrdersAsync(string? orderType, CancellationToken ct);
    Task<OpsWorkOrderViewModel> CreateWorkOrderAsync(CreateOpsWorkOrderRequest req, CancellationToken ct);
    Task<OpsWorkOrderViewModel> UpdateWorkOrderProgressAsync(Guid id, UpdateWorkOrderProgressRequest req, CancellationToken ct);

    Task<IReadOnlyList<OpsQualityRecordViewModel>> GetQualityRecordsAsync(string? type, CancellationToken ct);
    Task<OpsQualityRecordViewModel> CreateQualityRecordAsync(CreateOpsQualityRecordRequest req, CancellationToken ct);
    Task<OpsQualityRecordViewModel> UpdateQualityStatusAsync(Guid id, string status, CancellationToken ct);

    Task<IReadOnlyList<OpsLegalRecordViewModel>> GetLegalRecordsAsync(string? type, CancellationToken ct);
    Task<OpsLegalRecordViewModel> CreateLegalRecordAsync(CreateOpsLegalRecordRequest req, CancellationToken ct);
    Task<OpsLegalRecordViewModel> UpdateLegalStatusAsync(Guid id, string status, CancellationToken ct);

    Task<IReadOnlyList<OpsFacilityRecordViewModel>> GetFacilityRecordsAsync(string? type, CancellationToken ct);
    Task<OpsFacilityRecordViewModel> CreateFacilityRecordAsync(CreateOpsFacilityRecordRequest req, CancellationToken ct);
    Task<OpsFacilityRecordViewModel> UpdateFacilityStatusAsync(Guid id, string status, CancellationToken ct);

    Task<IReadOnlyList<OpsMarketingItemViewModel>> GetMarketingItemsAsync(string? type, CancellationToken ct);
    Task<OpsMarketingItemViewModel> CreateMarketingItemAsync(CreateOpsMarketingItemRequest req, CancellationToken ct);

    Task<IReadOnlyList<OpsCreativeItemViewModel>> GetCreativeItemsAsync(string? type, CancellationToken ct);
    Task<OpsCreativeItemViewModel> CreateCreativeItemAsync(CreateOpsCreativeItemRequest req, CancellationToken ct);
    Task<OpsCreativeItemViewModel> UpdateCreativeStageAsync(Guid id, string stage, CancellationToken ct);

    Task<IReadOnlyList<OpsProjectItemViewModel>> GetProjectItemsAsync(string? type, CancellationToken ct);
    Task<OpsProjectItemViewModel> CreateProjectItemAsync(CreateOpsProjectItemRequest req, CancellationToken ct);

    Task<IReadOnlyList<OpsPosTransactionViewModel>> GetPosTransactionsAsync(CancellationToken ct);
    Task<OpsPosTransactionViewModel> CreatePosTransactionAsync(CreateOpsPosTransactionRequest req, CancellationToken ct);

    Task<ExecutiveBiSummaryViewModel> GetExecutiveBiSummaryAsync(CancellationToken ct);

    Task<OpsSupportTicketViewModel> UpdateTicketAsync(Guid id, UpdateOpsSupportTicketRequest req, CancellationToken ct);
    Task DeleteTicketAsync(Guid id, CancellationToken ct);
    Task<OpsBomRoutingViewModel> UpdateBomAsync(Guid id, UpdateOpsBomRoutingRequest req, CancellationToken ct);
    Task DeleteBomAsync(Guid id, CancellationToken ct);
    Task<OpsWorkOrderViewModel> UpdateWorkOrderAsync(Guid id, UpdateOpsWorkOrderRequest req, CancellationToken ct);
    Task DeleteWorkOrderAsync(Guid id, CancellationToken ct);
    Task<OpsQualityRecordViewModel> UpdateQualityRecordAsync(Guid id, UpdateOpsQualityRecordRequest req, CancellationToken ct);
    Task DeleteQualityRecordAsync(Guid id, CancellationToken ct);
    Task<OpsLegalRecordViewModel> UpdateLegalRecordAsync(Guid id, UpdateOpsLegalRecordRequest req, CancellationToken ct);
    Task DeleteLegalRecordAsync(Guid id, CancellationToken ct);
    Task<OpsFacilityRecordViewModel> UpdateFacilityRecordAsync(Guid id, UpdateOpsFacilityRecordRequest req, CancellationToken ct);
    Task DeleteFacilityRecordAsync(Guid id, CancellationToken ct);
    Task<OpsMarketingItemViewModel> UpdateMarketingItemAsync(Guid id, UpdateOpsMarketingItemRequest req, CancellationToken ct);
    Task DeleteMarketingItemAsync(Guid id, CancellationToken ct);
    Task<OpsCreativeItemViewModel> UpdateCreativeItemAsync(Guid id, UpdateOpsCreativeItemRequest req, CancellationToken ct);
    Task DeleteCreativeItemAsync(Guid id, CancellationToken ct);
    Task<OpsProjectItemViewModel> UpdateProjectItemAsync(Guid id, UpdateOpsProjectItemRequest req, CancellationToken ct);
    Task DeleteProjectItemAsync(Guid id, CancellationToken ct);
    Task DeletePosTransactionAsync(Guid id, CancellationToken ct);
}
