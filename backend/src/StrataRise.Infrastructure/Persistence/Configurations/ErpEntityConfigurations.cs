using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using StrataRise.Domain.Entities.Erp;
using StrataRise.Domain.Entities.Tenancy;

namespace StrataRise.Infrastructure.Persistence.Configurations;

internal sealed class ErpBusinessPartnerConfiguration : IEntityTypeConfiguration<ErpBusinessPartner>
{
    public void Configure(EntityTypeBuilder<ErpBusinessPartner> b)
    {
        b.ToTable("erp_business_partners");
        b.ConfigureTenantScopedColumns();
        b.Property(x => x.PartnerCode).HasColumnName("partner_code").HasMaxLength(40).IsRequired();
        b.Property(x => x.Name).HasColumnName("name").HasMaxLength(180).IsRequired();
        b.Property(x => x.TaxId).HasColumnName("tax_id").HasMaxLength(30).IsRequired();
        b.Property(x => x.IsCustomer).HasColumnName("is_customer").IsRequired();
        b.Property(x => x.IsVendor).HasColumnName("is_vendor").IsRequired();
        b.Property(x => x.CreditLimit).HasColumnName("credit_limit").HasPrecision(16, 2).IsRequired();
        b.Property(x => x.ScorecardRating).HasColumnName("scorecard_rating").HasPrecision(4, 2).IsRequired();
        b.Property(x => x.PaymentTermsDays).HasColumnName("payment_terms_days").IsRequired();
        b.Property(x => x.Status).HasColumnName("status").HasMaxLength(30).IsRequired();
        b.Property(x => x.EntityType).HasColumnName("entity_type").HasMaxLength(20).HasDefaultValue("COMPANY").IsRequired();
        b.Property(x => x.Phone).HasColumnName("phone").HasMaxLength(60);
        b.Property(x => x.Email).HasColumnName("email").HasMaxLength(180);
        b.Property(x => x.Website).HasColumnName("website").HasMaxLength(200);
        b.Property(x => x.Address).HasColumnName("address").HasMaxLength(400);
        b.Property(x => x.Province).HasColumnName("province").HasMaxLength(100);
        b.Property(x => x.Industry).HasColumnName("industry").HasMaxLength(120);
        b.Property(x => x.Source).HasColumnName("source").HasMaxLength(60);
        b.Property(x => x.OwnerName).HasColumnName("owner_name").HasMaxLength(120);
        b.Property(x => x.Tags).HasColumnName("tags").HasMaxLength(300);
        b.Property(x => x.Notes).HasColumnName("notes").HasMaxLength(1000);
        b.HasOne<Tenant>().WithMany().HasForeignKey(x => x.TenantId).OnDelete(DeleteBehavior.Cascade);
        b.HasIndex(x => new { x.TenantId, x.PartnerCode }).HasDatabaseName("uq_erp_partners_code").IsUnique();
    }
}

