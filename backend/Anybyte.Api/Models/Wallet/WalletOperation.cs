namespace Anybyte.Models;

public sealed class WalletOperation
{
    public Guid UserId { get; set; }
    public Guid RequestId { get; set; }
    public string Fingerprint { get; set; } = "";
    public Guid? ResourceId { get; set; }
}
