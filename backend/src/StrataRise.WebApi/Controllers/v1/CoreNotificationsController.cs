using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using StrataRise.Application.Common.Interfaces;
using StrataRise.Infrastructure.Persistence;
using StrataRise.WebApi.Security;

namespace StrataRise.WebApi.Controllers.v1;

public sealed record NotificationItemViewModel(
    Guid Id,
    string Title,
    string Message,
    string Category,
    string LinkRoute,
    bool IsRead,
    DateTimeOffset CreatedAt);

public sealed record NotificationListResponse(
    int UnreadCount,
    IReadOnlyList<NotificationItemViewModel> Items);

[ApiController]
[Route("api/v1/core/notifications")]
[Authorize]
[AllowPlatformAdminTenantScope]
public sealed class CoreNotificationsController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly ITenantContext _tenantContext;

    public CoreNotificationsController(AppDbContext db, ITenantContext tenantContext)
    {
        _db = db;
        _tenantContext = tenantContext;
    }

    [HttpGet]
    public async Task<ActionResult<NotificationListResponse>> List(CancellationToken ct)
    {
        var userId = GetUserId();
        var tenantId = _tenantContext.CurrentTenantId;
        if (userId == Guid.Empty || !tenantId.HasValue)
        {
            return Ok(new NotificationListResponse(0, []));
        }

        var items = await _db.UserNotifications.AsNoTracking()
            .Where(n => n.TenantId == tenantId.Value && n.UserId == userId)
            .OrderByDescending(n => n.CreatedAt)
            .Take(25)
            .Select(n => new NotificationItemViewModel(
                n.Id,
                n.Title,
                n.Message,
                n.Category,
                n.LinkRoute,
                n.IsRead,
                n.CreatedAt))
            .ToListAsync(ct);

        var unreadCount = await _db.UserNotifications.AsNoTracking()
            .CountAsync(n => n.TenantId == tenantId.Value && n.UserId == userId && !n.IsRead, ct);

        return Ok(new NotificationListResponse(unreadCount, items));
    }

    [HttpPost("{id:guid}/read")]
    public async Task<IActionResult> MarkRead(Guid id, CancellationToken ct)
    {
        var userId = GetUserId();
        var tenantId = _tenantContext.CurrentTenantId;
        if (userId == Guid.Empty || !tenantId.HasValue)
        {
            return NotFound();
        }

        var item = await _db.UserNotifications
            .FirstOrDefaultAsync(n => n.TenantId == tenantId.Value && n.UserId == userId && n.Id == id, ct);
        if (item is null)
        {
            return NotFound();
        }

        item.MarkAsRead();
        await _db.SaveChangesAsync(ct);
        return NoContent();
    }

    [HttpPost("read-all")]
    public async Task<IActionResult> MarkAllRead(CancellationToken ct)
    {
        var userId = GetUserId();
        var tenantId = _tenantContext.CurrentTenantId;
        if (userId == Guid.Empty || !tenantId.HasValue)
        {
            return NoContent();
        }

        var unread = await _db.UserNotifications
            .Where(n => n.TenantId == tenantId.Value && n.UserId == userId && !n.IsRead)
            .ToListAsync(ct);

        foreach (var item in unread)
        {
            item.MarkAsRead();
        }

        await _db.SaveChangesAsync(ct);
        return NoContent();
    }

    private Guid GetUserId()
        => Guid.TryParse(User.FindFirstValue("sub"), out var id) ? id : Guid.Empty;
}
