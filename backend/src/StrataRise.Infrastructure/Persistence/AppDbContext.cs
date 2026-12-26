using Microsoft.EntityFrameworkCore;
using StrataRise.Application.Common.Interfaces;
using StrataRise.Domain.Entities.Core;
using StrataRise.Domain.Entities.Erp;
using StrataRise.Domain.Entities.Hrm;
using StrataRise.Domain.Entities.Identity;
using StrataRise.Domain.Entities.Ops;
using StrataRise.Domain.Entities.Platform;
using StrataRise.Domain.Entities.Tenancy;

namespace StrataRise.Infrastructure.Persistence;

/// <summary>
/// Primary EF Core DbContext configured for PostgreSQL (snake_case) with Defense-in-Depth tenant filters.
/// </summary>
public sealed class AppDbContext : DbContext, IAppDbContext
{
    private readonly ITenantContext _tenantContext;

    public AppDbContext(
        DbContextOptions<AppDbContext> options,
        ITenantContext? tenantContext = null)
        : base(options)
    {
        _tenantContext = tenantContext ?? new TenantContext();
    }

    public DbSet<Tenant> Tenants => Set<Tenant>();
    public DbSet<TenantModuleEntitlement> TenantModuleEntitlements => Set<TenantModuleEntitlement>();
    public DbSet<Company> Companies => Set<Company>();
    public DbSet<Branch> Branches => Set<Branch>();

    public DbSet<User> Users => Set<User>();
    public DbSet<UserSession> UserSessions => Set<UserSession>();
    public DbSet<Role> Roles => Set<Role>();
    public DbSet<Permission> Permissions => Set<Permission>();
    public DbSet<RolePermission> RolePermissions => Set<RolePermission>();
    public DbSet<RoleParent> RoleParents => Set<RoleParent>();
    public DbSet<UserRole> UserRoles => Set<UserRole>();

    public DbSet<SystemConfig> SystemConfigs => Set<SystemConfig>();
    public DbSet<DocumentSequence> DocumentSequences => Set<DocumentSequence>();
    public DbSet<AuditLog> AuditLogs => Set<AuditLog>();
    public DbSet<TenantApiKey> TenantApiKeys => Set<TenantApiKey>();
    public DbSet<TenantWebhook> TenantWebhooks => Set<TenantWebhook>();
    public DbSet<SaasInvoice> SaasInvoices => Set<SaasInvoice>();

    // Slice 1: Zone B Core Employee Portal
    public DbSet<EmployeeProfile> EmployeeProfiles => Set<EmployeeProfile>();
    public DbSet<AttendanceRecord> AttendanceRecords => Set<AttendanceRecord>();
    public DbSet<ShiftSwapRequest> ShiftSwapRequests => Set<ShiftSwapRequest>();
    public DbSet<LeaveRequest> LeaveRequests => Set<LeaveRequest>();
    public DbSet<ApprovalDelegation> ApprovalDelegations => Set<ApprovalDelegation>();
    public DbSet<ServiceRequest> ServiceRequests => Set<ServiceRequest>();
    public DbSet<ExpenseClaim> ExpenseClaims => Set<ExpenseClaim>();
    public DbSet<VaultDocument> VaultDocuments => Set<VaultDocument>();
    public DbSet<VaultDocumentAck> VaultDocumentAcks => Set<VaultDocumentAck>();
    public DbSet<DocumentAttachment> DocumentAttachments => Set<DocumentAttachment>();
    public DbSet<CoreWorkTask> CoreWorkTasks => Set<CoreWorkTask>();
    public DbSet<GoalItem> GoalItems => Set<GoalItem>();
    public DbSet<KnowledgeArticle> KnowledgeArticles => Set<KnowledgeArticle>();
    public DbSet<UserPreference> UserPreferences => Set<UserPreference>();
    public DbSet<PersonalChangeRequest> PersonalChangeRequests => Set<PersonalChangeRequest>();
    public DbSet<HelpGuideItem> HelpGuideItems => Set<HelpGuideItem>();
    public DbSet<OvertimeRequest> OvertimeRequests => Set<OvertimeRequest>();
    public DbSet<EmployeePayslip> EmployeePayslips => Set<EmployeePayslip>();
    public DbSet<ServiceResourceItem> ServiceResourceItems => Set<ServiceResourceItem>();

