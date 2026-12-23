using System.Text;
using StrataRise.Application.Common.Interfaces;
using StrataRise.Application.Features.Attachments;
using StrataRise.Domain.Entities.Core;

namespace StrataRise.UnitTests;

public sealed class AttachmentServiceTests
{
    private sealed class FakeTenantContext : ITenantContext
    {
        public Guid? CurrentTenantId { get; set; } = Guid.NewGuid();
        public Guid? CurrentCompanyId { get; set; }
        public Guid? CurrentBranchId { get; set; }
        public Guid? CurrentUserId { get; set; } = Guid.NewGuid();
        public string? CorrelationId { get; set; }
        public string? IpAddress { get; set; }
        public void SetTenant(Guid? tenantId, Guid? companyId = null, Guid? branchId = null, Guid? userId = null) { CurrentTenantId = tenantId; CurrentUserId = userId; }
        public void SetRequestMetadata(string? correlationId, string? ipAddress) { }
    }

    private sealed class InMemoryAttachmentRepo : IAttachmentRepository
    {
        public readonly List<DocumentAttachment> Items = [];
        public Task AddAsync(DocumentAttachment attachment, CancellationToken cancellationToken = default) { Items.Add(attachment); return Task.CompletedTask; }
        public Task<DocumentAttachment?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default) => Task.FromResult(Items.FirstOrDefault(x => x.Id == id && !x.IsDeleted));
        public Task<IReadOnlyList<DocumentAttachment>> ListAsync(string? entityType, Guid? entityId, string? docKind, CancellationToken cancellationToken = default)
        {
            IEnumerable<DocumentAttachment> q = Items.Where(x => !x.IsDeleted);
            if (!string.IsNullOrWhiteSpace(entityType)) q = q.Where(x => x.EntityType == entityType.Trim().ToUpperInvariant());
            if (entityId.HasValue) q = q.Where(x => x.EntityId == entityId.Value);
            return Task.FromResult<IReadOnlyList<DocumentAttachment>>(q.ToList());
        }
        public Task SaveChangesAsync(CancellationToken cancellationToken = default) => Task.CompletedTask;
    }

    private sealed class InMemoryStorage : IFileStorageService
    {
        public readonly Dictionary<string, byte[]> Files = [];
        public Task<string> SaveAsync(Guid tenantId, string safeFileName, Stream content, CancellationToken cancellationToken = default)
        {
            using var ms = new MemoryStream();
            content.CopyTo(ms);
            var key = $"{tenantId:N}/{Guid.NewGuid():N}{Path.GetExtension(safeFileName)}";
            Files[key] = ms.ToArray();
            return Task.FromResult(key);
        }
        public Task<Stream?> OpenReadAsync(string storageKey, CancellationToken cancellationToken = default)
            => Task.FromResult<Stream?>(Files.TryGetValue(storageKey, out var b) ? new MemoryStream(b) : null);
        public Task DeleteAsync(string storageKey, CancellationToken cancellationToken = default)
        {
            Files.Remove(storageKey);
            return Task.CompletedTask;
        }
    }

    [Fact]
    public async Task Upload_Download_And_Delete_Persists_Real_Bytes_And_Hash()
    {
        var tenant = new FakeTenantContext();
        var repo = new InMemoryAttachmentRepo();
        var storage = new InMemoryStorage();
        var service = new AttachmentService(repo, storage, tenant);
        var entityId = Guid.NewGuid();
        var bytes = Encoding.UTF8.GetBytes("Borrow Laptop Dell XPS for onsite client demo");

        using var ms = new MemoryStream(bytes);
        var uploaded = await service.UploadAsync(new UploadAttachmentCommand(
            EntityType: "SERVICE_REQUEST",
            EntityId: entityId,
            DocKind: "BORROW_FORM",
            PurposeNote: "ยืม Laptop Dell XPS ไปสาธิตลูกค้า",
            FileName: "borrow-form.txt",
            MimeType: "text/plain",
            SizeBytes: bytes.Length,
            Content: ms,
            UploadedByName: "Tester"));

        Assert.Equal("BORROW_FORM", uploaded.DocKind);
        Assert.Equal("SERVICE_REQUEST", uploaded.EntityType);
        Assert.Equal(64, uploaded.Sha256Hash.Length);
        Assert.Single(storage.Files);

        var downloaded = await service.DownloadAsync(uploaded.Id);
        Assert.NotNull(downloaded);
        using var readMs = new MemoryStream();
        await downloaded!.Content.CopyToAsync(readMs);
        Assert.Equal(bytes, readMs.ToArray());

        var deleted = await service.DeleteAsync(uploaded.Id);
        Assert.True(deleted);
        Assert.Empty(storage.Files);
        Assert.Null(await service.DownloadAsync(uploaded.Id));
    }

    [Fact]
    public async Task Upload_Rejects_Disallowed_Extension_And_Missing_Purpose()
    {
        var service = new AttachmentService(new InMemoryAttachmentRepo(), new InMemoryStorage(), new FakeTenantContext());
        using var ms = new MemoryStream(Encoding.UTF8.GetBytes("evil"));

        await Assert.ThrowsAsync<ArgumentException>(() => service.UploadAsync(new UploadAttachmentCommand(
            "SERVICE_REQUEST", Guid.NewGuid(), "EVIDENCE", "test", "script.exe", "application/octet-stream", 4, ms)));

        ms.Position = 0;
        await Assert.ThrowsAsync<ArgumentException>(() => service.UploadAsync(new UploadAttachmentCommand(
            "SERVICE_REQUEST", Guid.NewGuid(), "EVIDENCE", "   ", "proof.pdf", "application/pdf", 4, ms)));
    }
}
