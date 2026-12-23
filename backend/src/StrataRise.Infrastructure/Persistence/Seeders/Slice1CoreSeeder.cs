using Microsoft.EntityFrameworkCore;
using StrataRise.Application.Common.Interfaces;
using StrataRise.Domain.Entities.Core;
using StrataRise.Domain.Entities.Identity;
using StrataRise.Infrastructure.Security;

namespace StrataRise.Infrastructure.Persistence.Seeders;

/// <summary>
/// Idempotent Slice 1 seeder populating realistic Core Employee Portal (Zone B) data for the demo tenant.
/// </summary>
public static class Slice1CoreSeeder
{
    public static async Task SeedAsync(
        AppDbContext db,
        ITenantContext tenantContext,
        CancellationToken ct = default)
    {
        var demoTenant = await db.Tenants.AsNoTracking()
            .FirstOrDefaultAsync(t => t.Slug == "stratarise-demo", ct);
        if (demoTenant is null)
        {
            return;
        }

        await using var tx = await db.Database.BeginTransactionAsync(ct);
        tenantContext.SetTenant(demoTenant.Id);

        var company = await db.Companies.AsNoTracking()
            .FirstOrDefaultAsync(c => c.TenantId == demoTenant.Id && c.Code == "SR-HQ", ct);
        var branch = await db.Branches.AsNoTracking()
            .FirstOrDefaultAsync(b => b.TenantId == demoTenant.Id && b.Code == "HQ-01", ct);
        var adminUser = await db.Users.AsNoTracking()
            .FirstOrDefaultAsync(u => u.Email == "admin@stratarise.local", ct);

        if (company is null || branch is null || adminUser is null)
        {
            await tx.RollbackAsync(ct);
            tenantContext.SetTenant(null);
            return;
        }

        var now = DateTimeOffset.UtcNow;
        var today = DateOnly.FromDateTime(now.ToOffset(TimeSpan.FromHours(7)).DateTime);

        // 1. Employee Profiles (for Directory, Org Chart, Dashboard balances)
        var hasProfiles = await db.EmployeeProfiles.AnyAsync(p => p.TenantId == demoTenant.Id, ct);
        if (!hasProfiles)
        {
            var ceo = EmployeeProfile.Create(
                demoTenant.Id, company.Id, branch.Id, adminUser.Id, null,
                "EMP-0001", "กานต์พิชชา วัฒนา", "Kanpitcha Wattana",
                "admin@stratarise.local", "081-234-5678",
                "Executive", "Managing Director & Admin", "HQ Bangkok · ชั้น 12",
                new DateOnly(2022, 1, 10), EmploymentStatuses.Active,
                leaveAnnualBalance: 11m, leaveSickBalance: 29m, leavePersonalBalance: 5m,
                welfareMedicalLimit: 30000m, welfareMedicalUsed: 4250m);

            var hrLead = EmployeeProfile.Create(
                demoTenant.Id, company.Id, branch.Id, null, ceo.Id,
                "EMP-0002", "ณัฐธิดา ศรีสุข", "Natthida Srisuk",
                "natthida.s@stratarise.local", "089-412-9033",
                "Human Resources", "People Operations Lead", "HQ Bangkok · ชั้น 10",
                new DateOnly(2022, 6, 1), EmploymentStatuses.Active);

            var techLead = EmployeeProfile.Create(
                demoTenant.Id, company.Id, branch.Id, null, ceo.Id,
                "EMP-0003", "ธนกร พงศ์ไพบูลย์", "Thanakorn Phongpaiboon",
                "thanakorn.p@stratarise.local", "086-708-1122",
                "Engineering", "Principal Tech Lead", "HQ Bangkok · ชั้น 11",
                new DateOnly(2023, 2, 15), EmploymentStatuses.Active);

            var financeLead = EmployeeProfile.Create(
                demoTenant.Id, company.Id, branch.Id, null, ceo.Id,
                "EMP-0004", "พิมพ์ชนก รัตนากร", "Pimchanok Rattanakorn",
                "pimchanok.r@stratarise.local", "082-555-3410",
                "Finance", "Senior Accounting Manager", "HQ Bangkok · ชั้น 10",
                new DateOnly(2023, 4, 3), EmploymentStatuses.Active);

            var designer = EmployeeProfile.Create(
                demoTenant.Id, company.Id, branch.Id, null, techLead.Id,
                "EMP-0005", "ศุภิสรา มณีโชติ", "Supissara Maneechot",
                "supissara.m@stratarise.local", "095-801-4429",
                "Product Design", "Lead UI/UX Designer", "Hybrid · Chiang Mai",
                new DateOnly(2024, 1, 8), EmploymentStatuses.Active);

            var engineer = EmployeeProfile.Create(
                demoTenant.Id, company.Id, branch.Id, null, techLead.Id,
                "EMP-0006", "ปิติภัทร เจริญผล", "Pitiphat Charoenphon",
                "pitiphat.c@stratarise.local", "091-334-7780",
                "Engineering", "Full-Stack Software Engineer", "HQ Bangkok · ชั้น 11",
                new DateOnly(2024, 9, 2), EmploymentStatuses.Probation);

            db.EmployeeProfiles.AddRange(ceo, hrLead, techLead, financeLead, designer, engineer);
            await db.SaveChangesAsync(ct);
        }

        // 2. Attendance History (last 6 workdays — leave today open so user can test Clock In!)
        var hasAttendance = await db.AttendanceRecords.AnyAsync(a => a.TenantId == demoTenant.Id, ct);
        if (!hasAttendance)
        {
            for (var i = 1; i <= 6; i++)
            {
                var date = today.AddDays(-i);
                var isLate = i == 3;
                var inUtc = new DateTimeOffset(date.Year, date.Month, date.Day, isLate ? 2 : 1, isLate ? 18 : 54, 0, TimeSpan.Zero);
                var outUtc = new DateTimeOffset(date.Year, date.Month, date.Day, 11, i == 2 ? 45 : 8, 0, TimeSpan.Zero);

                db.AttendanceRecords.Add(AttendanceRecord.Create(
                    demoTenant.Id, adminUser.Id, date, inUtc, outUtc,
                    "STD-09", i % 2 == 0 ? WorkModes.Hybrid : WorkModes.Office,
                    isLate ? AttendanceStatuses.Late : AttendanceStatuses.OnTime,
                    lateMinutes: isLate ? 18 : 0,
                    overtimeMinutes: i == 2 ? 45 : 0,
                    note: isLate ? "รถไฟฟ้าสายสุขุมวิทขัดข้อง" : null));
            }
        }

        // 3. Shift Swap Requests
        if (!await db.ShiftSwapRequests.AnyAsync(s => s.TenantId == demoTenant.Id, ct))
        {
            db.ShiftSwapRequests.Add(ShiftSwapRequest.Create(
                demoTenant.Id, adminUser.Id, null, today.AddDays(3),
                "STD-09", "FLEX-10", "ติดนัดประชุมลูกค้าช่วงเช้า ขอย้ายเข้ากะ 10:00 น."));
        }

        // 4. Leave Requests
        if (!await db.LeaveRequests.AnyAsync(l => l.TenantId == demoTenant.Id, ct))
        {
            db.LeaveRequests.AddRange(
                LeaveRequest.Create(demoTenant.Id, adminUser.Id, LeaveTypes.Annual, today.AddDays(10), today.AddDays(11), 2m, "พักผ่อนประจำปีกับครอบครัว"),
                LeaveRequest.Create(demoTenant.Id, adminUser.Id, LeaveTypes.Sick, today.AddDays(-14), today.AddDays(-14), 1m, "พบแพทย์ตรวจประจำปี (มีใบรับรองแพทย์)", RequestStatuses.Approved));
        }

        // 5. Service Requests
        if (!await db.ServiceRequests.AnyAsync(r => r.TenantId == demoTenant.Id, ct))
        {
            db.ServiceRequests.AddRange(
                ServiceRequest.Create(demoTenant.Id, "SR-2026-0001", adminUser.Id, ServiceCategories.It, "ขอเปิดสิทธิ์เข้าใช้งานระบบรายงานBI", "ต้องการสิทธิ์อ่านรายงานสรุปรายเดือนสำหรับฝ่ายบริหาร", "NORMAL", today.AddDays(2), ServiceStatuses.WaitingApproval),
                ServiceRequest.Create(demoTenant.Id, "SR-2026-0002", adminUser.Id, ServiceCategories.Room, "จองห้องประชุมใหญ่ 12A", "ประชุมวางแผนประจำไตรมาส 15 คน พร้อมจอพรีเซนต์", "HIGH", today.AddDays(5), ServiceStatuses.InProgress),
                ServiceRequest.Create(demoTenant.Id, "SR-2026-0003", adminUser.Id, ServiceCategories.Vehicle, "ขอรถบริษัทเดินทางพบลูกค้าสาขาบางนา", "เดินทางเวลา 13:00–16:30 น.", "NORMAL", today.AddDays(-4), ServiceStatuses.Resolved));
        }

        // 6. Expense Claims
        if (!await db.ExpenseClaims.AnyAsync(e => e.TenantId == demoTenant.Id, ct))
        {
            db.ExpenseClaims.AddRange(
                ExpenseClaim.Create(demoTenant.Id, "EX-2026-0001", adminUser.Id, ExpenseCategories.Medical, "ค่ารักษาพยาบาลผู้ป่วยนอก (OPD)", today.AddDays(-9), 1850m, "receipt-opd-2026.pdf", 248120, "โรงพยาบาลสมิติเวช", ExpenseStatuses.Approved),
                ExpenseClaim.Create(demoTenant.Id, "EX-2026-0002", adminUser.Id, ExpenseCategories.Travel, "ค่าเดินทางพบลูกค้านอกสถานที่", today.AddDays(-2), 640m, "grab-receipt-02.png", 184320, "ไป-กลับ สีลม–บางนา", ExpenseStatuses.Pending),
                ExpenseClaim.Create(demoTenant.Id, "EX-2026-0003", adminUser.Id, ExpenseCategories.Training, "ค่าคอร์สอบรม Clean Architecture", today.AddDays(-21), 2400m, "invoice-course-11.pdf", 312000, "เบิกตามโควตาพัฒนาบุคลากร", ExpenseStatuses.Reimbursed));
        }

        // 7. Vault Documents
        if (!await db.VaultDocuments.AnyAsync(d => d.TenantId == demoTenant.Id, ct))
        {
            db.VaultDocuments.AddRange(
                VaultDocument.Create(demoTenant.Id, "POL-2026-01", "นโยบายการทำงานแบบ Hybrid และเวลาทำงานยืดหยุ่น", VaultCategories.Policy, "2.1",
                    "กำหนดสิทธิ์การทำงานแบบ Hybrid สูงสุด 2 วันต่อสัปดาห์ โดยต้องลงทะเบียนล่วงหน้าในระบบ Attendance และยังคงเวลา Core Hours 10:00–16:00 น. เพื่อให้ทีมประสานงานได้ราบรื่น",
                    "hybrid-work-policy-v2.1.pdf", true, now.AddDays(-5), "ฝ่ายบุคคล (People Ops)"),
                VaultDocument.Create(demoTenant.Id, "PDPA-2026-03", "แนวปฏิบัติการคุ้มครองข้อมูลส่วนบุคคล (PDPA) ฉบับปรับปรุง", VaultCategories.Policy, "1.4",
                    "พนักงานทุกคนต้องจัดเก็บข้อมูลลูกค้าและเพื่อนร่วมงานภายใต้ระบบที่ได้รับอนุมัติเท่านั้น ห้ามส่งออกไฟล์ PII ออกนอกโดเมนองค์กรโดยไม่ได้รับอนุญาตเป็นลายลักษณ์อักษร",
                    "pdpa-employee-guideline-v1.4.pdf", true, now.AddDays(-12), "ฝ่ายกฎหมายและกำกับดูแล"),
                VaultDocument.Create(demoTenant.Id, "MEMO-2026-09", "ประกาศวันหยุดประจำปีบริษัท พ.ศ. 2569–2570", VaultCategories.Announcement, "1.0",
                    "รวมรายการวันหยุดนักขัตฤกษ์และวันหยุดชดเชยประจำปี 2569 จำนวน 16 วัน เพื่อให้แต่ละทีมวางแผนส่งมอบงานและวันลาพักผ่อนล่วงหน้า",
                    "company-holidays-2026.pdf", false, now.AddDays(-30), "ฝ่ายบริหารกลาง"));
        }

        // 8. Goals / OKR / KPI
        if (!await db.GoalItems.AnyAsync(g => g.TenantId == demoTenant.Id, ct))
        {
            db.GoalItems.AddRange(
                GoalItem.Create(demoTenant.Id, adminUser.Id, "2026-Q4", "COMPANY", "เพิ่มอัตราการส่งมอบโปรเจกต์ตรงเวลา (On-Time Delivery)", "%", 95m, 88m, "ปิดจ๊อบ Sprint 11 ตรงเวลาครบทุกทีม", now.AddDays(-3)),
                GoalItem.Create(demoTenant.Id, adminUser.Id, "2026-Q4", "TEAM", "ลดระยะเวลาอนุมัติคำขอภายในเหลือไม่เกิน 24 ชม.", "ชั่วโมง", 24m, 18m, "ย้ายคำขอเข้า Unified Approval Inbox แล้ว", now.AddDays(-2)),
                GoalItem.Create(demoTenant.Id, adminUser.Id, "2026-Q4", "INDIVIDUAL", "ขึ้นระบบ StrataRise Zone B ครบทั้ง 12 หน้า", "หน้า", 12m, 9m, "เชื่อม Backend API + FORCE RLS เรียบร้อย", now.AddDays(-1)),
                GoalItem.Create(demoTenant.Id, adminUser.Id, "2026-Q4", "INDIVIDUAL", "ลดอัตราการเคลมเอกสารผิดพลาดเหลือต่ำกว่า 3%", "%", 100m, 52m, "กำลังออกแบบคู่มือแนบใบเสร็จใน /core/expenses", now.AddDays(-5)));
        }

        // 9. Knowledge Base / SOP Wiki
        if (!await db.KnowledgeArticles.AnyAsync(a => a.TenantId == demoTenant.Id, ct))
        {
            db.KnowledgeArticles.AddRange(
                KnowledgeArticle.Create(demoTenant.Id, "sop-leave-request", "HR & สวัสดิการ", "คู่มือการยื่นใบลาและการอนุมัติ",
                    "ขั้นตอนยื่นลาพักร้อน ลาป่วย ลากิจ และระยะเวลาการอนุมัติ",
                    "## หลักการยื่นใบลา\n- ลาพักร้อน: ยื่นล่วงหน้าอย่างน้อย 3 วันทำการ\n- ลาป่วย: แนบใบรับรองแพทย์เมื่อลาติดต่อกัน 3 วันขึ้นไป\n- ลากิจ: ยื่นผ่าน `/core/leaves` และติดตามสถานะในกล่องอนุมัติ\n\n## การตรวจสอบโควตา\nระบบจะหักโควตาอัตโนมัติทันทีเมื่อหัวหน้างานกด **อนุมัติ** ใน `/core/approvals`",
                    "ณัฐธิดา ศรีสุข"),
                KnowledgeArticle.Create(demoTenant.Id, "sop-expense-claim", "การเงิน & เบิกจ่าย", "ขั้นตอนการเบิกค่าใช้จ่ายและถ่ายใบเสร็จ",
                    "เงื่อนไขเอกสารประกอบการเบิกและรอบโอนเงินคืนพนักงาน",
                    "## เอกสารที่ต้องแนบ\n1. รูปถ่ายหรือ PDF ใบเสร็จรับเงินที่เห็นเลขประจำตัวผู้เสียภาษีชัดเจน\n2. ระบุวันที่เกิดค่าใช้จ่ายและรายละเอียดกิจกรรม\n\n## รอบการจ่ายคืน\nรายการที่อนุมัติก่อนวันที่ 20 จะโอนคืนพร้อมรอบเงินเดือนสิ้นเดือน",
                    "พิมพ์ชนก รัตนากร"),
                KnowledgeArticle.Create(demoTenant.Id, "sop-it-security", "IT & ความปลอดภัย", "มาตรฐานความปลอดภัยบัญชีและ 2FA",
                    "แนวทางการตั้งรหัสผ่านและการใช้งาน Session อย่างปลอดภัย",
                    "## ข้อกำหนดพื้นฐาน\n- เปลี่ยนรหัสผ่านทุก 180 วัน\n- ไม่แชร์บัญชีหรือส่งออกข้อมูลลูกค้านอกระบบ\n- สามารถตรวจสอบการตั้งค่าได้ที่ `/core/settings`",
                    "ธนกร พงศ์ไพบูลย์"));
        }

        // 10. Help Guide / FAQ / Changelog
        if (!await db.HelpGuideItems.AnyAsync(h => h.TenantId == demoTenant.Id, ct))
        {
            db.HelpGuideItems.AddRange(
                HelpGuideItem.Create(demoTenant.Id, "core", "GUIDE", "เริ่มต้นใช้งาน Core Employee Portal", "Getting Started with Core Portal",
                    "เข้าดูภาพรวมเวลาเข้างาน วันลา และงานค้างอนุมัติได้จากหน้า /core/dashboard ทุกเมนูหลักถูกรวมไว้ใน Sidebar 6 หมวดเพื่อให้ค้นหาไวที่สุด",
                    "Review today's attendance, leave balance, and pending approvals from /core/dashboard. All primary workflows are organized into 6 clean sidebar items.", null, 1),
                HelpGuideItem.Create(demoTenant.Id, "core", "GUIDE", "วิธีรับทราบเอกสารสำคัญใน Document Vault", "How to Acknowledge Vault Documents",
                    "เปิดเมนู เอกสารสำคัญ (/core/vault) เลือกเอกสารทางซ้าย อ่านสรุปทางขวา แล้วกดปุ่ม 'รับทราบเอกสาร' ระบบจะบันทึกเวลา User ID และ IP Address อัตโนมัติ",
                    "Open Document Vault (/core/vault), select a document on the left, review the summary, and click Acknowledge to record timestamp, user ID, and IP address.", null, 2),
                HelpGuideItem.Create(demoTenant.Id, "core", "FAQ", "ทำไมกดปุ่ม API: ON/OFF ไม่ได้?", "Why can't I see the API: ON/OFF toggle?",
                    "ปุ่ม API: ON/OFF สงวนไว้สำหรับโหมดพัฒนาและผู้ดูแลระบบที่มีสิทธิ์ system.api_toggle เท่านั้น เพื่อป้องกันผลกระทบต่อการใช้งานจริง",
                    "The API: ON/OFF kill-switch is gated by both environment config and the system.api_toggle permission.", null, 3),
                HelpGuideItem.Create(demoTenant.Id, "core", "FAQ", "อยากเปลี่ยนเบอร์โทรศัพท์หรือที่อยู่ทำอย่างไร?", "How do I update my personal contact info?",
                    "เข้าไปที่ /core/settings แท็บ 'ข้อมูลส่วนตัว & คำขอแก้ไข' สามารถส่งคำขอให้ฝ่ายบุคคลตรวจสอบและอนุมัติได้โดยตรง",
                    "Go to /core/settings and submit a Personal Data Change Request for HR review.", null, 4),
                HelpGuideItem.Create(demoTenant.Id, "core", "CHANGELOG", "เปิดใช้งาน Zone B Core Employee Portal ครบ 12 หน้า", "Zone B Core Employee Portal (All 12 Pages) Released",
                    "เชื่อมต่อข้อมูลจริงบน PostgreSQL FORCE RLS ครบทั้ง Dashboard, Attendance, Leaves, Approvals, Requests, Expenses, Vault, Directory, Goals/KPI, Knowledge Base, Settings และ Help Center",
                    "Full PostgreSQL FORCE RLS integration across Dashboard, Attendance, Leaves, Approvals, Requests, Expenses, Vault, Directory, Goals/KPI, Knowledge Base, Settings, and Help Center.", "v1.1.0", 5));
        }

        // 11. User Preferences (for demo admin)
        if (!await db.UserPreferences.AnyAsync(p => p.TenantId == demoTenant.Id && p.UserId == adminUser.Id, ct))
        {
            db.UserPreferences.Add(UserPreference.CreateDefault(demoTenant.Id, adminUser.Id));
        }

        // 12. Overtime Requests (for /core/attendance OT tab & /core/approvals)
        if (!await db.OvertimeRequests.AnyAsync(o => o.TenantId == demoTenant.Id, ct))
        {
            db.OvertimeRequests.AddRange(
                OvertimeRequest.Create(demoTenant.Id, "OT-2026-0001", adminUser.Id, today.AddDays(-1), "18:00", "20:30", 2.5m, "ปิดจ๊อบ Release ระบบ Zone B และตรวจฐานข้อมูล"),
                OvertimeRequest.Create(demoTenant.Id, "OT-2026-0002", adminUser.Id, today.AddDays(-7), "18:00", "20:00", 2.0m, "เตรียมรายงานประชุมผู้บริหารประจำเดือน", RequestStatuses.Approved));
        }

        // 13. Employee Payslips (for /core/vault Payslips tab)
        if (!await db.EmployeePayslips.AnyAsync(p => p.TenantId == demoTenant.Id, ct))
        {
            db.EmployeePayslips.AddRange(
                EmployeePayslip.Create(demoTenant.Id, adminUser.Id, "2026-11", new DateOnly(2026, 11, 28), 65000m, 3250m, 4000m, 3820m, 750m, 3250m, true),
                EmployeePayslip.Create(demoTenant.Id, adminUser.Id, "2026-10", new DateOnly(2026, 10, 29), 65000m, 1625m, 4000m, 3540m, 750m, 3250m, true),
                EmployeePayslip.Create(demoTenant.Id, adminUser.Id, "2026-09", new DateOnly(2026, 9, 28), 65000m, 0m, 4000m, 3310m, 750m, 3250m, true));
        }

        // 14. Regular Employee Demo Account (Role: USER — no Admin, Approval, or Platform rights)
        var userRole = await db.Roles
            .FirstOrDefaultAsync(r => r.TenantId == demoTenant.Id && r.Code == "USER", ct);

        if (userRole is not null)
        {
            string[] basicUserPermKeys = ["core.dashboard.view", "core.requests.manage", "core.settings.manage"];
            var basicPerms = await db.Permissions.AsNoTracking()
                .Where(p => basicUserPermKeys.Contains(p.PermissionKey))
                .Select(p => p.Id)
                .ToListAsync(ct);

            var existingUserRolePermIds = await db.RolePermissions.AsNoTracking()
                .Where(rp => rp.RoleId == userRole.Id)
                .Select(rp => rp.PermissionId)
                .ToListAsync(ct);

            foreach (var permId in basicPerms)
            {
                if (!existingUserRolePermIds.Contains(permId))
                {
                    db.RolePermissions.Add(RolePermission.Create(userRole.Id, permId));
                }
            }

            var regularUser = await db.Users
                .FirstOrDefaultAsync(u => u.Email == "user@stratarise.local", ct);

            if (regularUser is null)
            {
                regularUser = User.Create(
                    tenantId: demoTenant.Id,
                    email: "user@stratarise.local",
                    passwordHash: new Pbkdf2PasswordHasher().Hash("StrataRise!Dev2026"),
                    displayName: "วิภาดา สุขใจ",
                    userType: UserType.TenantUser);
                db.Users.Add(regularUser);
                await db.SaveChangesAsync(ct);
            }

            var hasUserRoleLink = await db.UserRoles
                .AnyAsync(ur => ur.TenantId == demoTenant.Id && ur.UserId == regularUser.Id && ur.RoleId == userRole.Id, ct);
            if (!hasUserRoleLink)
            {
                db.UserRoles.Add(UserRole.Create(demoTenant.Id, regularUser.Id, userRole.Id, company.Id, branch.Id));
            }

            if (!await db.EmployeeProfiles.AnyAsync(p => p.TenantId == demoTenant.Id && p.UserId == regularUser.Id, ct))
            {
                var techLeadId = await db.EmployeeProfiles.AsNoTracking()
                    .Where(p => p.TenantId == demoTenant.Id && p.EmployeeCode == "EMP-0003")
                    .Select(p => (Guid?)p.Id)
                    .FirstOrDefaultAsync(ct);

                db.EmployeeProfiles.Add(EmployeeProfile.Create(
                    demoTenant.Id, company.Id, branch.Id, regularUser.Id, techLeadId,
                    "EMP-0007", "วิภาดา สุขใจ", "Wipada Sukjai",
                    "user@stratarise.local", "084-612-8890",
                    "Engineering", "Software Engineer", "HQ Bangkok · ชั้น 11",
                    new DateOnly(2025, 3, 10), EmploymentStatuses.Active,
                    leaveAnnualBalance: 10m, leaveSickBalance: 28m, leavePersonalBalance: 5m,
                    welfareMedicalLimit: 20000m, welfareMedicalUsed: 1200m));
            }

            if (!await db.UserPreferences.AnyAsync(p => p.TenantId == demoTenant.Id && p.UserId == regularUser.Id, ct))
            {
                db.UserPreferences.Add(UserPreference.CreateDefault(demoTenant.Id, regularUser.Id));
            }

            if (!await db.AttendanceRecords.AnyAsync(a => a.TenantId == demoTenant.Id && a.UserId == regularUser.Id, ct))
            {
                for (var i = 1; i <= 5; i++)
                {
                    var date = today.AddDays(-i);
                    var inUtc = new DateTimeOffset(date.Year, date.Month, date.Day, 1, 56, 0, TimeSpan.Zero);
                    var outUtc = new DateTimeOffset(date.Year, date.Month, date.Day, 11, 5, 0, TimeSpan.Zero);
                    db.AttendanceRecords.Add(AttendanceRecord.Create(
                        demoTenant.Id, regularUser.Id, date, inUtc, outUtc,
                        "STD-09", WorkModes.Office, AttendanceStatuses.OnTime));
                }
            }

            if (!await db.LeaveRequests.AnyAsync(l => l.TenantId == demoTenant.Id && l.UserId == regularUser.Id, ct))
            {
                db.LeaveRequests.AddRange(
                    LeaveRequest.Create(demoTenant.Id, regularUser.Id, LeaveTypes.Annual, today.AddDays(14), today.AddDays(15), 2m, "ลากลับต่างจังหวัด"),
                    LeaveRequest.Create(demoTenant.Id, regularUser.Id, LeaveTypes.Sick, today.AddDays(-8), today.AddDays(-8), 1m, "ไข้หวัด (พบแพทย์)", RequestStatuses.Approved));
            }

            if (!await db.OvertimeRequests.AnyAsync(o => o.TenantId == demoTenant.Id && o.UserId == regularUser.Id, ct))
            {
                db.OvertimeRequests.Add(OvertimeRequest.Create(
                    demoTenant.Id, "OT-2026-0003", regularUser.Id, today.AddDays(-2), "18:00", "20:00", 2.0m, "แก้บั๊ก Sprint ก่อนส่งมอบ"));
            }

            if (!await db.ExpenseClaims.AnyAsync(e => e.TenantId == demoTenant.Id && e.UserId == regularUser.Id, ct))
            {
                db.ExpenseClaims.AddRange(
                    ExpenseClaim.Create(demoTenant.Id, "EX-2026-0004", regularUser.Id, ExpenseCategories.Medical, "ค่ายาและตรวจสุขภาพทั่วไป", today.AddDays(-11), 1200m, "clinic-receipt.pdf", 142000, "คลินิกใกล้บ้าน", ExpenseStatuses.Approved),
                    ExpenseClaim.Create(demoTenant.Id, "EX-2026-0005", regularUser.Id, ExpenseCategories.Travel, "ค่าเดินทางประชุมกับทีมสาขา", today.AddDays(-3), 380m, "bts-taxi-slip.jpg", 98000, "ไป-กลับ สีลม–อารีย์", ExpenseStatuses.Pending));
            }

            if (!await db.ServiceRequests.AnyAsync(r => r.TenantId == demoTenant.Id && r.RequesterUserId == regularUser.Id, ct))
            {
                db.ServiceRequests.Add(ServiceRequest.Create(
                    demoTenant.Id, "SR-2026-0004", regularUser.Id, ServiceCategories.It, "ขอต่ออายุ License JetBrains Rider", "ใช้งานพัฒนา Backend .NET ประจำวัน", "NORMAL", today.AddDays(4), ServiceStatuses.WaitingApproval));
            }

            if (!await db.EmployeePayslips.AnyAsync(p => p.TenantId == demoTenant.Id && p.UserId == regularUser.Id, ct))
            {
                db.EmployeePayslips.AddRange(
                    EmployeePayslip.Create(demoTenant.Id, regularUser.Id, "2026-11", new DateOnly(2026, 11, 28), 38000m, 1425m, 1500m, 1280m, 750m, 1900m, true),
                    EmployeePayslip.Create(demoTenant.Id, regularUser.Id, "2026-10", new DateOnly(2026, 10, 29), 38000m, 950m, 1500m, 1210m, 750m, 1900m, true));
            }
        }

        if (!await db.ServiceResourceItems.AnyAsync(r => r.TenantId == demoTenant.Id, ct))
        {
            db.ServiceResourceItems.AddRange(
                ServiceResourceItem.Create(demoTenant.Id, ServiceCategories.It, "IT-MBP-14", "MacBook Pro 14\" (เครื่องสำรอง)", "พร้อมสายชาร์จและกระเป๋า ยืมได้สูงสุด 7 วัน", 3),
                ServiceResourceItem.Create(demoTenant.Id, ServiceCategories.It, "IT-MON-27", "จอมอนิเตอร์ Dell 27\" USB-C", "สำหรับใช้งานชั่วคราวหรือทดสอบงาน", 2),
                ServiceResourceItem.Create(demoTenant.Id, ServiceCategories.Room, "RM-BKK-A", "ห้องประชุม A (8 ที่นั่ง)", "ชั้น 12 มีจอ 65\" และระบบ Video Call", 1),
                ServiceResourceItem.Create(demoTenant.Id, ServiceCategories.Room, "RM-BKK-B", "ห้องประชุม B (4 ที่นั่ง)", "ชั้น 11 เหมาะสำหรับ 1-on-1 และสัมภาษณ์", 1),
                ServiceResourceItem.Create(demoTenant.Id, ServiceCategories.Vehicle, "CAR-VAN-01", "รถตู้บริษัท (กทม-1024)", "สำหรับเดินทางพบลูกค้าหรือกิจกรรมทีม", 1),
                ServiceResourceItem.Create(demoTenant.Id, ServiceCategories.Facility, "FAC-KEY-01", "คีย์การ์ดจอดรถชั่วคราว", "ติดต่อรับที่เคาน์เตอร์อาคารชั้น 1", 5));
        }

        // 15. Multi-team Engineering structure + loginable test accounts (idempotent for existing DBs)
        if (userRole is not null)
        {
            var hasher = new Pbkdf2PasswordHasher();
            var ceoProfile = await db.EmployeeProfiles
                .FirstOrDefaultAsync(p => p.TenantId == demoTenant.Id && p.EmployeeCode == "EMP-0001", ct);
            var engDeptHead = await db.EmployeeProfiles
                .FirstOrDefaultAsync(p => p.TenantId == demoTenant.Id && p.EmployeeCode == "EMP-0003", ct);

            if (engDeptHead is not null)
            {
                var deptHeadUser = await EnsureDemoUserAsync(
                    db, demoTenant.Id, userRole.Id, company.Id, branch.Id, hasher,
                    "thanakorn.p@stratarise.local", "ธนกร พงศ์ไพบูลย์", ct);

                engDeptHead.AssignUserAndManager(deptHeadUser.Id, ceoProfile?.Id);
                engDeptHead.UpdateRolePlacement("Engineering", "VP of Engineering (หัวหน้าแผนก)");
                await db.SaveChangesAsync(ct);

                // Team A: Platform Core
                var platformLeadUser = await EnsureDemoUserAsync(
                    db, demoTenant.Id, userRole.Id, company.Id, branch.Id, hasher,
                    "nattapong.k@stratarise.local", "ณัฐพงศ์ กิตติศักดิ์", ct);
                var platformLead = await EnsureEmployeeAsync(
                    db, demoTenant.Id, company.Id, branch.Id,
                    "EMP-0008", platformLeadUser.Id, engDeptHead.Id,
                    "ณัฐพงศ์ กิตติศักดิ์", "Nattapong Kittisak",
                    "nattapong.k@stratarise.local", "083-210-4455",
                    "Engineering", "Platform Team Lead (หัวหน้าทีม Platform)", "HQ Bangkok · ชั้น 11",
                    new DateOnly(2023, 8, 1), ct);

                var pitiphatUser = await EnsureDemoUserAsync(
                    db, demoTenant.Id, userRole.Id, company.Id, branch.Id, hasher,
                    "pitiphat.c@stratarise.local", "ปิติภัทร เจริญผล", ct);
                var pitiphatProfile = await db.EmployeeProfiles
                    .FirstOrDefaultAsync(p => p.TenantId == demoTenant.Id && p.EmployeeCode == "EMP-0006", ct);
                pitiphatProfile?.AssignUserAndManager(pitiphatUser.Id, platformLead.Id);

                var wipadaProfile = await db.EmployeeProfiles
                    .FirstOrDefaultAsync(p => p.TenantId == demoTenant.Id && p.EmployeeCode == "EMP-0007", ct);
                wipadaProfile?.AssignUserAndManager(null, platformLead.Id);

                // Team B: Mobile Experience (sibling team inside the same Engineering department)
                var mobileLeadUser = await EnsureDemoUserAsync(
                    db, demoTenant.Id, userRole.Id, company.Id, branch.Id, hasher,
                    "kanyarat.w@stratarise.local", "กัญญารัตน์ วงศ์สวัสดิ์", ct);
                var mobileLead = await EnsureEmployeeAsync(
                    db, demoTenant.Id, company.Id, branch.Id,
                    "EMP-0009", mobileLeadUser.Id, engDeptHead.Id,
                    "กัญญารัตน์ วงศ์สวัสดิ์", "Kanyarat Wongsawat",
                    "kanyarat.w@stratarise.local", "087-540-3321",
                    "Engineering", "Mobile Team Lead (หัวหน้าทีม Mobile)", "HQ Bangkok · ชั้น 11",
                    new DateOnly(2023, 9, 15), ct);

                var sarawutUser = await EnsureDemoUserAsync(
                    db, demoTenant.Id, userRole.Id, company.Id, branch.Id, hasher,
                    "sarawut.t@stratarise.local", "ศราวุธ ทองดี", ct);
                await EnsureEmployeeAsync(
                    db, demoTenant.Id, company.Id, branch.Id,
                    "EMP-0010", sarawutUser.Id, mobileLead.Id,
                    "ศราวุธ ทองดี", "Sarawut Thongdee",
                    "sarawut.t@stratarise.local", "092-118-7744",
                    "Engineering", "iOS Engineer (ทีม Mobile)", "HQ Bangkok · ชั้น 11",
                    new DateOnly(2024, 5, 6), ct);

                var pornpanUser = await EnsureDemoUserAsync(
                    db, demoTenant.Id, userRole.Id, company.Id, branch.Id, hasher,
                    "pornpan.s@stratarise.local", "พรพรรณ ศรีเจริญ", ct);
                await EnsureEmployeeAsync(
                    db, demoTenant.Id, company.Id, branch.Id,
                    "EMP-0011", pornpanUser.Id, mobileLead.Id,
                    "พรพรรณ ศรีเจริญ", "Pornpan Sricharoen",
                    "pornpan.s@stratarise.local", "094-662-1098",
                    "Engineering", "Android Engineer (ทีม Mobile)", "Hybrid · Bangkok",
                    new DateOnly(2024, 7, 1), ct);
            }
        }

        if (!await db.CoreWorkTasks.AnyAsync(t => t.TenantId == demoTenant.Id, ct))
        {
            var profiles = await db.EmployeeProfiles.AsNoTracking()
                .Where(p => p.TenantId == demoTenant.Id && p.UserId != null)
                .ToListAsync(ct);

            var ceoProfile = profiles.FirstOrDefault(p => p.EmployeeCode == "EMP-0001");
            var engLeadProfile = profiles.FirstOrDefault(p => p.EmployeeCode == "EMP-0003");
            var userProfile = profiles.FirstOrDefault(p => p.EmployeeCode == "EMP-0007");
            var webLeadProfile = profiles.FirstOrDefault(p => p.EmployeeCode == "EMP-0008");

            if (webLeadProfile is not null && userProfile is not null)
            {
                var t1 = CoreWorkTask.Create(
                    demoTenant.Id, "TSK-0001", WorkTaskTypes.Assigned, WorkTaskPriorities.High,
                    "ตรวจสอบหน้า Landing Page เวอร์ชันใหม่ก่อนปล่อยขึ้น Production",
                    "เช็กความถูกต้องของข้อความ ราคา และหน้าจอบนมือถือ พร้อมแนบภาพหน้าจอหลังตรวจเสร็จ",
                    webLeadProfile.UserId!.Value, webLeadProfile.Id, webLeadProfile.FullNameTh, webLeadProfile.DepartmentName,
                    userProfile.UserId!.Value, userProfile.Id, userProfile.FullNameTh, userProfile.DepartmentName,
                    now.AddDays(2));
                db.CoreWorkTasks.Add(t1);
            }

            if (ceoProfile is not null && userProfile is not null)
            {
                var t2 = CoreWorkTask.Create(
                    demoTenant.Id, "TSK-0002", WorkTaskTypes.ReviewRequest, WorkTaskPriorities.Medium,
                    "ฝากตรวจเอกสารสรุปผลไตรมาส Q4 ฝั่งระบบภายใน",
                    "แผนกบริหารฝากตรวจความถูกต้องของตัวเลข SLA และความพร้อมระบบก่อนนำเข้าประชุมผู้บริหาร",
                    ceoProfile.UserId!.Value, ceoProfile.Id, ceoProfile.FullNameTh, ceoProfile.DepartmentName,
                    userProfile.UserId!.Value, userProfile.Id, userProfile.FullNameTh, userProfile.DepartmentName,
                    now.AddDays(4));
                t2.Start();
                db.CoreWorkTasks.Add(t2);
            }

            if (engLeadProfile is not null && ceoProfile is not null)
            {
                var t3 = CoreWorkTask.Create(
                    demoTenant.Id, "TSK-0003", WorkTaskTypes.ReviewRequest, WorkTaskPriorities.High,
                    "ฝากตรวจเอกสารอนุมัติงบอัปเกรดเซิร์ฟเวอร์ปี 2027",
                    "แนบตารางเปรียบเทียบราคา Cloud และแผนย้ายระบบเรียบร้อยแล้ว รอฝ่ายบริหารตรวจรับรอง",
                    engLeadProfile.UserId!.Value, engLeadProfile.Id, engLeadProfile.FullNameTh, engLeadProfile.DepartmentName,
                    ceoProfile.UserId!.Value, ceoProfile.Id, ceoProfile.FullNameTh, ceoProfile.DepartmentName,
                    now.AddDays(1));
                t3.Start();
                t3.Submit("แนบเอกสารเปรียบเทียบราคา Cloud ครบ 3 เจ้าแล้วครับ");
                db.CoreWorkTasks.Add(t3);
            }

            if (webLeadProfile is not null && userProfile is not null)
            {
                var t4 = CoreWorkTask.Create(
                    demoTenant.Id, "TSK-0004", WorkTaskTypes.Assigned, WorkTaskPriorities.Low,
                    "อัปเดตคู่มือ Deploy ระบบบน Wiki ภายในทีม",
                    "เพิ่มขั้นตอนตรวจสอบ Docker health check และวิธี rollback เวอร์ชัน",
                    webLeadProfile.UserId!.Value, webLeadProfile.Id, webLeadProfile.FullNameTh, webLeadProfile.DepartmentName,
                    userProfile.UserId!.Value, userProfile.Id, userProfile.FullNameTh, userProfile.DepartmentName,
                    now.AddDays(-1));
                t4.Start();
                t4.Submit("อัปเดตคู่มือเสร็จแล้วครับ");
                t4.Approve("ชัดเจนมากครับ พร้อมใช้งาน");
                db.CoreWorkTasks.Add(t4);
            }
        }

        await db.SaveChangesAsync(ct);
        await tx.CommitAsync(ct);
        tenantContext.SetTenant(null);
    }