    // Slice 2: Zone C HRM & Payroll Module
    public DbSet<HrmPosition> HrmPositions => Set<HrmPosition>();
    public DbSet<HrmContingentWorker> HrmContingentWorkers => Set<HrmContingentWorker>();
    public DbSet<HrmShiftAssignment> HrmShiftAssignments => Set<HrmShiftAssignment>();
    public DbSet<HrmPayrollRun> HrmPayrollRuns => Set<HrmPayrollRun>();
    public DbSet<HrmEmployeeLoan> HrmEmployeeLoans => Set<HrmEmployeeLoan>();
    public DbSet<HrmJobOpening> HrmJobOpenings => Set<HrmJobOpening>();
    public DbSet<HrmCandidate> HrmCandidates => Set<HrmCandidate>();
    public DbSet<HrmOnboardingTask> HrmOnboardingTasks => Set<HrmOnboardingTask>();
    public DbSet<HrmTrainingCourse> HrmTrainingCourses => Set<HrmTrainingCourse>();
    public DbSet<HrmEngagementSurvey> HrmEngagementSurveys => Set<HrmEngagementSurvey>();
    public DbSet<HrmComplianceRecord> HrmComplianceRecords => Set<HrmComplianceRecord>();
    public DbSet<HrmKpiCycle> HrmKpiCycles => Set<HrmKpiCycle>();
    public DbSet<HrmKpiCriterion> HrmKpiCriteria => Set<HrmKpiCriterion>();
    public DbSet<HrmKpiSubmission> HrmKpiSubmissions => Set<HrmKpiSubmission>();
    public DbSet<HrmCalendarEvent> HrmCalendarEvents => Set<HrmCalendarEvent>();
    public DbSet<HrmBenefitItem> HrmBenefitItems => Set<HrmBenefitItem>();
    public DbSet<HrmInternshipConfig> HrmInternshipConfigs => Set<HrmInternshipConfig>();
    public DbSet<HrmInternship> HrmInternships => Set<HrmInternship>();
    public DbSet<HrmInternshipCertificate> HrmInternshipCertificates => Set<HrmInternshipCertificate>();
    public DbSet<HrmMentorAssignment> HrmMentorAssignments => Set<HrmMentorAssignment>();
    public DbSet<HrmProbationEvaluation> HrmProbationEvaluations => Set<HrmProbationEvaluation>();
    public DbSet<UserNotification> UserNotifications => Set<UserNotification>();
    public DbSet<HrmEmployeeTaxProfile> HrmEmployeeTaxProfiles => Set<HrmEmployeeTaxProfile>();
    public DbSet<HrmJobOffer> HrmJobOffers => Set<HrmJobOffer>();

    // Slice 3: Zone C Core ERP Operations (Sales, Procurement, Inventory, Accounting)
    public DbSet<ErpBusinessPartner> ErpBusinessPartners => Set<ErpBusinessPartner>();
    public DbSet<ErpDealLead> ErpDealLeads => Set<ErpDealLead>();
    public DbSet<ErpSalesDocument> ErpSalesDocuments => Set<ErpSalesDocument>();
    public DbSet<ErpSalesDocItem> ErpSalesDocItems => Set<ErpSalesDocItem>();
    public DbSet<ErpSalesTarget> ErpSalesTargets => Set<ErpSalesTarget>();
    public DbSet<CrmPartnerContact> CrmPartnerContacts => Set<CrmPartnerContact>();
    public DbSet<CrmActivity> CrmActivities => Set<CrmActivity>();
    public DbSet<ErpPurchaseDocument> ErpPurchaseDocuments => Set<ErpPurchaseDocument>();
    public DbSet<ErpInventoryItem> ErpInventoryItems => Set<ErpInventoryItem>();
    public DbSet<ErpStockMovement> ErpStockMovements => Set<ErpStockMovement>();
    public DbSet<ErpCycleCount> ErpCycleCounts => Set<ErpCycleCount>();
    public DbSet<ErpJournalEntry> ErpJournalEntries => Set<ErpJournalEntry>();
    public DbSet<ErpLedgerInvoice> ErpLedgerInvoices => Set<ErpLedgerInvoice>();
    public DbSet<ErpTaxAssetRecord> ErpTaxAssetRecords => Set<ErpTaxAssetRecord>();
    public DbSet<ErpBudgetControl> ErpBudgetControls => Set<ErpBudgetControl>();

