namespace StrataRise.Application.Features.AuditLogs;

public sealed record AuditLogViewModel(
    Guid Id,
    Guid? TenantId,
    Guid? ActorUserId,
    string CorrelationId,
    string ModuleKey,
    string EntityName,
    Guid? EntityId,
    string Action,
    string? OldValues,
    string? NewValues,
    string? IpAddress,
    DateTimeOffset OccurredAt);

public sealed class AuditLogQuery
{
    public int Page { get; init; } = 1;
    public int PageSize { get; init; } = 20;
    public string? ModuleKey { get; init; }
    public string? EntityName { get; init; }
    public string? Action { get; init; }
    public Guid? ActorUserId { get; init; }
    public DateTimeOffset? FromUtc { get; init; }
    public DateTimeOffset? ToUtc { get; init; }

    public int NormalizedPage => Page < 1 ? 1 : Page;
    public int NormalizedPageSize => PageSize switch
    {
        < 1 => 20,
        > 100 => 100,
        _ => PageSize
    };
}