internal sealed class ErpDealLeadConfiguration : IEntityTypeConfiguration<ErpDealLead>
{
    public void Configure(EntityTypeBuilder<ErpDealLead> b)
    {
        b.ToTable("erp_deal_leads");
        b.ConfigureTenantScopedColumns();
        b.Property(x => x.DealCode).HasColumnName("deal_code").HasMaxLength(40).IsRequired();
        b.Property(x => x.Title).HasColumnName("title").HasMaxLength(180).IsRequired();
        b.Property(x => x.PartnerId).HasColumnName("partner_id");
        b.Property(x => x.CustomerName).HasColumnName("customer_name").HasMaxLength(160).IsRequired();
        b.Property(x => x.OwnerName).HasColumnName("owner_name").HasMaxLength(120).IsRequired();
        b.Property(x => x.Stage).HasColumnName("stage").HasMaxLength(30).IsRequired();
        b.Property(x => x.ExpectedValue).HasColumnName("expected_value").HasPrecision(16, 2).IsRequired();
        b.Property(x => x.HealthScore).HasColumnName("health_score").IsRequired();
        b.Property(x => x.ExpectedCloseDate).HasColumnName("expected_close_date").IsRequired();
        b.Property(x => x.LossReason).HasColumnName("loss_reason").HasMaxLength(60);
        b.Property(x => x.LossNote).HasColumnName("loss_note").HasMaxLength(500);
        b.Property(x => x.EntityType).HasColumnName("entity_type").HasMaxLength(20).HasDefaultValue("COMPANY").IsRequired();
        b.Property(x => x.ContactPhone).HasColumnName("contact_phone").HasMaxLength(60);
        b.Property(x => x.ContactEmail).HasColumnName("contact_email").HasMaxLength(180);
        b.Property(x => x.ContactChannel).HasColumnName("contact_channel").HasMaxLength(40);
        b.Property(x => x.InterestedProduct).HasColumnName("interested_product").HasMaxLength(200);
        b.Property(x => x.Source).HasColumnName("source").HasMaxLength(60);
        b.Property(x => x.Notes).HasColumnName("notes").HasMaxLength(1000);
        b.HasOne<Tenant>().WithMany().HasForeignKey(x => x.TenantId).OnDelete(DeleteBehavior.Cascade);
        b.HasOne<ErpBusinessPartner>().WithMany().HasForeignKey(x => x.PartnerId).OnDelete(DeleteBehavior.SetNull);
        b.HasIndex(x => new { x.TenantId, x.DealCode }).HasDatabaseName("uq_erp_deals_code").IsUnique();
        b.HasIndex(x => new { x.TenantId, x.PartnerId }).HasDatabaseName("ix_erp_deals_partner");
    }
}

internal sealed class ErpSalesDocumentConfiguration : IEntityTypeConfiguration<ErpSalesDocument>
{
    public void Configure(EntityTypeBuilder<ErpSalesDocument> b)
    {
        b.ToTable("erp_sales_documents");
        b.ConfigureTenantScopedColumns();
        b.Property(x => x.DocType).HasColumnName("doc_type").HasMaxLength(30).IsRequired();
        b.Property(x => x.DocNumber).HasColumnName("doc_number").HasMaxLength(40).IsRequired();
        b.Property(x => x.PartnerId).HasColumnName("partner_id");
        b.Property(x => x.SourceDealId).HasColumnName("source_deal_id");
        b.Property(x => x.SourceDocId).HasColumnName("source_doc_id");
        b.Property(x => x.CustomerName).HasColumnName("customer_name").HasMaxLength(160).IsRequired();
        b.Property(x => x.IssueDate).HasColumnName("issue_date").IsRequired();
        b.Property(x => x.SubtotalAmount).HasColumnName("subtotal_amount").HasPrecision(16, 2).HasDefaultValue(0m).IsRequired();
        b.Property(x => x.DiscountAmount).HasColumnName("discount_amount").HasPrecision(16, 2).HasDefaultValue(0m).IsRequired();
        b.Property(x => x.VatAmount).HasColumnName("vat_amount").HasPrecision(16, 2).HasDefaultValue(0m).IsRequired();
        b.Property(x => x.TotalAmount).HasColumnName("total_amount").HasPrecision(16, 2).IsRequired();
        b.Property(x => x.DepositAmount).HasColumnName("deposit_amount").HasPrecision(16, 2).IsRequired();
        b.Property(x => x.Status).HasColumnName("status").HasMaxLength(30).IsRequired();
        b.Property(x => x.Notes).HasColumnName("notes").HasMaxLength(500).IsRequired();
        b.HasOne<Tenant>().WithMany().HasForeignKey(x => x.TenantId).OnDelete(DeleteBehavior.Cascade);
        b.HasOne<ErpBusinessPartner>().WithMany().HasForeignKey(x => x.PartnerId).OnDelete(DeleteBehavior.SetNull);
        b.HasIndex(x => new { x.TenantId, x.DocNumber }).HasDatabaseName("uq_erp_sales_doc_no").IsUnique();
        b.HasIndex(x => new { x.TenantId, x.PartnerId }).HasDatabaseName("ix_erp_sales_docs_partner");
    }
}

