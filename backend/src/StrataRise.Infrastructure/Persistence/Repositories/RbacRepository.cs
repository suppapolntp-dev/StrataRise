using Microsoft.EntityFrameworkCore;
using StrataRise.Application.Common.Interfaces;
using StrataRise.Application.Features.Rbac;
using StrataRise.Domain.Common;
using StrataRise.Domain.Entities.Identity;

namespace StrataRise.Infrastructure.Persistence.Repositories;

public sealed class RbacRepository : IRbacRepository
{
    private readonly AppDbContext _dbContext;
    private readonly ITenantContext _tenantContext;

    public RbacRepository(AppDbContext dbContext, ITenantContext tenantContext)
    {
        _dbContext = dbContext;
        _tenantContext = tenantContext;
    }

    public async Task<IReadOnlyList<RoleViewModel>> GetRolesAsync(CancellationToken cancellationToken = default)
    {
        var tenantId = _tenantContext.CurrentTenantId
            ?? throw new DomainException("Active tenant context is required.");

        var roles = await _dbContext.Roles
            .AsNoTracking()
            .Where(r => r.TenantId == tenantId)
            .OrderBy(r => r.Code)
            .ToListAsync(cancellationToken);

        var roleIds = roles.Select(r => r.Id).ToList();

        var rolePermRows = await (
            from rp in _dbContext.RolePermissions.AsNoTracking()
            join p in _dbContext.Permissions.AsNoTracking() on rp.PermissionId equals p.Id
            where roleIds.Contains(rp.RoleId)
            select new { rp.RoleId, p.PermissionKey })
            .ToListAsync(cancellationToken);

        var result = new List<RoleViewModel>();
        foreach (var role in roles)
        {
            var keys = rolePermRows
                .Where(x => x.RoleId == role.Id)
                .Select(x => x.PermissionKey)
                .OrderBy(k => k)
                .ToList();

            result.Add(new RoleViewModel(role.Id, role.Code, role.Name, role.IsSystem, keys));
        }

        return result;
    }

    public async Task<IReadOnlyList<PermissionViewModel>> GetPermissionsAsync(CancellationToken cancellationToken = default)
    {
        return await _dbContext.Permissions
            .AsNoTracking()
            .OrderBy(p => p.ModuleKey)
            .ThenBy(p => p.PermissionKey)
            .Select(p => new PermissionViewModel(p.Id, p.ModuleKey, p.PermissionKey, p.Description))
            .ToListAsync(cancellationToken);
    }

    public async Task<RoleViewModel> UpdateRolePermissionsAsync(
        Guid roleId,
        IReadOnlyList<string> permissionKeys,
        CancellationToken cancellationToken = default)
    {
        var tenantId = _tenantContext.CurrentTenantId
            ?? throw new DomainException("Active tenant context is required.");

        var role = await _dbContext.Roles
            .AsNoTracking()
            .FirstOrDefaultAsync(r => r.Id == roleId && r.TenantId == tenantId, cancellationToken);

        if (role is null)
        {
            throw new KeyNotFoundException("Role not found in the active tenant.");
        }

        var normalizedKeys = permissionKeys
            .Where(k => !string.IsNullOrWhiteSpace(k))
            .Select(k => k.Trim().ToLowerInvariant())
            .Distinct()
            .ToList();

        var permissions = await _dbContext.Permissions
            .AsNoTracking()
            .Where(p => normalizedKeys.Contains(p.PermissionKey))
            .ToListAsync(cancellationToken);

        await using var transaction = await _dbContext.Database.BeginTransactionAsync(cancellationToken);

        var existing = await _dbContext.RolePermissions
            .Where(rp => rp.RoleId == roleId)
            .ToListAsync(cancellationToken);

        _dbContext.RolePermissions.RemoveRange(existing);

        foreach (var perm in permissions)
        {
            _dbContext.RolePermissions.Add(RolePermission.Create(roleId, perm.Id));
        }

        await _dbContext.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);

        var assignedKeys = permissions.Select(p => p.PermissionKey).OrderBy(k => k).ToList();
        return new RoleViewModel(role.Id, role.Code, role.Name, role.IsSystem, assignedKeys);
    }
}
