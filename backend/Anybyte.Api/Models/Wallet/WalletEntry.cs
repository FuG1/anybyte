namespace Anybyte.Models;

public sealed class WalletEntry
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid UserId { get; set; }
    public string Kind { get; set; } = "";
    public long AvailableChange { get; set; }
    public long ReservedChange { get; set; }
    public long AvailableAfter { get; set; }
    public long ReservedAfter { get; set; }
    public Guid? ReferenceId { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