internal sealed class CrmPartnerContactConfiguration : IEntityTypeConfiguration<CrmPartnerContact>
{
    public void Configure(EntityTypeBuilder<CrmPartnerContact> b)
    {
        b.ToTable("crm_partner_contacts");
        b.ConfigureTenantScopedColumns();
        b.Property(x => x.PartnerId).HasColumnName("partner_id").IsRequired();
        b.Property(x => x.FullName).HasColumnName("full_name").HasMaxLength(160).IsRequired();
        b.Property(x => x.Title).HasColumnName("title").HasMaxLength(120).IsRequired();
        b.Property(x => x.Department).HasColumnName("department").HasMaxLength(120).IsRequired();
        b.Property(x => x.Email).HasColumnName("email").HasMaxLength(180).IsRequired();
        b.Property(x => x.Phone).HasColumnName("phone").HasMaxLength(60).IsRequired();
        b.Property(x => x.DecisionRole).HasColumnName("decision_role").HasMaxLength(40).IsRequired();
        b.Property(x => x.IsPrimary).HasColumnName("is_primary").HasDefaultValue(false).IsRequired();
        b.Property(x => x.Notes).HasColumnName("notes").HasMaxLength(500).IsRequired();
        b.HasOne<Tenant>().WithMany().HasForeignKey(x => x.TenantId).OnDelete(DeleteBehavior.Cascade);
        b.HasOne<ErpBusinessPartner>().WithMany().HasForeignKey(x => x.PartnerId).OnDelete(DeleteBehavior.Cascade);
        b.HasIndex(x => new { x.TenantId, x.PartnerId }).HasDatabaseName("ix_crm_partner_contacts_partner");
    }
}

internal sealed class CrmActivityConfiguration : IEntityTypeConfiguration<CrmActivity>
{
    public void Configure(EntityTypeBuilder<CrmActivity> b)
    {
        b.ToTable("crm_activities");
        b.ConfigureTenantScopedColumns();
        b.Property(x => x.ActivityType).HasColumnName("activity_type").HasMaxLength(30).IsRequired();
        b.Property(x => x.Subject).HasColumnName("subject").HasMaxLength(200).IsRequired();
        b.Property(x => x.Description).HasColumnName("description").HasMaxLength(1000).IsRequired();
        b.Property(x => x.PartnerId).HasColumnName("partner_id");
        b.Property(x => x.DealId).HasColumnName("deal_id");
        b.Property(x => x.TicketId).HasColumnName("ticket_id");
        b.Property(x => x.OwnerName).HasColumnName("owner_name").HasMaxLength(120).IsRequired();
        b.Property(x => x.Status).HasColumnName("status").HasMaxLength(30).IsRequired();
        b.Property(x => x.DueAt).HasColumnName("due_at");
        b.Property(x => x.CompletedAt).HasColumnName("completed_at");
        b.Property(x => x.Outcome).HasColumnName("outcome").HasMaxLength(500).IsRequired();
        b.HasOne<Tenant>().WithMany().HasForeignKey(x => x.TenantId).OnDelete(DeleteBehavior.Cascade);
        b.HasOne<ErpBusinessPartner>().WithMany().HasForeignKey(x => x.PartnerId).OnDelete(DeleteBehavior.SetNull);
        b.HasOne<ErpDealLead>().WithMany().HasForeignKey(x => x.DealId).OnDelete(DeleteBehavior.SetNull);
        b.HasIndex(x => new { x.TenantId, x.PartnerId, x.CreatedAt }).HasDatabaseName("ix_crm_activities_partner");
        b.HasIndex(x => new { x.TenantId, x.DealId, x.CreatedAt }).HasDatabaseName("ix_crm_activities_deal");
        b.HasIndex(x => new { x.TenantId, x.Status, x.DueAt }).HasDatabaseName("ix_crm_activities_status_due");
    }
}

