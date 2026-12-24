using Microsoft.EntityFrameworkCore;
using StrataRise.Application.Common.Interfaces;
using StrataRise.Domain.Entities.Hrm;
using StrataRise.Domain.Entities.Identity;
using StrataRise.Domain.Entities.Platform;
using StrataRise.Domain.Entities.Tenancy;
using StrataRise.Infrastructure.Security;

namespace StrataRise.Infrastructure.Persistence.Seeders;

/// <summary>
/// Idempotent Slice 0 database seeder for permissions, demo tenant, companies, roles, and baseline configs.
/// </summary>
public static class Slice0DatabaseSeeder
{
    public static async Task SeedAsync(
        AppDbContext dbContext,
        ITenantContext tenantContext,
        bool includeDemoUsers = true,
        CancellationToken cancellationToken = default)
    {
        var now = DateTimeOffset.UtcNow;

        // 1. Seed Global Permissions Catalog (Always safe in any environment)
        (string Module, string Key, string Desc)[] baselinePermissions =
        [
            ("platform-saas", "platform.tenants.manage", "Manage SaaS tenants and plans"),
            ("platform-saas", "platform.billing.manage", "Manage tenant billing and API entitlements"),
            ("it-admin", "it.rbac.manage", "Manage roles, users, and permission matrix"),
            ("it-admin", "it.config.manage", "Manage tenant system configurations and numbering"),
            ("it-admin", "it.organizations.manage", "Manage companies and branches"),
            ("integrations", "integrations.manage", "Manage tenant API keys and webhooks"),
            ("core", "core.dashboard.view", "View Core Employee Portal dashboard"),
            ("core", "core.approvals.manage", "Approve or reject unified inbox items"),
            ("core", "core.requests.manage", "Submit and track employee requests"),
            ("core", "core.requests.catalog.manage", "Manage borrowable and bookable internal resource catalog"),
            ("core", "core.settings.manage", "Update user language and theme preferences"),
            ("core", "core.interns.evaluate", "Evaluate assigned interns from Core portal"),
            ("hr-payroll", "hrm.employees.manage", "Manage employee master profiles"),
            ("hr-payroll", "hrm.attendance.manage", "Manage shifts, attendance, and OT"),
            ("hr-payroll", "hrm.payroll.run", "Calculate and finalize payroll runs"),
            ("hr-payroll", "hrm.internships.manage", "Manage internship profiles and HR review"),
            ("hr-payroll", "hrm.internships.config", "Configure internship evaluation criteria and weights"),
            ("hr-payroll", "hrm.internships.certificate.issue", "Issue printable internship completion certificates"),
            ("sales", "sales.manage", "Manage CRM pipeline, quotations, sales orders, and targets"),
            ("procurement", "procurement.manage", "Manage vendors, PR/RFQ, purchase orders, and 3-way matching"),
            ("inventory", "inventory.manage", "Manage SKUs, warehouses, stock movements, and cycle counts"),
            ("accounting", "accounting.manage", "Manage GL, AR/AP, Thai tax, fixed assets, and budgets"),
            ("service", "service.manage", "Manage support tickets, RMA warranty, and field dispatch"),
            ("production", "production.manage", "Manage BOM, MRP schedules, and work orders"),
            ("quality", "quality.manage", "Manage 4-gate QC, CAPA, and EHS safety"),
            ("legal", "legal.manage", "Manage contracts, permits, and PDPA compliance"),
            ("facility", "facility.manage", "Manage room/fleet bookings and CMMS maintenance"),
            ("marketing", "marketing.manage", "Manage campaigns and pricing promotions"),
            ("creative", "creative.manage", "Manage creative kanban, DAM, and creator payouts"),
            ("pmo", "pmo.manage", "Manage projects, WBS, P&L, and team timesheets"),
            ("pos", "pos.manage", "Operate POS terminal and omnichannel sync"),
            ("executive", "executive.view", "View Executive BI command center and simulators"),
            ("audit", "audit.logs.read", "View immutable system audit logs")
        ];

        var existingPermissionKeys = await dbContext.Permissions
            .AsNoTracking()
            .Select(p => p.PermissionKey)
            .ToListAsync(cancellationToken);

        foreach (var (module, key, desc) in baselinePermissions)
        {
            if (!existingPermissionKeys.Contains(key))
            {
                dbContext.Permissions.Add(Permission.Create(module, key, desc));
            }
        }

        await dbContext.SaveChangesAsync(cancellationToken);

        if (!includeDemoUsers)
        {
            return;
        }

        // 2. Seed Demo Tenant
        var demoTenant = await dbContext.Tenants
            .FirstOrDefaultAsync(t => t.Slug == "stratarise-demo", cancellationToken);

        if (demoTenant is null)
        {
            demoTenant = Tenant.Create(
                slug: "stratarise-demo",
                name: "StrataRise Enterprise Demo",
                planCode: "ENTERPRISE",
                maxEmployees: 500,
                maxStorageMb: 10240,
                status: TenantStatus.Active);

            dbContext.Tenants.Add(demoTenant);
            await dbContext.SaveChangesAsync(cancellationToken);
        }

        // Bind tenant context inside an explicit transaction so FORCE RLS policies pass
        await using var transaction = await dbContext.Database.BeginTransactionAsync(cancellationToken);
        tenantContext.SetTenant(demoTenant.Id);

        // 3. Seed Module Entitlements
        string[] initialModules = ["core", "hr-payroll", "it-admin", "integrations", "audit", "sales", "procurement", "inventory", "accounting", "service", "production", "quality", "legal", "facility", "marketing", "creative", "pmo", "pos", "executive"];
        var existingModules = await dbContext.TenantModuleEntitlements
            .AsNoTracking()
            .Where(m => m.TenantId == demoTenant.Id)
            .Select(m => m.ModuleKey)
            .ToListAsync(cancellationToken);

        foreach (var moduleKey in initialModules)
        {
            if (!existingModules.Contains(moduleKey))
            {
                dbContext.TenantModuleEntitlements.Add(
                    TenantModuleEntitlement.Create(demoTenant.Id, moduleKey, true, now));
            }
        }

        // 4. Seed Default Company & HQ Branch
        var company = await dbContext.Companies
            .FirstOrDefaultAsync(c => c.TenantId == demoTenant.Id && c.Code == "SR-HQ", cancellationToken);

        if (company is null)
        {
            company = Company.Create(
                demoTenant.Id,
                code: "SR-HQ",
                nameTh: "บริษัท สตราทาไรซ์ จำกัด",
                nameEn: "StrataRise Co., Ltd.",
                taxId: "0105569000001",
                isDefault: true);

            dbContext.Companies.Add(company);
            await dbContext.SaveChangesAsync(cancellationToken);
        }

        var hqBranchExists = await dbContext.Branches
            .AnyAsync(b => b.CompanyId == company.Id && b.Code == "HQ-01", cancellationToken);

        if (!hqBranchExists)
        {
            dbContext.Branches.Add(Branch.Create(
                demoTenant.Id,
                company.Id,
                code: "HQ-01",
                nameTh: "สำนักงานใหญ่",
                nameEn: "Headquarters",
                isHq: true));
        }

        // 5. Seed 6 Default Roles
        (string Code, string Name)[] defaultRoles =
        [
            ("USER", "User"),
            ("OPERATION", "Operation"),
            ("HR", "HR"),
            ("ACCOUNTING", "Accounting"),
            ("ADMIN", "Admin"),
            ("IT", "IT")
        ];

        var existingRoles = await dbContext.Roles
            .Where(r => r.TenantId == demoTenant.Id)
            .ToListAsync(cancellationToken);

        foreach (var (code, name) in defaultRoles)
        {
            if (existingRoles.All(r => r.Code != code))
            {
                var role = Role.Create(demoTenant.Id, code, name, isSystem: true);
                dbContext.Roles.Add(role);
                existingRoles.Add(role);
            }
        }

        await dbContext.SaveChangesAsync(cancellationToken);

        // Map ONLY non-platform permissions to tenant ADMIN role (least privilege / no privilege escalation).
        var adminRole = existingRoles.First(r => r.Code == "ADMIN");
        var tenantPermissions = await dbContext.Permissions
            .AsNoTracking()
            .Where(p => p.ModuleKey != "platform-saas")
            .ToListAsync(cancellationToken);

        var platformPermissionIds = await dbContext.Permissions
            .AsNoTracking()
            .Where(p => p.ModuleKey == "platform-saas")
            .Select(p => p.Id)
            .ToListAsync(cancellationToken);

        var existingAdminRolePerms = await dbContext.RolePermissions
            .Where(rp => rp.RoleId == adminRole.Id)
            .ToListAsync(cancellationToken);

        // Remove any previously over-granted platform-saas permissions from tenant ADMIN.
        var badPlatformLinks = existingAdminRolePerms
            .Where(rp => platformPermissionIds.Contains(rp.PermissionId))
            .ToList();
        if (badPlatformLinks.Count > 0)
        {
            dbContext.RolePermissions.RemoveRange(badPlatformLinks);
        }

        var existingAdminPermIds = existingAdminRolePerms.Select(rp => rp.PermissionId).ToHashSet();
        foreach (var perm in tenantPermissions)
        {
            if (!existingAdminPermIds.Contains(perm.Id))
            {
                dbContext.RolePermissions.Add(RolePermission.Create(adminRole.Id, perm.Id));
            }
        }

        // 6. Seed Platform Admin & Tenant Admin Users
        var superAdminExists = await dbContext.Users
            .AnyAsync(u => u.Email == "superadmin@stratarise.local", cancellationToken);

        if (!superAdminExists)
        {
            dbContext.Users.Add(User.Create(
                tenantId: null,
                email: "superadmin@stratarise.local",
                passwordHash: HashPassword("StrataRise!Dev2026"),
                displayName: "Platform SuperAdmin",
                userType: UserType.PlatformAdmin));
        }

        var tenantAdmin = await dbContext.Users
            .FirstOrDefaultAsync(u => u.Email == "admin@stratarise.local", cancellationToken);

        if (tenantAdmin is null)
        {
            tenantAdmin = User.Create(
                tenantId: demoTenant.Id,
                email: "admin@stratarise.local",
                passwordHash: HashPassword("StrataRise!Dev2026"),
                displayName: "Demo Tenant Admin",
                userType: UserType.TenantUser);

            dbContext.Users.Add(tenantAdmin);
            await dbContext.SaveChangesAsync(cancellationToken);
        }

        var adminUserRoleExists = await dbContext.UserRoles
            .AnyAsync(ur => ur.TenantId == demoTenant.Id && ur.UserId == tenantAdmin.Id && ur.RoleId == adminRole.Id, cancellationToken);

        if (!adminUserRoleExists)
        {
            dbContext.UserRoles.Add(UserRole.Create(demoTenant.Id, tenantAdmin.Id, adminRole.Id, company.Id));
        }

        // 7. Seed Baseline System Configs & Document Sequences
        var hasTimeoutConfig = await dbContext.SystemConfigs
            .AnyAsync(c => c.TenantId == demoTenant.Id && c.ConfigKey == "auth.session_timeout_minutes", cancellationToken);

        if (!hasTimeoutConfig)
        {
            dbContext.SystemConfigs.Add(SystemConfig.Create(
                demoTenant.Id,
                company.Id,
                "auth.session_timeout_minutes",
                "{\"minutes\": 480}",
                now));
        }

        var hasPageSizeConfig = await dbContext.SystemConfigs
            .AnyAsync(c => c.TenantId == demoTenant.Id && c.ConfigKey == "pagination.default_page_size", cancellationToken);

        if (!hasPageSizeConfig)
        {
            dbContext.SystemConfigs.Add(SystemConfig.Create(
                demoTenant.Id,
                company.Id,
                "pagination.default_page_size",
                "{\"size\": 20}",
                now));
        }

        var hasEmpSeq = await dbContext.DocumentSequences
            .AnyAsync(s => s.TenantId == demoTenant.Id && s.CompanyId == company.Id && s.DocType == "EMP", cancellationToken);

        if (!hasEmpSeq)
        {
            dbContext.DocumentSequences.Add(DocumentSequence.Create(demoTenant.Id, company.Id, "EMP", "EMP"));
        }

        var hasReqSeq = await dbContext.DocumentSequences
            .AnyAsync(s => s.TenantId == demoTenant.Id && s.CompanyId == company.Id && s.DocType == "REQ", cancellationToken);

        if (!hasReqSeq)
        {
            dbContext.DocumentSequences.Add(DocumentSequence.Create(demoTenant.Id, company.Id, "REQ", "REQ"));
        }

        var seedAuditExists = await dbContext.AuditLogs
            .AnyAsync(a => a.TenantId == demoTenant.Id && a.Action == "SLICE0_SEED", cancellationToken);

        if (!seedAuditExists)
        {
            dbContext.AuditLogs.Add(AuditLog.Create(
                demoTenant.Id,
                tenantAdmin.Id,
                "slice0-bootstrap",
                "platform-saas",
                "Tenant",
                demoTenant.Id,
                "SLICE0_SEED",
                newValuesJson: "{\"slug\": \"stratarise-demo\"}"));
        }

        // 8. Seed Demo Intern Role, Expiring User ID, Sample Internships & Printable Certificate
        var internRole = await dbContext.Roles
            .FirstOrDefaultAsync(r => r.TenantId == demoTenant.Id && r.Code == "INTERN", cancellationToken);

        if (internRole is null)
        {
            internRole = Role.Create(demoTenant.Id, "INTERN", "นักศึกษาฝึกงาน (Intern)", isSystem: true);
            dbContext.Roles.Add(internRole);
            await dbContext.SaveChangesAsync(cancellationToken);
        }

        var internPermKeys = new[] { "core.dashboard.view", "core.requests.manage", "core.settings.manage" };
        var internPermIds = await dbContext.Permissions
            .Where(p => internPermKeys.Contains(p.PermissionKey))
            .Select(p => p.Id)
            .ToListAsync(cancellationToken);

        var existingInternRolePerms = await dbContext.RolePermissions
            .Where(rp => rp.RoleId == internRole.Id)
            .Select(rp => rp.PermissionId)
            .ToListAsync(cancellationToken);

        foreach (var permId in internPermIds.Where(id => !existingInternRolePerms.Contains(id)))
        {
            dbContext.RolePermissions.Add(RolePermission.Create(internRole.Id, permId));
        }

        var demoInternUser = await dbContext.Users
            .FirstOrDefaultAsync(u => u.Email == "intern.demo@stratarise.local", cancellationToken);

        if (demoInternUser is null)
        {
            demoInternUser = User.Create(
                tenantId: demoTenant.Id,
                email: "intern.demo@stratarise.local",
                passwordHash: HashPassword("StrataRise!Dev2026"),
                displayName: "น้องทดลอง ฝึกงาน (Demo Intern)",
                userType: UserType.TenantUser,
                accessExpiresAt: now.AddDays(90));
            dbContext.Users.Add(demoInternUser);
            await dbContext.SaveChangesAsync(cancellationToken);
        }

        var internRoleAssigned = await dbContext.UserRoles
            .AnyAsync(ur => ur.TenantId == demoTenant.Id && ur.UserId == demoInternUser.Id && ur.RoleId == internRole.Id, cancellationToken);

        if (!internRoleAssigned)
        {
            dbContext.UserRoles.Add(UserRole.Create(
                demoTenant.Id,
                demoInternUser.Id,
                internRole.Id,
                company.Id,
                expiresAt: now.AddDays(90)));
        }

        var hasInternConfig = await dbContext.HrmInternshipConfigs
            .AnyAsync(c => c.TenantId == demoTenant.Id, cancellationToken);
        if (!hasInternConfig)
        {
            dbContext.HrmInternshipConfigs.Add(HrmInternshipConfig.CreateDefault(demoTenant.Id));
        }

        var adminProfile = await dbContext.EmployeeProfiles
            .AsNoTracking()
            .FirstOrDefaultAsync(e => e.TenantId == demoTenant.Id && e.UserId == tenantAdmin.Id, cancellationToken);

        var activeInternExists = await dbContext.HrmInternships
            .AnyAsync(i => i.TenantId == demoTenant.Id && i.InternCode == "INT-2026-001", cancellationToken);
        if (!activeInternExists)
        {
            var today = DateOnly.FromDateTime(now.UtcDateTime);
            var activeIntern = HrmInternship.Create(
                demoTenant.Id,
                company.Id,
                "INT-2026-001",
                "นายภูมิพัฒน์ ทดลองฝึกงาน",
                "Phumpat Demo Intern",
                "intern.demo@stratarise.local",
                "089-000-0001",
                "มหาวิทยาลัยเทคโนโลยีพระจอมเกล้า",
                "คณะวิศวกรรมศาสตร์ (คอมพิวเตอร์)",
                "66010001",
                HrmInternshipTypes.CoOp,
                "Engineering",
                "Full-Stack Intern",
                "พัฒนาโมดูล Internship & Certificate บน StrataRise",
                today.AddDays(-30),
                today.AddDays(90),
                500m,
                demoInternUser.Id,
                adminProfile?.Id,
                adminProfile?.FullNameTh ?? "Demo Tenant Admin",
                adminProfile?.Id,
                adminProfile?.FullNameTh ?? "Demo Tenant Admin",
                adminProfile?.Id,
                adminProfile?.FullNameTh ?? "Demo Tenant Admin");
            dbContext.HrmInternships.Add(activeIntern);
        }

        var passedIntern = await dbContext.HrmInternships
            .FirstOrDefaultAsync(i => i.TenantId == demoTenant.Id && i.InternCode == "INT-2026-002", cancellationToken);
        if (passedIntern is null)
        {
            var today = DateOnly.FromDateTime(now.UtcDateTime);
            passedIntern = HrmInternship.Create(
                demoTenant.Id,
                company.Id,
                "INT-2026-002",
                "นางสาวพิมพ์ชนก ผ่านฝึกงาน",
                "Pimchanok Completed Intern",
                "pimchanok.intern@stratarise.local",
                "089-000-0002",
                "จุฬาลงกรณ์มหาวิทยาลัย",
                "คณะพาณิชยศาสตร์และการบัญชี",
                "65020045",
                HrmInternshipTypes.Internship,
                "People & HR",
                "HR Operations Intern",
                "วิเคราะห์ข้อมูลการเข้างานและออกแบบคู่มือพนักงานใหม่",
                today.AddDays(-95),
                today.AddDays(-5),
                450m,
                null,
                adminProfile?.Id,
                adminProfile?.FullNameTh ?? "Demo Tenant Admin",
                adminProfile?.Id,
                adminProfile?.FullNameTh ?? "Demo Tenant Admin",
                adminProfile?.Id,
                adminProfile?.FullNameTh ?? "Demo Tenant Admin");
            passedIntern.SubmitEvaluation(88, 92, 90, 89.8m, "ตั้งใจทำงานมาก ส่งงานตรงเวลาและสื่อสารกับทีมได้ดี", "Demo Mentor");
            passedIntern.HrReview(HrmInternshipStatuses.Passed, "Demo Tenant Admin", "ผ่านเกณฑ์ครบถ้วน ออกใบรับรองได้", string.Empty);
            dbContext.HrmInternships.Add(passedIntern);
            await dbContext.SaveChangesAsync(cancellationToken);

            dbContext.HrmInternshipCertificates.Add(HrmInternshipCertificate.CreateSnapshot(
                passedIntern,
                "CERT-INT-2026-0001",
                "SR-DEMO-2026A",
                "StrataRise Co., Ltd.",
                "Demo Tenant Admin",
                "Head of People & HR",
                tenantAdmin.Id));
        }

        await dbContext.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);
        tenantContext.SetTenant(null);
    }

    private static string HashPassword(string password)
    {
        return new Pbkdf2PasswordHasher().Hash(password);
    }
}
