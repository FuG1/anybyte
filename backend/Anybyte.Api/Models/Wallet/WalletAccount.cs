namespace Anybyte.Models;

// Sandbox balances only. Integer kopecks keep arithmetic identical on SQLite and PostgreSQL.
public sealed class WalletAccount
{
    public Guid UserId { get; set; }
    public long Available { get; set; }
    public long Reserved { get; set; }
}