internal sealed class ErpSalesDocItemConfiguration : IEntityTypeConfiguration<ErpSalesDocItem>
{
    public void Configure(EntityTypeBuilder<ErpSalesDocItem> b)
    {
        b.ToTable("erp_sales_doc_items");
        b.ConfigureTenantScopedColumns();
        b.Property(x => x.SalesDocumentId).HasColumnName("sales_document_id").IsRequired();
        b.Property(x => x.InventoryItemId).HasColumnName("inventory_item_id");
        b.Property(x => x.SkuCode).HasColumnName("sku_code").HasMaxLength(40).IsRequired();
        b.Property(x => x.Description).HasColumnName("description").HasMaxLength(240).IsRequired();
        b.Property(x => x.Quantity).HasColumnName("quantity").HasPrecision(14, 2).IsRequired();
        b.Property(x => x.UnitPrice).HasColumnName("unit_price").HasPrecision(16, 2).IsRequired();
        b.Property(x => x.DiscountPercent).HasColumnName("discount_percent").HasPrecision(6, 2).IsRequired();
        b.Property(x => x.LineTotal).HasColumnName("line_total").HasPrecision(16, 2).IsRequired();
        b.Property(x => x.SortOrder).HasColumnName("sort_order").IsRequired();
        b.HasOne<Tenant>().WithMany().HasForeignKey(x => x.TenantId).OnDelete(DeleteBehavior.Cascade);
        b.HasOne<ErpSalesDocument>().WithMany().HasForeignKey(x => x.SalesDocumentId).OnDelete(DeleteBehavior.Cascade);
        b.HasOne<ErpInventoryItem>().WithMany().HasForeignKey(x => x.InventoryItemId).OnDelete(DeleteBehavior.SetNull);
        b.HasIndex(x => new { x.TenantId, x.SalesDocumentId, x.SortOrder }).HasDatabaseName("ix_erp_sales_doc_items_doc");
    }
}

internal sealed class ErpSalesTargetConfiguration : IEntityTypeConfiguration<ErpSalesTarget>
{
    public void Configure(EntityTypeBuilder<ErpSalesTarget> b)
    {
        b.ToTable("erp_sales_targets");
        b.ConfigureTenantScopedColumns();
        b.Property(x => x.PeriodCode).HasColumnName("period_code").HasMaxLength(20).IsRequired();
        b.Property(x => x.RepName).HasColumnName("rep_name").HasMaxLength(140).IsRequired();
        b.Property(x => x.TeamName).HasColumnName("team_name").HasMaxLength(120).IsRequired();
        b.Property(x => x.QuotaAmount).HasColumnName("quota_amount").HasPrecision(16, 2).IsRequired();
        b.Property(x => x.ActualAmount).HasColumnName("actual_amount").HasPrecision(16, 2).IsRequired();
        b.HasOne<Tenant>().WithMany().HasForeignKey(x => x.TenantId).OnDelete(DeleteBehavior.Cascade);
        b.HasIndex(x => new { x.TenantId, x.PeriodCode }).HasDatabaseName("ix_erp_sales_targets_period");
    }
}

