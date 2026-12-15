using System.Data.Common;
using Microsoft.EntityFrameworkCore.Diagnostics;
using StrataRise.Application.Common.Interfaces;

namespace StrataRise.Infrastructure.Persistence;

/// <summary>
/// Applies PostgreSQL session variable app.current_tenant_id on commands when a tenant is active.
/// </summary>
public sealed class TenantRlsConnectionInterceptor : DbCommandInterceptor
{
    private readonly ITenantContext _tenantContext;

    public TenantRlsConnectionInterceptor(ITenantContext tenantContext)
    {
        _tenantContext = tenantContext;
    }

    public override InterceptionResult<DbDataReader> ReaderExecuting(
        DbCommand command,
        CommandEventData eventData,
        InterceptionResult<DbDataReader> result)
    {
        ApplyTenantSettingSync(command);
        return base.ReaderExecuting(command, eventData, result);
    }

    public override async ValueTask<InterceptionResult<DbDataReader>> ReaderExecutingAsync(
        DbCommand command,
        CommandEventData eventData,
        InterceptionResult<DbDataReader> result,
        CancellationToken cancellationToken = default)
    {
        await ApplyTenantSettingAsync(command, cancellationToken);
        return await base.ReaderExecutingAsync(command, eventData, result, cancellationToken);
    }

    public override InterceptionResult<int> NonQueryExecuting(
        DbCommand command,
        CommandEventData eventData,
        InterceptionResult<int> result)
    {
        ApplyTenantSettingSync(command);
        return base.NonQueryExecuting(command, eventData, result);
    }

    public override async ValueTask<InterceptionResult<int>> NonQueryExecutingAsync(
        DbCommand command,
        CommandEventData eventData,
        InterceptionResult<int> result,
        CancellationToken cancellationToken = default)
    {
        await ApplyTenantSettingAsync(command, cancellationToken);
        return await base.NonQueryExecutingAsync(command, eventData, result, cancellationToken);
    }

    private void ApplyTenantSettingSync(DbCommand command)
    {
        if (!_tenantContext.CurrentTenantId.HasValue || command.Connection is null)
        {
            return;
        }

        if (command.CommandText.Contains("set_config('app.current_tenant_id'", StringComparison.Ordinal))
        {
            return;
        }

        using var setCmd = command.Connection.CreateCommand();
        setCmd.Transaction = command.Transaction;
        setCmd.CommandText = "SELECT set_config('app.current_tenant_id', @tenantId, @isLocal);";
        AddParameter(setCmd, "@tenantId", _tenantContext.CurrentTenantId.Value.ToString());
        AddParameter(setCmd, "@isLocal", command.Transaction is not null);
        setCmd.ExecuteNonQuery();
    }

    private async Task ApplyTenantSettingAsync(DbCommand command, CancellationToken cancellationToken)
    {
        if (!_tenantContext.CurrentTenantId.HasValue || command.Connection is null)
        {
            return;
        }

        if (command.CommandText.Contains("set_config('app.current_tenant_id'", StringComparison.Ordinal))
        {
            return;
        }

        await using var setCmd = command.Connection.CreateCommand();
        setCmd.Transaction = command.Transaction;
        setCmd.CommandText = "SELECT set_config('app.current_tenant_id', @tenantId, @isLocal);";
        AddParameter(setCmd, "@tenantId", _tenantContext.CurrentTenantId.Value.ToString());
        AddParameter(setCmd, "@isLocal", command.Transaction is not null);
        await setCmd.ExecuteNonQueryAsync(cancellationToken);
    }

    private static void AddParameter(DbCommand cmd, string name, object value)
    {
        var param = cmd.CreateParameter();
        param.ParameterName = name;
        param.Value = value;
        cmd.Parameters.Add(param);
    }
}
