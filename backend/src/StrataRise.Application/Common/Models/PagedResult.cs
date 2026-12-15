namespace StrataRise.Application.Common.Models;

/// <summary>
/// Standard paginated response contract for all list endpoints.
/// </summary>
public sealed record PagedResult<T>(
    IReadOnlyList<T> Items,
    int TotalCount,
    int Page,
    int PageSize);
