using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;
using Microsoft.Extensions.Configuration;
using StrataRise.Infrastructure.Options;

namespace StrataRise.Infrastructure.Persistence;

/// <summary>
/// Design-time factory for dotnet ef CLI using DATABASE_MIGRATOR_URL (app_migrator).
/// </summary>
public sealed class DesignTimeDbContextFactory : IDesignTimeDbContextFactory<AppDbContext>
{
    public AppDbContext CreateDbContext(string[] args)
    {
        var currentDir = Directory.GetCurrentDirectory();
        var backendRoot = Directory.Exists(Path.Combine(currentDir, "src"))
            ? currentDir
            : Path.GetFullPath(Path.Combine(currentDir, "..", ".."));

        var configuration = new ConfigurationBuilder()
            .AddDotEnvFiles(backendRoot)
            .AddDotEnvFiles(currentDir)
            .Build();

        var connectionString = configuration[$"{AppSettings.SectionName}:{nameof(AppSettings.DatabaseMigratorUrl)}"]
            ?? configuration[$"{AppSettings.SectionName}:{nameof(AppSettings.DatabaseUrl)}"]
            ?? "Host=localhost;Port=5432;Database=stratarise;Username=app_migrator;Password=stratarise_migrator_dev";

        var optionsBuilder = new DbContextOptionsBuilder<AppDbContext>();
        optionsBuilder.UseNpgsql(connectionString);

        return new AppDbContext(optionsBuilder.Options, new TenantContext());
    }
}