    // Slices 4-6: Industry, Support, Growth, POS & Executive
    public DbSet<OpsSupportTicket> OpsSupportTickets => Set<OpsSupportTicket>();
    public DbSet<OpsBomRouting> OpsBomRoutings => Set<OpsBomRouting>();
    public DbSet<OpsWorkOrder> OpsWorkOrders => Set<OpsWorkOrder>();
    public DbSet<OpsQualityRecord> OpsQualityRecords => Set<OpsQualityRecord>();
    public DbSet<OpsLegalRecord> OpsLegalRecords => Set<OpsLegalRecord>();
    public DbSet<OpsFacilityRecord> OpsFacilityRecords => Set<OpsFacilityRecord>();
    public DbSet<OpsMarketingItem> OpsMarketingItems => Set<OpsMarketingItem>();
    public DbSet<OpsCreativeItem> OpsCreativeItems => Set<OpsCreativeItem>();
    public DbSet<OpsProjectItem> OpsProjectItems => Set<OpsProjectItem>();
    public DbSet<OpsPosTransaction> OpsPosTransactions => Set<OpsPosTransaction>();

    public Task<bool> CanConnectAsync(CancellationToken cancellationToken = default)
    {
        return Database.CanConnectAsync(cancellationToken);
    }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);
        modelBuilder.ApplyConfigurationsFromAssembly(typeof(AppDbContext).Assembly);

        // Soft-delete filters on global tables
        modelBuilder.Entity<Tenant>().HasQueryFilter(e => !e.IsDeleted);
        modelBuilder.Entity<User>().HasQueryFilter(e => !e.IsDeleted);
        modelBuilder.Entity<UserSession>().HasQueryFilter(e => !e.IsDeleted);
        modelBuilder.Entity<Permission>().HasQueryFilter(e => !e.IsDeleted);

        // Defense-in-depth tenant + soft-delete filters on RLS-protected tables
        modelBuilder.Entity<TenantModuleEntitlement>().HasQueryFilter(e =>
            !e.IsDeleted && (!_tenantContext.CurrentTenantId.HasValue || e.TenantId == _tenantContext.CurrentTenantId.GetValueOrDefault()));
        modelBuilder.Entity<Company>().HasQueryFilter(e =>
            !e.IsDeleted && (!_tenantContext.CurrentTenantId.HasValue || e.TenantId == _tenantContext.CurrentTenantId.GetValueOrDefault()));
        modelBuilder.Entity<Branch>().HasQueryFilter(e =>
            !e.IsDeleted && (!_tenantContext.CurrentTenantId.HasValue || e.TenantId == _tenantContext.CurrentTenantId.GetValueOrDefault()));
        modelBuilder.Entity<Role>().HasQueryFilter(e =>
            !e.IsDeleted && (!_tenantContext.CurrentTenantId.HasValue || e.TenantId == _tenantContext.CurrentTenantId.GetValueOrDefault()));
        modelBuilder.Entity<RoleParent>().HasQueryFilter(e =>
            !_tenantContext.CurrentTenantId.HasValue || e.TenantId == _tenantContext.CurrentTenantId.GetValueOrDefault());
        modelBuilder.Entity<UserRole>().HasQueryFilter(e =>
            !e.IsDeleted && (!_tenantContext.CurrentTenantId.HasValue || e.TenantId == _tenantContext.CurrentTenantId.GetValueOrDefault()));
        modelBuilder.Entity<SystemConfig>().HasQueryFilter(e =>
            !e.IsDeleted && (!_tenantContext.CurrentTenantId.HasValue || e.TenantId == _tenantContext.CurrentTenantId.GetValueOrDefault()));
        modelBuilder.Entity<DocumentSequence>().HasQueryFilter(e =>
            !e.IsDeleted && (!_tenantContext.CurrentTenantId.HasValue || e.TenantId == _tenantContext.CurrentTenantId.GetValueOrDefault()));
        modelBuilder.Entity<TenantApiKey>().HasQueryFilter(e =>
            !e.IsDeleted && (!_tenantContext.CurrentTenantId.HasValue || e.TenantId == _tenantContext.CurrentTenantId.GetValueOrDefault()));
        modelBuilder.Entity<TenantWebhook>().HasQueryFilter(e =>
            !e.IsDeleted && (!_tenantContext.CurrentTenantId.HasValue || e.TenantId == _tenantContext.CurrentTenantId.GetValueOrDefault()));
        modelBuilder.Entity<SaasInvoice>().HasQueryFilter(e =>
            !e.IsDeleted && (!_tenantContext.CurrentTenantId.HasValue || e.TenantId == _tenantContext.CurrentTenantId.GetValueOrDefault()));
        modelBuilder.Entity<AuditLog>().HasQueryFilter(e =>
            !e.IsDeleted && (!_tenantContext.CurrentTenantId.HasValue || e.TenantId == _tenantContext.CurrentTenantId.GetValueOrDefault()));

        // Slice 1: Zone B Core Employee Portal RLS query filters
        modelBuilder.Entity<EmployeeProfile>().HasQueryFilter(e =>
            !e.IsDeleted && (!_tenantContext.CurrentTenantId.HasValue || e.TenantId == _tenantContext.CurrentTenantId.GetValueOrDefault()));
        modelBuilder.Entity<AttendanceRecord>().HasQueryFilter(e =>
            !e.IsDeleted && (!_tenantContext.CurrentTenantId.HasValue || e.TenantId == _tenantContext.CurrentTenantId.GetValueOrDefault()));
        modelBuilder.Entity<ShiftSwapRequest>().HasQueryFilter(e =>
            !e.IsDeleted && (!_tenantContext.CurrentTenantId.HasValue || e.TenantId == _tenantContext.CurrentTenantId.GetValueOrDefault()));
        modelBuilder.Entity<LeaveRequest>().HasQueryFilter(e =>
            !e.IsDeleted && (!_tenantContext.CurrentTenantId.HasValue || e.TenantId == _tenantContext.CurrentTenantId.GetValueOrDefault()));
        modelBuilder.Entity<ApprovalDelegation>().HasQueryFilter(e =>
            !e.IsDeleted && (!_tenantContext.CurrentTenantId.HasValue || e.TenantId == _tenantContext.CurrentTenantId.GetValueOrDefault()));
        modelBuilder.Entity<ServiceRequest>().HasQueryFilter(e =>
            !e.IsDeleted && (!_tenantContext.CurrentTenantId.HasValue || e.TenantId == _tenantContext.CurrentTenantId.GetValueOrDefault()));
        modelBuilder.Entity<ExpenseClaim>().HasQueryFilter(e =>
            !e.IsDeleted && (!_tenantContext.CurrentTenantId.HasValue || e.TenantId == _tenantContext.CurrentTenantId.GetValueOrDefault()));
        modelBuilder.Entity<VaultDocument>().HasQueryFilter(e =>
            !e.IsDeleted && (!_tenantContext.CurrentTenantId.HasValue || e.TenantId == _tenantContext.CurrentTenantId.GetValueOrDefault()));
        modelBuilder.Entity<VaultDocumentAck>().HasQueryFilter(e =>
            !e.IsDeleted && (!_tenantContext.CurrentTenantId.HasValue || e.TenantId == _tenantContext.CurrentTenantId.GetValueOrDefault()));
        modelBuilder.Entity<GoalItem>().HasQueryFilter(e =>
            !e.IsDeleted && (!_tenantContext.CurrentTenantId.HasValue || e.TenantId == _tenantContext.CurrentTenantId.GetValueOrDefault()));
        modelBuilder.Entity<KnowledgeArticle>().HasQueryFilter(e =>
            !e.IsDeleted && (!_tenantContext.CurrentTenantId.HasValue || e.TenantId == _tenantContext.CurrentTenantId.GetValueOrDefault()));
        modelBuilder.Entity<UserPreference>().HasQueryFilter(e =>
            !e.IsDeleted && (!_tenantContext.CurrentTenantId.HasValue || e.TenantId == _tenantContext.CurrentTenantId.GetValueOrDefault()));
        modelBuilder.Entity<PersonalChangeRequest>().HasQueryFilter(e =>
            !e.IsDeleted && (!_tenantContext.CurrentTenantId.HasValue || e.TenantId == _tenantContext.CurrentTenantId.GetValueOrDefault()));
        modelBuilder.Entity<HelpGuideItem>().HasQueryFilter(e =>
            !e.IsDeleted && (!_tenantContext.CurrentTenantId.HasValue || e.TenantId == _tenantContext.CurrentTenantId.GetValueOrDefault()));
        modelBuilder.Entity<OvertimeRequest>().HasQueryFilter(e =>
            !e.IsDeleted && (!_tenantContext.CurrentTenantId.HasValue || e.TenantId == _tenantContext.CurrentTenantId.GetValueOrDefault()));
        modelBuilder.Entity<EmployeePayslip>().HasQueryFilter(e =>
            !e.IsDeleted && (!_tenantContext.CurrentTenantId.HasValue || e.TenantId == _tenantContext.CurrentTenantId.GetValueOrDefault()));
        modelBuilder.Entity<ServiceResourceItem>().HasQueryFilter(e =>
            !e.IsDeleted && (!_tenantContext.CurrentTenantId.HasValue || e.TenantId == _tenantContext.CurrentTenantId.GetValueOrDefault()));

        // Slice 2: Zone C HRM & Payroll RLS query filters
        modelBuilder.Entity<HrmPosition>().HasQueryFilter(e =>
            !e.IsDeleted && (!_tenantContext.CurrentTenantId.HasValue || e.TenantId == _tenantContext.CurrentTenantId.GetValueOrDefault()));
        modelBuilder.Entity<HrmContingentWorker>().HasQueryFilter(e =>
            !e.IsDeleted && (!_tenantContext.CurrentTenantId.HasValue || e.TenantId == _tenantContext.CurrentTenantId.GetValueOrDefault()));
        modelBuilder.Entity<HrmShiftAssignment>().HasQueryFilter(e =>
            !e.IsDeleted && (!_tenantContext.CurrentTenantId.HasValue || e.TenantId == _tenantContext.CurrentTenantId.GetValueOrDefault()));
        modelBuilder.Entity<HrmPayrollRun>().HasQueryFilter(e =>
            !e.IsDeleted && (!_tenantContext.CurrentTenantId.HasValue || e.TenantId == _tenantContext.CurrentTenantId.GetValueOrDefault()));
        modelBuilder.Entity<HrmEmployeeLoan>().HasQueryFilter(e =>
            !e.IsDeleted && (!_tenantContext.CurrentTenantId.HasValue || e.TenantId == _tenantContext.CurrentTenantId.GetValueOrDefault()));
        modelBuilder.Entity<HrmJobOpening>().HasQueryFilter(e =>
            !e.IsDeleted && (!_tenantContext.CurrentTenantId.HasValue || e.TenantId == _tenantContext.CurrentTenantId.GetValueOrDefault()));
        modelBuilder.Entity<HrmCandidate>().HasQueryFilter(e =>
            !e.IsDeleted && (!_tenantContext.CurrentTenantId.HasValue || e.TenantId == _tenantContext.CurrentTenantId.GetValueOrDefault()));
        modelBuilder.Entity<HrmOnboardingTask>().HasQueryFilter(e =>
            !e.IsDeleted && (!_tenantContext.CurrentTenantId.HasValue || e.TenantId == _tenantContext.CurrentTenantId.GetValueOrDefault()));
        modelBuilder.Entity<HrmTrainingCourse>().HasQueryFilter(e =>
            !e.IsDeleted && (!_tenantContext.CurrentTenantId.HasValue || e.TenantId == _tenantContext.CurrentTenantId.GetValueOrDefault()));
        modelBuilder.Entity<HrmEngagementSurvey>().HasQueryFilter(e =>
            !e.IsDeleted && (!_tenantContext.CurrentTenantId.HasValue || e.TenantId == _tenantContext.CurrentTenantId.GetValueOrDefault()));
        modelBuilder.Entity<HrmComplianceRecord>().HasQueryFilter(e =>
            !e.IsDeleted && (!_tenantContext.CurrentTenantId.HasValue || e.TenantId == _tenantContext.CurrentTenantId.GetValueOrDefault()));
        modelBuilder.Entity<HrmKpiCycle>().HasQueryFilter(e =>
            !e.IsDeleted && (!_tenantContext.CurrentTenantId.HasValue || e.TenantId == _tenantContext.CurrentTenantId.GetValueOrDefault()));
        modelBuilder.Entity<HrmKpiCriterion>().HasQueryFilter(e =>
            !e.IsDeleted && (!_tenantContext.CurrentTenantId.HasValue || e.TenantId == _tenantContext.CurrentTenantId.GetValueOrDefault()));
        modelBuilder.Entity<HrmKpiSubmission>().HasQueryFilter(e =>
            !e.IsDeleted && (!_tenantContext.CurrentTenantId.HasValue || e.TenantId == _tenantContext.CurrentTenantId.GetValueOrDefault()));
        modelBuilder.Entity<HrmCalendarEvent>().HasQueryFilter(e =>
            !e.IsDeleted && (!_tenantContext.CurrentTenantId.HasValue || e.TenantId == _tenantContext.CurrentTenantId.GetValueOrDefault()));
        modelBuilder.Entity<HrmBenefitItem>().HasQueryFilter(e =>
            !e.IsDeleted && (!_tenantContext.CurrentTenantId.HasValue || e.TenantId == _tenantContext.CurrentTenantId.GetValueOrDefault()));
        modelBuilder.Entity<HrmInternshipConfig>().HasQueryFilter(e =>
            !e.IsDeleted && (!_tenantContext.CurrentTenantId.HasValue || e.TenantId == _tenantContext.CurrentTenantId.GetValueOrDefault()));
        modelBuilder.Entity<HrmInternship>().HasQueryFilter(e =>
            !e.IsDeleted && (!_tenantContext.CurrentTenantId.HasValue || e.TenantId == _tenantContext.CurrentTenantId.GetValueOrDefault()));
        modelBuilder.Entity<HrmInternshipCertificate>().HasQueryFilter(e =>
            !e.IsDeleted && (!_tenantContext.CurrentTenantId.HasValue || e.TenantId == _tenantContext.CurrentTenantId.GetValueOrDefault()));
        modelBuilder.Entity<HrmMentorAssignment>().HasQueryFilter(e =>
            !e.IsDeleted && (!_tenantContext.CurrentTenantId.HasValue || e.TenantId == _tenantContext.CurrentTenantId.GetValueOrDefault()));
        modelBuilder.Entity<HrmProbationEvaluation>().HasQueryFilter(e =>
            !e.IsDeleted && (!_tenantContext.CurrentTenantId.HasValue || e.TenantId == _tenantContext.CurrentTenantId.GetValueOrDefault()));
        modelBuilder.Entity<UserNotification>().HasQueryFilter(e =>
            !e.IsDeleted && (!_tenantContext.CurrentTenantId.HasValue || e.TenantId == _tenantContext.CurrentTenantId.GetValueOrDefault()));
        modelBuilder.Entity<HrmEmployeeTaxProfile>().HasQueryFilter(e =>
            !e.IsDeleted && (!_tenantContext.CurrentTenantId.HasValue || e.TenantId == _tenantContext.CurrentTenantId.GetValueOrDefault()));
        modelBuilder.Entity<HrmEmployeeTaxProfile>()
            .HasIndex(e => new { e.TenantId, e.EmployeeProfileId, e.TaxYear })
            .IsUnique();
        modelBuilder.Entity<HrmJobOffer>().HasQueryFilter(e =>
            !e.IsDeleted && (!_tenantContext.CurrentTenantId.HasValue || e.TenantId == _tenantContext.CurrentTenantId.GetValueOrDefault()));
        modelBuilder.Entity<HrmJobOffer>()
            .HasIndex(e => e.TokenHash)
            .IsUnique();

        // Slice 3: Zone C Core ERP Operations RLS query filters
        modelBuilder.Entity<ErpBusinessPartner>().HasQueryFilter(e =>
            !e.IsDeleted && (!_tenantContext.CurrentTenantId.HasValue || e.TenantId == _tenantContext.CurrentTenantId.GetValueOrDefault()));
        modelBuilder.Entity<ErpDealLead>().HasQueryFilter(e =>
            !e.IsDeleted && (!_tenantContext.CurrentTenantId.HasValue || e.TenantId == _tenantContext.CurrentTenantId.GetValueOrDefault()));
        modelBuilder.Entity<ErpSalesDocument>().HasQueryFilter(e =>
            !e.IsDeleted && (!_tenantContext.CurrentTenantId.HasValue || e.TenantId == _tenantContext.CurrentTenantId.GetValueOrDefault()));
        modelBuilder.Entity<ErpSalesDocItem>().HasQueryFilter(e =>
            !e.IsDeleted && (!_tenantContext.CurrentTenantId.HasValue || e.TenantId == _tenantContext.CurrentTenantId.GetValueOrDefault()));
        modelBuilder.Entity<CrmPartnerContact>().HasQueryFilter(e =>
            !e.IsDeleted && (!_tenantContext.CurrentTenantId.HasValue || e.TenantId == _tenantContext.CurrentTenantId.GetValueOrDefault()));
        modelBuilder.Entity<CrmActivity>().HasQueryFilter(e =>
            !e.IsDeleted && (!_tenantContext.CurrentTenantId.HasValue || e.TenantId == _tenantContext.CurrentTenantId.GetValueOrDefault()));
        modelBuilder.Entity<ErpSalesTarget>().HasQueryFilter(e =>
            !e.IsDeleted && (!_tenantContext.CurrentTenantId.HasValue || e.TenantId == _tenantContext.CurrentTenantId.GetValueOrDefault()));
        modelBuilder.Entity<ErpPurchaseDocument>().HasQueryFilter(e =>
            !e.IsDeleted && (!_tenantContext.CurrentTenantId.HasValue || e.TenantId == _tenantContext.CurrentTenantId.GetValueOrDefault()));
        modelBuilder.Entity<ErpInventoryItem>().HasQueryFilter(e =>
            !e.IsDeleted && (!_tenantContext.CurrentTenantId.HasValue || e.TenantId == _tenantContext.CurrentTenantId.GetValueOrDefault()));
        modelBuilder.Entity<ErpStockMovement>().HasQueryFilter(e =>
            !e.IsDeleted && (!_tenantContext.CurrentTenantId.HasValue || e.TenantId == _tenantContext.CurrentTenantId.GetValueOrDefault()));
        modelBuilder.Entity<ErpCycleCount>().HasQueryFilter(e =>
            !e.IsDeleted && (!_tenantContext.CurrentTenantId.HasValue || e.TenantId == _tenantContext.CurrentTenantId.GetValueOrDefault()));
        modelBuilder.Entity<ErpJournalEntry>().HasQueryFilter(e =>
            !e.IsDeleted && (!_tenantContext.CurrentTenantId.HasValue || e.TenantId == _tenantContext.CurrentTenantId.GetValueOrDefault()));
        modelBuilder.Entity<ErpLedgerInvoice>().HasQueryFilter(e =>
            !e.IsDeleted && (!_tenantContext.CurrentTenantId.HasValue || e.TenantId == _tenantContext.CurrentTenantId.GetValueOrDefault()));
        modelBuilder.Entity<ErpTaxAssetRecord>().HasQueryFilter(e =>
            !e.IsDeleted && (!_tenantContext.CurrentTenantId.HasValue || e.TenantId == _tenantContext.CurrentTenantId.GetValueOrDefault()));
        modelBuilder.Entity<ErpBudgetControl>().HasQueryFilter(e =>
            !e.IsDeleted && (!_tenantContext.CurrentTenantId.HasValue || e.TenantId == _tenantContext.CurrentTenantId.GetValueOrDefault()));

        // Slices 4-6: Ops RLS query filters
        modelBuilder.Entity<DocumentAttachment>().HasQueryFilter(e =>
            !e.IsDeleted && (!_tenantContext.CurrentTenantId.HasValue || e.TenantId == _tenantContext.CurrentTenantId.GetValueOrDefault()));
        modelBuilder.Entity<OpsSupportTicket>().HasQueryFilter(e =>
            !e.IsDeleted && (!_tenantContext.CurrentTenantId.HasValue || e.TenantId == _tenantContext.CurrentTenantId.GetValueOrDefault()));
        modelBuilder.Entity<OpsBomRouting>().HasQueryFilter(e =>
            !e.IsDeleted && (!_tenantContext.CurrentTenantId.HasValue || e.TenantId == _tenantContext.CurrentTenantId.GetValueOrDefault()));
        modelBuilder.Entity<OpsWorkOrder>().HasQueryFilter(e =>
            !e.IsDeleted && (!_tenantContext.CurrentTenantId.HasValue || e.TenantId == _tenantContext.CurrentTenantId.GetValueOrDefault()));
        modelBuilder.Entity<OpsQualityRecord>().HasQueryFilter(e =>
            !e.IsDeleted && (!_tenantContext.CurrentTenantId.HasValue || e.TenantId == _tenantContext.CurrentTenantId.GetValueOrDefault()));
        modelBuilder.Entity<OpsLegalRecord>().HasQueryFilter(e =>
            !e.IsDeleted && (!_tenantContext.CurrentTenantId.HasValue || e.TenantId == _tenantContext.CurrentTenantId.GetValueOrDefault()));
        modelBuilder.Entity<OpsFacilityRecord>().HasQueryFilter(e =>
            !e.IsDeleted && (!_tenantContext.CurrentTenantId.HasValue || e.TenantId == _tenantContext.CurrentTenantId.GetValueOrDefault()));
        modelBuilder.Entity<OpsMarketingItem>().HasQueryFilter(e =>
            !e.IsDeleted && (!_tenantContext.CurrentTenantId.HasValue || e.TenantId == _tenantContext.CurrentTenantId.GetValueOrDefault()));
        modelBuilder.Entity<OpsCreativeItem>().HasQueryFilter(e =>
            !e.IsDeleted && (!_tenantContext.CurrentTenantId.HasValue || e.TenantId == _tenantContext.CurrentTenantId.GetValueOrDefault()));
        modelBuilder.Entity<OpsProjectItem>().HasQueryFilter(e =>
            !e.IsDeleted && (!_tenantContext.CurrentTenantId.HasValue || e.TenantId == _tenantContext.CurrentTenantId.GetValueOrDefault()));
        modelBuilder.Entity<OpsPosTransaction>().HasQueryFilter(e =>
            !e.IsDeleted && (!_tenantContext.CurrentTenantId.HasValue || e.TenantId == _tenantContext.CurrentTenantId.GetValueOrDefault()));
    }
}
