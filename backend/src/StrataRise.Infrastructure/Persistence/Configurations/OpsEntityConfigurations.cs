using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using StrataRise.Domain.Entities.Ops;
using StrataRise.Domain.Entities.Tenancy;

namespace StrataRise.Infrastructure.Persistence.Configurations;

internal sealed class OpsSupportTicketConfiguration : IEntityTypeConfiguration<OpsSupportTicket>
{
    public void Configure(EntityTypeBuilder<OpsSupportTicket> b)
    {
        b.ToTable("ops_support_tickets"); b.ConfigureTenantScopedColumns();
        b.Property(x => x.TicketNumber).HasColumnName("ticket_number").HasMaxLength(40).IsRequired();
        b.Property(x => x.RecordKind).HasColumnName("record_kind").HasMaxLength(30).IsRequired();
        b.Property(x => x.CustomerName).HasColumnName("customer_name").HasMaxLength(160).IsRequired();
        b.Property(x => x.Subject).HasColumnName("subject").HasMaxLength(200).IsRequired();
        b.Property(x => x.Priority).HasColumnName("priority").HasMaxLength(20).IsRequired();
        b.Property(x => x.SlaHours).HasColumnName("sla_hours").IsRequired();
        b.Property(x => x.AssigneeName).HasColumnName("assignee_name").HasMaxLength(120).IsRequired();
        b.Property(x => x.SerialNumber).HasColumnName("serial_number").HasMaxLength(60).IsRequired();
        b.Property(x => x.Status).HasColumnName("status").HasMaxLength(30).IsRequired();
        b.HasOne<Tenant>().WithMany().HasForeignKey(x => x.TenantId).OnDelete(DeleteBehavior.Cascade);
        b.HasIndex(x => new { x.TenantId, x.TicketNumber }).HasDatabaseName("uq_ops_ticket_no").IsUnique();
    }
}

internal sealed class OpsBomRoutingConfiguration : IEntityTypeConfiguration<OpsBomRouting>
{
    public void Configure(EntityTypeBuilder<OpsBomRouting> b)
    {
        b.ToTable("ops_bom_routings"); b.ConfigureTenantScopedColumns();
        b.Property(x => x.BomCode).HasColumnName("bom_code").HasMaxLength(40).IsRequired();
        b.Property(x => x.ProductName).HasColumnName("product_name").HasMaxLength(180).IsRequired();
        b.Property(x => x.VersionCode).HasColumnName("version_code").HasMaxLength(20).IsRequired();
        b.Property(x => x.WorkCenter).HasColumnName("work_center").HasMaxLength(120).IsRequired();
        b.Property(x => x.ComponentsSummary).HasColumnName("components_summary").HasMaxLength(400).IsRequired();
        b.Property(x => x.StandardCost).HasColumnName("standard_cost").HasPrecision(16, 2).IsRequired();
        b.Property(x => x.Status).HasColumnName("status").HasMaxLength(30).IsRequired();
        b.HasOne<Tenant>().WithMany().HasForeignKey(x => x.TenantId).OnDelete(DeleteBehavior.Cascade);
        b.HasIndex(x => new { x.TenantId, x.BomCode }).HasDatabaseName("uq_ops_bom_code").IsUnique();
    }
}

internal sealed class OpsWorkOrderConfiguration : IEntityTypeConfiguration<OpsWorkOrder>
{
    public void Configure(EntityTypeBuilder<OpsWorkOrder> b)
    {
        b.ToTable("ops_work_orders"); b.ConfigureTenantScopedColumns();
        b.Property(x => x.OrderNumber).HasColumnName("order_number").HasMaxLength(40).IsRequired();
        b.Property(x => x.OrderType).HasColumnName("order_type").HasMaxLength(30).IsRequired();
        b.Property(x => x.ProductName).HasColumnName("product_name").HasMaxLength(180).IsRequired();
        b.Property(x => x.PlannedQty).HasColumnName("planned_qty").HasPrecision(14, 2).IsRequired();
        b.Property(x => x.CompletedQty).HasColumnName("completed_qty").HasPrecision(14, 2).IsRequired();
        b.Property(x => x.ScrapQty).HasColumnName("scrap_qty").HasPrecision(14, 2).IsRequired();
        b.Property(x => x.ScheduledDate).HasColumnName("scheduled_date").IsRequired();
        b.Property(x => x.Status).HasColumnName("status").HasMaxLength(30).IsRequired();
        b.HasOne<Tenant>().WithMany().HasForeignKey(x => x.TenantId).OnDelete(DeleteBehavior.Cascade);
        b.HasIndex(x => new { x.TenantId, x.OrderNumber }).HasDatabaseName("uq_ops_work_order_no").IsUnique();
    }
}