    private static async Task<User> EnsureDemoUserAsync(
        AppDbContext db,
        Guid tenantId,
        Guid roleId,
        Guid companyId,
        Guid branchId,
        Pbkdf2PasswordHasher hasher,
        string email,
        string displayName,
        CancellationToken ct)
    {
        var user = await db.Users.FirstOrDefaultAsync(u => u.Email == email, ct);
        if (user is null)
        {
            user = User.Create(
                tenantId: tenantId,
                email: email,
                passwordHash: hasher.Hash("StrataRise!Dev2026"),
                displayName: displayName,
                userType: UserType.TenantUser);
            db.Users.Add(user);
            await db.SaveChangesAsync(ct);
        }

        if (!await db.UserRoles.AnyAsync(ur => ur.TenantId == tenantId && ur.UserId == user.Id && ur.RoleId == roleId, ct))
        {
            db.UserRoles.Add(UserRole.Create(tenantId, user.Id, roleId, companyId, branchId));
        }

        if (!await db.UserPreferences.AnyAsync(p => p.TenantId == tenantId && p.UserId == user.Id, ct))
        {
            db.UserPreferences.Add(UserPreference.CreateDefault(tenantId, user.Id));
        }

        return user;
    }

    private static async Task<EmployeeProfile> EnsureEmployeeAsync(
        AppDbContext db,
        Guid tenantId,
        Guid companyId,
        Guid branchId,
        string employeeCode,
        Guid userId,
        Guid? managerProfileId,
        string fullNameTh,
        string fullNameEn,
        string email,
        string phone,
        string departmentName,
        string positionTitle,
        string workLocation,
        DateOnly joinedDate,
        CancellationToken ct)
    {
        var existing = await db.EmployeeProfiles
            .FirstOrDefaultAsync(p => p.TenantId == tenantId && p.EmployeeCode == employeeCode, ct);

        if (existing is not null)
        {
            existing.AssignUserAndManager(userId, managerProfileId);
            existing.UpdateRolePlacement(departmentName, positionTitle);
            return existing;
        }

        var profile = EmployeeProfile.Create(
            tenantId, companyId, branchId, userId, managerProfileId,
            employeeCode, fullNameTh, fullNameEn, email, phone,
            departmentName, positionTitle, workLocation, joinedDate, EmploymentStatuses.Active);
        db.EmployeeProfiles.Add(profile);
        await db.SaveChangesAsync(ct);
        return profile;
    }
}
