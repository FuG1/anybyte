namespace Anybyte.Models;

public sealed class WalletWithdrawal
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid UserId { get; set; }
    public long Amount { get; set; }
    public string Status { get; set; } = "pending";
    public string Resolution { get; set; } = "";
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? ResolvedAt { get; set; }
}
