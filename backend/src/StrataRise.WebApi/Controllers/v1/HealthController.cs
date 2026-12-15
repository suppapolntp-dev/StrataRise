using Microsoft.AspNetCore.Mvc;
using StrataRise.Application.Common.Interfaces;

namespace StrataRise.WebApi.Controllers.v1;

[ApiController]
[Route("api/v1/health")]
public sealed class HealthController : ControllerBase
{
    private readonly IAppDbContext _dbContext;

    public HealthController(IAppDbContext dbContext)
    {
        _dbContext = dbContext;
    }

    [HttpGet]
    public async Task<IActionResult> Get(CancellationToken cancellationToken)
    {
        var dbConnected = false;
        try
        {
            dbConnected = await _dbContext.CanConnectAsync(cancellationToken);
        }
        catch
        {
            dbConnected = false;
        }

        return Ok(new
        {
            status = "ok",
            database = dbConnected ? "connected" : "disconnected",
            timestamp = DateTimeOffset.UtcNow
        });
    }
}