internal sealed class ErpPurchaseDocumentConfiguration : IEntityTypeConfiguration<ErpPurchaseDocument>
{
    public void Configure(EntityTypeBuilder<ErpPurchaseDocument> b)
    {
        b.ToTable("erp_purchase_documents");
        b.ConfigureTenantScopedColumns();
        b.Property(x => x.DocType).HasColumnName("doc_type").HasMaxLength(30).IsRequired();
        b.Property(x => x.DocNumber).HasColumnName("doc_number").HasMaxLength(40).IsRequired();
        b.Property(x => x.VendorName).HasColumnName("vendor_name").HasMaxLength(160).IsRequired();
        b.Property(x => x.IssueDate).HasColumnName("issue_date").IsRequired();
        b.Property(x => x.TotalAmount).HasColumnName("total_amount").HasPrecision(16, 2).IsRequired();
        b.Property(x => x.ThreeWayMatchStatus).HasColumnName("three_way_match_status").HasMaxLength(30).IsRequired();
        b.Property(x => x.Status).HasColumnName("status").HasMaxLength(30).IsRequired();
        b.HasOne<Tenant>().WithMany().HasForeignKey(x => x.TenantId).OnDelete(DeleteBehavior.Cascade);
        b.HasIndex(x => new { x.TenantId, x.DocNumber }).HasDatabaseName("uq_erp_purchase_doc_no").IsUnique();
    }
}

internal sealed class ErpInventoryItemConfiguration : IEntityTypeConfiguration<ErpInventoryItem>
{
    public void Configure(EntityTypeBuilder<ErpInventoryItem> b)
    {
        b.ToTable("erp_inventory_items");
        b.ConfigureTenantScopedColumns();
        b.Property(x => x.SkuCode).HasColumnName("sku_code").HasMaxLength(40).IsRequired();
        b.Property(x => x.Name).HasColumnName("name").HasMaxLength(180).IsRequired();
        b.Property(x => x.WarehouseCode).HasColumnName("warehouse_code").HasMaxLength(30).IsRequired();
        b.Property(x => x.BinLocation).HasColumnName("bin_location").HasMaxLength(30).IsRequired();
        b.Property(x => x.UnitOfMeasure).HasColumnName("unit_of_measure").HasMaxLength(20).IsRequired();
        b.Property(x => x.QuantityOnHand).HasColumnName("quantity_on_hand").HasPrecision(14, 2).IsRequired();
        b.Property(x => x.ReorderPoint).HasColumnName("reorder_point").HasPrecision(14, 2).IsRequired();
        b.Property(x => x.UnitCostFifo).HasColumnName("unit_cost_fifo").HasPrecision(14, 2).IsRequired();
        b.Property(x => x.ExpiryDate).HasColumnName("expiry_date");
        b.Property(x => x.IsActive).HasColumnName("is_active").HasDefaultValue(true).IsRequired();
        b.HasOne<Tenant>().WithMany().HasForeignKey(x => x.TenantId).OnDelete(DeleteBehavior.Cascade);
        b.HasIndex(x => new { x.TenantId, x.SkuCode }).HasDatabaseName("uq_erp_sku_code").IsUnique();
    }
}

internal sealed class ErpStockMovementConfiguration : IEntityTypeConfiguration<ErpStockMovement>
{
    public void Configure(EntityTypeBuilder<ErpStockMovement> b)
    {
        b.ToTable("erp_stock_movements");
        b.ConfigureTenantScopedColumns();
        b.Property(x => x.MovementNumber).HasColumnName("movement_number").HasMaxLength(40).IsRequired();
        b.Property(x => x.MovementType).HasColumnName("movement_type").HasMaxLength(30).IsRequired();
        b.Property(x => x.SkuCode).HasColumnName("sku_code").HasMaxLength(40).IsRequired();
        b.Property(x => x.ItemName).HasColumnName("item_name").HasMaxLength(180).IsRequired();
        b.Property(x => x.WarehouseCode).HasColumnName("warehouse_code").HasMaxLength(30).IsRequired();
        b.Property(x => x.Quantity).HasColumnName("quantity").HasPrecision(14, 2).IsRequired();
        b.Property(x => x.UnitCost).HasColumnName("unit_cost").HasPrecision(14, 2).IsRequired();
        b.Property(x => x.ReferenceDoc).HasColumnName("reference_doc").HasMaxLength(60).IsRequired();
        b.Property(x => x.OccurredAt).HasColumnName("occurred_at").IsRequired();
        b.HasOne<Tenant>().WithMany().HasForeignKey(x => x.TenantId).OnDelete(DeleteBehavior.Cascade);
        b.HasIndex(x => new { x.TenantId, x.MovementNumber }).HasDatabaseName("uq_erp_movement_no").IsUnique();
    }
}