internal sealed class OpsQualityRecordConfiguration : IEntityTypeConfiguration<OpsQualityRecord>
{
    public void Configure(EntityTypeBuilder<OpsQualityRecord> b)
    {
        b.ToTable("ops_quality_records"); b.ConfigureTenantScopedColumns();
        b.Property(x => x.RecordType).HasColumnName("record_type").HasMaxLength(30).IsRequired();
        b.Property(x => x.ReferenceCode).HasColumnName("reference_code").HasMaxLength(40).IsRequired();
        b.Property(x => x.GateOrCategory).HasColumnName("gate_or_category").HasMaxLength(40).IsRequired();
        b.Property(x => x.Title).HasColumnName("title").HasMaxLength(200).IsRequired();
        b.Property(x => x.InspectorOrOwner).HasColumnName("inspector_or_owner").HasMaxLength(140).IsRequired();
        b.Property(x => x.Severity).HasColumnName("severity").HasMaxLength(20).IsRequired();
        b.Property(x => x.Status).HasColumnName("status").HasMaxLength(30).IsRequired();
        b.Property(x => x.OccurredDate).HasColumnName("occurred_date").IsRequired();
        b.Property(x => x.Notes).HasColumnName("notes").HasMaxLength(500).IsRequired();
        b.HasOne<Tenant>().WithMany().HasForeignKey(x => x.TenantId).OnDelete(DeleteBehavior.Cascade);
        b.HasIndex(x => new { x.TenantId, x.ReferenceCode }).HasDatabaseName("uq_ops_quality_ref").IsUnique();
    }
}

internal sealed class OpsLegalRecordConfiguration : IEntityTypeConfiguration<OpsLegalRecord>
{
    public void Configure(EntityTypeBuilder<OpsLegalRecord> b)
    {
        b.ToTable("ops_legal_records"); b.ConfigureTenantScopedColumns();
        b.Property(x => x.RecordType).HasColumnName("record_type").HasMaxLength(30).IsRequired();
        b.Property(x => x.ReferenceCode).HasColumnName("reference_code").HasMaxLength(40).IsRequired();
        b.Property(x => x.Title).HasColumnName("title").HasMaxLength(200).IsRequired();
        b.Property(x => x.Counterparty).HasColumnName("counterparty").HasMaxLength(160).IsRequired();
        b.Property(x => x.ExpiryDate).HasColumnName("expiry_date").IsRequired();
        b.Property(x => x.Status).HasColumnName("status").HasMaxLength(30).IsRequired();
        b.Property(x => x.Notes).HasColumnName("notes").HasMaxLength(500).IsRequired();
        b.HasOne<Tenant>().WithMany().HasForeignKey(x => x.TenantId).OnDelete(DeleteBehavior.Cascade);
        b.HasIndex(x => new { x.TenantId, x.ReferenceCode }).HasDatabaseName("uq_ops_legal_ref").IsUnique();
    }
}

internal sealed class OpsFacilityRecordConfiguration : IEntityTypeConfiguration<OpsFacilityRecord>
{
    public void Configure(EntityTypeBuilder<OpsFacilityRecord> b)
    {
        b.ToTable("ops_facility_records"); b.ConfigureTenantScopedColumns();
        b.Property(x => x.RecordType).HasColumnName("record_type").HasMaxLength(30).IsRequired();
        b.Property(x => x.ReferenceCode).HasColumnName("reference_code").HasMaxLength(40).IsRequired();
        b.Property(x => x.AssetOrRoom).HasColumnName("asset_or_room").HasMaxLength(140).IsRequired();
        b.Property(x => x.Title).HasColumnName("title").HasMaxLength(200).IsRequired();
        b.Property(x => x.RequestedBy).HasColumnName("requested_by").HasMaxLength(140).IsRequired();
        b.Property(x => x.ScheduledDate).HasColumnName("scheduled_date").IsRequired();
        b.Property(x => x.CostAmount).HasColumnName("cost_amount").HasPrecision(14, 2).IsRequired();
        b.Property(x => x.Status).HasColumnName("status").HasMaxLength(30).IsRequired();
        b.HasOne<Tenant>().WithMany().HasForeignKey(x => x.TenantId).OnDelete(DeleteBehavior.Cascade);
        b.HasIndex(x => new { x.TenantId, x.ReferenceCode }).HasDatabaseName("uq_ops_facility_ref").IsUnique();
    }
}

internal sealed class OpsMarketingItemConfiguration : IEntityTypeConfiguration<OpsMarketingItem>
{
    public void Configure(EntityTypeBuilder<OpsMarketingItem> b)
    {
        b.ToTable("ops_marketing_items"); b.ConfigureTenantScopedColumns();
        b.Property(x => x.ItemType).HasColumnName("item_type").HasMaxLength(30).IsRequired();
        b.Property(x => x.Code).HasColumnName("code").HasMaxLength(40).IsRequired();
        b.Property(x => x.Title).HasColumnName("title").HasMaxLength(180).IsRequired();
        b.Property(x => x.ChannelOrRule).HasColumnName("channel_or_rule").HasMaxLength(120).IsRequired();
        b.Property(x => x.BudgetOrDiscount).HasColumnName("budget_or_discount").HasPrecision(16, 2).IsRequired();
        b.Property(x => x.RevenueGenerated).HasColumnName("revenue_generated").HasPrecision(16, 2).IsRequired();
        b.Property(x => x.Status).HasColumnName("status").HasMaxLength(30).IsRequired();
        b.HasOne<Tenant>().WithMany().HasForeignKey(x => x.TenantId).OnDelete(DeleteBehavior.Cascade);
        b.HasIndex(x => new { x.TenantId, x.Code }).HasDatabaseName("uq_ops_marketing_code").IsUnique();
    }
}

