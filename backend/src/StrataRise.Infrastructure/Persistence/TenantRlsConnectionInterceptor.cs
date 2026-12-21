using System.Data.Common;
using Microsoft.EntityFrameworkCore.Diagnostics;
using StrataRise.Application.Common.Interfaces;

namespace StrataRise.Infrastructure.Persistence;

/// <summary>
/// Applies or clears PostgreSQL session variable app.current_tenant_id on every DB command
/// so pooled connections never leak a previous tenant's context.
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

    public override InterceptionResult<object> ScalarExecuting(
        DbCommand command,
        CommandEventData eventData,
        InterceptionResult<object> result)
    {
        ApplyTenantSettingSync(command);
        return base.ScalarExecuting(command, eventData, result);
    }

    public override async ValueTask<InterceptionResult<object>> ScalarExecutingAsync(
        DbCommand command,
        CommandEventData eventData,
        InterceptionResult<object> result,
        CancellationToken cancellationToken = default)
    {
        await ApplyTenantSettingAsync(command, cancellationToken);
        return await base.ScalarExecutingAsync(command, eventData, result, cancellationToken);
    }

    private void ApplyTenantSettingSync(DbCommand command)
    {
        if (command.Connection is null || IsRlsConfigCommand(command))
        {
            return;
        }

        // Always set or explicitly clear to avoid leaking tenant_id across pooled connections.
        var tenantValue = _tenantContext.CurrentTenantId?.ToString() ?? string.Empty;
        var isLocal = command.Transaction is not null;

        using var setCmd = command.Connection.CreateCommand();
        setCmd.Transaction = command.Transaction;
        setCmd.CommandText = "SELECT set_config('app.current_tenant_id', @tenantId, @isLocal);";
        AddParameter(setCmd, "@tenantId", tenantValue);
        AddParameter(setCmd, "@isLocal", isLocal);
        setCmd.ExecuteNonQuery();
    }

    private async Task ApplyTenantSettingAsync(DbCommand command, CancellationToken cancellationToken)
    {
        if (command.Connection is null || IsRlsConfigCommand(command))
        {
            return;
        }

        var tenantValue = _tenantContext.CurrentTenantId?.ToString() ?? string.Empty;
        var isLocal = command.Transaction is not null;

        await using var setCmd = command.Connection.CreateCommand();
        setCmd.Transaction = command.Transaction;
        setCmd.CommandText = "SELECT set_config('app.current_tenant_id', @tenantId, @isLocal);";
        AddParameter(setCmd, "@tenantId", tenantValue);
        AddParameter(setCmd, "@isLocal", isLocal);
        await setCmd.ExecuteNonQueryAsync(cancellationToken);
    }

    private static bool IsRlsConfigCommand(DbCommand command)
    {
        return command.CommandText.Contains("set_config('app.current_tenant_id'", StringComparison.Ordinal);
    }

    private static void AddParameter(DbCommand cmd, string name, object value)
    {
        var param = cmd.CreateParameter();
        param.ParameterName = name;
        param.Value = value;
        cmd.Parameters.Add(param);
    }
}