internal sealed class ErpCycleCountConfiguration : IEntityTypeConfiguration<ErpCycleCount>
{
    public void Configure(EntityTypeBuilder<ErpCycleCount> b)
    {
        b.ToTable("erp_cycle_counts");
        b.ConfigureTenantScopedColumns();
        b.Property(x => x.CountNumber).HasColumnName("count_number").HasMaxLength(40).IsRequired();
        b.Property(x => x.WarehouseCode).HasColumnName("warehouse_code").HasMaxLength(30).IsRequired();
        b.Property(x => x.SkuCode).HasColumnName("sku_code").HasMaxLength(40).IsRequired();
        b.Property(x => x.SystemQuantity).HasColumnName("system_quantity").HasPrecision(14, 2).IsRequired();
        b.Property(x => x.CountedQuantity).HasColumnName("counted_quantity").HasPrecision(14, 2).IsRequired();
        b.Property(x => x.Status).HasColumnName("status").HasMaxLength(30).IsRequired();
        b.Property(x => x.CountDate).HasColumnName("count_date").IsRequired();
        b.HasOne<Tenant>().WithMany().HasForeignKey(x => x.TenantId).OnDelete(DeleteBehavior.Cascade);
        b.HasIndex(x => new { x.TenantId, x.CountNumber }).HasDatabaseName("uq_erp_cycle_count_no").IsUnique();
    }
}

internal sealed class ErpJournalEntryConfiguration : IEntityTypeConfiguration<ErpJournalEntry>
{
    public void Configure(EntityTypeBuilder<ErpJournalEntry> b)
    {
        b.ToTable("erp_journal_entries");
        b.ConfigureTenantScopedColumns();
        b.Property(x => x.EntryNumber).HasColumnName("entry_number").HasMaxLength(40).IsRequired();
        b.Property(x => x.EntryDate).HasColumnName("entry_date").IsRequired();
        b.Property(x => x.PeriodCode).HasColumnName("period_code").HasMaxLength(20).IsRequired();
        b.Property(x => x.AccountCode).HasColumnName("account_code").HasMaxLength(30).IsRequired();
        b.Property(x => x.AccountName).HasColumnName("account_name").HasMaxLength(160).IsRequired();
        b.Property(x => x.Description).HasColumnName("description").HasMaxLength(300).IsRequired();
        b.Property(x => x.DebitAmount).HasColumnName("debit_amount").HasPrecision(16, 2).IsRequired();
        b.Property(x => x.CreditAmount).HasColumnName("credit_amount").HasPrecision(16, 2).IsRequired();
        b.Property(x => x.CostCenter).HasColumnName("cost_center").HasMaxLength(40).IsRequired();
        b.Property(x => x.Status).HasColumnName("status").HasMaxLength(30).IsRequired();
        b.HasOne<Tenant>().WithMany().HasForeignKey(x => x.TenantId).OnDelete(DeleteBehavior.Cascade);
        b.HasIndex(x => new { x.TenantId, x.EntryNumber }).HasDatabaseName("uq_erp_journal_no").IsUnique();
    }
}

