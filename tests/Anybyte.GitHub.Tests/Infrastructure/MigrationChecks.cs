using Anybyte.Data;
using Microsoft.EntityFrameworkCore;

namespace Anybyte.GitHub.Tests;

internal static class MigrationChecks
{
    public static async Task RunAsync(AppDb db, Action<bool, string> check)
    {
        var postgres = db.Database.IsNpgsql();
        Console.WriteLine($"Database provider: {db.Database.ProviderName}");
        Console.WriteLine($"Database version: {await ReadAsync(db, postgres ? "SHOW server_version" : "SELECT sqlite_version()")}");
        check(!(await db.Database.GetAppliedMigrationsAsync()).Any(), "Fixture starts without applied migrations");
        check(!db.Database.HasPendingModelChanges(), "EF Core model matches its migration snapshot");

        await DatabaseMigrations.ApplyAsync(db);
        var applied = (await db.Database.GetAppliedMigrationsAsync()).ToArray();
        var expected = db.Database.GetMigrations().ToArray();
        var indexMigration = postgres
            ? "20261211180000_AddOpenSupportConversationIndexPostgres"
            : "20261211180000_AddOpenSupportConversationIndex";
        Console.WriteLine("Applied migrations: " + string.Join(", ", applied));
        check(applied.SequenceEqual(expected) && applied.Contains(indexMigration), "Every migration is applied, including the open-support index");

        var constraints = await ReadAsync(db, postgres
            ? """
              SELECT con.conname FROM pg_constraint con
              JOIN pg_class tbl ON tbl.oid = con.conrelid
              JOIN pg_namespace ns ON ns.oid = tbl.relnamespace
              WHERE ns.nspname = current_schema() AND con.contype = 'c'
                AND tbl.relname IN ('Audits', 'Messages', 'Projects')
              """
            : "SELECT sql FROM sqlite_master WHERE type = 'table' AND name IN ('Audits', 'Messages', 'Projects')");
        foreach (var name in new[]
        {
            "CK_Audits_Attempts", "CK_Audits_Status", "CK_Messages_Offer",
            "CK_Projects_AuditScore", "CK_Projects_Price", "CK_Projects_Review"
        })
            check(constraints.Contains(name, StringComparison.Ordinal), $"Schema contains {name}");

        var index = await ReadAsync(db, postgres
            ? """
              SELECT indexdef FROM pg_indexes
              WHERE schemaname = current_schema() AND tablename = 'Conversations'
                AND indexname = 'IX_Conversations_OpenSupport'
              """
            : """
              SELECT sql FROM sqlite_master WHERE type = 'index' AND tbl_name = 'Conversations'
                AND name = 'IX_Conversations_OpenSupport'
              """);
        Console.WriteLine("Open support index: " + index);
        check(index.Contains("CREATE UNIQUE INDEX", StringComparison.OrdinalIgnoreCase)
            && index.Contains("\"BuyerId\"") && index.Contains("\"SellerId\"")
            && index.Contains("WHERE", StringComparison.OrdinalIgnoreCase)
            && index.Contains("\"ProjectId\" IS NULL", StringComparison.OrdinalIgnoreCase)
            && index.Contains("\"Support\"") && index.Contains("\"Status\"") && index.Contains("'open'"),
            "Open-support index is partial and unique");

        await DatabaseMigrations.ApplyAsync(db);
        check((await db.Database.GetAppliedMigrationsAsync()).SequenceEqual(applied)
            && !(await db.Database.GetPendingMigrationsAsync()).Any(),
            "Reapplying migrations leaves the history unchanged");
    }

    private static async Task<string> ReadAsync(AppDb db, string sql)
    {
        await db.Database.OpenConnectionAsync();
        try
        {
            await using var command = db.Database.GetDbConnection().CreateCommand();
            command.CommandText = sql;
            await using var reader = await command.ExecuteReaderAsync();
            var values = new List<string>();
            while (await reader.ReadAsync())
                values.Add(reader.GetString(0));
            return string.Join(Environment.NewLine, values);
        }
        finally
        {
            await db.Database.CloseConnectionAsync();
        }
    }
}
