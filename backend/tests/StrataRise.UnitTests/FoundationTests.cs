using StrataRise.Application.Common.Models;
using StrataRise.Domain.Common;

namespace StrataRise.UnitTests;

public class FoundationTests
{
    private sealed class SampleEntity : BaseEntity;

    [Fact]
    public void BaseEntity_ShouldGenerateNonEmptyUuidV7()
    {
        var entity = new SampleEntity();
        Assert.NotEqual(Guid.Empty, entity.Id);
    }

    [Fact]
    public void DomainException_ShouldExposeCodeAndMessage()
    {
        var ex = new DomainException("Invalid operation", "invalid_op");
        Assert.Equal("Invalid operation", ex.Message);
        Assert.Equal("invalid_op", ex.Code);
    }

    [Theory]
    [InlineData(0, 0, 1, 20)]
    [InlineData(-5, 250, 1, 100)]
    [InlineData(3, 50, 3, 50)]
    public void PagedQuery_ShouldNormalizeBounds(int page, int pageSize, int expectedPage, int expectedSize)
    {
        var query = new PagedQuery { Page = page, PageSize = pageSize };
        Assert.Equal(expectedPage, query.NormalizedPage);
        Assert.Equal(expectedSize, query.NormalizedPageSize);
    }
}