internal sealed class OpsCreativeItemConfiguration : IEntityTypeConfiguration<OpsCreativeItem>
{
    public void Configure(EntityTypeBuilder<OpsCreativeItem> b)
    {
        b.ToTable("ops_creative_items"); b.ConfigureTenantScopedColumns();
        b.Property(x => x.ItemType).HasColumnName("item_type").HasMaxLength(30).IsRequired();
        b.Property(x => x.Code).HasColumnName("code").HasMaxLength(40).IsRequired();
        b.Property(x => x.Title).HasColumnName("title").HasMaxLength(180).IsRequired();
        b.Property(x => x.AssigneeOrCreator).HasColumnName("assignee_or_creator").HasMaxLength(140).IsRequired();
        b.Property(x => x.StageOrCategory).HasColumnName("stage_or_category").HasMaxLength(40).IsRequired();
        b.Property(x => x.Amount).HasColumnName("amount").HasPrecision(14, 2).IsRequired();
        b.Property(x => x.Status).HasColumnName("status").HasMaxLength(30).IsRequired();
        b.HasOne<Tenant>().WithMany().HasForeignKey(x => x.TenantId).OnDelete(DeleteBehavior.Cascade);
        b.HasIndex(x => new { x.TenantId, x.Code }).HasDatabaseName("uq_ops_creative_code").IsUnique();
    }
}

internal sealed class OpsProjectItemConfiguration : IEntityTypeConfiguration<OpsProjectItem>
{
    public void Configure(EntityTypeBuilder<OpsProjectItem> b)
    {
        b.ToTable("ops_project_items"); b.ConfigureTenantScopedColumns();
        b.Property(x => x.ItemType).HasColumnName("item_type").HasMaxLength(30).IsRequired();
        b.Property(x => x.Code).HasColumnName("code").HasMaxLength(40).IsRequired();
        b.Property(x => x.ProjectName).HasColumnName("project_name").HasMaxLength(180).IsRequired();
        b.Property(x => x.OwnerName).HasColumnName("owner_name").HasMaxLength(140).IsRequired();
        b.Property(x => x.BudgetOrHours).HasColumnName("budget_or_hours").HasPrecision(16, 2).IsRequired();
        b.Property(x => x.ActualCostOrBillable).HasColumnName("actual_cost_or_billable").HasPrecision(16, 2).IsRequired();
        b.Property(x => x.ProgressPercent).HasColumnName("progress_percent").HasPrecision(5, 2).IsRequired();
        b.Property(x => x.Status).HasColumnName("status").HasMaxLength(30).IsRequired();
        b.HasOne<Tenant>().WithMany().HasForeignKey(x => x.TenantId).OnDelete(DeleteBehavior.Cascade);
        b.HasIndex(x => new { x.TenantId, x.Code }).HasDatabaseName("uq_ops_project_code").IsUnique();
    }
}

internal sealed class OpsPosTransactionConfiguration : IEntityTypeConfiguration<OpsPosTransaction>
{
    public void Configure(EntityTypeBuilder<OpsPosTransaction> b)
    {
        b.ToTable("ops_pos_transactions"); b.ConfigureTenantScopedColumns();
        b.Property(x => x.ReceiptNumber).HasColumnName("receipt_number").HasMaxLength(40).IsRequired();
        b.Property(x => x.Channel).HasColumnName("channel").HasMaxLength(30).IsRequired();
        b.Property(x => x.CustomerName).HasColumnName("customer_name").HasMaxLength(160).IsRequired();
        b.Property(x => x.ItemSummary).HasColumnName("item_summary").HasMaxLength(300).IsRequired();
        b.Property(x => x.ItemCount).HasColumnName("item_count").IsRequired();
        b.Property(x => x.TotalAmount).HasColumnName("total_amount").HasPrecision(16, 2).IsRequired();
        b.Property(x => x.PaymentMethod).HasColumnName("payment_method").HasMaxLength(30).IsRequired();
        b.Property(x => x.Status).HasColumnName("status").HasMaxLength(30).IsRequired();
        b.Property(x => x.OccurredAt).HasColumnName("occurred_at").IsRequired();
        b.HasOne<Tenant>().WithMany().HasForeignKey(x => x.TenantId).OnDelete(DeleteBehavior.Cascade);
        b.HasIndex(x => new { x.TenantId, x.ReceiptNumber }).HasDatabaseName("uq_ops_pos_receipt").IsUnique();
    }
}
