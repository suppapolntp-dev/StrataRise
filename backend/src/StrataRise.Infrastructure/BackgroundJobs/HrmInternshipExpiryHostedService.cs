using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using StrataRise.Application.Common.Interfaces;
using StrataRise.Domain.Entities.Hrm;
using StrataRise.Infrastructure.Persistence;

namespace StrataRise.Infrastructure.BackgroundJobs;

/// <summary>
/// Periodically sweeps active internships whose EndDate has been reached (UTC+7)
/// and transitions them to PENDING_EVALUATION per tenant to respect FORCE RLS.
/// </summary>
public sealed class HrmInternshipExpiryHostedService : BackgroundService
{
    private static readonly TimeSpan StartupDelay = TimeSpan.FromSeconds(15);
    private static readonly TimeSpan SweepInterval = TimeSpan.FromHours(1);
    private static readonly TimeSpan ThailandOffset = TimeSpan.FromHours(7);

    private readonly IServiceScopeFactory _scopeFactory;
    private readonly ILogger<HrmInternshipExpiryHostedService> _logger;

    public HrmInternshipExpiryHostedService(
        IServiceScopeFactory scopeFactory,
        ILogger<HrmInternshipExpiryHostedService> logger)
    {
        _scopeFactory = scopeFactory;
        _logger = logger;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        try
        {
            await Task.Delay(StartupDelay, stoppingToken);
        }
        catch (OperationCanceledException)
        {
            return;
        }

        await RunSweepSafeAsync(stoppingToken);

        using var timer = new PeriodicTimer(SweepInterval);
        while (await timer.WaitForNextTickAsync(stoppingToken))
        {
            await RunSweepSafeAsync(stoppingToken);
        }
    }

    private async Task RunSweepSafeAsync(CancellationToken cancellationToken)
    {
        try
        {
            var todayTh = DateOnly.FromDateTime(DateTime.UtcNow.Add(ThailandOffset));
            var tenantIds = await LoadActiveTenantIdsAsync(cancellationToken);
            var totalTransitioned = 0;

            foreach (var tenantId in tenantIds)
            {
                totalTransitioned += await SweepTenantAsync(tenantId, todayTh, cancellationToken);
            }

            if (totalTransitioned > 0)
            {
                _logger.LogInformation(
                    "Internship expiry sweep transitioned {Count} record(s) to {Status} as of {Date}.",
                    totalTransitioned,
                    HrmInternshipStatuses.PendingEvaluation,
                    todayTh);
            }
        }
        catch (OperationCanceledException)
        {
            // Normal shutdown.
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Internship expiry sweep failed; will retry on next interval.");
        }
    }

    private async Task<List<Guid>> LoadActiveTenantIdsAsync(CancellationToken cancellationToken)
    {
        using var scope = _scopeFactory.CreateScope();
        var dbContext = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        return await dbContext.Tenants
            .IgnoreQueryFilters()
            .AsNoTracking()
            .Where(t => !t.IsDeleted)
            .Select(t => t.Id)
            .ToListAsync(cancellationToken);
    }

    private async Task<int> SweepTenantAsync(Guid tenantId, DateOnly todayTh, CancellationToken cancellationToken)
    {
        using var scope = _scopeFactory.CreateScope();
        var tenantContext = scope.ServiceProvider.GetRequiredService<ITenantContext>();
        tenantContext.SetTenant(tenantId);

        var dbContext = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var dueInterns = await dbContext.HrmInternships
            .Where(i => i.TenantId == tenantId
                && i.Status == HrmInternshipStatuses.Active
                && i.EndDate <= todayTh)
            .ToListAsync(cancellationToken);

        if (dueInterns.Count == 0)
        {
            return 0;
        }

        var changed = 0;
        foreach (var intern in dueInterns)
        {
            if (intern.MarkPendingEvaluation(todayTh))
            {
                changed++;
            }
        }

        if (changed > 0)
        {
            await dbContext.SaveChangesAsync(cancellationToken);
        }

        return changed;
    }
}
