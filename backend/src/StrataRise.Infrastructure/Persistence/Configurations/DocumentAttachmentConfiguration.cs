using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using StrataRise.Domain.Entities.Core;
using StrataRise.Domain.Entities.Tenancy;

namespace StrataRise.Infrastructure.Persistence.Configurations;

public sealed class DocumentAttachmentConfiguration : IEntityTypeConfiguration<DocumentAttachment>
{
    public void Configure(EntityTypeBuilder<DocumentAttachment> builder)
    {
        builder.ToTable("document_attachments");
        builder.ConfigureTenantScopedColumns();

        builder.Property(x => x.EntityType).HasColumnName("entity_type").HasMaxLength(60).IsRequired();
        builder.Property(x => x.EntityId).HasColumnName("entity_id").IsRequired();
        builder.Property(x => x.DocKind).HasColumnName("doc_kind").HasMaxLength(32).IsRequired();
        builder.Property(x => x.PurposeNote).HasColumnName("purpose_note").HasMaxLength(1000).IsRequired();
        builder.Property(x => x.FileName).HasColumnName("file_name").HasMaxLength(260).IsRequired();
        builder.Property(x => x.MimeType).HasColumnName("mime_type").HasMaxLength(120).IsRequired();
        builder.Property(x => x.SizeBytes).HasColumnName("size_bytes").IsRequired();
        builder.Property(x => x.StorageKey).HasColumnName("storage_key").HasMaxLength(500).IsRequired();
        builder.Property(x => x.Sha256Hash).HasColumnName("sha256_hash").HasMaxLength(64).IsRequired();
        builder.Property(x => x.UploadedByUserId).HasColumnName("uploaded_by_user_id").IsRequired();
        builder.Property(x => x.UploadedByName).HasColumnName("uploaded_by_name").HasMaxLength(140).IsRequired();

        builder.HasIndex(x => new { x.TenantId, x.EntityType, x.EntityId })
            .HasDatabaseName("ix_document_attachments_entity");
        builder.HasOne<Tenant>().WithMany().HasForeignKey(x => x.TenantId).OnDelete(DeleteBehavior.Cascade);
    }
}
