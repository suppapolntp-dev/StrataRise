using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using StrataRise.Domain.Entities.Platform;
using StrataRise.Domain.Entities.Tenancy;

namespace StrataRise.Infrastructure.Persistence.Configurations;

public sealed class SystemConfigConfiguration : IEntityTypeConfiguration<SystemConfig>
{
    public void Configure(EntityTypeBuilder<SystemConfig> builder)
    {
        builder.ToTable("system_configs");
        builder.ConfigureTenantScopedColumns();

        builder.Property(x => x.CompanyId).HasColumnName("company_id");
        builder.Property(x => x.ConfigKey).HasColumnName("config_key").HasMaxLength(100).IsRequired();
        builder.Property(x => x.ConfigValue).HasColumnName("config_value").HasColumnType("jsonb").IsRequired();
        builder.Property(x => x.EffectiveFrom).HasColumnName("effective_from").IsRequired();
        builder.Property(x => x.Version).HasColumnName("version").HasDefaultValue(1).IsRequired();

        builder.HasIndex(x => new { x.TenantId, x.CompanyId, x.ConfigKey, x.Version })
            .IsUnique()
            .HasDatabaseName("uq_system_configs_key_version");

        builder.HasOne<Tenant>()
            .WithMany()
            .HasForeignKey(x => x.TenantId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}

public sealed class DocumentSequenceConfiguration : IEntityTypeConfiguration<DocumentSequence>
{
    public void Configure(EntityTypeBuilder<DocumentSequence> builder)
    {
        builder.ToTable("document_sequences");
        builder.ConfigureTenantScopedColumns();

        builder.Property(x => x.CompanyId).HasColumnName("company_id").IsRequired();
        builder.Property(x => x.DocType).HasColumnName("doc_type").HasMaxLength(40).IsRequired();
        builder.Property(x => x.Prefix).HasColumnName("prefix").HasMaxLength(20).IsRequired();
        builder.Property(x => x.DateFormat).HasColumnName("date_format").HasMaxLength(20).IsRequired();
        builder.Property(x => x.LastNumber).HasColumnName("last_number").HasDefaultValue(0L).IsRequired();
        builder.Property(x => x.Version).HasColumnName("version").IsConcurrencyToken().HasDefaultValue(1).IsRequired();

        builder.HasIndex(x => new { x.TenantId, x.CompanyId, x.DocType })
            .IsUnique()
            .HasDatabaseName("uq_document_sequences_company_doctype");

        builder.HasOne<Company>()
            .WithMany()
            .HasForeignKey(x => x.CompanyId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}

public sealed class AuditLogConfiguration : IEntityTypeConfiguration<AuditLog>
{
    public void Configure(EntityTypeBuilder<AuditLog> builder)
    {
        builder.ToTable("audit_logs");
        builder.ConfigureBaseColumns();

        builder.Property(x => x.TenantId).HasColumnName("tenant_id");
        builder.Property(x => x.ActorUserId).HasColumnName("actor_user_id");
        builder.Property(x => x.CorrelationId).HasColumnName("correlation_id").HasMaxLength(64).IsRequired();
        builder.Property(x => x.ModuleKey).HasColumnName("module_key").HasMaxLength(60).IsRequired();
        builder.Property(x => x.EntityName).HasColumnName("entity_name").HasMaxLength(100).IsRequired();
        builder.Property(x => x.EntityId).HasColumnName("entity_id");
        builder.Property(x => x.Action).HasColumnName("action").HasMaxLength(40).IsRequired();
        builder.Property(x => x.OldValues).HasColumnName("old_values").HasColumnType("jsonb");
        builder.Property(x => x.NewValues).HasColumnName("new_values").HasColumnType("jsonb");
        builder.Property(x => x.IpAddress).HasColumnName("ip_address").HasMaxLength(45);
        builder.Property(x => x.OccurredAt).HasColumnName("occurred_at").IsRequired();

        builder.HasIndex(x => new { x.TenantId, x.OccurredAt })
            .HasDatabaseName("ix_audit_logs_tenant_occurred");
    }
}
