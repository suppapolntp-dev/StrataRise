using Npgsql;

namespace StrataRise.IntegrationTests;

/// <summary>
/// Real PostgreSQL 17 FORCE RLS isolation verification tests.
/// Runs when STRATARISE_TEST_DB_URL is set (using non-superuser app_runtime role).
/// </summary>
public class Slice0PostgresRlsTests
{
    [Fact]
    public async Task AppRuntime_ShouldBeNonSuperuser_AndEnforceForceRls()
    {
        var connStr = Environment.GetEnvironmentVariable("STRATARISE_TEST_DB_URL");
        if (string.IsNullOrWhiteSpace(connStr))
        {
            return;
        }

        await using var conn = new NpgsqlConnection(connStr);
        await conn.OpenAsync();

        await using var roleCmd = conn.CreateCommand();
        roleCmd.CommandText = "SELECT rolsuper, rolbypassrls FROM pg_roles WHERE rolname = current_user;";
        await using var reader = await roleCmd.ExecuteReaderAsync();
        Assert.True(await reader.ReadAsync());
        Assert.False(reader.GetBoolean(0), "app_runtime must NOT be SUPERUSER");
        Assert.False(reader.GetBoolean(1), "app_runtime must NOT have BYPASSRLS");
    }

    [Fact]
    public async Task AppRuntime_WithClearedTenantSetting_ShouldSeeZeroRowsFromRlsTables()
    {
        var connStr = Environment.GetEnvironmentVariable("STRATARISE_TEST_DB_URL");
        if (string.IsNullOrWhiteSpace(connStr))
        {
            return;
        }

        await using var conn = new NpgsqlConnection(connStr);
        await conn.OpenAsync();

        await using var clearCmd = conn.CreateCommand();
        clearCmd.CommandText = "SELECT set_config('app.current_tenant_id', '', false);";
        await clearCmd.ExecuteNonQueryAsync();

        await using var queryCmd = conn.CreateCommand();
        queryCmd.CommandText = "SELECT COUNT(*) FROM companies;";
        var count = Convert.ToInt64(await queryCmd.ExecuteScalarAsync());
        Assert.Equal(0, count);
    }
}
