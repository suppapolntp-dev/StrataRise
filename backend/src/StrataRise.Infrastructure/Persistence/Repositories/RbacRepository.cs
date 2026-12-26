using Microsoft.EntityFrameworkCore;
using StrataRise.Application.Common.Interfaces;
using StrataRise.Application.Common.Models;
using StrataRise.Application.Features.Rbac;
using StrataRise.Domain.Common;
using StrataRise.Domain.Entities.Identity;

namespace StrataRise.Infrastructure.Persistence.Repositories;

public sealed class RbacRepository : IRbacRepository
{
    private readonly AppDbContext _dbContext;
    private readonly ITenantContext _tenantContext;
    private readonly IPasswordHasher _passwordHasher;

    public RbacRepository(
        AppDbContext dbContext,
        ITenantContext tenantContext,
        IPasswordHasher passwordHasher)
    {
        _dbContext = dbContext;
        _tenantContext = tenantContext;
        _passwordHasher = passwordHasher;
    }

    public async Task<IReadOnlyList<RoleViewModel>> GetRolesAsync(CancellationToken cancellationToken = default)
    {
        var tenantId = RequireTenantId();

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

        var parentRows = await _dbContext.RoleParents
            .AsNoTracking()
            .Where(rp => rp.TenantId == tenantId && roleIds.Contains(rp.RoleId))
            .ToListAsync(cancellationToken);

        var result = new List<RoleViewModel>();
        foreach (var role in roles)
        {
            var keys = rolePermRows
                .Where(x => x.RoleId == role.Id)
                .Select(x => x.PermissionKey)
                .OrderBy(k => k)
                .ToList();

            var parentIds = parentRows
                .Where(x => x.RoleId == role.Id)
                .Select(x => x.ParentRoleId)
                .ToList();

            result.Add(new RoleViewModel(role.Id, role.Code, role.Name, role.IsSystem, keys, parentIds));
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

    public async Task<RoleViewModel> CreateRoleAsync(
        CreateRoleRequestViewModel request,
        CancellationToken cancellationToken = default)
    {
        var tenantId = RequireTenantId();
        var normalizedCode = request.Code.Trim().ToUpperInvariant();

        var exists = await _dbContext.Roles
            .AsNoTracking()
            .AnyAsync(r => r.TenantId == tenantId && r.Code == normalizedCode, cancellationToken);

        if (exists)
        {
            throw new DomainException($"Role code '{normalizedCode}' already exists.");
        }

        var role = Role.Create(tenantId, normalizedCode, request.Name, isSystem: false);
        _dbContext.Roles.Add(role);

        var distinctParentIds = (request.ParentRoleIds ?? [])
            .Where(id => id != Guid.Empty)
            .Distinct()
            .ToList();

        if (distinctParentIds.Count > 0)
        {
            var validParents = await _dbContext.Roles
                .AsNoTracking()
                .Where(r => r.TenantId == tenantId && distinctParentIds.Contains(r.Id))
                .Select(r => r.Id)
                .ToListAsync(cancellationToken);

            if (validParents.Count != distinctParentIds.Count)
            {
                throw new DomainException("One or more parent roles were not found in the active tenant.");
            }

            foreach (var parentId in distinctParentIds)
            {
                _dbContext.RoleParents.Add(RoleParent.Create(tenantId, role.Id, parentId));
            }
        }

        await _dbContext.SaveChangesAsync(cancellationToken);

        return new RoleViewModel(role.Id, role.Code, role.Name, role.IsSystem, [], distinctParentIds);
    }

    public async Task<RoleViewModel> UpdateRoleAsync(
        Guid roleId,
        UpdateRoleRequestViewModel request,
        CancellationToken cancellationToken = default)
    {
        var tenantId = RequireTenantId();

        var role = await _dbContext.Roles
            .FirstOrDefaultAsync(r => r.Id == roleId && r.TenantId == tenantId, cancellationToken);

        if (role is null)
        {
            throw new KeyNotFoundException("Role not found in the active tenant.");
        }

        role.Rename(request.Name);
        await _dbContext.SaveChangesAsync(cancellationToken);

        var keys = await (
            from rp in _dbContext.RolePermissions.AsNoTracking()
            join p in _dbContext.Permissions.AsNoTracking() on rp.PermissionId equals p.Id
            where rp.RoleId == role.Id
            select p.PermissionKey)
            .OrderBy(k => k)
            .ToListAsync(cancellationToken);

        var parentIds = await _dbContext.RoleParents
            .AsNoTracking()
            .Where(rp => rp.TenantId == tenantId && rp.RoleId == role.Id)
            .Select(rp => rp.ParentRoleId)
            .ToListAsync(cancellationToken);

        return new RoleViewModel(role.Id, role.Code, role.Name, role.IsSystem, keys, parentIds);
    }

    public async Task<RoleViewModel> UpdateRoleParentsAsync(
        Guid roleId,
        IReadOnlyList<Guid> parentRoleIds,
        CancellationToken cancellationToken = default)
    {
        var tenantId = RequireTenantId();

        var role = await _dbContext.Roles
            .AsNoTracking()
            .FirstOrDefaultAsync(r => r.Id == roleId && r.TenantId == tenantId, cancellationToken)
            ?? throw new KeyNotFoundException("Role not found in the active tenant.");

        var distinctParentIds = parentRoleIds
            .Where(id => id != Guid.Empty)
            .Distinct()
            .ToList();

        if (distinctParentIds.Contains(roleId))
        {
            throw new DomainException("A role cannot inherit from itself.");
        }

        if (distinctParentIds.Count > 0)
        {
            var validCount = await _dbContext.Roles
                .AsNoTracking()
                .CountAsync(r => r.TenantId == tenantId && distinctParentIds.Contains(r.Id), cancellationToken);
            if (validCount != distinctParentIds.Count)
            {
                throw new DomainException("One or more parent roles were not found in the active tenant.");
            }
        }

        // Cycle check: no proposed parent can be a descendant of roleId
        var allEdges = await _dbContext.RoleParents
            .AsNoTracking()
            .Where(rp => rp.TenantId == tenantId)
            .ToListAsync(cancellationToken);

        var childrenByParent = allEdges
            .GroupBy(e => e.ParentRoleId)
            .ToDictionary(g => g.Key, g => g.Select(x => x.RoleId).ToList());

        var descendants = new HashSet<Guid>();
        var queue = new Queue<Guid>();
        queue.Enqueue(roleId);
        while (queue.Count > 0)
        {
            var curr = queue.Dequeue();
            if (!childrenByParent.TryGetValue(curr, out var kids)) continue;
            foreach (var kid in kids)
            {
                if (descendants.Add(kid)) queue.Enqueue(kid);
            }
        }

        if (distinctParentIds.Any(descendants.Contains))
        {
            throw new DomainException("Circular role inheritance is not allowed.");
        }

        await using var transaction = await _dbContext.Database.BeginTransactionAsync(cancellationToken);

        var existingLinks = await _dbContext.RoleParents
            .Where(rp => rp.TenantId == tenantId && rp.RoleId == roleId)
            .ToListAsync(cancellationToken);
        _dbContext.RoleParents.RemoveRange(existingLinks);

        foreach (var parentId in distinctParentIds)
        {
            _dbContext.RoleParents.Add(RoleParent.Create(tenantId, roleId, parentId));
        }

        await _dbContext.SaveChangesAsync(cancellationToken);

        // Cascade prune this role and all descendants to stay within new parent ceiling
        await CascadePrunePermissionsAsync(tenantId, [roleId], cancellationToken);
        await transaction.CommitAsync(cancellationToken);

        var keys = await (
            from rp in _dbContext.RolePermissions.AsNoTracking()
            join p in _dbContext.Permissions.AsNoTracking() on rp.PermissionId equals p.Id
            where rp.RoleId == role.Id
            select p.PermissionKey)
            .OrderBy(k => k)
            .ToListAsync(cancellationToken);

        return new RoleViewModel(role.Id, role.Code, role.Name, role.IsSystem, keys, distinctParentIds);
    }

    private async Task CascadePrunePermissionsAsync(
        Guid tenantId,
        IEnumerable<Guid> startRoleIds,
        CancellationToken cancellationToken)
    {
        var allEdges = await _dbContext.RoleParents
            .AsNoTracking()
            .Where(rp => rp.TenantId == tenantId)
            .ToListAsync(cancellationToken);

        var parentsByRole = allEdges
            .GroupBy(e => e.RoleId)
            .ToDictionary(g => g.Key, g => g.Select(x => x.ParentRoleId).ToList());

        var childrenByParent = allEdges
            .GroupBy(e => e.ParentRoleId)
            .ToDictionary(g => g.Key, g => g.Select(x => x.RoleId).ToList());

        var tenantRoleIds = await _dbContext.Roles
            .AsNoTracking()
            .Where(r => r.TenantId == tenantId)
            .Select(r => r.Id)
            .ToListAsync(cancellationToken);

        var allRolePerms = await _dbContext.RolePermissions
            .Where(rp => tenantRoleIds.Contains(rp.RoleId))
            .ToListAsync(cancellationToken);

        var permsByRole = allRolePerms
            .GroupBy(rp => rp.RoleId)
            .ToDictionary(g => g.Key, g => g.Select(x => x.PermissionId).ToHashSet());

        var queue = new Queue<Guid>(startRoleIds);
        var visited = new HashSet<Guid>();
        var toRemove = new List<RolePermission>();

        while (queue.Count > 0)
        {
            var curr = queue.Dequeue();
            if (!visited.Add(curr)) continue;

            if (parentsByRole.TryGetValue(curr, out var parentIds) && parentIds.Count > 0)
            {
                var ceiling = new HashSet<Guid>();
                foreach (var pid in parentIds)
                {
                    if (permsByRole.TryGetValue(pid, out var pset))
                    {
                        ceiling.UnionWith(pset);
                    }
                }

                if (permsByRole.TryGetValue(curr, out var currentSet))
                {
                    var revoked = currentSet.Where(id => !ceiling.Contains(id)).ToList();
                    if (revoked.Count > 0)
                    {
                        foreach (var rid in revoked)
                        {
                            currentSet.Remove(rid);
                            var row = allRolePerms.FirstOrDefault(x => x.RoleId == curr && x.PermissionId == rid);
                            if (row is not null) toRemove.Add(row);
                        }
                    }
                }
            }

            if (childrenByParent.TryGetValue(curr, out var kids))
            {
                foreach (var kid in kids)
                {
                    queue.Enqueue(kid);
                }
            }
        }

        if (toRemove.Count > 0)
        {
            _dbContext.RolePermissions.RemoveRange(toRemove);
            await _dbContext.SaveChangesAsync(cancellationToken);
        }
    }

    public async Task DeleteRoleAsync(Guid roleId, CancellationToken cancellationToken = default)
    {
        var tenantId = RequireTenantId();

        var role = await _dbContext.Roles
            .FirstOrDefaultAsync(r => r.Id == roleId && r.TenantId == tenantId, cancellationToken);

        if (role is null)
        {
            throw new KeyNotFoundException("Role not found in the active tenant.");
        }

        if (role.IsSystem)
        {
            throw new DomainException("System roles cannot be deleted.");
        }

        role.SoftDelete();
        await _dbContext.SaveChangesAsync(cancellationToken);
    }

    public async Task<RoleViewModel> UpdateRolePermissionsAsync(
        Guid roleId,
        IReadOnlyList<string> permissionKeys,
        CancellationToken cancellationToken = default)
    {
        var tenantId = RequireTenantId();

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

        var foundKeys = permissions.Select(p => p.PermissionKey).ToHashSet();
        var missingKeys = normalizedKeys.Where(k => !foundKeys.Contains(k)).ToList();
        if (missingKeys.Count > 0)
        {
            throw new DomainException($"Unknown permission key(s): {string.Join(", ", missingKeys)}");
        }

        // Prevent tenant roles from ever being granted platform-level permissions.
        var forbiddenPlatformKeys = permissions
            .Where(p => p.ModuleKey == "platform-saas")
            .Select(p => p.PermissionKey)
            .ToList();
        if (forbiddenPlatformKeys.Count > 0)
        {
            throw new DomainException($"Platform permissions cannot be assigned to tenant roles: {string.Join(", ", forbiddenPlatformKeys)}");
        }

        // Enforce parent permission ceiling: a child role can only hold permissions present in at least one parent.
        var directParentIds = await _dbContext.RoleParents
            .AsNoTracking()
            .Where(rp => rp.TenantId == tenantId && rp.RoleId == roleId)
            .Select(rp => rp.ParentRoleId)
            .ToListAsync(cancellationToken);

        if (directParentIds.Count > 0)
        {
            var parentAllowedKeys = await (
                from rp in _dbContext.RolePermissions.AsNoTracking()
                join p in _dbContext.Permissions.AsNoTracking() on rp.PermissionId equals p.Id
                where directParentIds.Contains(rp.RoleId)
                select p.PermissionKey)
                .Distinct()
                .ToListAsync(cancellationToken);

            var allowedSet = parentAllowedKeys.ToHashSet(StringComparer.OrdinalIgnoreCase);
            var disallowed = normalizedKeys.Where(k => !allowedSet.Contains(k)).ToList();
            if (disallowed.Count > 0)
            {
                throw new DomainException($"Permission(s) exceed parent role ceiling: {string.Join(", ", disallowed)}");
            }
        }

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

        // Cascade shrink: remove revoked permissions from descendants if no other parent still grants them.
        await CascadePrunePermissionsAsync(tenantId, [roleId], cancellationToken);

        await transaction.CommitAsync(cancellationToken);

        var assignedKeys = permissions.Select(p => p.PermissionKey).OrderBy(k => k).ToList();
        return new RoleViewModel(role.Id, role.Code, role.Name, role.IsSystem, assignedKeys, directParentIds);
    }

    public async Task<PagedResult<TenantUserViewModel>> GetUsersAsync(
        PagedQuery query,
        string? search = null,
        CancellationToken cancellationToken = default)
    {
        var tenantId = RequireTenantId();

        var usersQuery = _dbContext.Users
            .AsNoTracking()
            .Where(u => u.TenantId == tenantId);

        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim().ToLowerInvariant();
            usersQuery = usersQuery.Where(u =>
                u.Email.Contains(term) || u.DisplayName.ToLower().Contains(term));
        }

        var totalCount = await usersQuery.CountAsync(cancellationToken);
        var users = await usersQuery
            .OrderBy(u => u.DisplayName)
            .Skip((query.NormalizedPage - 1) * query.NormalizedPageSize)
            .Take(query.NormalizedPageSize)
            .Select(u => new
            {
                u.Id,
                u.Email,
                u.DisplayName,
                u.UserType,
                u.Status,
                u.LastLoginAt,
                u.AccessExpiresAt
            })
            .ToListAsync(cancellationToken);

        var userIds = users.Select(u => u.Id).ToList();
        var assignments = await (
            from ur in _dbContext.UserRoles.AsNoTracking()
            join r in _dbContext.Roles.AsNoTracking() on ur.RoleId equals r.Id
            where ur.TenantId == tenantId && userIds.Contains(ur.UserId)
            select new
            {
                ur.Id,
                ur.UserId,
                ur.RoleId,
                RoleCode = r.Code,
                RoleName = r.Name,
                ur.CompanyId,
                ur.BranchId
            })
            .ToListAsync(cancellationToken);

        var items = new List<TenantUserViewModel>();
        foreach (var user in users)
        {
            var userRoles = assignments
                .Where(a => a.UserId == user.Id)
                .Select(a => new UserRoleAssignmentViewModel(
                    a.Id,
                    a.RoleId,
                    a.RoleCode,
                    a.RoleName,
                    a.CompanyId,
                    a.BranchId))
                .ToList();

            items.Add(new TenantUserViewModel(
                user.Id,
                user.Email,
                user.DisplayName,
                user.UserType,
                user.Status,
                user.LastLoginAt,
                userRoles,
                user.AccessExpiresAt));
        }

        return new PagedResult<TenantUserViewModel>(items, totalCount, query.NormalizedPage, query.NormalizedPageSize);
    }

    public async Task<TenantUserViewModel> CreateUserAsync(
        CreateTenantUserRequestViewModel request,
        CancellationToken cancellationToken = default)
    {
        var tenantId = RequireTenantId();

        if (string.IsNullOrWhiteSpace(request.Password) || request.Password.Trim().Length < 8)
        {
            throw new DomainException("Password must be at least 8 characters.");
        }

        var tenant = await _dbContext.Tenants
            .AsNoTracking()
            .FirstOrDefaultAsync(t => t.Id == tenantId, cancellationToken);

        if (tenant is null)
        {
            throw new KeyNotFoundException("Tenant not found.");
        }

        var currentUserCount = await _dbContext.Users
            .AsNoTracking()
            .CountAsync(u => u.TenantId == tenantId, cancellationToken);

        if (currentUserCount >= tenant.MaxEmployees)
        {
            throw new DomainException($"Tenant user quota reached ({tenant.MaxEmployees}).");
        }

        var normalizedEmail = request.Email.Trim().ToLowerInvariant();
        var exists = await _dbContext.Users
            .AsNoTracking()
            .AnyAsync(u => u.Email == normalizedEmail, cancellationToken);

        if (exists)
        {
            throw new DomainException($"User email '{normalizedEmail}' already exists.");
        }

        await using var transaction = await _dbContext.Database.BeginTransactionAsync(cancellationToken);

        var user = User.Create(
            tenantId,
            normalizedEmail,
            _passwordHasher.Hash(request.Password),
            request.DisplayName,
            UserType.TenantUser,
            accessExpiresAt: request.AccessExpiresAt);

        _dbContext.Users.Add(user);
        await _dbContext.SaveChangesAsync(cancellationToken);

        var rolesList = new List<UserRoleAssignmentViewModel>();
        if (request.RoleId.HasValue)
        {
            var role = await _dbContext.Roles
                .AsNoTracking()
                .FirstOrDefaultAsync(r => r.Id == request.RoleId.Value && r.TenantId == tenantId, cancellationToken);

            if (role is null)
            {
                throw new KeyNotFoundException("Role not found in the active tenant.");
            }

            var assignment = UserRole.Create(tenantId, user.Id, role.Id, request.CompanyId, request.BranchId);
            _dbContext.UserRoles.Add(assignment);
            await _dbContext.SaveChangesAsync(cancellationToken);

            rolesList.Add(new UserRoleAssignmentViewModel(
                assignment.Id,
                role.Id,
                role.Code,
                role.Name,
                assignment.CompanyId,
                assignment.BranchId));
        }

        await transaction.CommitAsync(cancellationToken);

        return new TenantUserViewModel(
            user.Id,
            user.Email,
            user.DisplayName,
            user.UserType,
            user.Status,
            user.LastLoginAt,
            rolesList,
            user.AccessExpiresAt);
    }

    public async Task<TenantUserViewModel> AssignUserRoleAsync(
        Guid userId,
        AssignUserRoleRequestViewModel request,
        CancellationToken cancellationToken = default)
    {
        var tenantId = RequireTenantId();

        var user = await _dbContext.Users
            .AsNoTracking()
            .FirstOrDefaultAsync(u => u.Id == userId && u.TenantId == tenantId, cancellationToken);

        if (user is null)
        {
            throw new KeyNotFoundException("User not found in the active tenant.");
        }

        var roleExists = await _dbContext.Roles
            .AsNoTracking()
            .AnyAsync(r => r.Id == request.RoleId && r.TenantId == tenantId, cancellationToken);

        if (!roleExists)
        {
            throw new KeyNotFoundException("Role not found in the active tenant.");
        }

        if (request.CompanyId.HasValue)
        {
            var companyExists = await _dbContext.Companies
                .AsNoTracking()
                .AnyAsync(c => c.Id == request.CompanyId.Value && c.TenantId == tenantId, cancellationToken);
            if (!companyExists)
            {
                throw new KeyNotFoundException("Company not found in the active tenant.");
            }
        }

        if (request.BranchId.HasValue)
        {
            var branchExists = await _dbContext.Branches
                .AsNoTracking()
                .AnyAsync(b => b.Id == request.BranchId.Value && b.TenantId == tenantId, cancellationToken);
            if (!branchExists)
            {
                throw new KeyNotFoundException("Branch not found in the active tenant.");
            }
        }

        var duplicate = await _dbContext.UserRoles
            .AsNoTracking()
            .AnyAsync(ur => ur.TenantId == tenantId
                && ur.UserId == userId
                && ur.RoleId == request.RoleId
                && ur.CompanyId == request.CompanyId
                && ur.BranchId == request.BranchId,
                cancellationToken);

        if (!duplicate)
        {
            _dbContext.UserRoles.Add(UserRole.Create(tenantId, userId, request.RoleId, request.CompanyId, request.BranchId));
            await _dbContext.SaveChangesAsync(cancellationToken);
        }

        var userRoles = await (
            from ur in _dbContext.UserRoles.AsNoTracking()
            join r in _dbContext.Roles.AsNoTracking() on ur.RoleId equals r.Id
            where ur.TenantId == tenantId && ur.UserId == userId
            select new UserRoleAssignmentViewModel(ur.Id, ur.RoleId, r.Code, r.Name, ur.CompanyId, ur.BranchId))
            .ToListAsync(cancellationToken);

        return new TenantUserViewModel(
            user.Id,
            user.Email,
            user.DisplayName,
            user.UserType,
            user.Status,
            user.LastLoginAt,
            userRoles,
            user.AccessExpiresAt);
    }

    public async Task RemoveUserRoleAsync(
        Guid userId,
        Guid userRoleId,
        CancellationToken cancellationToken = default)
    {
        var tenantId = RequireTenantId();

        var assignment = await _dbContext.UserRoles
            .FirstOrDefaultAsync(ur => ur.Id == userRoleId && ur.UserId == userId && ur.TenantId == tenantId, cancellationToken);

        if (assignment is null)
        {
            throw new KeyNotFoundException("User role assignment not found.");
        }

        assignment.SoftDelete();
        await _dbContext.SaveChangesAsync(cancellationToken);
    }

    private Guid RequireTenantId()
    {
        return _tenantContext.CurrentTenantId
            ?? throw new DomainException("Active tenant context is required.");
    }
}