internal sealed class ErpLedgerInvoiceConfiguration : IEntityTypeConfiguration<ErpLedgerInvoice>
{
    public void Configure(EntityTypeBuilder<ErpLedgerInvoice> b)
    {
        b.ToTable("erp_ledger_invoices");
        b.ConfigureTenantScopedColumns();
        b.Property(x => x.LedgerType).HasColumnName("ledger_type").HasMaxLength(20).IsRequired();
        b.Property(x => x.InvoiceNumber).HasColumnName("invoice_number").HasMaxLength(40).IsRequired();
        b.Property(x => x.PartnerName).HasColumnName("partner_name").HasMaxLength(160).IsRequired();
        b.Property(x => x.IssueDate).HasColumnName("issue_date").IsRequired();
        b.Property(x => x.DueDate).HasColumnName("due_date").IsRequired();
        b.Property(x => x.Amount).HasColumnName("amount").HasPrecision(16, 2).IsRequired();
        b.Property(x => x.PaidAmount).HasColumnName("paid_amount").HasPrecision(16, 2).IsRequired();
        b.Property(x => x.CurrencyCode).HasColumnName("currency_code").HasMaxLength(10).IsRequired();
        b.Property(x => x.Status).HasColumnName("status").HasMaxLength(30).IsRequired();
        b.HasOne<Tenant>().WithMany().HasForeignKey(x => x.TenantId).OnDelete(DeleteBehavior.Cascade);
        b.HasIndex(x => new { x.TenantId, x.InvoiceNumber }).HasDatabaseName("uq_erp_ledger_inv_no").IsUnique();
    }
}

internal sealed class ErpTaxAssetRecordConfiguration : IEntityTypeConfiguration<ErpTaxAssetRecord>
{
    public void Configure(EntityTypeBuilder<ErpTaxAssetRecord> b)
    {
        b.ToTable("erp_tax_asset_records");
        b.ConfigureTenantScopedColumns();
        b.Property(x => x.RecordType).HasColumnName("record_type").HasMaxLength(30).IsRequired();
        b.Property(x => x.ReferenceCode).HasColumnName("reference_code").HasMaxLength(40).IsRequired();
        b.Property(x => x.Title).HasColumnName("title").HasMaxLength(180).IsRequired();
        b.Property(x => x.PeriodCode).HasColumnName("period_code").HasMaxLength(20).IsRequired();
        b.Property(x => x.BaseAmount).HasColumnName("base_amount").HasPrecision(16, 2).IsRequired();
        b.Property(x => x.TaxOrDepreciationAmount).HasColumnName("tax_or_depreciation_amount").HasPrecision(16, 2).IsRequired();
        b.Property(x => x.Status).HasColumnName("status").HasMaxLength(30).IsRequired();
        b.HasOne<Tenant>().WithMany().HasForeignKey(x => x.TenantId).OnDelete(DeleteBehavior.Cascade);
        b.HasIndex(x => new { x.TenantId, x.ReferenceCode }).HasDatabaseName("uq_erp_tax_asset_ref").IsUnique();
    }
}

internal sealed class ErpBudgetControlConfiguration : IEntityTypeConfiguration<ErpBudgetControl>
{
    public void Configure(EntityTypeBuilder<ErpBudgetControl> b)
    {
        b.ToTable("erp_budget_controls");
        b.ConfigureTenantScopedColumns();
        b.Property(x => x.BudgetCode).HasColumnName("budget_code").HasMaxLength(40).IsRequired();
        b.Property(x => x.FiscalYear).HasColumnName("fiscal_year").HasMaxLength(10).IsRequired();
        b.Property(x => x.DepartmentName).HasColumnName("department_name").HasMaxLength(120).IsRequired();
        b.Property(x => x.ProjectName).HasColumnName("project_name").HasMaxLength(160).IsRequired();
        b.Property(x => x.AllocatedAmount).HasColumnName("allocated_amount").HasPrecision(16, 2).IsRequired();
        b.Property(x => x.SpentAmount).HasColumnName("spent_amount").HasPrecision(16, 2).IsRequired();
        b.Property(x => x.ThresholdPercent).HasColumnName("threshold_percent").IsRequired();
        b.Property(x => x.Status).HasColumnName("status").HasMaxLength(30).IsRequired();
        b.HasOne<Tenant>().WithMany().HasForeignKey(x => x.TenantId).OnDelete(DeleteBehavior.Cascade);
        b.HasIndex(x => new { x.TenantId, x.BudgetCode }).HasDatabaseName("uq_erp_budget_code").IsUnique();
    }
}
