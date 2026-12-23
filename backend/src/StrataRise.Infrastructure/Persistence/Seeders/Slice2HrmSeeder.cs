using Microsoft.EntityFrameworkCore;
using StrataRise.Application.Common.Interfaces;
using StrataRise.Domain.Entities.Hrm;

namespace StrataRise.Infrastructure.Persistence.Seeders;

/// <summary>
/// Idempotent Slice 2 HRM & Payroll baseline seeder for the demo tenant.
/// </summary>
public static class Slice2HrmSeeder
{
    public static async Task SeedAsync(
        AppDbContext dbContext,
        ITenantContext tenantContext,
        CancellationToken cancellationToken = default)
    {
        var demoTenant = await dbContext.Tenants
            .FirstOrDefaultAsync(t => t.Slug == "stratarise-demo", cancellationToken);

        if (demoTenant is null)
        {
            return;
        }

        await using var transaction = await dbContext.Database.BeginTransactionAsync(cancellationToken);
        tenantContext.SetTenant(demoTenant.Id);

        if (!await dbContext.HrmPositions.AnyAsync(cancellationToken))
        {
            dbContext.HrmPositions.AddRange(
                HrmPosition.Create(demoTenant.Id, "Engineering", "POS-ENG-01", "วิศวกรซอฟต์แวร์อาวุโส", "Senior Software Engineer", "L4", 4, 2, 65000m, 110000m),
                HrmPosition.Create(demoTenant.Id, "Human Resources", "POS-HR-01", "ผู้เชี่ยวชาญฝ่ายบุคคล", "HR Specialist", "L3", 2, 2, 38000m, 58000m),
                HrmPosition.Create(demoTenant.Id, "Operations", "POS-OPS-01", "ผู้จัดการฝ่ายปฏิบัติการ", "Operations Manager", "L5", 2, 1, 75000m, 120000m),
                HrmPosition.Create(demoTenant.Id, "Finance", "POS-FIN-01", "นักบัญชีอาวุโส", "Senior Accountant", "L4", 2, 1, 48000m, 75000m));
        }

        if (!await dbContext.HrmContingentWorkers.AnyAsync(cancellationToken))
        {
            dbContext.HrmContingentWorkers.AddRange(
                HrmContingentWorker.Create(demoTenant.Id, "CT-2026-001", "Narin Wattana", "ThaiTech Outsource", "OUTSOURCE", "Engineering", 3200m, new DateOnly(2026, 10, 1), new DateOnly(2027, 3, 31)),
                HrmContingentWorker.Create(demoTenant.Id, "CT-2026-002", "Kanya Boonma", "Direct Freelance", "FREELANCE", "Marketing", 2500m, new DateOnly(2026, 11, 1), new DateOnly(2027, 1, 31)));
        }

        if (!await dbContext.HrmShiftAssignments.AnyAsync(cancellationToken))
        {
            var today = DateOnly.FromDateTime(DateTime.UtcNow);
            dbContext.HrmShiftAssignments.AddRange(
                HrmShiftAssignment.Create(demoTenant.Id, null, "Somchai Jaidee", "Operations", today, "DAY-A", "Day Shift A", "08:30", "17:30"),
                HrmShiftAssignment.Create(demoTenant.Id, null, "Suda Rakthai", "Human Resources", today, "FLEX", "Flexible Core", "09:30", "18:30"),
                HrmShiftAssignment.Create(demoTenant.Id, null, "Preecha Srisuk", "Engineering", today.AddDays(1), "DAY-B", "Day Shift B", "09:00", "18:00"));
        }

        if (!await dbContext.HrmEmployeeLoans.AnyAsync(cancellationToken))
        {
            dbContext.HrmEmployeeLoans.AddRange(
                HrmEmployeeLoan.Create(demoTenant.Id, null, "Somchai Jaidee", "LN-2026-001", "WELFARE", 60000m, 42000m, 3000m),
                HrmEmployeeLoan.Create(demoTenant.Id, null, "Preecha Srisuk", "LN-2026-002", "EMERGENCY", 20000m, 12000m, 2000m));
        }

        if (!await dbContext.HrmPayrollRuns.AnyAsync(cancellationToken))
        {
            dbContext.HrmPayrollRuns.AddRange(
                HrmPayrollRun.Create(demoTenant.Id, "2026-11", new DateOnly(2026, 11, 28), 6, 360000m, 4500m, 14800m, 18000m, 5000m, 317700m, HrmPayrollStatuses.Paid));
        }

        if (!await dbContext.HrmJobOpenings.AnyAsync(cancellationToken))
        {
            var engOpening = HrmJobOpening.Create(demoTenant.Id, "REQ-2026-01", "Full-Stack .NET / Angular Engineer", "Engineering", 2);
            var hrOpening = HrmJobOpening.Create(demoTenant.Id, "REQ-2026-02", "Talent Acquisition Partner", "Human Resources", 1);
            dbContext.HrmJobOpenings.AddRange(engOpening, hrOpening);
            await dbContext.SaveChangesAsync(cancellationToken);

            if (!await dbContext.HrmCandidates.AnyAsync(cancellationToken))
            {
                dbContext.HrmCandidates.AddRange(
                    HrmCandidate.Create(demoTenant.Id, engOpening.Id, "Anan Chaiyaporn", "anan.c@example.com", HrmCandidateStages.Interview, 86, "Strong Clean Arch & PostgreSQL"),
                    HrmCandidate.Create(demoTenant.Id, engOpening.Id, "Mali Sirisuk", "mali.s@example.com", HrmCandidateStages.Screening, 78, "Good Angular Signals experience"),
                    HrmCandidate.Create(demoTenant.Id, hrOpening.Id, "Ploy Niran", "ploy.n@example.com", HrmCandidateStages.Offer, 91, "Tech recruiting specialist"));
            }
        }

        if (!await dbContext.HrmOnboardingTasks.AnyAsync(cancellationToken))
        {
            var due = DateOnly.FromDateTime(DateTime.UtcNow.AddDays(5));
            dbContext.HrmOnboardingTasks.AddRange(
                HrmOnboardingTask.Create(demoTenant.Id, "Ploy Niran", HrmFlowTypes.Onboarding, "Provision laptop & corporate email", "IT", due, true),
                HrmOnboardingTask.Create(demoTenant.Id, "Ploy Niran", HrmFlowTypes.Onboarding, "Complete payroll & SSO registration", "HR", due, false),
                HrmOnboardingTask.Create(demoTenant.Id, "Wichai Pong", HrmFlowTypes.Offboarding, "Revoke access & collect badge", "IT", due, false));
        }

        if (!await dbContext.HrmTrainingCourses.AnyAsync(cancellationToken))
        {
            dbContext.HrmTrainingCourses.AddRange(
                HrmTrainingCourse.Create(demoTenant.Id, "LMS-SEC-01", "PDPA & Data Security Essentials", "COMPLIANCE", 2.5m, 18, 88.5m),
                HrmTrainingCourse.Create(demoTenant.Id, "LMS-LDR-02", "Feedback & Coaching for Leads", "LEADERSHIP", 6.0m, 8, 62.5m));
        }

        if (!await dbContext.HrmEngagementSurveys.AnyAsync(cancellationToken))
        {
            dbContext.HrmEngagementSurveys.AddRange(
                HrmEngagementSurvey.Create(demoTenant.Id, "ENG-2026-Q4", "Q4 Workplace Pulse Survey", "2026-Q4", 24, 4.35m, "ACTIVE"),
                HrmEngagementSurvey.Create(demoTenant.Id, "ENG-2026-Q3", "Q3 Workplace Pulse Survey", "2026-Q3", 22, 4.12m, "CLOSED"));
        }

        if (!await dbContext.HrmComplianceRecords.AnyAsync(cancellationToken))
        {
            var today = DateOnly.FromDateTime(DateTime.UtcNow);
            dbContext.HrmComplianceRecords.AddRange(
                HrmComplianceRecord.Create(demoTenant.Id, HrmComplianceRecordTypes.Welfare, "WLF-2026-01", "Annual Health Checkup Entitlement", "All Permanent Staff", "LOW", "ACTIVE", today, "1,500 THB annual package"),
                HrmComplianceRecord.Create(demoTenant.Id, HrmComplianceRecordTypes.LaborLaw, "LAW-2026-01", "Disability Hiring Ratio (1:100)", "Corporate Compliance", "MEDIUM", "COMPLIANT", today, "Meets Thailand Labor Protection requirement"),
                HrmComplianceRecord.Create(demoTenant.Id, HrmComplianceRecordTypes.Disciplinary, "DSC-2026-01", "Verbal Warning — Late Clock-In", "Operations Shift B", "LOW", "CLOSED", today.AddDays(-14), "Resolved after coaching"));
        }

        if (!await dbContext.HrmKpiCycles.AnyAsync(cancellationToken))
        {
            var cycle = HrmKpiCycle.Create(
                demoTenant.Id,
                "KPI-2026-Q4",
                "การประเมินผลงานและโหวต 360 ประจำไตรมาส 4/2569",
                "ประเมินร่วมกันระหว่างทีมและหัวหน้างาน โดยนำผลโหวตมารวมกับเวลาเข้างานและงานที่ตรวจรับผ่านจริง",
                new DateOnly(2026, 10, 1),
                new DateOnly(2026, 12, 31),
                HrmKpiCycleStatuses.Open,
                HrmKpiEvaluationModes.Mode360,
                "ALL");
            dbContext.HrmKpiCycles.Add(cycle);
            await dbContext.SaveChangesAsync(cancellationToken);

            var c1 = HrmKpiCriterion.Create(demoTenant.Id, cycle.Id, "คุณภาพงานและความรับผิดชอบ", "ส่งมอบงานถูกต้องตามมาตรฐานและรับผิดชอบต่อผลลัพธ์", 30m, 5m, 1);
            var c2 = HrmKpiCriterion.Create(demoTenant.Id, cycle.Id, "การทำงานร่วมกับทีมและสื่อสาร", "ประสานงานชัดเจน ช่วยเหลือเพื่อนร่วมทีมข้ามแผนก", 25m, 5m, 2);
            var c3 = HrmKpiCriterion.Create(demoTenant.Id, cycle.Id, "การแก้ปัญหาและความคิดริเริ่ม", "เสนอทางออกและปรับปรุงกระบวนการทำงานให้ดีขึ้น", 25m, 5m, 3);
            var c4 = HrmKpiCriterion.Create(demoTenant.Id, cycle.Id, "วินัยและการส่งมอบตรงเวลา", "รักษาเวลาและบริหารกำหนดส่งมอบงานได้ดี", 20m, 5m, 4);
            dbContext.HrmKpiCriteria.AddRange(c1, c2, c3, c4);
            await dbContext.SaveChangesAsync(cancellationToken);

            var profiles = await dbContext.EmployeeProfiles.AsNoTracking()
                .Where(p => p.TenantId == demoTenant.Id)
                .OrderBy(p => p.EmployeeCode)
                .Take(6)
                .ToListAsync(cancellationToken);

            decimal[] scoreBases = [4.5m, 4.2m, 4.8m, 4.0m, 4.4m, 3.8m];
            for (var i = 0; i < profiles.Count; i++)
            {
                var emp = profiles[i];
                var b = scoreBases[i % scoreBases.Length];
                dbContext.HrmKpiSubmissions.AddRange(
                    HrmKpiSubmission.Create(demoTenant.Id, cycle.Id, c1.Id, null, "ระบบประเมินตัวอย่าง", emp.Id, emp.FullNameTh, HrmKpiEvaluationModes.Manager, Math.Min(5m, b + 0.2m), 5m, "ผลงานชัดเจน"),
                    HrmKpiSubmission.Create(demoTenant.Id, cycle.Id, c2.Id, null, "ระบบประเมินตัวอย่าง", emp.Id, emp.FullNameTh, HrmKpiEvaluationModes.Peer, b, 5m, "สื่อสารดีมาก"),
                    HrmKpiSubmission.Create(demoTenant.Id, cycle.Id, c3.Id, null, "ระบบประเมินตัวอย่าง", emp.Id, emp.FullNameTh, HrmKpiEvaluationModes.Manager, Math.Max(1m, b - 0.1m), 5m, "เสนอไอเดียดี"),
                    HrmKpiSubmission.Create(demoTenant.Id, cycle.Id, c4.Id, null, "ระบบประเมินตัวอย่าง", emp.Id, emp.FullNameTh, HrmKpiEvaluationModes.Peer, Math.Min(5m, b + 0.1m), 5m, "ตรงต่อเวลา"));
            }
        }

        await dbContext.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);
    }
}
