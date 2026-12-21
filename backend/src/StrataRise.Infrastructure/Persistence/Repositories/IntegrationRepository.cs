using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using StrataRise.Application.Common.Interfaces;
using StrataRise.Application.Features.Integrations;
using StrataRise.Domain.Common;
using StrataRise.Domain.Entities.Platform;
using StrataRise.Infrastructure.Security;

namespace StrataRise.Infrastructure.Persistence.Repositories;

public sealed class IntegrationRepository : IIntegrationRepository
{
    private readonly AppDbContext _dbContext;
    private readonly ITenantContext _tenantContext;

    public IntegrationRepository(AppDbContext dbContext, ITenantContext tenantContext)
    {
        _dbContext = dbContext;
        _tenantContext = tenantContext;
    }

    public async Task<IReadOnlyList<TenantApiKeyViewModel>> GetApiKeysAsync(CancellationToken cancellationToken = default)
    {
        var tenantId = RequireTenantId();

        return await _dbContext.TenantApiKeys
            .AsNoTracking()
            .Where(k => k.TenantId == tenantId)
            .OrderByDescending(k => k.CreatedAt)
            .Select(k => new TenantApiKeyViewModel(
                k.Id,
                k.Name,
                k.KeyPrefix,
                k.ScopesJson,
                k.ExpiresAt,
                k.RevokedAt,
                k.LastUsedAt,
                k.CreatedAt))
            .ToListAsync(cancellationToken);
    }

    public async Task<CreateTenantApiKeyResultViewModel> CreateApiKeyAsync(
        CreateTenantApiKeyRequestViewModel request,
        CancellationToken cancellationToken = default)
    {
        var tenantId = RequireTenantId();

        var rawSecret = $"sr_live_{TokenCrypto.GenerateOpaqueToken()}";
        var prefix = rawSecret[..16];
        var keyHash = TokenCrypto.Sha256Hex(rawSecret);

        var distinctScopes = request.Scopes
            .Where(s => !string.IsNullOrWhiteSpace(s))
            .Select(s => s.Trim().ToLowerInvariant())
            .Distinct()
            .ToList();
        var scopesJson = JsonSerializer.Serialize(distinctScopes);

        var entity = TenantApiKey.Create(tenantId, request.Name, prefix, keyHash, scopesJson, request.ExpiresAt);
        _dbContext.TenantApiKeys.Add(entity);
        await _dbContext.SaveChangesAsync(cancellationToken);

        var view = new TenantApiKeyViewModel(
            entity.Id,
            entity.Name,
            entity.KeyPrefix,
            entity.ScopesJson,
            entity.ExpiresAt,
            entity.RevokedAt,
            entity.LastUsedAt,
            entity.CreatedAt);

        return new CreateTenantApiKeyResultViewModel(view, rawSecret);
    }

    public async Task RevokeApiKeyAsync(Guid apiKeyId, CancellationToken cancellationToken = default)
    {
        var tenantId = RequireTenantId();

        var entity = await _dbContext.TenantApiKeys
            .FirstOrDefaultAsync(k => k.Id == apiKeyId && k.TenantId == tenantId, cancellationToken);

        if (entity is null)
        {
            throw new KeyNotFoundException("API key not found.");
        }

        entity.Revoke();
        await _dbContext.SaveChangesAsync(cancellationToken);
    }

    public async Task<IReadOnlyList<TenantWebhookViewModel>> GetWebhooksAsync(CancellationToken cancellationToken = default)
    {
        var tenantId = RequireTenantId();

        return await _dbContext.TenantWebhooks
            .AsNoTracking()
            .Where(w => w.TenantId == tenantId)
            .OrderByDescending(w => w.CreatedAt)
            .Select(w => new TenantWebhookViewModel(
                w.Id,
                w.Name,
                w.EndpointUrl,
                w.EventsJson,
                w.IsActive,
                w.CreatedAt))
            .ToListAsync(cancellationToken);
    }

    public async Task<CreateTenantWebhookResultViewModel> CreateWebhookAsync(
        CreateTenantWebhookRequestViewModel request,
        CancellationToken cancellationToken = default)
    {
        var tenantId = RequireTenantId();

        var rawSecret = $"whsec_{TokenCrypto.GenerateOpaqueToken()}";
        var secretHash = TokenCrypto.Sha256Hex(rawSecret);

        var eventsJson = JsonSerializer.Serialize(request.Events
            .Where(e => !string.IsNullOrWhiteSpace(e))
            .Select(e => e.Trim().ToLowerInvariant())
            .Distinct()
            .ToList());

        var entity = TenantWebhook.Create(tenantId, request.Name, request.EndpointUrl, eventsJson, secretHash, request.IsActive);
        _dbContext.TenantWebhooks.Add(entity);
        await _dbContext.SaveChangesAsync(cancellationToken);

        var view = new TenantWebhookViewModel(
            entity.Id,
            entity.Name,
            entity.EndpointUrl,
            entity.EventsJson,
            entity.IsActive,
            entity.CreatedAt);

        return new CreateTenantWebhookResultViewModel(view, rawSecret);
    }

    public async Task<TenantWebhookViewModel> UpdateWebhookAsync(
        Guid webhookId,
        UpdateTenantWebhookRequestViewModel request,
        CancellationToken cancellationToken = default)
    {
        var tenantId = RequireTenantId();

        var entity = await _dbContext.TenantWebhooks
            .FirstOrDefaultAsync(w => w.Id == webhookId && w.TenantId == tenantId, cancellationToken);

        if (entity is null)
        {
            throw new KeyNotFoundException("Webhook not found.");
        }

        var eventsJson = JsonSerializer.Serialize(request.Events
            .Where(e => !string.IsNullOrWhiteSpace(e))
            .Select(e => e.Trim().ToLowerInvariant())
            .Distinct()
            .ToList());

        entity.Update(request.Name, request.EndpointUrl, eventsJson, request.IsActive);
        await _dbContext.SaveChangesAsync(cancellationToken);

        return new TenantWebhookViewModel(
            entity.Id,
            entity.Name,
            entity.EndpointUrl,
            entity.EventsJson,
            entity.IsActive,
            entity.CreatedAt);
    }

    public async Task DeleteWebhookAsync(Guid webhookId, CancellationToken cancellationToken = default)
    {
        var tenantId = RequireTenantId();

        var entity = await _dbContext.TenantWebhooks
            .FirstOrDefaultAsync(w => w.Id == webhookId && w.TenantId == tenantId, cancellationToken);

        if (entity is null)
        {
            throw new KeyNotFoundException("Webhook not found.");
        }

        entity.SoftDelete();
        await _dbContext.SaveChangesAsync(cancellationToken);
    }

    private Guid RequireTenantId()
    {
        return _tenantContext.CurrentTenantId
            ?? throw new DomainException("Active tenant context is required.");
    }
}
